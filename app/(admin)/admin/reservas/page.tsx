import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AdminHeader } from "@/components/admin/AdminHeader";
import { Flash } from "@/components/admin/Flash";
import { SubmitButton } from "@/components/admin/SubmitButton";
import { ui } from "@/components/admin/ui";
import { removeBooking, setBookingStatus } from "@/lib/admin/booking-actions";
import { readFlash } from "@/lib/admin/flash";
import { date } from "@/lib/admin/format";
import { requireAdmin } from "@/lib/admin/session";
import { bookingKey, linkBookingsToWorkshop, listBookings, workshopOf, type Booking, type BookingStatus } from "@/lib/bookings";
import { getWorkshops, type BookingPayment } from "@/lib/content";
import { formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Reservas" };

const STATUS: Record<BookingStatus, { label: string; tone: string }> = {
  pending: { label: "Pago con tarjeta a medias", tone: "bg-[#efefef] text-[#525252]" },
  new: { label: "Sin pagar", tone: "bg-[#fff1e0] text-[#b45309]" },
  paid: { label: "Pagada", tone: "bg-[#d7f7c2] text-[#05690d]" },
  cancelled: { label: "Cancelada", tone: "bg-[#efefef] text-[#525252]" },
};
const PAYMENT: Record<BookingPayment, string> = { card: "Tarjeta", cash: "Efectivo", bizum: "Bizum", paypal: "PayPal" };

async function Bookings({ searchParams }: { searchParams: PageProps<"/admin/reservas">["searchParams"] }) {
  await requireAdmin();
  const [all, workshops, flash, params] = await Promise.all([listBookings(), getWorkshops("es"), readFlash(), searchParams]);
  // Workshops: los del Studio con reservas o con las reservas abiertas (con su título de ahora, aunque
  // lo hayan cambiado después de reservar), y los que ya no están en el Studio pero tienen reservas
  // (con el título guardado en la reserva).
  const keyOf = new Map(all.map((b) => [b.id, bookingKey(b, workshops)]));
  const counts = new Map<string, number>();
  for (const b of all) if (b.status !== "cancelled") counts.set(keyOf.get(b.id)!, (counts.get(keyOf.get(b.id)!) ?? 0) + 1);
  // Reservas de antes (sin el id del workshop) encontradas por la URL: se les guarda el id, para que
  // un cambio de título o de URL más adelante no las deje sueltas.
  await Promise.all(
    workshops.map((w) => linkBookingsToWorkshop(all.filter((b) => !b.workshopId && b.workshopSlug === w.slug).map((b) => b.id), w.id)),
  );
  const orphans = all.filter((b) => !workshopOf(b, workshops));
  const list = [
    ...workshops.filter((w) => w.booking.open || all.some((b) => keyOf.get(b.id) === w.slug)).map((w) => ({ slug: w.slug, title: w.title, date: w.dateLabel, open: w.booking.open, inStudio: true })),
    ...[...new Map(orphans.map((b) => [b.workshopSlug, b])).values()].map((b) => ({
      slug: b.workshopSlug,
      title: b.workshopTitle,
      date: b.workshopDate ?? "",
      open: false,
      inStudio: false,
    })),
  ];
  const selected = list.find((w) => w.slug === params.workshop) ?? list[0];
  const shown = selected ? all.filter((b) => keyOf.get(b.id) === selected.slug) : [];

  return (
    <>
      <Flash flash={flash} />
      {list.length === 0 ? (
        <div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Todavía no hay workshops con reservas.</div>
      ) : (
        <>
          <nav className="mb-5 flex flex-wrap gap-2 sm:mb-4">
            {list.map((w) => {
              const active = w.slug === selected?.slug;
              return (
                <Link
                  key={w.slug}
                  href={`/admin/reservas?workshop=${encodeURIComponent(w.slug)}`}
                  className={`whitespace-nowrap rounded-md border px-3 py-2 text-[13px] font-medium transition sm:py-1.5 ${
                    active ? "border-[#111111] bg-[#111111] text-white" : "border-[#e5e5e5] bg-white text-[#404040] hover:bg-[#f7f7f7]"
                  }`}
                >
                  {w.title}
                  <span className={`ml-2 ${active ? "text-white/70" : ui.muted}`}>{counts.get(w.slug) ?? 0}</span>
                </Link>
              );
            })}
          </nav>

          {selected && (
            <section className={ui.card}>
              <div className={`${ui.cardHead} flex-wrap`}>
                <div>
                  <h2 className={ui.cardTitle}>{selected.title}</h2>
                  <p className={`text-[13px] ${ui.muted}`}>
                    {[selected.date, `${counts.get(selected.slug) ?? 0} plazas reservadas`, selected.inStudio ? (selected.open ? "Reservas abiertas" : "Reservas cerradas") : "Ya no está en el Studio"]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <a href={`/admin/reservas/export?workshop=${encodeURIComponent(selected.slug)}`} className={ui.btnSecondary}>
                  Descargar CSV
                </a>
              </div>
              {shown.length === 0 ? (
                <p className={`${ui.muted} px-5 py-12 text-center`}>Todavía no hay reservas.</p>
              ) : (
                <ul>
                  {shown.map((b) => (
                    <Row key={b.id} b={b} />
                  ))}
                </ul>
              )}
            </section>
          )}
          <p className={`mt-4 text-[13px] ${ui.muted}`}>Las reservas se abren y se cierran en el Studio, en cada workshop → «Reservas».</p>
        </>
      )}
    </>
  );
}

function Row({ b }: { b: Booking }) {
  const s = STATUS[b.status];
  return (
    <li className={`grid gap-3 border-b border-[#efefef] px-5 py-4 last:border-b-0 sm:grid-cols-[1fr_auto] ${b.status === "cancelled" ? "opacity-60" : ""}`}>
      <div className="grid gap-1">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="font-semibold tabular-nums">nº {b.number}</span>
          <span className={`inline-flex items-center whitespace-nowrap rounded px-1.5 py-px text-[12px] font-medium leading-[18px] ${s.tone}`}>{s.label}</span>
          <span className={`text-[13px] ${ui.muted}`}>{date(b.createdAt)}</span>
        </div>
        <p>
          {b.name}
          <a href={`mailto:${b.email}`} className={`ml-2 text-[13px] ${ui.link}`}>
            {b.email}
          </a>
          {b.phone && <a href={`tel:${b.phone.replace(/\s/g, "")}`} className={`ml-2 text-[13px] ${ui.muted}`}>{b.phone}</a>}
        </p>
        <p className={`text-[13px] ${ui.muted}`}>
          {[b.paymentMethod && PAYMENT[b.paymentMethod], b.priceCents ? formatPrice(b.priceCents) : ""].filter(Boolean).join(" · ")}
        </p>
        {b.answers.length > 0 && (
          <dl className="mt-1 grid gap-0.5 text-[13px]">
            {b.answers.map((a) => (
              <div key={a.question} className="flex flex-wrap gap-x-2">
                <dt className={ui.muted}>{a.question}:</dt>
                <dd>{a.answer || "—"}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      <form className="flex flex-wrap items-start gap-2 sm:justify-end">
        {b.status === "new" && <SubmitButton formAction={setBookingStatus.bind(null, b.id, "paid")}>Marcar pagada</SubmitButton>}
        {b.status !== "cancelled" ? (
          <SubmitButton
            className={ui.btnDanger}
            formAction={setBookingStatus.bind(null, b.id, "cancelled")}
            confirm={{ title: `¿Cancelar la reserva nº ${b.number}?`, message: `${b.name} dejará de contar en las plazas. Se puede restaurar.`, label: "Cancelar reserva", danger: true }}
          >
            Cancelar
          </SubmitButton>
        ) : (
          <SubmitButton className={ui.btnSecondary} formAction={setBookingStatus.bind(null, b.id, "new")}>
            Restaurar
          </SubmitButton>
        )}
        <SubmitButton
          className={ui.btnLink + " px-1 py-2 text-[13px] text-[#a41c4e] hover:text-[#7a1239] sm:py-1.5"}
          formAction={removeBooking.bind(null, b.id)}
          confirm={{ title: `¿Borrar la reserva nº ${b.number}?`, message: `La reserva de ${b.name} desaparece del panel para siempre (no se puede deshacer). No se envía ningún correo.`, label: "Borrar", danger: true }}
        >
          Borrar
        </SubmitButton>
      </form>
    </li>
  );
}

/** Panel: reservas de los workshops, por workshop (las pestañas de arriba). */
export default function BookingsPage({ searchParams }: PageProps<"/admin/reservas">) {
  return (
    <>
      <AdminHeader current="bookings" />
      <main className={`${ui.page} py-6 sm:py-8`}>
        <h1 className="sr-only">Reservas</h1>
        <Suspense fallback={<div className={`${ui.card} ${ui.muted} px-5 py-12 text-center`}>Cargando reservas…</div>}>
          <Bookings searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}
