import { normalizeZip, validZip } from "@/lib/postcodes";
import { getProducts, getShippingSettings, type Box } from "@/lib/content";
import type { OrderView } from "@/lib/orders";

/**
 * Envío con Packlink PRO: el precio a domicilio más barato para el destino y el paquete del carrito.
 * El paquete: la caja de «Envío y entrega» en la que caben las velas, con el peso de las velas y el de la caja,
 * y el precio se redondea siempre al euro siguiente (4,37 € → 5 €).
 *
 * Packlink no publica documentación oficial de esta API: se usa como la usan sus integraciones
 * (WooCommerce, PrestaShop…), igual que en Cousas. Clave en PACKLINK_API_KEY (Packlink PRO →
 * Configuración → «Packlink PRO clave de API»), que se manda tal cual en la cabecera Authorization.
 */
const API = "https://api.packlink.com/v1";

export const packlinkEnabled = () => Boolean(process.env.PACKLINK_API_KEY);

export class PacklinkError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
  }
}

export type ShippingQuote = { priceCents: number; carrier: string; serviceId: string; transitDays: number | null };
type PacklinkService = {
  id: number | string;
  carrier_name: string;
  delivery_to_parcelshop: boolean;
  transit_hours?: number | string;
  price?: { total_price?: number };
};

/** Un bulto de un envío: peso (kg) y caja (cm). */
export type Parcel = { weightKg: number; box: Box };

/**
 * Bultos del carrito, como los prepararía Aina: todas las velas en la caja más pequeña en la que caben
 * (Envío y entrega → «Cajas»). Si no caben ni en la más grande, se llenan cajas grandes (las velas más
 * pesadas primero) y las que sobran van en la más pequeña en la que quepan. Cada bulto pesa lo que sus
 * velas más su caja (redondeado a los 10 g de arriba). Todos van en el mismo envío de Packlink. Solo
 * productos que existen, como mucho 10 de cada uno; null si está vacío. Acepta las líneas del carrito
 * ({ slug, quantity }).
 */
export async function bagPackage(items: unknown): Promise<Parcel[] | null> {
  const [products, settings] = await Promise.all([getProducts(), getShippingSettings()]);
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const qty = new Map<string, number>();
  for (const raw of Array.isArray(items) ? items.slice(0, 30) : []) {
    const r = raw as { slug?: unknown; quantity?: unknown };
    if (typeof r?.slug !== "string" || !bySlug.has(r.slug)) continue;
    qty.set(r.slug, Math.min((qty.get(r.slug) ?? 0) + Math.max(Math.trunc(Number(r?.quantity)) || 0, 0), 10));
  }
  // Una entrada por vela, de la más pesada a la más ligera.
  const candles = [...qty].flatMap(([slug, n]) => Array<number>(n).fill(bySlug.get(slug)!.weight ?? 0)).sort((a, b) => b - a);
  if (!candles.length) return null;
  const boxes = settings.boxes; // de menos a más velas
  const largest = boxes[boxes.length - 1];
  const parcels: Parcel[] = [];
  let rest = candles;
  while (rest.length) {
    const box = boxes.find((b) => b.capacity >= rest.length) ?? largest;
    const inside = rest.slice(0, box.capacity);
    rest = rest.slice(box.capacity);
    const grams = inside.reduce((n, g) => n + g, 0) + box.weightG;
    parcels.push({ weightKg: Math.max(0.1, Math.ceil(grams / 10) / 100), box: box.box });
  }
  return parcels;
}

/** País y código postal limpios, o null si el código no tiene el formato del país. */
export function cleanDestination(country: string, zip: string) {
  const c = country.toUpperCase();
  const z = normalizeZip(zip);
  return validZip(c, z) ? { country: c, zip: z } : null;
}

/**
 * El envío a domicilio más barato de Packlink para un destino y sus bultos (todos en el mismo envío),
 * redondeado al euro siguiente. null si Packlink no llega a ese destino.
 */
