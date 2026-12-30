import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ClearBag } from "@/components/ClearBag";
import { getBooking } from "@/lib/bookings";
import { getSession, toOrderView } from "@/lib/orders";

export const metadata: Metadata = { title: "Thank you", robots: { index: false, follow: false } };

// Stripe manda aquí después de pagar: /thank-you?session_id=<id del pago> (un pedido o una reserva).

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
/** El nombre, el número y el correo solo los 3 primeros días: el enlace puede quedar en el historial. */
const recent = (created: number) => Date.now() - created * 1000 < 3 * 24 * 60 * 60 * 1000;

function Message({ title, children, back }: { title: string; children: React.ReactNode; back: { href: string; label: string } }) {
  return (
    <section className="flex flex-1 flex-col px-[var(--margin)] pb-[80px] pt-[var(--page-top-wide)] lg:pb-[120px]">
      <div className="mx-auto grid w-full max-w-[420px] justify-items-center gap-[30px] text-center">
        <h1 className="font-serif text-body">{title}</h1>
        {children}
        <Link href={back.href} className="cta">
          {back.label}
        </Link>
      </div>
    </section>
  );
}

async function Thanks({ searchParams }: { searchParams: PageProps<"/thank-you">["searchParams"] }) {
  const session = await getSession(first((await searchParams).session_id));

  // Reserva de workshop pagada con tarjeta.
  if (session?.metadata?.kind === "booking") {
    const booking = session.metadata.booking_id ? await getBooking(session.metadata.booking_id).catch(() => null) : null;
    return (
      <Message title={`Thank you${booking ? `, booking No. ${booking.number}` : ""}`} back={{ href: "/workshops", label: "Back to workshops" }}>
        <p className="font-sans text-caption">
          {session.payment_status === "paid" ? "Your place is booked." : "We are waiting for the payment confirmation."}{" "}
          {recent(session.created) && booking ? `We have sent the details to ${booking.email}.` : "You will receive an email with the details."}
        </p>
      </Message>
    );
  }

  // Pedido.
  const order = session?.metadata?.kind === "order" && recent(session.created) ? toOrderView(session) : null;
  if (!order) {
    return (
      <Message title="Thank you for your order" back={{ href: "/collections", label: "Continue shopping" }}>
        <ClearBag />
        <p className="font-sans text-caption">You will receive an email with all the details in a few minutes.</p>
      </Message>
    );
  }
  return (
    <Message title={`Thank you${order.firstName ? `, ${order.firstName}` : ""}`} back={{ href: "/collections", label: "Continue shopping" }}>
      <ClearBag />
      <div className="grid gap-[8px] font-sans text-caption">
        <p>
          {order.paid
            ? "Your order is confirmed. We will prepare it with care and email you the tracking number as soon as it ships."
            : "We have received your order and are waiting for the payment confirmation."}
        </p>
        {order.email && <p>We have sent the confirmation to {order.email}.</p>}
        <p className="text-muted">Order No. {order.number}</p>
      </div>
    </Message>
  );
}

export default function ThankYouPage({ searchParams }: PageProps<"/thank-you">) {
  return (
    // Mientras llega el pago de Stripe, un hueco del alto de la pantalla (que no asome el pie).
    <Suspense fallback={<div className="min-h-svh" />}>
      <Thanks searchParams={searchParams} />
    </Suspense>
  );
}
