"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { sendCustomerEmail } from "@/lib/emails/status";
import { createPacklinkDraft } from "@/lib/shipping";
import {
  deleteInquiryById,
  getInquiry,
  PAYMENT_METHODS,
  updateInquiry,
  type CustomerEmail,
  type Inquiry,
  type InquiryPatch,
  type PaymentMethod,
} from "@/lib/inquiries";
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
   Solicitudes
   ---------------------------------------------------------------------------------------------- */

const field = (form: FormData, name: string, max = 300) => String(form.get(name) ?? "").trim().slice(0, max);

async function load(id: string): Promise<Inquiry> {
  await requireAdmin();
  const inquiry = await getInquiry(id);
  if (!inquiry) throw new Error("No se encuentra la solicitud.");
  return inquiry;
}

// Vuelta a la ficha con un aviso (en una cookie: al recargar no vuelve a salir).
async function back(i: Inquiry, text: string, error = false): Promise<never> {
  await setFlash(text, error);
  redirect(`/admin/${i.number}`);
}

/** Cambia la solicitud y manda el correo al cliente; el aviso dice si ha salido. */
async function updateAndEmail(i: Inquiry, patch: InquiryPatch, kind: CustomerEmail, message: string, done: string) {
  const updated = await updateInquiry(i.id, patch);
  const sent = await sendCustomerEmail(updated, kind, message);
  if (sent) await updateInquiry(i.id, {}, kind);
  await back(
    i,
    sent ? `${done} Correo enviado a ${i.email}.` : `${done} Pero el correo no ha salido: revisa Resend e inténtalo otra vez.`,
    !sent,
  );
}

/** Euros escritos a mano («5», «5,90», «5.90») → céntimos, o null si no es un importe. */
function cents(value: string) {
  const v = value.replace(/\s|€/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  return Math.round(Number(v) * 100);
}

/** 1) «Enviar datos de pago»: guarda el envío y manda el total y cómo pagar (ya van en la confirmación; esto los reenvía). */
export async function sendPaymentRequest(id: string, form: FormData) {
  const i = await load(id);
  const shipping = cents(field(form, "shipping", 20));
  if (shipping === null) await back(i, "Escribe el precio del envío (por ejemplo 6,50).", true);
  await updateAndEmail(
    i,
    { shipping_cents: shipping, status: i.status === "new" ? "awaiting_payment" : i.status },
    "payment_request",
    field(form, "message", 2000),
    "Datos de pago enviados.",
  );
}

/** 2) «Marcar como pagada»: guarda cómo ha pagado y, si se marca, manda «Payment received». */
export async function markPaid(id: string, form: FormData) {
  const i = await load(id);
  const method = field(form, "method", 20) as PaymentMethod;
  if (!PAYMENT_METHODS.includes(method)) await back(i, "Elige cómo ha pagado.", true);
  const patch: InquiryPatch = { payment_method: method, paid_at: i.paidAt ? new Date(i.paidAt) : new Date() };
  if (i.status === "new" || i.status === "awaiting_payment") patch.status = "paid";
  if (form.get("notify") !== "on") {
    await updateInquiry(i.id, patch);
    await back(i, "Marcada como pagada (sin correo al cliente).");
  }
  await updateAndEmail(i, patch, "paid", field(form, "message", 2000), "Marcada como pagada.");
}

/** 3) «Marcar como enviada»: guarda el seguimiento y manda «Your order is on its way». */
export async function markShipped(id: string, form: FormData) {
  const i = await load(id);
  // Enlace de seguimiento tal como se copie de la mensajería: con http:// o https://, o sin nada
  // («www.seur.com/…», se le pone https://). Si se pega con texto alrededor, se queda solo el enlace.
  const raw = field(form, "tracking_url", 450);
  const found = raw.match(/(?:https?:\/\/|www\.)\S+|[a-z0-9-]+(?:\.[a-z0-9-]+)+\/\S*/i)?.[0] ?? "";
  const url = found && !/^https?:\/\//i.test(found) ? `https://${found}` : found;
  if (raw && !url) await back(i, "El enlace de seguimiento no parece un enlace: pégalo tal cual de la web de la mensajería.", true);
  const patch: InquiryPatch = {
    tracking_carrier: field(form, "tracking_carrier", 100),
    tracking_number: field(form, "tracking_number", 100),
    tracking_url: url,
    shipped_at: i.shippedAt ? new Date(i.shippedAt) : new Date(),
    status: "shipped",
  };
  if (form.get("notify") !== "on") {
    await updateInquiry(i.id, patch);
    await back(i, "Marcada como enviada (sin correo al cliente).");
  }
  await updateAndEmail(i, patch, "shipped", field(form, "message", 2000), "Marcada como enviada.");
}

/** «Crear envío en Packlink»: el borrador del envío en Packlink PRO (una vez por solicitud). */
export async function createPacklinkShipment(id: string) {
  const i = await load(id);
  if (i.packlinkRef) await back(i, "Esta solicitud ya tiene su envío en Packlink.", true);
  let ref = "";
  try {
    ref = await createPacklinkDraft(i);
  } catch (e) {
    console.error("[admin] Packlink:", e);
    await back(i, `No se ha podido crear el envío en Packlink: ${e instanceof Error ? e.message : "inténtalo otra vez."}`, true);
  }
  await updateInquiry(i.id, { packlink_ref: ref });
  await back(i, `Envío creado en Packlink (${ref}). Complétalo allí: transportista, pago y etiqueta.`);
}

/** «Cancelar solicitud»: pasa a «Cancelada» (p. ej. si al final no paga), sin correos. */
export async function cancelInquiry(id: string) {
  const i = await load(id);
  await updateInquiry(i.id, { status: "cancelled" });
  await back(i, "Solicitud cancelada.");
}

/** «Restaurar solicitud»: vuelve al estado que le toca por lo que ya se ha hecho (enviada, pagada…). */
export async function restoreInquiry(id: string) {
  const i = await load(id);
  const status = i.shippedAt ? "shipped" : i.paidAt ? "paid" : i.notified.includes("payment_request") ? "awaiting_payment" : "new";
  await updateInquiry(i.id, { status });
  await back(i, "Solicitud restaurada.");
}

/** «Borrar solicitud»: la quita del panel para siempre y vuelve a la lista. */
export async function deleteInquiry(id: string) {
  const i = await load(id);
  await deleteInquiryById(i.id);
  await setFlash(`Solicitud nº ${i.number} borrada.`);
  redirect("/admin");
}

/** Notas privadas (no las ve el cliente). */
export async function saveNotes(id: string, form: FormData) {
  const i = await load(id);
  await updateInquiry(i.id, { notes: field(form, "notes", 5000) });
  await back(i, "Notas guardadas.");
}
