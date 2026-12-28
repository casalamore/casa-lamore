import { COUNTRIES } from "@/lib/countries";
import { getShippingSettings } from "@/lib/content";
import { bagPackage, cleanDestination, getShippingQuote, packlinkEnabled, PacklinkError } from "@/lib/shipping";

/**
 * Precio del envío del carrito para un país y código postal (Packlink PRO).
 * Respuestas: { quote }; { none: true } si Packlink no llega a ese destino; 400 si el código postal
 * no es válido; 503 si Packlink no está conectado o no responde.
 */
const LIMIT = 40;
const WINDOW = 10 * 60 * 1000;
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= LIMIT) return true;
  recent.set(ip, [...list, now]);
  if (recent.size > 5000) recent.clear();
  return false;
}

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (tooMany(ip)) return Response.json({ message: "Too many requests. Please wait a moment." }, { status: 429 });
  const body = (await request.json().catch(() => ({}))) as { country?: unknown; zip?: unknown; items?: unknown };
  const country = typeof body.country === "string" ? body.country.toUpperCase() : "";
  const dest = COUNTRIES.includes(country) && typeof body.zip === "string" ? cleanDestination(country, body.zip) : null;
  if (!dest) return Response.json({ message: "Please check the postal code." }, { status: 400 });
  const pkg = await bagPackage(body.items);
  if (!pkg) return Response.json({ message: "Your bag is empty." }, { status: 400 });
  const unavailable = () => Response.json({ message: "Shipping could not be calculated." }, { status: 503 });
  if (!packlinkEnabled()) return unavailable();
  try {
    const quote = await getShippingQuote(dest.country, dest.zip, pkg);
    if (!quote) return Response.json({ none: true });
    // Días hasta que llega: los que Aina tarda en prepararlo (Envío y entrega) más los de la mensajería.
    const { prepDays } = await getShippingSettings();
    return Response.json({ quote: { priceCents: quote.priceCents, transitDays: quote.transitDays ? quote.transitDays + prepDays : null } });
  } catch (e) {
    // Packlink rechaza el destino (4xx, salvo clave o demasiadas consultas): el código no existe.
    if (e instanceof PacklinkError && e.status >= 400 && e.status < 500 && ![401, 403, 429].includes(e.status)) {
      console.warn("[envío] Packlink no acepta el destino:", dest, e.message);
      return Response.json({ message: "Please check the postal code." }, { status: 400 });
    }
    console.error("[envío] Packlink no ha dado precio:", e);
    return unavailable();
  }
}
