import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Flash } from "@/components/admin/Flash";
import { STATUS_LABEL, StatusBadge } from "@/components/admin/StatusBadge";
import { ui } from "@/components/admin/ui";
import { readFlash } from "@/lib/admin/flash";
import { date } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/session";
import { formatPrice } from "@/lib/format";
import { listOrders, type OrderStatus } from "@/lib/orders";
import { stripeEnabled } from "@/lib/stripe";

export const metadata: Metadata = { title: "Pedidos" };

const TABS: OrderStatus[] = ["paid", "shipped", "cancelled", "refunded"];

async function Orders({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const status = TABS.includes(params.estado as OrderStatus) ? (params.estado as OrderStatus) : null;
  const after = typeof params.despues === "string" ? params.despues : undefined;
  const flash = await readFlash();
  if (!stripeEnabled()) return <p className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Falta STRIPE_SECRET_KEY en las variables: sin ella no se pueden leer los pedidos.</p>;
  const { rows, next } = await listOrders(after);
  const shown = status ? rows.filter((o) => o.status === status) : rows;
  const tabs: { key: OrderStatus | null; label: string }[] = [{ key: null, label: "Todos" }, ...TABS.map((s) => ({ key: s, label: STATUS_LABEL[s] }))];

  return (
    <>
      <Flash flash={flash} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
        <nav className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = t.key === status;
            const count = t.key ? rows.filter((o) => o.status === t.key).length : rows.length;
            return (
              <Link
                key={t.label}
                href={t.key ? `/admin?estado=${t.key}` : "/admin"}
                className={`whitespace-nowrap rounded-md border px-3 py-2 text-[13px] font-medium transition sm:py-1.5 ${
                  active ? "border-[#111111] bg-[#111111] text-white" : "border-[#e5e5e5] bg-white text-[#404040] hover:bg-[#f7f7f7]"
                }`}
              >
                {t.label}
                <span className={`ml-2 ${active ? "text-white/70" : ui.muted}`}>{count}</span>
              </Link>
            );
          })}
        </nav>
        {/* CSV de los pedidos (para Excel o Numbers): una descarga, no una página (por eso <a>). */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/admin/export" className={ui.btnSecondary}>
          Descargar CSV
        </a>
      </div>

      <div className={`${ui.card} overflow-hidden`}>
        {shown.length === 0 ? (
          <p className={`${ui.muted} px-5 py-12 text-center`}>No hay pedidos{status ? ` en «${STATUS_LABEL[status]}»` : " todavía"}.</p>
        ) : (
          <ul>
            {shown.map((o) => (
              <li key={o.id} className="border-b border-[#efefef] last:border-b-0">
                <Link href={`/admin/${o.id}`} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-[#f7f7f7] sm:grid-cols-[70px_110px_1fr_auto_120px] sm:items-center">
                  <span className="font-semibold tabular-nums">nº {o.number}</span>
                  <span className={`text-right text-[13px] sm:order-last ${ui.muted}`}>{date(o.date)}</span>
                  <span>
                    <StatusBadge status={o.status} />
                  </span>
                  <span className="truncate max-sm:col-span-2">
                    {o.name}
                    <span className={`ml-2 text-[13px] ${ui.muted}`}>{o.summary}</span>
                  </span>
                  <span className="font-medium tabular-nums max-sm:col-span-2 sm:text-right">{formatPrice(o.totalCents)}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
      {next && (
        <div className="mt-4 text-center">
          <Link href={`/admin?despues=${next}${status ? `&estado=${status}` : ""}`} className={ui.btnSecondary}>
            Pedidos más antiguos
          </Link>
        </div>
      )}
    </>
  );
}

/** Panel: los pedidos pagados en Stripe, del más reciente al más antiguo. Clic: su ficha. */
export default function OrdersPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <AdminHeader current="orders" />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <h1 className="sr-only">Pedidos</h1>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando pedidos…</div>}>
          <Orders searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
