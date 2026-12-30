import { countryName } from "@/lib/countries";
import { escapeHtml, sendEmail, shopBcc, shopEmail } from "@/lib/email";
import type { OrderView } from "@/lib/orders";
import { siteUrl } from "@/lib/seo";
import { centeredHeading, columns, itemsTable, layout, p, section, textLink, type EmailLine } from "./layout";

/**
 * Correos de los pedidos (diseño en ./layout.ts):
 * - Al pagar (app/api/stripe/webhook): «Nuevo pedido» a Aina, en español, y «Thank you for your
 *   order» al cliente, en inglés como la web.
 * - Desde el panel (/admin): enviado (con el seguimiento), cancelado o reembolsado.
 * Al responder, el de Aina va al cliente y los del cliente, a la tienda (SHOP_EMAIL).
 */
export type CustomerEmail = "paid" | "shipped" | "cancelled" | "refunded";

const lines = (o: OrderView): EmailLine[] => o.items.map((i) => ({ name: i.name, quantity: i.quantity, totalCents: i.totalCents, image: i.image }));
const address = (o: OrderView, lang: string) =>
  o.address ? [o.address.name, o.address.line1, o.address.line2, `${o.address.postalCode} ${o.address.city}`, o.address.state, countryName(o.address.country, lang)] : [];
const footer = "If you have any questions, just reply to this email.";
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

/** Correo al cliente según el momento del pedido. Devuelve si ha salido. */
export async function sendCustomerOrder(o: OrderView, kind: CustomerEmail, message = "") {
  if (!o.email) return false;
  const t = o.tracking;
  const m: Record<CustomerEmail, { subject: string; title: string; intro: string }> = {
    paid: {
      subject: `Thank you for your order (No. ${o.number})`,
      title: "Thank you for your order",
      intro: "Your order is confirmed. We will prepare it with care and email you the tracking number as soon as it ships.",
    },
    shipped: {
      subject: `Your order is on its way (No. ${o.number})`,
      title: "Your order is on its way",
      intro: `Your order has been shipped${t.carrier ? ` with ${escapeHtml(t.carrier)}` : ""}.`,
    },
    cancelled: {
      subject: `Your order has been cancelled (No. ${o.number})`,
      title: "Order cancelled",
      intro: "Your order has been cancelled.",
    },
    refunded: {
      subject: `Your refund is on its way (No. ${o.number})`,
      title: "Refund made",
      intro: "We have refunded your order. Depending on your bank, it can take 5 to 10 days to appear in your account.",
    },
  };
  // Seguimiento, centrado: el número y, debajo, el enlace subrayado.
  const link = t.url ? p(textLink(t.url, "Track your order"), `text-align:center;${t.number ? "padding-top:14px;" : ""}`) : "";
  const tracking =
    kind === "shipped" && (t.number || t.url)
      ? section(centeredHeading("Tracking") + (t.number ? p(escapeHtml(t.number), "text-align:center;") : "") + link)
      : "";
  return sendEmail({
    to: o.email,
    replyTo: shopEmail() ?? undefined,
    subject: m[kind].subject,
    html: layout({
      lang: "en",
      title: m[kind].title,
      number: `Order No. ${o.number}`,
      intro: m[kind].intro,
      preheader: m[kind].intro.replace(/<[^>]+>/g, ""),
      content:
        note(message) +
        tracking +
        itemsTable(lines(o), o.subtotalCents, o.shippingCents, { subtotal: "Subtotal", shipping: "Shipping", pending: "—", total: "Total", discount: "Discount" }, o.discountCents) +
        columns([
          { title: "Shipping address", lines: address(o, "en") },
          { title: "Contact", lines: [o.email, o.phone] },
        ]),
      footer,
    }),
  });
}