export async function getShippingQuote(country: string, zip: string, parcels: Parcel[]): Promise<ShippingQuote | null> {
  const key = process.env.PACKLINK_API_KEY;
  // Origen: el código postal de la dirección de recogida (Envío y entrega) o, si no está, SHIP_FROM_ZIP.
  const fromZip = (await getShippingSettings()).sender?.zip_code || process.env.SHIP_FROM_ZIP;
  if (!key || !fromZip) throw new Error("Faltan PACKLINK_API_KEY o el código postal de recogida (Studio → Envío y entrega).");
  const q = new URLSearchParams({
    "from[country]": "ES",
    "from[zip]": fromZip,
    "to[country]": country,
    "to[zip]": zip,
  });
  parcels.forEach((p, i) => {
    q.set(`packages[${i}][length]`, String(p.box.length));
    q.set(`packages[${i}][width]`, String(p.box.width));
    q.set(`packages[${i}][height]`, String(p.box.height));
    q.set(`packages[${i}][weight]`, String(p.weightKg));
  });
  const res = await fetch(`${API}/services?${q}`, {
    headers: { Authorization: key, Accept: "application/json" },
    signal: AbortSignal.timeout(8_000),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new PacklinkError(`Packlink ${res.status}: ${text.slice(0, 300)}`, res.status);
  const services = (text ? JSON.parse(text) : []) as PacklinkService[];
  const best = (Array.isArray(services) ? services : [])
    .filter((s) => !s.delivery_to_parcelshop && typeof s.price?.total_price === "number")
    .sort((a, b) => (a.price!.total_price as number) - (b.price!.total_price as number))[0];
  if (!best) return null;
  const cents = Math.round((best.price!.total_price as number) * 100);
  const hours = Number(best.transit_hours) || null;
  return {
    priceCents: Math.ceil(cents / 100) * 100,
    carrier: best.carrier_name,
    serviceId: String(best.id),
    transitDays: hours ? Math.max(1, Math.ceil(hours / 24)) : null,
  };
}

/* ----------------------------------------------------------------------------------------------
   Envío de un pedido en Packlink PRO (al pagar, o con el botón del panel si falló)
   ---------------------------------------------------------------------------------------------- */

/** Nombre completo → nombre y apellidos (Packlink los pide por separado). */
function splitName(full: string) {
  const [name, ...rest] = full.trim().split(/\s+/);
  return { name: name ?? "", surname: rest.join(" ") || name || "" };
}

/**
 * Crea el envío de un pedido como borrador en Packlink PRO (Envíos → «Pendientes»), con la dirección
 * de recogida de «Envío y entrega», la del cliente, la caja calculada como en el carrito y el mismo
 * servicio con el que se calculó el precio. Allí Aina lo revisa, paga y descarga la etiqueta.
 * Devuelve la referencia del envío (p. ej. «ES2026PRO0000123456»).
 */
export async function createPacklinkDraft(o: OrderView): Promise<string> {
  const key = process.env.PACKLINK_API_KEY;
  if (!key) throw new Error("Falta PACKLINK_API_KEY.");
  const { sender } = await getShippingSettings();
  if (!sender) throw new Error("Falta la dirección de recogida (Studio → Envío y entrega → «Dirección de recogida»).");
  const a = o.address;
  if (!a) throw new Error("El pedido no tiene dirección de envío.");
  const parcels = await bagPackage(o.itemKeys.split(",").map((k) => ({ slug: k.split(":")[0], quantity: Number(k.split(":")[1]) || 1 })));
  if (!parcels) throw new Error("El pedido no tiene productos que existan en la web.");
  const { name, surname } = splitName(a.name || o.name);
  // El servicio: el del precio que vio el cliente; si no estuviera, el más barato de ahora.
  const serviceId =
    o.packlinkService ||
    (await getShippingQuote(a.country, a.postalCode, parcels).catch((e) => {
      console.warn("[packlink] Sin servicio para el borrador:", e);
      return null;
    }))?.serviceId ||
    "";
  const body = {
    shipment_custom_reference: o.number,
    source: "casa-lamore-web",
    from: sender,
    to: {
      name,
      surname,
      street1: [a.line1, a.line2].filter(Boolean).join(", "),
      zip_code: a.postalCode,
      city: a.city,
      state: a.state,
      country: a.country,
      phone: o.phone,
      email: o.email,
    },
    packages: parcels.map((p) => ({ weight: p.weightKg, ...p.box })),
    content: "Velas artesanales",
    contentvalue: o.subtotalCents / 100,
    ...(serviceId ? { service_id: Number(serviceId) || serviceId } : {}),
  };
  const res = await fetch(`${API}/shipments`, {
    method: "POST",
    headers: { Authorization: key, Accept: "application/json", "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  const text = await res.text();
  if (!res.ok) throw new PacklinkError(`Packlink ${res.status}: ${text.slice(0, 300)}`, res.status);
  const data = (text ? JSON.parse(text) : {}) as { reference?: string; shipment_reference?: string };
  const ref = data.reference ?? data.shipment_reference;
  if (!ref) throw new Error(`Packlink no ha devuelto la referencia del envío: ${text.slice(0, 200)}`);
  return ref;
}

/** Packlink PRO en la web (los envíos creados aquí salen en su lista de envíos). */
export const PACKLINK_PRO_URL = "https://pro.packlink.es/private/shipments/all";
