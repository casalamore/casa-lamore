import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Flash } from "@/components/admin/Flash";
import { STATUS_LABEL, StatusBadge } from "@/components/admin/StatusBadge";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";
import { changeStatus, markPaid, markShipped, saveNotes, sendPaymentRequest } from "@/lib/admin/actions";
import { readFlash } from "@/lib/admin/flash";
import { date } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/session";
import { countryName } from "@/lib/countries";
import { bizumNumber } from "@/lib/emails/status";
import { CopyButton } from "@/components/admin/CopyButton";
import { Picture } from "@/components/Picture";
import { getProducts } from "@/lib/content";
import { formatPrice } from "@/lib/format";
import { getInquiryByNumber, STATUSES, type CustomerEmail, type Inquiry, type PaymentMethod } from "@/lib/inquiries";

export const metadata: Metadata = { title: "Solicitud" };

const METHOD_LABEL: Record<PaymentMethod, string> = { bizum: "Bizum", paypal: "PayPal" };
const euros = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));

function Card({ title, children, aside }: { title: string; children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className={ui.card}>
      <div className={ui.cardHead}>
        <h2 className={ui.cardTitle}>{title}</h2>
        {aside}
      </div>
      <div className={ui.cardBody}>{children}</div>
    </section>
  );
}

/** Mensaje opcional para el cliente, que va arriba del correo. */
function Message() {
  return (
    <label className="grid gap-1.5">
      <span className={ui.label}>Mensaje para el cliente (opcional)</span>
      <textarea name="message" rows={2} maxLength={2000} className={`${ui.input} resize-y`} />
    </label>
  );
}

function Notify({ label = "Enviar correo al cliente" }: { label?: string }) {
  return (
    <label className="flex items-center gap-2 text-[13px]">
      <input type="checkbox" name="notify" defaultChecked className="accent-[#111111]" />
      {label}
    </label>
  );
}

/** Si ya se mandó ese correo, lo dice (el botón pasa a «Reenviar…»). */
const sentTag = (i: Inquiry, kind: CustomerEmail) =>
  i.notified.includes(kind) ? <span className="text-[12px] font-medium text-[#05690d]">Correo enviado ✓</span> : null;

