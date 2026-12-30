import type Stripe from "stripe";
import { getBooking, updateBooking, workshopOf } from "@/lib/bookings";
import { getWorkshops } from "@/lib/content";
import { sendCustomerBooking, sendShopBooking } from "@/lib/emails/booking";
import { sendCustomerOrder, sendShopNewOrder } from "@/lib/emails/orders";
import { getOrder, updateOrderMeta } from "@/lib/orders";
import { createPacklinkDraft, packlinkEnabled } from "@/lib/shipping";
import { stripe } from "@/lib/stripe";

/**
 * Avisos de Stripe (Stripe → Developers → Webhooks → esta dirección, con los eventos
 * checkout.session.completed y checkout.session.async_payment_succeeded). Como en Cousas.
 *
 * - Pedido pagado: lo marca como pagado, crea el envío en Packlink PRO como borrador y avisa por
 *   correo a Aina y al cliente.
 * - Reserva de workshop pagada con tarjeta: la marca como pagada y manda los correos.
 *
 * Stripe puede repetir un aviso: cada paso se apunta al terminarlo y no se repite.
 */
export async function POST(request: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = request.headers.get("stripe-signature");
  if (!secret || !signature) return new Response("Sin firma", { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await request.text(), signature, secret);
  } catch {
    return new Response("Firma no válida", { status: 400 });
  }
  if (event.type !== "checkout.session.completed" && event.type !== "checkout.session.async_payment_succeeded") return Response.json({ received: true });

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") return Response.json({ received: true });
  // La cuenta de Stripe puede tener otros pagos: solo se atienden los de esta web (metadato «kind»).
  if (session.metadata?.kind === "order") await completeOrder(session.id);
  else if (session.metadata?.kind === "booking") await completeBooking(session);
  return Response.json({ received: true });
}

async function completeOrder(sessionId: string) {
  const order = await getOrder(sessionId);
  if (!order) throw new Error(`No se ha podido leer el pago ${sessionId}`); // Stripe lo reintenta
  if (!order.paymentIntentId) return;
  const pi = await stripe().paymentIntents.retrieve(order.paymentIntentId);

  // 1) Estado (y aviso si el código postal del pago no es el del cálculo del envío).
  if (!pi.metadata.order_status) {
    const norm = (z: string) => z.replace(/\s+/g, "").toUpperCase();
    const zipChanged = order.quotedZip && order.address?.postalCode && norm(order.quotedZip) !== norm(order.address.postalCode);
    const note = zipChanged
      ? `Atención: el envío se calculó para el código postal ${order.quotedZip}, pero la dirección es del ${order.address!.postalCode}. Revisa el precio en Packlink antes de pagar la etiqueta.`
      : "";
    if (note) order.note = note;
    await updateOrderMeta(order, { order_status: "paid", ...(note ? { note } : {}) });
  }

  // 2) Envío en Packlink PRO, como borrador (si falla, se apunta el error y se reintenta desde el panel).
  if (packlinkEnabled() && !pi.metadata.packlink_ref && !pi.metadata.packlink_error) {
    try {
      const ref = await createPacklinkDraft(order);
      order.packlinkRef = ref;
      await updateOrderMeta(order, { packlink_ref: ref, packlink_error: "" });
    } catch (e) {
      console.error("[packlink]", e);
      await updateOrderMeta(order, { packlink_error: String(e instanceof Error ? e.message : e).slice(0, 450) });
    }
  }

  // 3) Correos: se apuntan como enviados después de mandarlos.
  if (!(pi.metadata.notified ?? "").split(",").includes("paid")) {
    await sendShopNewOrder(order);
    const sent = await sendCustomerOrder(order, "paid");
    if (sent) await updateOrderMeta(order, { notified: [...order.notified, "paid"].join(",") });
  }
}

async function completeBooking(session: Stripe.Checkout.Session) {
  const booking = session.metadata?.booking_id ? await getBooking(session.metadata.booking_id) : null;
  if (!booking) {
    console.error("[reserva] Pago sin reserva:", session.id, session.metadata);
    return;
  }
  if (booking.status === "paid") return; // ya hecho (aviso repetido)
  await updateBooking(booking.id, { status: "paid" });
  // El workshop en el idioma de la reserva (para su correo) y en español (para el de Aina).
  const [workshop, workshopEs] = await Promise.all([getWorkshops(booking.lang), getWorkshops("es")]).then(([l, es]) => [workshopOf(booking, l), workshopOf(booking, es)]);
  if (!workshop) return;
  const sent = { ...booking, workshopTitle: workshop.title, booking: workshop.booking };
  await Promise.all([sendShopBooking({ ...sent, workshopTitle: workshopEs?.title ?? workshop.title }, true), sendCustomerBooking(sent)]);
}
