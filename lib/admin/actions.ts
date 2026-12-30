"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sendCustomerOrder, type CustomerEmail } from "@/lib/emails/orders";
import { getOrder, updateOrderMeta, type OrderView } from "@/lib/orders";
import { createPacklinkDraft } from "@/lib/shipping";
import { stripe } from "@/lib/stripe";
import { setFlash } from "./flash";
import { checkPassword, endSession, requireAdmin, startSession } from "./session";

/* ----------------------------------------------------------------------------------------------
   Entrar y salir
   ---------------------------------------------------------------------------------------------- */

// Intentos fallidos por dirección IP (en la memoria del servidor): 5 cada 15 minutos.
const failed = new Map<string, number[]>();
const WINDOW = 15 * 60 * 1000;

type LoginState = { error: string } | null;

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const ip = ((await headers()).get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  const now = Date.now();
  const recent = (failed.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (recent.length >= 5) return { error: "Demasiados intentos. Prueba otra vez dentro de 15 minutos." };
  let valid: boolean;
  try {
    valid = checkPassword(String(form.get("password") ?? "").slice(0, 200));
  } catch (e) {
    console.error("[admin]", e);
    return { error: `El panel no está configurado: ${e instanceof Error ? e.message : "revisa ADMIN_PASSWORD y ADMIN_SESSION_SECRET."}` };
  }
  if (!valid) {
    failed.set(ip, [...recent, now]);
    await new Promise((r) => setTimeout(r, 800)); // frena los intentos automáticos
    return { error: "Contraseña incorrecta." };
  }
  failed.delete(ip);
  await startSession();
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin/login");
}

/* ----------------------------------------------------------------------------------------------
   Pedidos (en Stripe: el estado, el seguimiento y la nota van en los metadatos del pago)
   ---------------------------------------------------------------------------------------------- */

const field = (form: FormData, name: string, max = 300) => String(form.get(name) ?? "").trim().slice(0, max);

async function load(id: string): Promise<OrderView> {
  await requireAdmin();
  const order = await getOrder(id);
  if (!order) throw new Error("No se encuentra el pedido.");
  return order;
}

// Vuelta a la ficha con un aviso (en una cookie: al recargar no vuelve a salir).
async function back(o: OrderView, text: string, error = false): Promise<never> {
  await setFlash(text, error);
  redirect(`/admin/${o.id}`);
}

/** Cambia el estado y, si se marca, manda su correo al cliente (y lo apunta). El aviso dice si ha salido. */
async function setStatus(o: OrderView, status: CustomerEmail, extra: Record<string, string>, notify: boolean, message: string, done: string) {
  const updated: OrderView = {
    ...o,
    status,
    tracking: {
      carrier: extra.tracking_carrier ?? o.tracking.carrier,
      number: extra.tracking_number ?? o.tracking.number,
      url: extra.tracking_url ?? o.tracking.url,
    },
  };
  let notified = o.notified;
  let sent = false;
  if (notify) {
    sent = await sendCustomerOrder(updated, status, message);
    if (sent && !notified.includes(status)) notified = [...notified, status];
  }
  await updateOrderMeta(o, { ...extra, order_status: status, notified: notified.join(",") });
  await back(
    o,
    !notify ? `${done} (sin correo al cliente).` : sent ? `${done} Correo enviado a ${o.email}.` : `${done} Pero el correo no ha salido: revisa Resend.`,
    notify && !sent,
  );
}

/** «Marcar como enviado»: guarda el seguimiento y manda «Your order is on its way». */
export async function markShipped(id: string, form: FormData) {
  const o = await load(id);
  // Enlace de seguimiento tal como se copie de la mensajería: con http(s):// o sin nada («www.seur.com/…»).
  const raw = field(form, "tracking_url", 450);
  const found = raw.match(/(?:https?:\/\/|www\.)\S+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*/i)?.[0] ?? "";
  const url = found && !/^https?:\/\//i.test(found) ? `https://${found}` : found;
  if (raw && !url) await back(o, "El enlace de seguimiento no parece un enlace: pégalo tal cual de la web de la mensajería.", true);
  await setStatus(
    o,
    "shipped",
    { tracking_carrier: field(form, "tracking_carrier", 100), tracking_number: field(form, "tracking_number", 100), tracking_url: url },
    form.get("notify") === "on",
    field(form, "message", 2000),
    "Marcado como enviado.",
  );
}

/** «Cancelar pedido» sin devolver el dinero (p. ej. si se reembolsa aparte). */
export async function cancelOrder(id: string, form: FormData) {
  const o = await load(id);
  await setStatus(o, "cancelled", {}, form.get("notify") === "on", "", "Pedido cancelado.");
}

/** «Reembolsar»: devuelve en Stripe lo que quede por devolver, lo marca como reembolsado y, si se marca, avisa. */
export async function refundOrder(id: string, form: FormData) {
  const o = await load(id);
  if (!o.paymentIntentId) await back(o, "Este pedido no tiene un pago en Stripe que reembolsar.", true);
  const pending = o.totalCents - o.refundedCents;
  if (pending > 0) {
    await stripe().refunds.create(
      { payment_intent: o.paymentIntentId!, amount: pending, metadata: { order_number: o.number } },
      { idempotencyKey: `refund-${o.paymentIntentId}-${pending}` },
    );
  }
  await setStatus(o, "refunded", {}, form.get("notify") === "on", "", "Reembolso hecho en Stripe.");
}

/** «Crear envío en Packlink»: si no se creó solo al pagar (o falló). */
export async function createPacklinkShipment(id: string) {
  const o = await load(id);
  if (o.packlinkRef) await back(o, "Este pedido ya tiene su envío en Packlink.", true);
  let ref = "";
  try {
    ref = await createPacklinkDraft(o);
  } catch (e) {
    const msg = String(e instanceof Error ? e.message : e).slice(0, 450);
    await updateOrderMeta(o, { packlink_error: msg });
    await back(o, `No se ha podido crear el envío en Packlink: ${msg}`, true);
  }
  await updateOrderMeta(o, { packlink_ref: ref, packlink_error: "" });
  await back(o, `Envío creado en Packlink (${ref}). Complétalo allí: pago y etiqueta.`);
}

/** Nota privada (no la ve el cliente). */
export async function saveNote(id: string, form: FormData) {
  const o = await load(id);
  await updateOrderMeta(o, { note: field(form, "note", 480) });
  await back(o, "Nota guardada.");
}

/** «Borrar del panel»: deja de salir en /admin (el pago sigue en Stripe: no se puede borrar). */
export async function archiveOrder(id: string) {
  const o = await load(id);
  await updateOrderMeta(o, { archived: "1" });
  await setFlash(`Pedido nº ${o.number} borrado del panel. Sigue en Stripe.`);
  redirect("/admin");
}
