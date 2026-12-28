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
import { listInquiries, STATUSES, type InquiryStatus } from "@/lib/inquiries";

export const metadata: Metadata = { title: "Solicitudes" };

async function Inquiries({ searchParams }: { searchParams: PageProps<"/admin">["searchParams"] }) {
  await requireAdmin();
  const params = await searchParams;
  const status = STATUSES.includes(params.estado as InquiryStatus) ? (params.estado as InquiryStatus) : null;
  const all = await listInquiries();
  const shown = status ? all.filter((i) => i.status === status) : all;
  const flash = await readFlash();
  const tabs: { key: InquiryStatus | null; label: string }[] = [{ key: null, label: "Todas" }, ...STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s] }))];

  return (
    <>
      <Flash flash={flash} />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 sm:mb-4">
        <nav className="flex flex-wrap gap-2">
          {tabs.map((t) => {
            const active = t.key === status;
            const count = t.key ? all.filter((i) => i.status === t.key).length : all.length;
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
        {/* CSV de las solicitudes que se ven (para Excel o Numbers). */}
        <a href={`/admin/export${status ? `?estado=${status}` : ""}`} className={ui.btnSecondary}>
          Descargar CSV
        </a>
      </div>

      <div className={`${ui.card} overflow-hidden`}>
        {shown.length === 0 ? (
          <p className={`${ui.muted} px-5 py-12 text-center`}>No hay solicitudes{status ? ` en «${STATUS_LABEL[status]}»` : " todavía"}.</p>
        ) : (
          <ul>
            {shown.map((i) => (
              <li key={i.id} className="border-b border-[#efefef] last:border-b-0">
                <Link href={`/admin/${i.number}`} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 px-5 py-3.5 hover:bg-[#f7f7f7] sm:grid-cols-[70px_110px_1fr_auto_120px] sm:items-center">
                  <span className="font-semibold tabular-nums">nº {i.number}</span>
                  <span className={`text-right text-[13px] sm:order-last ${ui.muted}`}>{date(i.createdAt)}</span>
                  <span>
                    <StatusBadge status={i.status} />
                  </span>
                  <span className="truncate max-sm:col-span-2">
                    {i.name}
                    <span className={`ml-2 text-[13px] ${ui.muted}`}>{i.email}</span>
                  </span>
                  <span className="font-medium tabular-nums max-sm:col-span-2 sm:text-right">
                    {formatPrice(i.totalCents)}
                    {i.shippingCents == null && <span className={`ml-1 text-[12px] font-normal ${ui.muted}`}>+ envío</span>}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </>
  );
}

/** Panel: las solicitudes de la Bag, de la más reciente a la más antigua. Clic: su ficha. */
export default function InquiriesPage({ searchParams }: PageProps<"/admin">) {
  return (
    <>
      <AdminHeader current="orders" />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <h1 className="sr-only">Solicitudes</h1>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando solicitudes…</div>}>
          <Inquiries searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
