"use client";

import { useEffect, useMemo, useState } from "react";
import type { BagItem } from "@/lib/bag-store";
import { COUNTRIES, countryName } from "@/lib/countries";
import { formatPrice } from "@/lib/format";
import { validZip } from "@/lib/postcodes";
import { useDict, useLang } from "@/lib/use-lang";

/**
 * Parte de abajo del carrito lateral, como en Cousas: país y código postal, el envío de Packlink (en
 * cuanto se escribe el código), el subtotal, el total y «Checkout», que lleva al pago de Stripe
 * (app/api/checkout: el servidor vuelve a comprobar precios y envío). La dirección, el correo y el
 * teléfono se ponen en Stripe. El país y el código postal se recuerdan en el navegador.
 */
type Status =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "quote"; priceCents: number; transitDays: number | null }
  | { kind: "badZip" }
  | { kind: "error" };

const STORE_KEY = "casa-lamore-shipping";
const RED = "var(--color-error)";
const control = "w-full bg-transparent pb-[4.5px] pt-[6px] text-[13px] leading-[16px] text-black outline-none lg:text-caption";
/** Desplegable: como un campo, sin la flecha del navegador (la suya, fina, a la derecha). */
const selectControl = `${control} appearance-none rounded-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%2212%22%20fill=%22none%22%20stroke=%22%23000%22%20stroke-width=%221%22%3E%3Cpath%20d=%22M2.5%204.5%206%208l3.5-3.5%22/%3E%3C/svg%3E')] bg-[length:12px_12px] bg-[position:right_center] bg-no-repeat pr-[20px]`;

const remembered = () => {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY) ?? "{}") as { country?: string; zip?: string };
    return { country: v.country && COUNTRIES.includes(v.country) ? v.country : "ES", zip: v.zip ?? "" };
  } catch {
    return { country: "ES", zip: "" };
  }
};

export function BagCheckout({ items }: { items: BagItem[] }) {
  const lang = useLang();
  const t = useDict().cart;
  const [initial] = useState(remembered);
  const [country, setCountry] = useState(initial.country);
  const [zip, setZip] = useState(initial.zip);
  const [status, setStatus] = useState<Status>({ kind: "idle" });
  const [error, setError] = useState("");
  const [paying, setPaying] = useState(false);
  const itemsKey = items.map((i) => `${i.slug}:${i.quantity}`).join(",");
  const options = useMemo(
    () => COUNTRIES.map((code) => ({ code, name: countryName(code, lang) })).sort((a, b) => a.name.localeCompare(b.name, lang)),
    [lang],
  );

  // El precio del envío, un momento después de escribir el código postal (y otra vez si cambian el
  // país o las unidades, que cambian la caja y el peso).
  useEffect(() => {
    const z = zip.trim();
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      if (z.length < 3) return setStatus({ kind: "idle" });
      if (!validZip(country, z)) return setStatus({ kind: "badZip" });
      setStatus({ kind: "loading" });
      try {
        const res = await fetch("/api/shipping", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ country, zip: z, items: itemsKey.split(",").map((x) => ({ slug: x.split(":")[0], quantity: Number(x.split(":")[1]) })) }),
          signal: ctrl.signal,
        });
        const data = (await res.json().catch(() => ({}))) as { quote?: { priceCents: number; transitDays: number | null } };
        if (data.quote) {
          setStatus({ kind: "quote", ...data.quote });
          try {
            localStorage.setItem(STORE_KEY, JSON.stringify({ country, zip: z }));
          } catch {}
        } else setStatus({ kind: res.status === 400 ? "badZip" : "error" });
      } catch {
        if (!ctrl.signal.aborted) setStatus({ kind: "error" });
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [country, zip, itemsKey]);

  const subtotal = items.reduce((n, i) => n + i.priceCents * i.quantity, 0);

  async function checkout() {
    if (paying) return;
    if (status.kind !== "quote") {
      if (!validZip(country, zip.trim())) setStatus({ kind: "badZip" });
      return;
    }
    setPaying(true);
    setError("");
    let leaving = false;
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lang, country, zip: zip.trim(), items: items.map((i) => ({ slug: i.slug, quantity: i.quantity })) }),
      });
      const data = (await res.json().catch(() => ({}))) as { url?: string; message?: string };
      if (res.ok && data.url) {
        leaving = true;
        window.location.assign(data.url);
        return;
      }
      setError(data.message || t.error);
    } catch {
      setError(t.offline);
    } finally {
      if (!leaving) setPaying(false);
    }
  }

  return (
    <div className="font-sans text-caption">
      {/* País y código postal, cada uno en una mitad. Debajo, solo el envío y el total (sin subtotal).
          Con aire entre los bloques. */}
      <div className="grid grid-cols-2 gap-x-[15px]">
        <Box label={t.country}>
          <select value={country} onChange={(e) => setCountry(e.target.value)} autoComplete="country" className={selectControl}>
            {options.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </Box>
        <Box label={t.zip} invalid={status.kind === "badZip"}>
          <input
            value={zip}
            onChange={(e) => setZip(e.target.value)}
            autoComplete="postal-code"
            inputMode={country === "ES" ? "numeric" : undefined}
            maxLength={country === "ES" ? 5 : 10}
            className={control}
          />
        </Box>
      </div>

      <dl className="mt-[28px] grid gap-[12px] font-serif text-body">
        <div className="flex justify-between gap-[15px]">
          <dt>{t.shipping}</dt>
          <dd aria-live="polite" className={status.kind === "quote" ? "" : "self-end font-sans text-caption text-muted"}>
            {status.kind === "quote" && formatPrice(status.priceCents)}
            {status.kind === "idle" && t.enterZip}
            {status.kind === "loading" && t.calculating}
            {status.kind === "badZip" && <span style={{ color: RED }}>{t.checkZip}</span>}
            {status.kind === "error" && t.noQuote}
          </dd>
        </div>
        {/* El total siempre, para que nada salte al escribir el código postal: sin envío, una raya. */}
        <div className="flex justify-between gap-[15px]">
          <dt>{t.total}</dt>
          <dd className={status.kind === "quote" ? "" : "text-muted"}>{status.kind === "quote" ? formatPrice(subtotal + status.priceCents) : "—"}</dd>
        </div>
      </dl>
      {/* El plazo de entrega, con su línea siempre reservada (tampoco salta). */}
      <p className="mt-[12px] min-h-[14px] text-muted">
        {status.kind === "quote" && status.transitDays ? t.delivery(status.transitDays) : null}
      </p>
      {error && (
        <p role="alert" className="mt-[10px]" style={{ color: RED }}>
          {error}
        </p>
      )}
      <button type="button" onClick={checkout} disabled={paying || status.kind === "loading"} className="cta mt-[40px] block w-full text-center font-serif text-body disabled:opacity-40">
        {paying ? t.wait : t.checkout}
      </button>
    </div>
  );
}

/** Un campo con su nombre encima y la línea debajo. */
function Box({ label, invalid = false, children }: { label: string; invalid?: boolean; children: React.ReactNode }) {
  return (
    <label className="hairline-b block" style={invalid ? ({ "--hairline": RED } as React.CSSProperties) : undefined}>
      <span className="block text-muted" style={invalid ? { color: RED } : undefined}>
        {label}
      </span>
      {children}
    </label>
  );
}
