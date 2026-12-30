import { createBooking, deleteBooking, type BookingAnswer, type NewBooking } from "@/lib/bookings";
import { getWorkshop, type BookingPayment } from "@/lib/content";
import { dayLabel, sendCustomerBooking, sendShopBooking } from "@/lib/emails/booking";
import { siteUrl } from "@/lib/seo";
import { stripe, stripeEnabled, vatRateId } from "@/lib/stripe";

/**
 * «Book a place» de un workshop: comprueba los datos con lo que hay en el Studio (que el workshop
 * exista y tenga las reservas abiertas, las preguntas obligatorias contestadas y opciones que
 * existen) y guarda la reserva en Neon. En efectivo, envía ya los correos a Aina y a quien reserva (si
 * Neon falla, salen igualmente: el de Aina lo avisa). Con tarjeta, abre el pago en Stripe Checkout y
 * los correos salen al pagar (app/api/stripe/webhook).
 *
 * Contra robots, como el carrito: campo trampa («website»), 3 s mínimo desde que se abrió el
 * formulario y como mucho 5 reservas por hora y dirección IP.
 */
const RATE_LIMIT = 5;
const RATE_WINDOW = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW);
  if (list.length >= RATE_LIMIT) return true;
  recent.set(ip, [...list, now]);
  if (recent.size > 5000) recent.clear();
  return false;
}

const fail = (status: number, message: string) => Response.json({ message }, { status });
/** Campos mal rellenados: el formulario los marca en rojo. */
const badFields = (fields: string[]) => Response.json({ fields }, { status: 400 });
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail(400, "The form could not be read.");
  }
  const startedAt = Number(body.startedAt);
  if (text(body.website, 200) || !startedAt || Date.now() - startedAt < 3000) return Response.json({ ok: true, number: null });
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (tooMany(ip)) return fail(429, "You have sent several bookings in a row. Please try again later.");

  const workshop = await getWorkshop(text(body.workshop, 120));
  if (!workshop) return fail(404, "This workshop does not exist.");
  const b = workshop.booking;
  if (!b.open) return fail(409, "Bookings for this workshop are closed.");

  const requestKey = text(body.requestKey, 36);
  if (!UUID.test(requestKey)) return fail(400, "Please reload the page and try again.");
  const name = text(body.name, 120);
  const email = text(body.email, 200);
  const phone = text(body.phone, 40);
  const wrong: string[] = [];
  if (!name) wrong.push("name");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) wrong.push("email");
  if (!phone) wrong.push("phone");

  // Respuestas: solo a las preguntas del Studio, con las opciones que existen («Otra» con su texto).
  const raw = (typeof body.answers === "object" && body.answers) || {};
  const answers: BookingAnswer[] = [];
  for (const q of b.questions) {
    const value = (raw as Record<string, unknown>)[q.key];
    const other = text((raw as Record<string, unknown>)[`${q.key}:other`], 300);
    let answer = "";
    if (q.kind === "short" || q.kind === "long") answer = text(value, q.kind === "long" ? 2000 : 300);
    else {
      const picked = (Array.isArray(value) ? value : [value]).filter((v): v is string => typeof v === "string");
      const valid = picked.filter((v) => q.options.includes(v));
      if (q.other && picked.includes("__other") && other) valid.push(other);
      answer = (q.kind === "single" ? valid.slice(0, 1) : valid).join(", ");
    }
    if (q.required && !answer) wrong.push(q.key);
    answers.push({ question: q.label, answer });
  }

  // Forma de pago: obligatoria si el workshop tiene alguna (y tiene que ser una de esas).
  let paymentMethod: BookingPayment | null = null;
  if (b.payments.length) {
    const chosen = body.payment as BookingPayment;
    if (b.payments.includes(chosen)) paymentMethod = chosen;
    else wrong.push("payment");
  }

  if (wrong.length) return badFields(wrong);

  const data: NewBooking = {
    requestKey,
    workshopId: workshop.id,
    workshopSlug: workshop.slug,
    workshopTitle: workshop.title,
    workshopDate: workshop.date || null,
    name,
    email,
    phone,
    answers,
    paymentMethod,
    priceCents: b.priceCents,
  };

  // Con tarjeta (y si tiene precio): la reserva se guarda «pendiente» y se paga en Stripe Checkout. Al
  // pagar, /api/stripe/webhook la marca como pagada y manda los correos; si vuelve atrás, se borra.
  if (paymentMethod === "card" && b.priceCents > 0) {
    if (!stripeEnabled()) return fail(503, "Card payment is not available right now. Please choose another option.");
    let booking;
    try {
      booking = (await createBooking(data, "pending")).booking;
    } catch (e) {
      console.error("[reserva] No se ha podido guardar:", e);
      return fail(502, "Your booking could not be saved. Please try again in a few minutes.");
    }
    if (booking.status !== "pending") return Response.json({ ok: true, number: booking.number });
    try {
      const site = siteUrl();
      const session = await stripe().checkout.sessions.create({
        mode: "payment",
        locale: "en",
        currency: "eur",
        customer_email: email,
        line_items: [
          {
            quantity: 1,
            tax_rates: [await vatRateId()],
            price_data: {
              currency: "eur",
              unit_amount: b.priceCents,
              product_data: { name: `Workshop: ${workshop.title}`, description: dayLabel(workshop.date) || undefined },
            },
          },
        ],
        expires_at: Math.floor(Date.now() / 1000) + 31 * 60,
        client_reference_id: String(booking.number),
        metadata: { kind: "booking", booking_id: booking.id, booking_number: String(booking.number), workshop: workshop.slug },
        payment_intent_data: { description: `Casa Lamore · Workshop booking ${booking.number}`, metadata: { booking_number: String(booking.number) } },
        success_url: `${site}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${site}/api/checkout/cancel?session_id={CHECKOUT_SESSION_ID}`,
      });
      return Response.json({ ok: true, url: session.url });
    } catch (e) {
      console.error("[reserva] Stripe no ha creado el pago:", e);
      await deleteBooking(booking.id).catch(() => null);
      return fail(502, "The payment could not be started. Please try again in a few minutes.");
    }
  }

  let number: number | null = null;
  let isNew = true;
  let saved = false;
  for (let attempt = 0; attempt < 2 && !saved; attempt++) {
    try {
      const result = await createBooking(data);
      number = result.booking.number;
      isNew = result.isNew;
      saved = true;
    } catch (e) {
      console.error("[reserva] No se ha podido guardar (intento %d):", attempt + 1, e);
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1000));
    }
  }
  if (!isNew) return Response.json({ ok: true, number });

  const sent = { ...data, number, dateLabel: dayLabel(workshop.date), booking: b };
  const [shopOk] = await Promise.all([sendShopBooking(sent, saved), sendCustomerBooking(sent)]);
  if (!saved && !shopOk) return fail(502, "Your booking could not be sent. Please try again in a few minutes.");
  return Response.json({ ok: true, number });
}
