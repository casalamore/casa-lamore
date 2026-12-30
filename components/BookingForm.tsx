"use client";

import { useEffect, useRef, useState } from "react";
import type { BookingPayment, BookingQuestion } from "@/lib/content";
import { newKey } from "@/lib/request-key";

/**
 * «Book a place» de un workshop: nombre, email y teléfono (siempre), las preguntas que Aina ha puesto
 * en el Studio y la forma de pago (si el workshop tiene alguna marcada). Lo envía a /api/booking, que lo comprueba
 * otra vez, lo guarda y manda los correos. Con el mismo estilo que el formulario del carrito.
 */
const RED = "var(--color-error)";
const control = "w-full bg-transparent pb-[4.5px] pt-[6px] text-[13px] leading-[16px] text-black outline-none lg:text-caption";
const OTHER = "__other";
const PAYMENT_LABEL: Record<BookingPayment, string> = { card: "Card (pay now)", cash: "Cash, on the day", bizum: "Bizum", paypal: "PayPal" };

export function BookingForm({
  workshop,
  questions,
  payments,
  priceCents,
}: {
  workshop: string;
  questions: BookingQuestion[];
  payments: BookingPayment[];
  priceCents: number;
}) {
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [payment, setPayment] = useState<BookingPayment | "">("");
  const [invalid, setInvalid] = useState<string[]>([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<{ number: number | null; email: string; height: number } | null>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const startedAt = useRef(0);
  const requestKey = useRef("");
  useEffect(() => {
    startedAt.current = Date.now();
    requestKey.current = newKey();
  }, []);

  const set = (key: string, value: string | string[]) => {
    setAnswers((a) => ({ ...a, [key]: value }));
    setInvalid((v) => v.filter((k) => k !== key));
  };
  const bad = (key: string) => invalid.includes(key);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = (k: string) => String(form.get(k) ?? "").trim();
    const payload = {
      workshop,
      requestKey: requestKey.current,
      startedAt: startedAt.current,
      website: value("website"),
      name: value("name"),
      email: value("email"),
      phone: value("phone"),
      payment,
      answers: Object.fromEntries([
        ...Object.entries(answers),
        ...questions.filter((q) => q.other).map((q) => [`${q.key}:other`, value(`${q.key}:other`)]),
      ]),
    };
    // Lo obligatorio, antes de enviar (el servidor lo vuelve a comprobar).
    const missing = [
      !payload.name && "name",
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.email) && "email",
      !payload.phone && "phone",
      payments.length > 0 && !payment && "payment",
      ...questions.filter((q) => q.required && !answered(q, answers[q.key], value(`${q.key}:other`))).map((q) => q.key),
    ].filter((k): k is string => Boolean(k));
    if (missing.length) {
      // Sin aviso: solo los campos en rojo, como en el carrito.
      setInvalid(missing);
      setError("");
      return;
    }
    setSending(true);
    setError("");
    let leaving = false;
    try {
      const res = await fetch("/api/booking", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json().catch(() => ({}));
      // Con tarjeta: al pago de Stripe (al volver, «Thank you» o, sin pagar, otra vez aquí).
      if (res.ok && data.url) {
        leaving = true;
        window.location.assign(data.url);
        return;
      }
      if (res.ok) {
        // El «gracias» ocupa lo mismo que el formulario, para que no se mueva lo de arriba.
        setSent({ number: data.number ?? null, email: payload.email, height: formRef.current?.offsetHeight ?? 0 });
        return;
      }
      if (Array.isArray(data.fields)) {
        setInvalid(data.fields);
      } else setError(data.message || "Your booking could not be sent. Please try again.");
    } catch {
      setError("Your booking could not be sent. Please check your connection and try again.");
    } finally {
      if (!leaving) setSending(false);
    }
  }

  if (sent) {
    return (
      <div style={{ minHeight: sent.height }} className="grid content-start justify-items-center gap-[14px] text-center font-sans text-caption">
        <p className="font-serif text-body">Thank you{sent.number ? `, booking No. ${sent.number}` : ""}</p>
        <p>We have sent the details to {sent.email}.</p>
      </div>
    );
  }

  return (
    <form ref={formRef} noValidate onSubmit={onSubmit} className="w-full text-left font-sans text-caption">
      <Field label="Full name" name="name" autoComplete="name" invalid={bad("name")} />
      <Field label="Email" name="email" type="email" autoComplete="email" invalid={bad("email")} />
      <Field label="Phone" name="phone" type="tel" autoComplete="tel" invalid={bad("phone")} />

      {questions.map((q) => {
        const label = `${q.label}${q.required ? "" : " (optional)"}`;
        if (q.kind === "short" || q.kind === "long") {
          return (
            <Box key={q.key} label={label} invalid={bad(q.key)}>
              {q.kind === "long" ? (
                <textarea rows={3} maxLength={2000} value={(answers[q.key] as string) ?? ""} onChange={(e) => set(q.key, e.target.value)} className={`${control} resize-none`} />
              ) : (
                <input maxLength={300} value={(answers[q.key] as string) ?? ""} onChange={(e) => set(q.key, e.target.value)} className={control} />
              )}
            </Box>
          );
        }
        const multi = q.kind === "multi";
        const current = answers[q.key];
        const picked = Array.isArray(current) ? current : current ? [current] : [];
        const toggle = (opt: string) => set(q.key, multi ? (picked.includes(opt) ? picked.filter((o) => o !== opt) : [...picked, opt]) : opt);
        return (
          <Choices key={q.key} label={label} invalid={bad(q.key)}>
            {[...q.options, ...(q.other ? [OTHER] : [])].map((opt) => (
              <Choice key={opt} type={multi ? "checkbox" : "radio"} name={q.key} checked={picked.includes(opt)} onChange={() => toggle(opt)} label={opt === OTHER ? "Other" : opt} />
            ))}
            {q.other && picked.includes(OTHER) && (
              <input name={`${q.key}:other`} maxLength={300} aria-label={`${q.label}: other`} placeholder="Please specify" className={`${control} border-b-[0.5px] border-black placeholder:text-muted`} />
            )}
          </Choices>
        );
      })}

      {/* Solo si el workshop tiene formas de pago marcadas en el Studio. */}
      {payments.length > 0 && (
        <Choices label="Payment method" invalid={bad("payment")}>
          {payments.map((p) => (
            <Choice
              key={p}
              type="radio"
              name="payment"
              checked={payment === p}
              onChange={() => {
                setPayment(p);
                setInvalid((v) => v.filter((k) => k !== "payment"));
              }}
              label={PAYMENT_LABEL[p]}
            />
          ))}
        </Choices>
      )}

      {/* Campo trampa para robots: las personas no lo ven. */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />

      {error && (
        <p role="alert" className="mt-[15px]" style={{ color: RED }}>
          {error}
        </p>
      )}
      <div className="mt-[30px] text-center">
        <button type="submit" disabled={sending} className="cta disabled:opacity-40">
          {sending ? "Sending…" : "Book a place"}
        </button>
      </div>
    </form>
  );
}

function answered(q: BookingQuestion, value: string | string[] | undefined, other: string) {
  if (q.kind === "short" || q.kind === "long") return typeof value === "string" && value.trim() !== "";
  const picked = (Array.isArray(value) ? value : value ? [value] : []).filter((v) => v !== OTHER || other);
  return picked.length > 0;
}

/** Un campo con su nombre encima y la línea debajo (como en el carrito). */
function Box({ label, invalid, children }: { label: string; invalid: boolean; children: React.ReactNode }) {
  return (
    <label className="hairline-b block" style={invalid ? ({ "--hairline": RED } as React.CSSProperties) : undefined}>
      <span className="block pt-[15px] text-muted" style={invalid ? { color: RED } : undefined}>
        {label}
      </span>
      {children}
    </label>
  );
}

function Field({ label, name, type = "text", autoComplete, invalid }: { label: string; name: string; type?: string; autoComplete: string; invalid: boolean }) {
  return (
    <Box label={label} invalid={invalid}>
      <input type={type} name={name} required autoComplete={autoComplete} maxLength={200} className={control} />
    </Box>
  );
}

/** Pregunta de opciones: el enunciado y debajo las opciones, una por línea. */
function Choices({ label, invalid, children }: { label: string; invalid: boolean; children: React.ReactNode }) {
  return (
    <fieldset className="hairline-b pb-[12px]" style={invalid ? ({ "--hairline": RED } as React.CSSProperties) : undefined}>
      <legend className="float-left w-full pt-[15px] text-muted" style={invalid ? { color: RED } : undefined}>
        {label}
      </legend>
      <div className="clear-both grid gap-[8px] pt-[10px]">{children}</div>
    </fieldset>
  );
}

function Choice({ type, name, checked, onChange, label }: { type: "radio" | "checkbox"; name: string; checked: boolean; onChange: () => void; label: string }) {
  return (
    <label className="flex items-center gap-[10px] text-[13px] leading-[16px] lg:text-caption">
      <input type={type} name={name} checked={checked} onChange={onChange} className="size-[12px] shrink-0 accent-black" />
      {label}
    </label>
  );
}
