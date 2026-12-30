import { connection } from "next/server";
import type Stripe from "stripe";
import { toLang, type Lang } from "@/lib/i18n";
import { isSessionId, stripe } from "@/lib/stripe";

/**
 * Pedidos: como en Cousas, no hay base de datos propia. Cada pedido es un pago de Stripe Checkout, con
 * el cliente, la dirección, las velas y los importes; el estado, el seguimiento, la nota y el envío
 * de Packlink van en los metadatos del pago (PaymentIntent). Así los datos personales solo están en
 * Stripe. Lo usan «Thank you» (/thank-you), el panel (/admin) y los correos.
 */
export type OrderStatus = "pending" | "paid" | "shipped" | "cancelled" | "refunded";
export type Tracking = { carrier: string; number: string; url: string };

export type OrderView = {
  /** Id del pago de Stripe Checkout (cs_…): la dirección del pedido en el panel. */
  id: string;
  number: string;
  /** Idioma en el que compró (los correos al cliente van en ese idioma). */
  lang: Lang;
  paid: boolean;
  status: OrderStatus;
  date: string;
  email: string;
  phone: string;
  name: string;
  firstName: string;
  /** Las velas (sin la línea del envío). Importes en céntimos. */
  items: { id: string; slug: string; name: string; quantity: number; totalCents: number; image: string | null }[];
  /** Lo comprado, «slug:unidades,slug:unidades». */
  itemKeys: string;
  /** Envío: servicio de Packlink y código postal con los que se calculó en el carrito. */
  packlinkService: string;
  quotedZip: string;
  subtotalCents: number;
  shippingCents: number;
  discountCents: number;
  totalCents: number;
  refundedCents: number;
  address: { name: string; line1: string; line2: string; postalCode: string; city: string; state: string; country: string } | null;
  tracking: Tracking;
  /** Correos ya enviados al cliente («paid», «shipped»…). */
  notified: string[];
  note: string;
  /** Envío creado en Packlink PRO (su referencia), o "". */
  packlinkRef: string;
  /** Último error al crear el envío en Packlink, o "". */
  packlinkError: string;
  /** Borrado del panel (sigue en Stripe). */
  archived: boolean;
  paymentIntentId: string | null;
  /** El pago en el panel de Stripe (en modo pruebas, la de pruebas). */
  stripeUrl: string;
};

const META_STATUS = new Set(["paid", "shipped", "cancelled", "refunded"]);

/** ¿Es la línea del envío? (producto con metadata kind=shipping). */
function isShippingLine(li: Stripe.LineItem) {
  const product = li.price?.product;
  if (product && typeof product === "object" && "metadata" in product) return product.metadata?.kind === "shipping";
  return (li.description ?? "").startsWith("Shipping");
}

