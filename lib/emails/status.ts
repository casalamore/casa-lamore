import { escapeHtml, sendEmail, shopEmail } from "@/lib/email";
import { formatPrice } from "@/lib/format";
import type { CustomerEmail, Inquiry } from "@/lib/inquiries";
import { addressLines, linesOf } from "./inquiry";
import { centeredHeading, columns, heading, itemsTable, layout, muted, p, section, textLink } from "./layout";

/**
 * Correos al cliente que se mandan desde el panel (/admin), en inglés como la web:
 * - payment_request: el total con el envío y cómo pagar (también va en la confirmación de la
 *   solicitud; desde el panel se reenvía, p. ej. si cambia el envío).
 * - paid: pago recibido.
 * - shipped: en camino, con el transportista y el seguimiento.
 * Al responder, el correo llega a la tienda (SHOP_EMAIL).
 */
const totals = { subtotal: "Subtotal", shipping: "Shipping", pending: "To be confirmed", total: "Total" };
const footer = "If you have any questions, just reply to this email.";
const no = (i: Inquiry) => `No. ${i.number}`;

/** Teléfono de Bizum de la tienda (.env: PAYMENT_BIZUM). */
export const bizumNumber = () => process.env.PAYMENT_BIZUM?.trim() || "";

/**
 * «How to pay»: importe, Bizum y PayPal (si el cliente lo prefiere, responde al correo y Aina le
 * manda una solicitud de dinero desde su PayPal) y el número como concepto.
 */
export function paymentBlock(i: { totalCents: number; number: number }) {
  const bizum = bizumNumber();
  const row = (label: string, value: string) => `<tr>
  <td style="padding:4px 0;">${muted(label)}</td>
  <td align="right" style="padding:4px 0;text-align:right;">${p(value)}</td>
</tr>`;
  return section(
    heading("How to pay") +
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
  ${row("Amount", formatPrice(i.totalCents))}
  ${bizum ? row("Bizum", escapeHtml(bizum)) : ""}
  ${row("PayPal", "Reply to this email and we will send you a payment request")}
  ${row("Payment concept", `No. ${i.number}`)}
</table>`,
  );
}

// Mensaje de Aina desde el panel: centrado, como el texto de arriba del correo.
const note = (text: string) => (text.trim() ? section(p(escapeHtml(text.trim()).replace(/\n/g, "<br>"), "text-align:center;")) : "");

/** Texto de arriba con el total y cómo pagar (confirmación de la solicitud y reenvío desde el panel). */
export const payIntro = (totalCents: number) =>
  `To confirm your order, please pay ${formatPrice(totalCents)} by Bizum or PayPal (details below). We will then prepare your order and send you the tracking number.`;

export async function sendCustomerEmail(i: Inquiry, kind: CustomerEmail, message = "") {
  // Como en la confirmación de la solicitud: dirección de envío y contacto.
  const shipTo = columns([
    { title: "Shipping address", lines: addressLines(i, "en") },
    { title: "Contact", lines: [i.email, i.phone] },
  ]);
  const items = itemsTable(await linesOf(i), i.subtotalCents, i.shippingCents, totals);
  let subject: string;
  let title: string;
  let intro: string;
  let content: string;

  if (kind === "payment_request") {
    subject = `Payment details (${no(i)})`;
    title = "Payment details";
    intro = payIntro(i.totalCents);
    content = note(message) + paymentBlock(i) + items + shipTo;
  } else if (kind === "paid") {
    subject = `Payment received (${no(i)})`;
    title = "Payment received";
    intro = "Thank you. We have received your payment and we are preparing your order. We will email you the tracking number as soon as it ships.";
    content = note(message) + items + shipTo;
  } else {
    subject = `Your order is on its way (${no(i)})`;
    title = "Your order is on its way";
    intro = `Your order has been shipped${i.trackingCarrier ? ` with ${escapeHtml(i.trackingCarrier)}` : ""}.`;
    // Seguimiento, centrado: el número y, debajo, el enlace subrayado.
    const link = i.trackingUrl ? p(textLink(i.trackingUrl, "Track your order"), `text-align:center;${i.trackingNumber ? "padding-top:14px;" : ""}`) : "";
    const tracking =
      i.trackingNumber || i.trackingUrl
        ? section(centeredHeading("Tracking") + (i.trackingNumber ? p(escapeHtml(i.trackingNumber), "text-align:center;") : "") + link)
        : "";
    content = note(message) + tracking + items + shipTo;
  }

  return sendEmail({
    to: i.email,
    replyTo: shopEmail() ?? undefined,
    subject,
    html: layout({ lang: "en", title, number: `Inquiry ${no(i)}`, intro, preheader: intro.replace(/<[^>]+>/g, ""), content, footer }),
  });
}
