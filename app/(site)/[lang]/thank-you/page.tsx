import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClearBag } from "@/components/ClearBag";
import { getBooking } from "@/lib/bookings";
import { dict, localePath, toLang, type Lang } from "@/lib/i18n";
import { getSession, toOrderView } from "@/lib/orders";

export async function generateMetadata({ params }: PageProps<"/[lang]/thank-you">): Promise<Metadata> {
  return { title: dict(toLang((await params).lang)).thanks.title, robots: { index: false, follow: false } };
}

// Stripe manda aquí después de pagar: /thank-you?session_id=<id del pago> (un pedido o una reserva).

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
/** El nombre, el número y el correo solo los 3 primeros días: el enlace puede quedar en el historial. */
const recent = (created: number) => Date.now() - created * 1000 < 3 * 24 * 60 * 60 * 1000;

function Message({ title, children, back, lang }: { title: string; children: React.ReactNode; back: { href: string; label: string }; lang: Lang }) {
  return (
    <section className="flex flex-1 flex-col px-[var(--margin)] pb-[80px] pt-[var(--page-top-wide)] lg:pb-[120px]">
      <div className="mx-auto grid w-full max-w-[420px] justify-items-center gap-[30px] text-center">
        <h1 className="font-serif text-body">{title}</h1>
        {children}
        <Link href={localePath(back.href, lang)} className="cta">
          {back.label}
        </Link>
      </div>
    </section>
  );
}

async function Thanks({ searchParams, lang }: { searchParams: PageProps<"/[lang]/thank-you">["searchParams"]; lang: Lang }) {
  const t = dict(lang).thanks;
  const session = await getSession(first((await searchParams).session_id));

  // Reserva de workshop pagada con tarjeta.
  if (session?.metadata?.kind === "booking") {
    const booking = session.metadata.booking_id ? await getBooking(session.metadata.booking_id).catch(() => null) : null;
    return (
      <Message lang={lang} title={t.booking(booking?.number ?? null)} back={{ href: "/workshops", label: t.backWorkshops }}>
        <p className="font-sans text-caption">
          {session.payment_status === "paid" ? t.booked : t.waiting} {recent(session.created) && booking ? t.sentDetails(booking.email) : t.emailSoon}
        </p>
      </Message>
    );
  }

  // Pedido.
  const order = session?.metadata?.kind === "order" && recent(session.created) ? toOrderView(session) : null;
  if (!order) {
    return (
      <Message lang={lang} title={t.order} back={{ href: "/collections", label: t.continue }}>
        <ClearBag />
        <p className="font-sans text-caption">{t.emailOrderSoon}</p>
      </Message>
    );
  }
  return (
    <Message lang={lang} title={order.firstName ? t.named(order.firstName) : t.title} back={{ href: "/collections", label: t.continue }}>
      <ClearBag />
      <div className="grid gap-[8px] font-sans text-caption">
        <p>{order.paid ? t.confirmed : t.received}</p>
        {order.email && <p>{t.sentConfirmation(order.email)}</p>}
        <p className="text-muted">{t.orderNo(order.number)}</p>
      </div>
    </Message>
  );
}

export default async function ThankYouPage({ params, searchParams }: PageProps<"/[lang]/thank-you">) {
  const lang = toLang((await params).lang);
  return (
    // Mientras llega el pago de Stripe, un hueco del alto de la pantalla (que no asome el pie).
    <Suspense fallback={<div className="min-h-svh" />}>
      <Thanks searchParams={searchParams} lang={lang} />
    </Suspense>
  );
}
