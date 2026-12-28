import { COUNTRIES } from "@/lib/countries";
import { sendCustomerInquiry, sendShopInquiry } from "@/lib/emails/inquiry";
import { createInquiry, updateInquiry, type InquiryItem, type NewInquiry } from "@/lib/inquiries";
import { findSellable } from "@/lib/content";
import { spanishProvinceOf } from "@/lib/regions";
import { bagPackage, cleanDestination, getShippingQuote, packlinkEnabled } from "@/lib/shipping";

/**
 * «Inquiry» del carrito: comprueba los datos, vuelve a leer los precios (no se fía de los del
 * navegador), calcula otra vez el envío con Packlink, guarda la solicitud en Neon y envía los correos a la tienda y al cliente. Si Neon
 * falla, los correos salen igualmente (el de la tienda lo avisa), así no se pierde ninguna.
 *
 * Contra robots, sin captchas: campo trampa oculto («website»), tiempo mínimo desde que se abrió el
 * carrito (3 s) y como mucho 5 solicitudes por hora y dirección IP. A los robots se les responde «ok».
 */
const RATE_LIMIT = 5;
const RATE_WINDOW = 60 * 60 * 1000;
const recent = new Map<string, number[]>();

function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < RATE_WINDOW);
  if (list.length >= RATE_LIMIT) return true;
  recent.set(ip, [...list, now]);
  if (recent.size > 5000) recent.clear();
  return false;
}

const fail = (status: number, message: string) => Response.json({ message }, { status });
/** Campos mal rellenados: el carrito los marca en rojo, sin mensajes. */
const badFields = (fields: string[]) => Response.json({ fields }, { status: 400 });
const text = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return fail(400, "The form could not be read.");
  }

  // Robots: campo trampa rellenado o enviado demasiado rápido.
  const startedAt = Number(body.startedAt);
  if (text(body.website, 200) || !startedAt || Date.now() - startedAt < 3000) return Response.json({ ok: true, number: null });

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (tooMany(ip)) return fail(429, "You have sent several inquiries in a row. Please try again later.");

  const data: NewInquiry = {
    requestKey: text(body.requestKey, 36),
    name: text(body.name, 120),
    email: text(body.email, 200),
    phone: text(body.phone, 40),
    addressLine1: text(body.addressLine1, 200),
    addressLine2: text(body.addressLine2, 200),
    postalCode: text(body.postalCode, 20),
    city: text(body.city, 100),
    region: text(body.region, 100),
    country: text(body.country, 2).toUpperCase(),
    message: text(body.message, 2000),
    items: [],
    shippingCents: null,
    packlinkService: "",
  };
  if (!UUID.test(data.requestKey)) return fail(400, "Please reload the page and try again.");
  const dest = COUNTRIES.includes(data.country) ? cleanDestination(data.country, data.postalCode) : null;
  const wrong = [
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email) && "email",
    !COUNTRIES.includes(data.country) && "country",
    !data.name && "name",
    !data.addressLine1 && "addressLine1",
    !dest && "postalCode",
    !data.city && "city",
    !data.phone && "phone",
  ].filter((f): f is string => Boolean(f));
  if (wrong.length || !dest) return badFields(wrong);
  data.postalCode = dest.zip;
  // España: la provincia que corresponde al código postal (aunque venga otra).
  if (data.country === "ES") data.region = spanishProvinceOf(data.postalCode) ?? data.region;
  if ((data.message.match(/https?:\/\/|www\./gi) ?? []).length > 2) return Response.json({ ok: true, number: null });

  // Productos: los que existen, con su precio actual; si uno viene repetido, se suman.
  const lines = new Map<string, InquiryItem>();
  for (const raw of Array.isArray(body.items) ? body.items.slice(0, 30) : []) {
    const product = typeof raw?.slug === "string" ? await findSellable(raw.slug) : null;
    const quantity = Math.min(Math.max(Math.trunc(Number(raw?.quantity)) || 0, 0), 10);
    if (!product || !quantity) continue;
    const prev = lines.get(product.slug);
    lines.set(product.slug, {
      productId: product.slug,
      name: product.name,
      unitPriceCents: product.priceCents,
      quantity: Math.min((prev?.quantity ?? 0) + quantity, 10),
    });
  }
  data.items = [...lines.values()];
  if (!data.items.length) return fail(400, "Your bag is empty.");
  const subtotalCents = data.items.reduce((n, i) => n + i.unitPriceCents * i.quantity, 0);

  // Envío: el mismo cálculo que en el carrito. Si Packlink falla, la solicitud sigue y el envío se confirma por correo.
  if (packlinkEnabled()) {
    try {
      const pkg = await bagPackage(data.items.map((i) => ({ slug: i.productId, quantity: i.quantity })));
      const quote = pkg ? await getShippingQuote(data.country, data.postalCode, pkg) : null;
      data.shippingCents = quote?.priceCents ?? null;
      data.packlinkService = quote?.serviceId ?? "";
    } catch (e) {
      console.error("[inquiry] Packlink no ha dado precio:", e);
    }
  }

  // Guardar en Neon (un reintento: la base de datos puede estar despertando).
  let number: number | null = null;
  let id: string | null = null;
  let isNew = true;
  let saved = false;
  for (let attempt = 0; attempt < 2 && !saved; attempt++) {
    try {
      const result = await createInquiry(data);
      number = result.inquiry.number;
      id = result.inquiry.id;
      isNew = result.isNew;
      saved = true;
    } catch (e) {
      console.error("[inquiry] No se ha podido guardar (intento %d):", attempt + 1, e);
      if (attempt === 0) await new Promise((r) => setTimeout(r, 1000));
    }
  }

  // Ya se había guardado (doble clic o reintento del navegador): no se repiten los correos.
  if (!isNew) return Response.json({ ok: true, number });

  const sent = { ...data, number, subtotalCents };
  const [shopOk, customer] = await Promise.all([sendShopInquiry(sent, saved), sendCustomerInquiry(sent)]);
  // Con los datos de pago ya enviados, pasa a «Esperando pago».
  if (id && customer.ok && customer.withPayment) {
    await updateInquiry(id, { status: "awaiting_payment" }, "payment_request").catch((e) => console.error("[inquiry] No se ha podido cambiar el estado:", e));
  }
  if (!saved && !shopOk) return fail(502, "Your inquiry could not be sent. Please try again in a few minutes.");
  return Response.json({ ok: true, number });
}