/** Un pago de Stripe Checkout de un pedido (con `payment_intent` y, si se pidieron, `line_items`) → pedido. */
export function toOrderView(s: Stripe.Checkout.Session): OrderView {
  const pi = typeof s.payment_intent === "object" ? s.payment_intent : null;
  const piId = typeof s.payment_intent === "string" ? s.payment_intent : (pi?.id ?? null);
  const meta = pi?.metadata ?? {};
  const charge = pi && typeof pi.latest_charge === "object" ? pi.latest_charge : null;
  const paid = s.payment_status === "paid";
  const status: OrderStatus = META_STATUS.has(meta.order_status)
    ? (meta.order_status as OrderStatus)
    : charge?.refunded
      ? "refunded"
      : paid
        ? "paid"
        : "pending";
  const ship = s.collected_information?.shipping_details ?? null;
  const name = ship?.name ?? s.customer_details?.name ?? "";
  const shippingCents = Number(s.metadata?.ship_amount ?? 0) || 0;
  const items = (s.line_items?.data ?? [])
    .filter((li) => !isShippingLine(li))
    .map((li) => {
      const product = li.price?.product;
      const p = product && typeof product === "object" && "images" in product ? product : null;
      return {
        id: li.id,
        slug: p?.metadata?.slug ?? "",
        name: p?.metadata?.name || li.description || "",
        quantity: li.quantity ?? 1,
        // Precio sin el descuento de un código promocional (el descuento va aparte).
        totalCents: li.amount_subtotal ?? li.amount_total ?? 0,
        image: p?.images?.[0] ?? null,
      };
    });
  return {
    id: s.id,
    number: s.metadata?.order_number ?? s.id.slice(-8),
    lang: toLang(s.metadata?.lang),
    paid,
    status,
    date: new Date(s.created * 1000).toISOString(),
    email: s.customer_details?.email ?? "",
    phone: s.customer_details?.phone ?? "",
    name,
    firstName: name.split(" ")[0] ?? "",
    items,
    itemKeys: s.metadata?.items ?? "",
    packlinkService: s.metadata?.packlink_service ?? "",
    quotedZip: s.metadata?.ship_zip ?? "",
    subtotalCents: (s.amount_subtotal ?? 0) - shippingCents,
    shippingCents,
    discountCents: s.total_details?.amount_discount ?? 0,
    totalCents: s.amount_total ?? 0,
    refundedCents: charge?.amount_refunded ?? 0,
    address: ship?.address
      ? {
          name,
          line1: ship.address.line1 ?? "",
          line2: ship.address.line2 ?? "",
          postalCode: ship.address.postal_code ?? "",
          city: ship.address.city ?? "",
          state: ship.address.state ?? "",
          country: ship.address.country ?? "",
        }
      : null,
    tracking: { carrier: meta.tracking_carrier ?? "", number: meta.tracking_number ?? "", url: meta.tracking_url ?? "" },
    notified: (meta.notified ?? "").split(",").filter(Boolean),
    note: meta.note ?? "",
    packlinkRef: meta.packlink_ref ?? "",
    packlinkError: meta.packlink_error ?? "",
    archived: meta.archived === "1",
    paymentIntentId: piId,
    stripeUrl: `https://dashboard.stripe.com/${s.livemode ? "" : "test/"}${piId ? `payments/${piId}` : `checkout/sessions/${s.id}`}`,
  };
}

const EXPAND = ["line_items.data.price.product", "payment_intent.latest_charge"];

/** El pago de Stripe Checkout por su identificador (cs_…), leído en el momento, o null. */
export async function getSession(sessionId: string | undefined): Promise<Stripe.Checkout.Session | null> {
  if (!isSessionId(sessionId)) return null;
  // Cada visita lee el pago en Stripe en el momento (nunca se prerenderiza ni se guarda).
  await connection();
  try {
    return await stripe().checkout.sessions.retrieve(sessionId, { expand: EXPAND });
  } catch (e) {
    console.error("[pedido] No se ha podido leer el pago:", e);
    return null;
  }
}

/** El pedido de un pago de Stripe (cs_…), o null si no existe o no es un pedido (p. ej. una reserva). */
export async function getOrder(sessionId: string | undefined): Promise<OrderView | null> {
  const s = await getSession(sessionId);
  return s?.metadata?.kind === "order" ? toOrderView(s) : null;
}

/** Guarda en el pago de Stripe el estado, el seguimiento, la nota… (solo las claves que se pasan). */
export async function updateOrderMeta(order: OrderView, meta: Record<string, string>) {
  if (!order.paymentIntentId) throw new Error("Este pedido no tiene pago en Stripe.");
  await stripe().paymentIntents.update(order.paymentIntentId, { metadata: meta });
}

/**
 * Pedidos del panel: los pagos completados de Stripe Checkout de esta web, del más reciente al más
 * antiguo, de 50 en 50 (`after`: el id del último de la página anterior). Sin los borrados del panel.
 */
export type OrderRow = Pick<OrderView, "id" | "number" | "status" | "date" | "email" | "totalCents" | "name"> & { summary: string };

export async function listOrders(after?: string): Promise<{ rows: OrderRow[]; next: string | null }> {
  await connection();
  const page = await stripe().checkout.sessions.list({
    status: "complete",
    limit: 50,
    ...(isSessionId(after) ? { starting_after: after } : {}),
    expand: ["data.payment_intent.latest_charge"],
  });
  const rows = page.data.flatMap((s) => {
    if (s.metadata?.kind !== "order") return [];
    const o = toOrderView(s);
    if (o.archived) return [];
    return { id: o.id, number: o.number, status: o.status, date: o.date, email: o.email, totalCents: o.totalCents, name: o.name || o.email, summary: s.metadata?.summary ?? "" };
  });
  return { rows, next: page.has_more ? (page.data.at(-1)?.id ?? null) : null };
}
