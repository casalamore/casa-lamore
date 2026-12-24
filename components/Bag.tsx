"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { BagLine } from "@/components/BagLine";
import { clearBag, useBag } from "@/lib/bag-store";
import { countryName } from "@/lib/countries";
import { formatPrice } from "@/lib/format";
import { validZip } from "@/lib/postcodes";
import { SPAIN_PROVINCE_NAMES, spanishProvinceOf } from "@/lib/regions";

/** Identificador único de la solicitud (crypto.randomUUID no existe fuera de https ni localhost). */
function newKey() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

/** Título de la página: solo para lectores de pantalla (a la vista no lleva título). */
const title = "sr-only";

/** Envío en el resumen: según el código postal, el precio de Packlink o un aviso. */
type Shipping =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "quote"; priceCents: number; transitDays: number | null }
  | { kind: "badZip" }
  | { kind: "pending" };
/** Campos: 16 px en el móvil (con menos, el iPhone amplía la página al tocarlos) y 11 en escritorio. */
const RED = "var(--color-error)";
const control = "w-full bg-transparent pb-[4.5px] pt-[6px] text-[13px] leading-[16px] text-black outline-none lg:text-caption";
/** Desplegable: como un campo, sin el relleno ni la flecha del navegador (la suya, fina, a la derecha). */
const selectControl = `${control} appearance-none rounded-none bg-[url('data:image/svg+xml,%3Csvg%20xmlns=%22http://www.w3.org/2000/svg%22%20width=%2212%22%20height=%2212%22%20fill=%22none%22%20stroke=%22%23000%22%20stroke-width=%221%22%3E%3Cpath%20d=%22M2.5%204.5%206%208l3.5-3.5%22/%3E%3C/svg%3E')] bg-[length:12px_12px] bg-[position:right_center] bg-no-repeat pr-[20px]`;

/**
 * Contenido del carrito (en el navegador): productos con sus unidades, el formulario de envío y
 * «Inquiry». Al enviarla, se vacía y sale el número de la solicitud.
 */
