import { countryName } from "@/lib/countries";
import { escapeHtml, sendEmail, shopBcc, shopEmail } from "@/lib/email";
import type { OrderView } from "@/lib/orders";
import { siteUrl } from "@/lib/seo";
import { centeredHeading, columns, itemsTable, layout, p, section, textLink, type EmailLine } from "./layout";

/**
 * Correos de los pedidos (diseño en ./layout.ts):
 * - Al pagar (app/api/stripe/webhook): «Nuevo pedido» a Aina, en español, y «Thank you for your
 *   order» / «Gracias por tu pedido» al cliente, en el idioma en que compró.
 * - Desde el panel (/admin): enviado (con el seguimiento), cancelado o reembolsado.
 * Al responder, el de Aina va al cliente y los del cliente, a la tienda (SHOP_EMAIL).
 */
export type CustomerEmail = "paid" | "shipped" | "cancelled" | "refunded";

const lines = (o: OrderView): EmailLine[] => o.items.map((i) => ({ name: i.name, quantity: i.quantity, totalCents: i.totalCents, image: i.image }));
const address = (o: OrderView, lang: string) =>
  o.address ? [o.address.name, o.address.line1, o.address.line2, `${o.address.postalCode} ${o.address.city}`, o.address.state, countryName(o.address.country, lang)] : [];
// Mensaje de Aina desde el panel: centrado, como el texto de arriba del correo.
const note = (text: string) => (text.trim() ? section(p(escapeHtml(text.trim()).replace(/\n/g, "<br>"), "text-align:center;")) : "");

/** «Nuevo pedido» para Aina: lo comprado, la dirección, el contacto y el enlace al panel. */
export async function sendShopNewOrder(o: OrderView) {
  const to = shopEmail();
  if (!to) {
    console.warn("[correo] Sin SHOP_EMAIL: no se avisa a la tienda.");
    return false;
  }
  const panel = `${siteUrl()}/admin/${o.id}`;
  return sendEmail({
    to,
    bcc: shopBcc(),
    replyTo: o.email || undefined,
    subject: `Nuevo pedido nº ${o.number} · ${(o.name || o.email).slice(0, 80)}`,
    html: layout({
      lang: "es",
      title: "Nuevo pedido",
      number: `Pedido nº ${o.number}`,
      intro:
        `De ${escapeHtml(o.name || o.email)}, ya pagado. ` +
        (o.packlinkRef ? "El envío ya está creado en Packlink PRO como borrador. " : "") +
        `Está en el ${textLink(panel, "panel")}. Responde a este correo para escribirle directamente.`,
      content:
        (o.note ? section(p(escapeHtml(o.note))) : "") +
        itemsTable(lines(o), o.subtotalCents, o.shippingCents, { subtotal: "Subtotal", shipping: "Envío", pending: "—", total: "Total", discount: "Descuento" }, o.discountCents) +
        columns([
          { title: "Dirección de envío", lines: address(o, "es") },
          { title: "Contacto", lines: [o.email, o.phone] },
        ]),
    }),
  });
}

/** Textos de los correos al cliente, en el idioma en que compró. */
const CUSTOMER = {
  en: {
    paid: {
      subject: (n: string) => `Thank you for your order (No. ${n})`,
      title: "Thank you for your order",
      intro: () => "Your order is confirmed. We will prepare it with care and email you the tracking number as soon as it ships.",
    },
    shipped: {
      subject: (n: string) => `Your order is on its way (No. ${n})`,
      title: "Your order is on its way",
      intro: (carrier: string) => `Your order has been shipped${carrier ? ` with ${carrier}` : ""}.`,
    },
    cancelled: {
      subject: (n: string) => `Your order has been cancelled (No. ${n})`,
      title: "Order cancelled",
      intro: () => "Your order has been cancelled.",
    },
    refunded: {
      subject: (n: string) => `Your refund is on its way (No. ${n})`,
      title: "Refund made",
      intro: () => "We have refunded your order. Depending on your bank, it can take 5 to 10 days to appear in your account.",
    },
    number: (n: string) => `Order No. ${n}`,
    track: "Track your order",
    tracking: "Tracking",
    labels: { subtotal: "Subtotal", shipping: "Shipping", pending: "—", total: "Total", discount: "Discount" },
    address: "Shipping address",
    contact: "Contact",
    footer: "If you have any questions, just reply to this email.",
  },
  es: {
    paid: {
      subject: (n: string) => `Gracias por tu pedido (nº ${n})`,
      title: "Gracias por tu pedido",
      intro: () => "Tu pedido está confirmado. Lo prepararemos con cariño y te enviaremos el número de seguimiento en cuanto salga.",
    },
    shipped: {
      subject: (n: string) => `Tu pedido está en camino (nº ${n})`,
      title: "Tu pedido está en camino",
      intro: (carrier: string) => `Tu pedido ya ha salido${carrier ? ` con ${carrier}` : ""}.`,
    },
    cancelled: {
      subject: (n: string) => `Tu pedido se ha cancelado (nº ${n})`,
      title: "Pedido cancelado",
      intro: () => "Tu pedido se ha cancelado.",
    },
    refunded: {
      subject: (n: string) => `Tu reembolso está en camino (nº ${n})`,
      title: "Reembolso hecho",
      intro: () => "Te hemos devuelto el importe del pedido. Según tu banco, puede tardar de 5 a 10 días en aparecer en tu cuenta.",
    },
    number: (n: string) => `Pedido nº ${n}`,
    track: "Sigue tu pedido",
    tracking: "Seguimiento",
    labels: { subtotal: "Subtotal", shipping: "Envío", pending: "—", total: "Total", discount: "Descuento" },
    address: "Dirección de envío",
    contact: "Contacto",
    footer: "Si tienes cualquier pregunta, responde a este correo.",
  },
};

/** Correo al cliente según el momento del pedido, en el idioma en que compró. Devuelve si ha salido. */
export async function sendCustomerOrder(o: OrderView, kind: CustomerEmail, message = "") {
  if (!o.email) return false;
  const lang = o.lang;
  const c = CUSTOMER[lang];
  const t = o.tracking;
  const m = { subject: c[kind].subject(o.number), title: c[kind].title, intro: c[kind].intro(escapeHtml(t.carrier)) };
  // Seguimiento, centrado: el número y, debajo, el enlace subrayado.
  const link = t.url ? p(textLink(t.url, c.track), `text-align:center;${t.number ? "padding-top:14px;" : ""}`) : "";
  const tracking =
    kind === "shipped" && (t.number || t.url)
      ? section(centeredHeading(c.tracking) + (t.number ? p(escapeHtml(t.number), "text-align:center;") : "") + link)
      : "";
  return sendEmail({
    to: o.email,
    replyTo: shopEmail() ?? undefined,
    subject: m.subject,
    html: layout({
      lang,
      title: m.title,
      number: c.number(o.number),
      intro: m.intro,
      preheader: m.intro.replace(/<[^>]+>/g, ""),
      content:
        note(message) +
        tracking +
        itemsTable(lines(o), o.subtotalCents, o.shippingCents, c.labels, o.discountCents) +
        columns([
          { title: c.address, lines: address(o, lang) },
          { title: c.contact, lines: [o.email, o.phone] },
        ]),
      footer: c.footer,
    }),
  });
}
