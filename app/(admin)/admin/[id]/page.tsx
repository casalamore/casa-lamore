import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Flash } from "@/components/admin/Flash";
import { StatusBadge } from "@/components/admin/StatusBadge";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";
import { archiveOrder, cancelOrder, createPacklinkShipment, markShipped, refundOrder, saveNote } from "@/lib/admin/actions";
import { readFlash } from "@/lib/admin/flash";
import { date } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/session";
import { countryName } from "@/lib/countries";
import { formatPrice } from "@/lib/format";
import { getOrder, type OrderView } from "@/lib/orders";
import { PACKLINK_PRO_URL, packlinkEnabled } from "@/lib/shipping";

export const metadata: Metadata = { title: "Pedido" };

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

function Notify({ label, defaultChecked = true }: { label: string; defaultChecked?: boolean }) {
  return (
    <label className="flex items-center gap-2 text-[13px]">
      <input type="checkbox" name="notify" defaultChecked={defaultChecked} className="accent-[#111111]" />
      {label}
    </label>
  );
}

/** Si ya se mandó ese correo, lo dice (como la etiqueta del estado, en verde). */
const sentTag = (o: OrderView, kind: string) =>
  o.notified.includes(kind) ? (
    <span className="inline-flex items-center whitespace-nowrap rounded bg-[#d7f7c2] px-1.5 py-px text-[12px] font-medium leading-[18px] text-[#05690d]">
      Correo enviado ✓
    </span>
  ) : null;