/** Los tres pasos: pedir el pago, pago recibido y enviada. Cada uno manda su correo al cliente. */
function Steps({ i }: { i: Inquiry }) {
  const bizum = bizumNumber();
  return (
    <>
      <Card title="1 · Datos de pago" aside={sentTag(i, "payment_request")}>
        <form action={sendPaymentRequest.bind(null, i.id)} className="grid gap-4">
          <p className={ui.muted}>
            {i.notified.includes("payment_request")
              ? "Ya le llegaron con la confirmación de la solicitud. Si cambias el envío, reenvíaselos."
              : "No se pudo calcular el envío al hacer la solicitud: pon el precio y envíale los datos de pago."}
          </p>
          {!bizum && <p className="text-[13px] text-[#b45309]">Falta PAYMENT_BIZUM en las variables: Bizum no saldrá en el correo.</p>}
          <label className="grid max-w-[200px] gap-1.5">
            <span className={ui.label}>Envío (€)</span>
            <input name="shipping" required inputMode="decimal" defaultValue={euros(i.shippingCents)} placeholder="6,50" className={ui.input} />
          </label>
          <Message />
          <div>
            <SubmitButton
              confirm={{
                title: "¿Enviar los datos de pago?",
                message: (
                  <>
                    A {i.email} le llegará el total con el envío y cómo pagar (Bizum o PayPal).
                  </>
                ),
                label: "Enviar correo",
              }}
            >
              {i.notified.includes("payment_request") ? "Reenviar datos de pago" : "Enviar datos de pago"}
            </SubmitButton>
          </div>
        </form>
      </Card>

      {i.status === "awaiting_payment" && (
        <Card title="Solicitud de PayPal">
          <div className="grid gap-4">
            <p className={ui.muted}>
              Si te pide pagar por PayPal: en PayPal (web o app) → «Solicitar dinero», pon su correo, el importe y el concepto. Le
              llegará a su correo para pagar con su PayPal o con tarjeta.
            </p>
            <dl className="grid gap-2">
              {[
                ["Correo", i.email],
                ["Importe", (i.totalCents / 100).toFixed(2).replace(".", ",")],
                ["Concepto", `Casa Lamore · No. ${i.number}`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-md bg-[#f7f7f7] px-3 py-2">
                  <dt className={`${ui.muted} w-[80px] shrink-0`}>{label}</dt>
                  <dd className="min-w-0 flex-1 truncate font-medium">{value}</dd>
                  <CopyButton value={value} />
                </div>
              ))}
            </dl>
            <div>
              <a href="https://www.paypal.com/myaccount/transfer/homepage/request" target="_blank" rel="noopener noreferrer" className={ui.btnSecondary}>
                Abrir PayPal ↗
              </a>
            </div>
          </div>
        </Card>
      )}

      <Card title="2 · Pago recibido" aside={sentTag(i, "paid")}>
        <form action={markPaid.bind(null, i.id)} className="grid gap-4">
          {i.paidAt && (
            <p className={ui.muted}>
              Pagada el {date(i.paidAt)}
              {i.paymentMethod && ` por ${METHOD_LABEL[i.paymentMethod]}`}.
            </p>
          )}
          <label className="grid max-w-[200px] gap-1.5">
            <span className={ui.label}>Cómo ha pagado</span>
            <select name="method" required defaultValue={i.paymentMethod ?? ""} className={ui.select}>
              <option value="" disabled>
                Elige
              </option>
              {Object.entries(METHOD_LABEL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <Message />
          <Notify label="Enviar «Payment received» al cliente" />
          <div>
            <SubmitButton>{i.paidAt ? "Guardar" : "Marcar como pagada"}</SubmitButton>
          </div>
        </form>
      </Card>

      <Card title="3 · Enviada" aside={sentTag(i, "shipped")}>
        <form action={markShipped.bind(null, i.id)} className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5">
              <span className={ui.label}>Transportista</span>
              <input name="tracking_carrier" defaultValue={i.trackingCarrier} placeholder="Correos Express, GLS…" className={ui.input} />
            </label>
            <label className="grid gap-1.5">
              <span className={ui.label}>Número de seguimiento</span>
              <input name="tracking_number" defaultValue={i.trackingNumber} className={ui.input} />
            </label>
          </div>
          <label className="grid gap-1.5">
            <span className={ui.label}>Enlace de seguimiento (opcional)</span>
            <input name="tracking_url" type="text" inputMode="url" autoComplete="off" defaultValue={i.trackingUrl} placeholder="Pega el enlace de la mensajería" className={ui.input} />
          </label>
          <Message />
          <Notify label="Enviar «Your order is on its way» al cliente" />
          <div>
            <SubmitButton>{i.shippedAt ? "Guardar seguimiento" : "Marcar como enviada"}</SubmitButton>
          </div>
        </form>
      </Card>
    </>
  );
}

async function Detail({ params }: PageProps<"/admin/[number]">) {
  await requireAdmin();
  const { number } = await params;
  const [i, products] = await Promise.all([getInquiryByNumber(Number(number)), getProducts().catch(() => [])]);
  const photoOf = new Map(products.map((p) => [p.slug, p.image]));
  if (!i) notFound();
  const flash = await readFlash();
  const address = [i.addressLine1, i.addressLine2, `${i.postalCode} ${i.city}`, i.region, countryName(i.country, "es")].filter(Boolean);

  return (
    <>
      <Link href="/admin" className={`${ui.link} text-[13px]`}>
        ← Solicitudes
      </Link>
      <div className="mb-6 mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] font-semibold tabular-nums">Solicitud nº {i.number}</h1>
        <StatusBadge status={i.status} />
        <span className={ui.muted}>{date(i.createdAt)}</span>
      </div>
      <Flash flash={flash} />

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-6">
          <Card title="Productos">
            {/* Con la foto del producto (la primera del Studio; si ya no existe, hueco gris). */}
            <ul className="grid gap-3">
              {i.items.map((it) => (
                <li key={it.productId} className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-3">
                    <Picture photo={photoOf.get(it.productId)} alt="" className="aspect-[3/4] w-[44px] shrink-0 rounded-[4px]" />
                    <span>
                      {it.name} <span className={ui.muted}>× {it.quantity}</span>
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPrice(it.unitPriceCents * it.quantity)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid gap-1 border-t border-[#efefef] pt-4">
              <div className="flex justify-between">
                <dt className={ui.muted}>Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(i.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className={ui.muted}>Envío</dt>
                <dd className="tabular-nums">{i.shippingCents == null ? "Por calcular" : formatPrice(i.shippingCents)}</dd>
              </div>
              <div className="flex justify-between font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(i.totalCents)}</dd>
              </div>
            </dl>
          </Card>
          <Steps i={i} />
        </div>

        <div className="grid gap-6">
          <Card title="Cliente">
            <div className="grid gap-4">
              <p>
                {i.name}
                <br />
                <a href={`mailto:${i.email}?subject=${encodeURIComponent(`Casa Lamore · No. ${i.number}`)}`} className={ui.link}>
                  {i.email}
                </a>
                {i.phone && (
                  <>
                    <br />
                    <a href={`tel:${i.phone.replace(/\s/g, "")}`} className={ui.link}>
                      {i.phone}
                    </a>
                  </>
                )}
              </p>
              <div>
                <p className={`${ui.label} mb-1`}>Dirección de envío</p>
                <p>
                  {address.map((l) => (
                    <span key={l} className="block">
                      {l}
                    </span>
                  ))}
                </p>
              </div>
              {i.message && (
                <div>
                  <p className={`${ui.label} mb-1`}>Mensaje</p>
                  <p className="whitespace-pre-line">{i.message}</p>
                </div>
              )}
            </div>
          </Card>

          <Card title="Notas privadas">
            <form action={saveNotes.bind(null, i.id)} className="grid gap-3">
              <textarea name="notes" rows={4} maxLength={5000} defaultValue={i.notes} className={`${ui.input} resize-y`} />
              <div>
                <SubmitButton className={ui.btnSecondary}>Guardar notas</SubmitButton>
              </div>
            </form>
          </Card>

          <Card title="Estado">
            <form action={changeStatus.bind(null, i.id)} className="grid gap-3">
              <p className={`${ui.muted} text-[13px]`}>Para corregirlo o cancelar la solicitud. No envía ningún correo.</p>
              <select name="status" defaultValue={i.status} className={ui.select}>
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <div>
                <SubmitButton className={ui.btnSecondary}>Cambiar estado</SubmitButton>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </>
  );
}

/** Ficha de una solicitud: productos, los tres pasos con sus correos, cliente, notas y estado. */
export default function InquiryPage(props: PageProps<"/admin/[number]">) {
  return (
    <>
      <AdminHeader />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando la solicitud…</div>}>
          <Detail {...props} />
        </Suspense>
      </main>
    </>
  );
}
