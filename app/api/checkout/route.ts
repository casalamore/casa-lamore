import { cookies } from "next/headers";
import type Stripe from "stripe";
import { COUNTRIES } from "@/lib/countries";
import { findSellable } from "@/lib/content";
import { cropThumb } from "@/lib/sanity/image";
import { siteUrl } from "@/lib/seo";
import { bagPackage, cleanDestination, getShippingQuote, packlinkEnabled } from "@/lib/shipping";
import { cancelCheckout } from "@/lib/checkout";
import { isSessionId, randomNumber, stripe, vatRateId } from "@/lib/stripe";

/**
 * «Checkout» del carrito, como en Cousas: comprueba en Sanity los productos y sus precios de ahora,
 * vuelve a pedir el envío a Packlink (no se fía del navegador) y crea el pago en Stripe Checkout.
 * Devuelve la dirección del pago; el carrito lleva allí al cliente.
 *
 * Al pagar, Stripe avisa a /api/stripe/webhook (correos y envío en Packlink) y manda al cliente a
 * /thank-you. Si vuelve sin pagar, /api/checkout/cancel cierra el pago.
 */
const STRIPE_MINUTES = 31; // lo que dura el pago en Stripe (pide al menos 30 min)
const PENDING_COOKIE = "casa_lamore_pago";
const MAX_LINES = 30;
const MAX_QTY = 10;

// Como mucho 8 pagos por IP cada 10 minutos (cada uno es una llamada a Stripe y a Packlink).
const WINDOW = 10 * 60 * 1000;
const recent = new Map<string, number[]>();
function tooMany(ip: string) {
  const now = Date.now();
  const list = (recent.get(ip) ?? []).filter((t) => now - t < WINDOW);
  if (list.length >= 8) return true;
  recent.set(ip, [...list, now]);
  if (recent.size > 5000) recent.clear();
  return false;
}
const fail = (message: string, status = 400) => Response.json({ message }, { status });

export async function POST(request: Request) {
  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "local";
  if (tooMany(ip)) return fail("Too many attempts. Please wait a few minutes and try again.", 429);
  const body = (await request.json().catch(() => ({}))) as { items?: unknown; country?: unknown; zip?: unknown };

  // Lo que pide el navegador, sin fiarse: productos que existen, de 1 a 10 unidades, sumados si se repiten.
  const merged = new Map<string, number>();
  for (const raw of Array.isArray(body.items) ? body.items.slice(0, 60) : []) {
    const r = raw as { slug?: unknown; quantity?: unknown };
    if (typeof r?.slug !== "string" || !/^[a-z0-9-]{1,120}$/.test(r.slug)) continue;
    merged.set(r.slug, Math.min(MAX_QTY, (merged.get(r.slug) ?? 0) + Math.max(1, Math.floor(Number(r.quantity) || 1))));
  }
  if (!merged.size) return fail("Your bag is empty.");
  if (merged.size > MAX_LINES) return fail(`At most ${MAX_LINES} different products per order.`);
  const lines: { slug: string; quantity: number; product: NonNullable<Awaited<ReturnType<typeof findSellable>>> }[] = [];
  for (const [slug, quantity] of merged) {
    const product = await findSellable(slug);
    if (!product) return fail("One of the products is no longer available. Please remove it from your bag.", 409);
    lines.push({ slug, quantity, product });
  }

  // Envío: el de Packlink al país y código postal del carrito; el pago solo admite direcciones de ese país.
  const country = typeof body.country === "string" ? body.country.toUpperCase() : "";
  const dest = COUNTRIES.includes(country) && typeof body.zip === "string" ? cleanDestination(country, body.zip) : null;
  if (!dest) return fail("Please check the country and postal code.");
  if (!packlinkEnabled()) return fail("Shipping could not be calculated. Please try again in a few minutes.", 503);
  const parcels = await bagPackage(lines.map((l) => ({ slug: l.slug, quantity: l.quantity })));
  if (!parcels) return fail("Your bag is empty.");
  const quote = await getShippingQuote(dest.country, dest.zip, parcels).catch((e) => {
    console.error("[envío] Packlink no ha dado precio:", e);
    return undefined;
  });
  if (quote === null) return fail("We can't ship to that address yet. Please write to us.", 409);
  if (!quote) return fail("Shipping could not be calculated. Please try again in a few minutes.", 502);

  // Si este navegador tenía un pago a medias (volvió sin pagar…), se cierra: no quedan dos abiertos.
  const jar = await cookies();
  const previous = jar.get(PENDING_COOKIE)?.value;
  if (isSessionId(previous)) await cancelCheckout(previous).catch(() => null);

  const number = randomNumber();
  const site = siteUrl();
  let session: Stripe.Checkout.Session;
  try {
    const vat = [await vatRateId()];
    session = await stripe().checkout.sessions.create({
      mode: "payment",
      locale: "en",
      currency: "eur",
      line_items: [
        ...lines.map((l) => {
          const image = cropThumb(l.product.image, 600, 800);
          return {
            quantity: l.quantity,
            // IVA incluido en el precio: Stripe lo desglosa; lo cobrado no cambia.
            tax_rates: vat,
            price_data: {
              currency: "eur",
              unit_amount: l.product.priceCents,
              product_data: { name: l.product.name, images: image ? [image] : undefined, metadata: { slug: l.slug, name: l.product.name } },
            },
          };
        }),
        // El envío, como una línea más (así lleva su IVA).
        {
          quantity: 1,
          tax_rates: vat,
          price_data: {
            currency: "eur",
            unit_amount: quote.priceCents,
            product_data: { name: `Shipping · ${quote.carrier}`, metadata: { kind: "shipping" } },
          },
        },
      ],
      shipping_address_collection: {
        allowed_countries: [dest.country as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry],
      },
      phone_number_collection: { enabled: true },
      allow_promotion_codes: true,
      expires_at: Math.floor(Date.now() / 1000) + STRIPE_MINUTES * 60,
      client_reference_id: number,
      metadata: {
        kind: "order",
        order_number: number,
        items: lines.map((l) => `${l.slug}:${l.quantity}`).join(","),
        packlink_service: quote.serviceId,
        ship_zip: dest.zip,
        ship_amount: String(quote.priceCents),
        // Resumen para la lista del panel.
        summary: lines
          .map((l) => `${l.product.name}${l.quantity > 1 ? ` × ${l.quantity}` : ""}`)
          .join(", ")
          .slice(0, 480),
      },
      payment_intent_data: { description: `Casa Lamore · Order ${number}`, metadata: { order_number: number } },
      success_url: `${site}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/api/checkout/cancel?session_id={CHECKOUT_SESSION_ID}`,
    });
  } catch (e) {
    console.error("[pago] Stripe no ha creado el pago:", e);
    return fail("The payment could not be started. Please try again in a few minutes.", 502);
  }

  jar.set(PENDING_COOKIE, session.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: (STRIPE_MINUTES + 5) * 60,
  });
  return Response.json({ url: session.url });
}