async function Detail({ params }: PageProps<"/admin/[id]">) {
  await requireAdmin();
  const { id } = await params;
  const o = await getOrder(id);
  if (!o || o.archived) notFound();
  const flash = await readFlash();
  const a = o.address;
  const address = a ? [a.name, a.line1, a.line2, `${a.postalCode} ${a.city}`, a.state, countryName(a.country, "es")].filter(Boolean) : [];
  const closed = o.status === "cancelled" || o.status === "refunded";
  const shippedSent = o.notified.includes("shipped");

  return (
    <>
      <Link href="/admin" className={`${ui.link} text-[13px]`}>
        ← Pedidos
      </Link>
      <div className="mb-6 mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-[22px] font-semibold tabular-nums">Pedido nº {o.number}</h1>
        <StatusBadge status={o.status} />
        <span className={ui.muted}>{date(o.date)}</span>
      </div>
      <Flash flash={flash} />
      {o.note.startsWith("Atención") && <p className="mb-6 rounded-md bg-[#fff1e0] px-4 py-3 text-[13px] text-[#b45309]">{o.note}</p>}

      <div className="grid items-start gap-6 lg:grid-cols-[1fr_340px]">
        <div className="grid gap-6">
          <Card title="Productos" aside={<span className={`text-[13px] ${ui.muted}`}>Pagado con Stripe</span>}>
            <ul className="grid gap-3">
              {o.items.map((it) => (
                <li key={it.id} className="flex items-center justify-between gap-4">
                  <span className="flex items-center gap-3">
                    {it.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={it.image} alt="" className="aspect-[3/4] w-[44px] shrink-0 rounded-[4px] object-cover" />
                    ) : (
                      <span className="aspect-[3/4] w-[44px] shrink-0 rounded-[4px] bg-[#d9d8d3]" />
                    )}
                    <span>
                      {it.name} <span className={ui.muted}>× {it.quantity}</span>
                    </span>
                  </span>
                  <span className="tabular-nums">{formatPrice(it.totalCents)}</span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 grid gap-1 border-t border-[#efefef] pt-4">
              <div className="flex justify-between">
                <dt className={ui.muted}>Subtotal</dt>
                <dd className="tabular-nums">{formatPrice(o.subtotalCents)}</dd>
              </div>
              <div className="flex justify-between">
                <dt className={ui.muted}>Envío</dt>
                <dd className="tabular-nums">{formatPrice(o.shippingCents)}</dd>
              </div>
              {o.discountCents > 0 && (
                <div className="flex justify-between">
                  <dt className={ui.muted}>Descuento</dt>
                  <dd className="tabular-nums">−{formatPrice(o.discountCents)}</dd>
                </div>
              )}
              <div className="flex justify-between font-semibold">
                <dt>Total</dt>
                <dd className="tabular-nums">{formatPrice(o.totalCents)}</dd>
              </div>
              {o.refundedCents > 0 && (
                <div className="flex justify-between">
                  <dt className={ui.muted}>Reembolsado</dt>
                  <dd className="tabular-nums">−{formatPrice(o.refundedCents)}</dd>
                </div>
              )}
            </dl>
          </Card>

          {!closed && (
            <Card title="Enviado" aside={sentTag(o, "shipped")}>
              <form action={markShipped.bind(null, o.id)}>
                {/* Con el correo ya enviado, el paso queda en gris y sin poder volver a enviarlo. */}
                <fieldset disabled={shippedSent} className="grid gap-4 disabled:opacity-70">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="grid gap-1.5">
                      <span className={ui.label}>Transportista</span>
                      <input name="tracking_carrier" defaultValue={o.tracking.carrier} placeholder="Correos, GLS…" className={ui.input} />
                    </label>
                    <label className="grid gap-1.5">
                      <span className={ui.label}>Número de seguimiento</span>
                      <input name="tracking_number" defaultValue={o.tracking.number} className={ui.input} />
                    </label>
                  </div>
                  <label className="grid gap-1.5">
                    <span className={ui.label}>Enlace de seguimiento (opcional)</span>
                    <input name="tracking_url" type="text" inputMode="url" autoComplete="off" defaultValue={o.tracking.url} placeholder="Pega el enlace de la mensajería" className={ui.input} />
                  </label>
                  <label className="grid gap-1.5">
                    <span className={ui.label}>Mensaje para el cliente (opcional)</span>
                    <textarea name="message" rows={2} maxLength={2000} className={`${ui.input} resize-y`} />
                  </label>
                  <Notify label="Enviar «Your order is on its way» al cliente" />
                  <div>
                    <SubmitButton done={shippedSent ? "Correo de envío enviado" : undefined}>
                      {o.status === "shipped" ? "Guardar seguimiento" : "Marcar como enviado"}
                    </SubmitButton>
                  </div>
                </fieldset>
              </form>
            </Card>
          )}
        </div>

        <div className="grid gap-6">
          <Card title="Cliente">
            <div className="grid gap-4">
              <p>
                {o.name}
                <br />
                <a href={`mailto:${o.email}?subject=${encodeURIComponent(`Casa Lamore · Order No. ${o.number}`)}`} className={ui.link}>
                  {o.email}
                </a>
                {o.phone && (
                  <>
                    <br />
                    <a href={`tel:${o.phone.replace(/\s/g, "")}`} className={ui.link}>
                      {o.phone}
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
            </div>
          </Card>

          {(packlinkEnabled() || o.packlinkRef) && !closed && (
            <Card title="Packlink PRO">
              {o.packlinkRef ? (
                <div className="grid gap-3">
                  <p>
                    Envío creado: <span className="font-medium">{o.packlinkRef}</span>
                  </p>
                  <p className={ui.muted}>Complétalo en Packlink: pago y etiqueta. Luego pon aquí el seguimiento.</p>
                  <a href={PACKLINK_PRO_URL} target="_blank" rel="noopener noreferrer" className={`${ui.btnSecondary} justify-self-start`}>
                    Abrir Packlink PRO ↗
                  </a>
                </div>
              ) : (
                <form action={createPacklinkShipment.bind(null, o.id)} className="grid gap-3">
                  <p className={ui.muted}>
                    {o.packlinkError ? `No se pudo crear al pagar: ${o.packlinkError}` : "Se crea solo al pagar. Si no está, créalo aquí."}
                  </p>
                  <div>
                    <SubmitButton>Crear envío en Packlink</SubmitButton>
                  </div>
                </form>
              )}
            </Card>
          )}

          <Card title="Notas privadas">
            <form action={saveNote.bind(null, o.id)} className="grid gap-3">
              <textarea name="note" rows={4} maxLength={480} defaultValue={o.note} className={`${ui.input} resize-y`} />
              <div>
                <SubmitButton className={ui.btnSecondary}>Guardar nota</SubmitButton>
              </div>
            </form>
          </Card>

          <Card title="Estado">
            <div className="grid gap-4">
              {!closed && (
                <>
                  <form action={refundOrder.bind(null, o.id)} className="grid gap-3">
                    <p className={`${ui.muted} text-[13px]`}>Devuelve el dinero en Stripe y lo marca como reembolsado.</p>
                    <Notify label="Avisar al cliente por correo" />
                    <div>
                      <SubmitButton
                        className={ui.btnSecondary}
                        confirm={{
                          title: `¿Reembolsar el pedido nº ${o.number}?`,
                          message: `Se devuelven ${formatPrice(o.totalCents - o.refundedCents)} en Stripe. No se puede deshacer.`,
                          label: "Reembolsar",
                          danger: true,
                        }}
                      >
                        Reembolsar
                      </SubmitButton>
                    </div>
                  </form>
                  <form action={cancelOrder.bind(null, o.id)} className="grid gap-3 border-t border-[#efefef] pt-4">
                    <p className={`${ui.muted} text-[13px]`}>Lo marca como cancelado sin devolver el dinero (p. ej. si se devuelve aparte).</p>
                    <Notify label="Avisar al cliente por correo" defaultChecked={false} />
                    <div>
                      <SubmitButton
                        className={ui.btnSecondary}
                        confirm={{ title: `¿Cancelar el pedido nº ${o.number}?`, message: "No se devuelve el dinero.", label: "Cancelar pedido", danger: true }}
                      >
                        Cancelar pedido
                      </SubmitButton>
                    </div>
                  </form>
                </>
              )}
              <form action={archiveOrder.bind(null, o.id)} className={`grid gap-3 ${closed ? "" : "border-t border-[#efefef] pt-4"}`}>
                <p className={`${ui.muted} text-[13px]`}>Lo quita del panel (p. ej. una prueba). El pago sigue en Stripe.</p>
                <div>
                  <SubmitButton
                    className={ui.btnDanger}
                    confirm={{ title: `¿Borrar el pedido nº ${o.number} del panel?`, message: "Deja de salir aquí. No se devuelve el dinero ni se avisa a nadie.", label: "Borrar", danger: true }}
                  >
                    Borrar del panel
                  </SubmitButton>
                </div>
              </form>
              <a href={o.stripeUrl} target="_blank" rel="noopener noreferrer" className={`${ui.link} text-[13px]`}>
                Ver el pago en Stripe ↗
              </a>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}

/** Ficha de un pedido: productos, envío con su correo, cliente, Packlink, notas y estado. */
export default function OrderPage(props: PageProps<"/admin/[id]">) {
  return (
    <>
      <AdminHeader current="orders" />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando el pedido…</div>}>
          <Detail {...props} />
        </Suspense>
      </main>
    </>
  );
}
