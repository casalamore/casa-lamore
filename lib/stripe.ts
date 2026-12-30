import Stripe from "stripe";

/** Stripe en el servidor (clave secreta STRIPE_SECRET_KEY; en pruebas, la que empieza por sk_test_). */
export function stripe() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) throw new Error("Falta STRIPE_SECRET_KEY (ver .env.example).");
  return new Stripe(key);
}

export const stripeEnabled = () => Boolean(process.env.STRIPE_SECRET_KEY);

/** Porcentaje de IVA de las velas, del envío y de los workshops (ya incluido en los precios de la web). */
export const VAT_PERCENT = 21;

let vatRateCache: { key: string; id: string } | null = null;

/**
 * Tipo impositivo «IVA 21 % incluido» de la cuenta de Stripe (lo crea la primera vez). Con él, Stripe
 * desglosa el IVA de cada línea sin cambiar lo que se cobra. Uno por cuenta y modo (pruebas / real):
 * se recuerda por clave. Como en Cousas.
 */
export async function vatRateId(): Promise<string> {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (vatRateCache?.key === key) return vatRateCache.id;
  const s = stripe();
  const rates = await s.taxRates.list({ active: true, inclusive: true, limit: 100 });
  const found = rates.data.find((r) => r.percentage === VAT_PERCENT && r.metadata?.casalamore === "iva");
  const id =
    found?.id ??
    (
      await s.taxRates.create({
        display_name: "IVA",
        description: `IVA ${VAT_PERCENT} % incluido (web Casa Lamore)`,
        percentage: VAT_PERCENT,
        inclusive: true,
        country: "ES",
        jurisdiction: "ES",
        tax_type: "vat",
        metadata: { casalamore: "iva" },
      })
    ).id;
  vatRateCache = { key, id };
  return id;
}

/** Número de pedido o de pago: aleatorio de 5 cifras (10000-99999), para no dar pistas de cuántos hay. */
export const randomNumber = () => String(10000 + Math.floor(Math.random() * 90000));

/** ¿Es un identificador de pago de Stripe Checkout (cs_…)? */
export const isSessionId = (id: unknown): id is string => typeof id === "string" && /^cs_[A-Za-z0-9_]{10,200}$/.test(id);
