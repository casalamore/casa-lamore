import { countryName } from "@/lib/countries";
import { escapeHtml, sendEmail, shopBcc, shopEmail } from "@/lib/email";
import type { NewInquiry } from "@/lib/inquiries";
import { getProducts } from "@/lib/content";
import type { Photo } from "@/lib/sanity/image";
import { columns, heading, itemsTable, layout, p, section, THUMB, type EmailLine } from "./layout";
import { payIntro, paymentBlock } from "./status";

/**
 * Correos de una solicitud (diseño en ./layout.ts): el aviso a la tienda, en español para Aina, y la
 * copia al cliente, en inglés como la web.
 */
type Sent = NewInquiry & { number: number | null; subtotalCents: number };

/**
 * Foto del producto con dirección pública: los programas de correo la descargan de internet, así
 * que desde el ordenador (localhost) no se ve. Las fotos de Sanity (cdn.sanity.io) ya lo son.
 */
export function publicImage(src: string | undefined) {
  if (!src) return null;
  if (/^https:\/\//.test(src)) return src;
  const site = process.env.SITE_URL?.replace(/\/+$/, "");
  return site && /^https:\/\//.test(site) ? `${site}${src}` : null;
}

/**
 * Miniatura del correo en 3:4, como en la web. Muchos programas de correo (Gmail, Outlook) no recortan
 * las fotos (object-fit), así que la foto llega ya recortada de Sanity (cdn.sanity.io), por su centro
 * de interés y a 3× para que se vea nítida.
 */
function thumb(photo: Photo | null | undefined) {
  if (!photo) return undefined;
  if (!photo.src.startsWith("https://cdn.sanity.io/")) return photo.src;
  const [x, y] = photo.focal.split(" ").map((v) => (parseFloat(v) / 100).toFixed(2));
  const sep = photo.src.includes("?") ? "&" : "?";
  return `${photo.src}${sep}w=${THUMB.width * 3}&h=${THUMB.height * 3}&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}`;
}

export async function linesOf(s: Pick<Sent, "items">): Promise<EmailLine[]> {
  const images = new Map((await getProducts().catch(() => [])).map((p) => [p.slug, thumb(p.image)]));
  return s.items.map((i) => ({
    name: i.name,
    quantity: i.quantity,
    totalCents: i.unitPriceCents * i.quantity,
    image: publicImage(images.get(i.productId)),
  }));
}

export const addressLines = (s: Pick<Sent, "name" | "addressLine1" | "addressLine2" | "postalCode" | "city" | "region" | "country">, lang: string) =>
  [s.name, s.addressLine1, s.addressLine2, `${s.postalCode} ${s.city}`, s.region, countryName(s.country, lang)];

/** Aviso a Aina. Al responder, el correo va directo al cliente. `saved`: si se ha guardado en el panel. */
export async function sendShopInquiry(s: Sent, saved: boolean) {
  const to = shopEmail();
  if (!to) {
    console.warn("[correo] Sin SHOP_EMAIL: no se avisa a la tienda.");
    return false;
  }
  const number = s.number ? `Solicitud nº ${s.number}` : undefined;
  return sendEmail({
    to,
    bcc: shopBcc(),
    replyTo: s.email,
    subject: `Nueva solicitud${s.number ? ` nº ${s.number}` : ""} · ${s.name.slice(0, 80)}`,
    html: layout({
      lang: "es",
      title: "Nueva solicitud",
      number,
      intro:
        (saved ? "" : "<strong>Atención:</strong> no se ha podido guardar en el panel. Los datos están solo en este correo.<br><br>") +
        `De ${escapeHtml(s.name)}. ` +
        (s.shippingCents != null
          ? "Ya le han llegado el total y los datos de pago (Bizum, o PayPal si te lo pide). Cuando pague, márcala como pagada en el panel."
          : "<strong>No se ha podido calcular el envío:</strong> pon el precio en el panel y envíale los datos de pago.") +
        " Responde a este correo para escribirle directamente.",
      content:
        (s.message ? section(heading("Mensaje") + p(escapeHtml(s.message).replace(/\n/g, "<br>"))) : "") +
        itemsTable(await linesOf(s), s.subtotalCents, s.shippingCents, { subtotal: "Subtotal", shipping: "Envío", pending: "Por calcular", total: "Total" }) +
        columns([
          { title: "Dirección de envío", lines: addressLines(s, "es") },
          { title: "Contacto", lines: [s.email, s.phone] },
        ]),
    }),
  });
}

/**
 * Copia al cliente: qué ha pedido y, si el envío está calculado, el total y cómo pagar (así no hace
 * falta otro correo). Sin envío (Packlink no respondió), se le dice que llegarán después.
 * Al responder, el correo va a la tienda. Devuelve si ha salido y si llevaba los datos de pago.
 */
export async function sendCustomerInquiry(s: Sent) {
  const withPayment = s.shippingCents != null && s.number != null;
  const total = s.subtotalCents + (s.shippingCents ?? 0);
  const intro = withPayment
    ? `We have received your inquiry. ${payIntro(total)}`
    : "We have received your inquiry. We will confirm the shipping cost and reply to this email with the total and how to pay (Bizum or PayPal). Nothing has been charged.";
  const ok = await sendEmail({
    to: s.email,
    replyTo: shopEmail() ?? undefined,
    subject: `We've received your inquiry${s.number ? ` (No. ${s.number})` : ""}`,
    html: layout({
      lang: "en",
      title: "Thank you for your inquiry",
      number: s.number ? `Inquiry No. ${s.number}` : undefined,
      intro,
      preheader: intro,
      content:
        (withPayment ? paymentBlock({ totalCents: total, number: s.number! }) : "") +
        itemsTable(await linesOf(s), s.subtotalCents, s.shippingCents, { subtotal: "Subtotal", shipping: "Shipping", pending: "To be confirmed", total: "Total" }) +
        columns([
          { title: "Shipping address", lines: addressLines(s, "en") },
          { title: "Contact", lines: [s.email, s.phone] },
        ]),
      footer: "If you have any questions, just reply to this email.",
    }),
  });
  return { ok, withPayment };
}
