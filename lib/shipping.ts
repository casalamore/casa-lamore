import { normalizeZip, validZip } from "@/lib/postcodes";
import { getProducts } from "@/lib/content";

/**
 * Envío con Packlink PRO: el precio a domicilio más barato para el destino y el paquete del carrito.
 *
 * Packlink no publica documentación oficial de esta API: se usa como la usan sus integraciones
 * (WooCommerce, PrestaShop…), igual que en Cousas. Clave en PACKLINK_API_KEY (Packlink PRO →
 * Configuración → «Packlink PRO clave de API»), que se manda tal cual en la cabecera Authorization.
 */
const API = "https://api.packlink.com/v1";

/*
 * Paquete. PROVISIONAL hasta que Aina dé los datos reales (luego irán a Sanity): peso de cada vela
 * ya embalada (vaso + vela + embalaje) y la caja de una vela. Con varias, se apilan en una caja de
 * la misma base y más alta.
 */
export const SHIPPING = {
  unitWeightG: 450,
  box: { length: 12, width: 12, height: 12 }, // cm
  /** Se suma al precio de Packlink (p. ej. el coste del embalaje), en céntimos. */
  packagingExtraCents: 0,
  /** Precio en la web redondeado al euro siguiente (4,37 € → 5 €). */
  roundUp: true,
};

export const packlinkEnabled = () => Boolean(process.env.PACKLINK_API_KEY && process.env.SHIP_FROM_ZIP);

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

/** Unidades del carrito (solo productos que existen, como mucho 10 de cada uno). */
export async function bagUnits(items: unknown) {
  const slugs = new Set((await getProducts()).map((p) => p.slug));
  let units = 0;
  for (const raw of Array.isArray(items) ? items.slice(0, 30) : []) {
    const r = raw as { slug?: unknown; quantity?: unknown };
    if (typeof r?.slug !== "string" || !slugs.has(r.slug)) continue;
    units += Math.min(Math.max(Math.trunc(Number(r?.quantity)) || 0, 0), 10);
  }
  return units;
}

/** País y código postal limpios, o null si el código no tiene el formato del país. */
export function cleanDestination(country: string, zip: string) {
  const c = country.toUpperCase();
  const z = normalizeZip(zip);
  return validZip(c, z) ? { country: c, zip: z } : null;
}

/**
 * El envío a domicilio más barato de Packlink para un destino y un número de velas, ya con el
 * embalaje y el redondeo. null si Packlink no llega a ese destino.
 */
export async function getShippingQuote(country: string, zip: string, units: number): Promise<ShippingQuote | null> {
  const key = process.env.PACKLINK_API_KEY;
  const fromZip = process.env.SHIP_FROM_ZIP;
  if (!key || !fromZip) throw new Error("Faltan PACKLINK_API_KEY o SHIP_FROM_ZIP (ver .env.example).");
  const n = Math.max(1, units);
  const { length, width, height } = SHIPPING.box;
  const q = new URLSearchParams({
    "from[country]": "ES",
    "from[zip]": fromZip,
    "to[country]": country,
    "to[zip]": zip,
    "packages[0][length]": String(length),
    "packages[0][width]": String(width),
    "packages[0][height]": String(height * n),
    "packages[0][weight]": String((SHIPPING.unitWeightG * n) / 1000),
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
  const cents = Math.round((best.price!.total_price as number) * 100) + SHIPPING.packagingExtraCents;
  const hours = Number(best.transit_hours) || null;
  return {
    priceCents: SHIPPING.roundUp ? Math.ceil(cents / 100) * 100 : cents,
    carrier: best.carrier_name,
    serviceId: String(best.id),
    transitDays: hours ? Math.max(1, Math.ceil(hours / 24)) : null,
  };
}