export function Bag({ countries }: { countries: string[] }) {
  const items = useBag();
  const [sent, setSent] = useState<{ number: number | null; email: string } | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [country, setCountry] = useState("ES");
  const [postalCode, setPostalCode] = useState("");
  const [region, setRegion] = useState("");
  /** Campos mal rellenados: en rojo, sin mensajes. Dejan de estarlo al cambiarlos. */
  const [invalid, setInvalid] = useState<string[]>([]);
  const [shipping, setShipping] = useState<Shipping>({ kind: "idle" });
  const itemsKey = (items ?? []).map((i) => `${i.slug}:${i.quantity}`).join(",");
  const startedAt = useRef(0);
  const requestKey = useRef("");
  useEffect(() => {
    startedAt.current = Date.now();
    requestKey.current = newKey();
  }, []);

  // Precio del envío: se pide un momento después de escribir el código postal, y otra vez si
  // cambian el país o las unidades (cambia el peso).
  useEffect(() => {
    const zip = postalCode.trim();
    const ctrl = new AbortController();
    const timer = setTimeout(async () => {
      if (!itemsKey || zip.length < 3) return setShipping({ kind: "idle" });
      if (!validZip(country, zip)) return setShipping({ kind: "badZip" });
      setShipping({ kind: "loading" });
      try {
        const res = await fetch("/api/shipping", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            country,
            zip,
            items: itemsKey.split(",").map((x) => ({ slug: x.split(":")[0], quantity: Number(x.split(":")[1]) })),
          }),
          signal: ctrl.signal,
        });
        const data = (await res.json().catch(() => ({}))) as { quote?: { priceCents: number; transitDays: number | null } };
        if (data.quote) setShipping({ kind: "quote", ...data.quote });
        else setShipping({ kind: res.status === 400 ? "badZip" : "pending" });
      } catch {
        if (!ctrl.signal.aborted) setShipping({ kind: "pending" });
      }
    }, 500);
    return () => {
      clearTimeout(timer);
      ctrl.abort();
    };
  }, [country, postalCode, itemsKey]);

  const options = useMemo(
    () => countries.map((code) => ({ code, name: countryName(code) })).sort((a, b) => a.name.localeCompare(b.name, "en")),
    [countries],
  );

  if (sent) {
    return (
      // Enviado: el agradecimiento, centrado (data-empty: la página deja ver el pie).
      <div data-empty>
        <h1 className={title}>Carrito</h1>
        <div className="mx-auto grid max-w-[352px] justify-items-center gap-[14px] text-center font-sans text-caption">
          <p className="font-serif text-body">Thank you{sent.number ? `, inquiry No. ${sent.number}` : ""}</p>
          <p>We have sent the total and how to pay (Bizum or PayPal) to {sent.email}.</p>
          <Link href="/collection" className="cta mt-[14px]">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }
  // Hasta leer el carrito del navegador, nada (así no se ve un momento «vacía»).
  if (items === null)
    return (
      <>
        <h1 className={title}>Carrito</h1>
        <div data-loading className="min-h-[300px]" />
      </>
    );
  if (!items.length) {
    return (
      // Vacío: el aviso y «Continue shopping», centrados (data-empty: la página deja ver el pie).
      <div data-empty className="grid justify-items-center text-center">
        <h1 className={title}>Carrito</h1>
        <div className="mt-[80px] grid justify-items-center gap-[24px] lg:mt-[100px]">
          <p>Your bag is currently empty</p>
          <Link href="/collection" className="cta">
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  const subtotal = items.reduce((n, i) => n + i.priceCents * i.quantity, 0);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (sending || !items?.length) return;
    const formEl = e.currentTarget;
    const form = new FormData(formEl);
    const get = (k: string) => String(form.get(k) ?? "");
    // Campos obligatorios vacíos o con mal formato (email, código postal del país).
    const wrong = [...formEl.elements]
      .filter((el): el is HTMLInputElement => el instanceof HTMLInputElement || el instanceof HTMLSelectElement)
      .filter((el) => el.name && (!el.checkValidity() || (el.name === "postalCode" && !validZip(country, el.value.trim()))))
      .map((el) => el.name);
    if (wrong.length) {
      setInvalid(wrong);
      (formEl.elements.namedItem(wrong[0]) as HTMLElement | null)?.focus();
      return;
    }
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestKey: requestKey.current,
          startedAt: startedAt.current,
          website: get("website"),
          name: get("name"),
          email: get("email"),
          phone: get("phone"),
          addressLine1: get("addressLine1"),
          addressLine2: get("addressLine2"),
          postalCode: get("postalCode"),
          city: get("city"),
          region: get("region"),
          country: get("country"),
          message: get("message"),
          items: items.map((i) => ({ slug: i.slug, quantity: i.quantity })),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (Array.isArray(data.fields)) {
        setInvalid(data.fields);
        return;
      }
      if (!res.ok) {
        setError(data.message || "Something went wrong. Please try again.");
        return;
      }
      setSent({ number: data.number ?? null, email: get("email") });
      clearBag();
      requestKey.current = newKey();
      window.scrollTo(0, 0);
    } catch {
      setError("No connection. Please check your internet and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <h1 className={title}>Carrito</h1>
      {/* Escritorio: las dos columnas, del mismo ancho (480 px), juntas a ambos lados del centro de la pantalla. */}
      {/* Móvil: el formulario, el resumen y, al final, el aviso y «Inquiry». Escritorio: el resumen a la
          izquierda y, a la derecha, el formulario con el aviso y «Inquiry» debajo. */}
      <div className="grid lg:grid-cols-2 lg:gap-x-[80px]">
        {/* Productos (escritorio: se quedan quietos mientras se rellena el formulario). Si no caben en
            la pantalla, suben con la página hasta que se ve el total, con aire por abajo, y ahí se
            quedan quietos (--bag-h: su altura, medida aquí). */}
        <div
          ref={(el) => {
            if (!el) return;
            const measure = () => el.style.setProperty("--bag-h", `${el.offsetHeight}px`);
            measure();
            const ro = new ResizeObserver(measure);
            ro.observe(el);
            return () => ro.disconnect();
          }}
          className="order-2 mt-[110px] w-full lg:order-none lg:col-start-1 lg:row-span-2 lg:row-start-1 lg:mt-0 lg:sticky lg:top-[min(var(--page-top-wide),calc(100svh-var(--bag-h,0px)-var(--margin)*2))] lg:max-w-[480px] lg:self-start lg:justify-self-end"
        >
          <ul>
            {items.map((i) => (
              <BagLine key={i.slug} item={i} compact />
            ))}
          </ul>
          {/* Misma separación bajo la línea que encima (el hueco del último producto: 21 px, 18 en escritorio; BagLine «compact»), contando el aire de la letra. */}
          <dl className="mt-[17px] grid gap-[10px] text-body lg:mt-[14px]">
            <div className="flex justify-between gap-[15px]">
              <dt>Subtotal</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between gap-[15px]">
              <dt>Shipping</dt>
              <dd aria-live="polite" className={shipping.kind === "quote" ? "" : "self-end font-sans text-caption text-muted"}>
                {shipping.kind === "quote" && formatPrice(shipping.priceCents)}
                {(shipping.kind === "idle" || shipping.kind === "badZip") && "Enter your postal code"}
                {shipping.kind === "loading" && "Calculating…"}
                {shipping.kind === "pending" && "To be confirmed by email"}
              </dd>
            </div>
            {shipping.kind === "quote" && (
              <div className="flex justify-between gap-[15px] border-t-[0.5px] border-black pt-[10px]">
                <dt>Total</dt>
                <dd>{formatPrice(subtotal + shipping.priceCents)}</dd>
              </div>
            )}
          </dl>
          {shipping.kind === "quote" && shipping.transitDays && (
            <p className="mt-[8px] font-sans text-caption text-muted">
              Home delivery in about {shipping.transitDays} {shipping.transitDays === 1 ? "day" : "days"} after payment.
            </p>
          )}
        </div>

        {/* Datos de envío, en el orden de un checkout: contacto, país y dirección. */}
        <form
          id="bag-form"
          noValidate
          onSubmit={onSubmit}
          onChange={(e) => {
            const name = (e.target as unknown as HTMLInputElement).name;
            if (invalid.includes(name)) setInvalid(invalid.filter((n) => n !== name));
          }}
          className="order-1 w-full font-sans text-caption lg:order-none lg:col-start-2 lg:row-start-1 lg:max-w-[480px] lg:justify-self-start"
        >
          <h2 className="font-serif text-body uppercase">Contact</h2>
          <div className="mt-[10px]">
            <Field label="Email" name="email" type="email" autoComplete="email" invalid={invalid.includes("email")} />
          </div>

          <h2 className="mt-[70px] font-serif text-body uppercase lg:mt-[40px]">Shipping address</h2>
          <div className="mt-[10px]">
            <Box label="Country" invalid={invalid.includes("country")}>
              <select
                name="country"
                value={country}
                onChange={(e) => {
                  setCountry(e.target.value);
                  setRegion(e.target.value === "ES" ? (spanishProvinceOf(postalCode) ?? "") : "");
                }}
                required
                autoComplete="country"
                className={selectControl}
              >
                {options.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Box>
            <Field label="Full name" name="name" autoComplete="name" invalid={invalid.includes("name")} />
            <Field label="Address" name="addressLine1" autoComplete="address-line1" invalid={invalid.includes("addressLine1")} />
            <Field label="Apartment, floor (optional)" name="addressLine2" autoComplete="address-line2" optional />
            <div className="grid grid-cols-2 gap-x-[15px]">
              <Box label="Postal code" invalid={invalid.includes("postalCode") || shipping.kind === "badZip"}>
                <input
                  name="postalCode"
                  value={postalCode}
                  onChange={(e) => {
                    setPostalCode(e.target.value);
                    // España: la provincia sale del código postal.
                    const province = country === "ES" ? spanishProvinceOf(e.target.value) : null;
                    if (province) setRegion(province);
                  }}
                  required
                  autoComplete="postal-code"
                  inputMode={country === "ES" ? "numeric" : undefined}
                  maxLength={country === "ES" ? 5 : 10}
                  className={control}
                />
              </Box>
              <Field label="City" name="city" autoComplete="address-level2" invalid={invalid.includes("city")} />
            </div>
            {country === "ES" ? (
              <Box label="Province" invalid={invalid.includes("region")}>
                <select
                  name="region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  required
                  autoComplete="address-level1"
                  className={selectControl}
                >
                  <option value="" disabled>
                    Select
                  </option>
                  {SPAIN_PROVINCE_NAMES.map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
              </Box>
            ) : (
              <Box label="Province / region (optional)">
                <input
                  name="region"
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  autoComplete="address-level1"
                  maxLength={100}
                  className={control}
                />
              </Box>
            )}
            <Field label="Phone" name="phone" type="tel" autoComplete="tel" invalid={invalid.includes("phone")} />
            <Box label="Message (optional)">
              <textarea name="message" rows={3} maxLength={2000} className={`${control} resize-none`} />
            </Box>
            {/* Campo trampa para robots: las personas no lo ven. */}
            <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
          </div>
        </form>

        {/* El aviso y «Inquiry» (envía el formulario de arriba: form="bag-form"). */}
        <div className="order-3 mt-[40px] w-full font-sans text-caption lg:col-start-2 lg:row-start-2 lg:mt-[25px] lg:max-w-[480px] lg:justify-self-start">
          <p className="text-muted">Nothing is charged now. You will receive an email with the total and how to pay (Bizum or PayPal).</p>
          {error && (
            <p role="alert" className="mt-[15px]" style={{ color: RED }}>
              {error}
            </p>
          )}
          <div className="mt-[30px] flex lg:justify-end">
            <button type="submit" form="bag-form" disabled={sending} className="cta disabled:opacity-40">
              {sending ? "Sending…" : "Inquiry"}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}

/** Un campo con su nombre encima y la línea debajo. */
function Box({ label, invalid = false, children }: { label: string; invalid?: boolean; children: React.ReactNode }) {
  return (
    <label className="hairline-b block" style={invalid ? ({ "--hairline": RED } as React.CSSProperties) : undefined}>
      <span className="block pt-[15px] text-muted" style={invalid ? { color: RED } : undefined}>
        {label}
      </span>
      {children}
    </label>
  );
}

function Field({
  label,
  name,
  type = "text",
  autoComplete,
  optional = false,
  invalid = false,
}: {
  label: string;
  name: string;
  type?: string;
  autoComplete: string;
  optional?: boolean;
  invalid?: boolean;
}) {
  return (
    <Box label={label} invalid={invalid}>
      <input type={type} name={name} required={!optional} autoComplete={autoComplete} maxLength={200} className={control} />
    </Box>
  );
}
