import { deleteBooking, getBooking } from "@/lib/bookings";
import { localePath, toLang } from "@/lib/i18n";
import { stripe } from "@/lib/stripe";

/**
 * El cliente se ha ido del pago sin pagar (vuelve atrás, o empieza otro pago desde el mismo
 * navegador): se cierra en Stripe. Si era una reserva de workshop a medias (sin pagar), se borra.
 * Devuelve a dónde volver, en el idioma en que compró: el workshop de la reserva o las colecciones
 * (con el carrito como estaba).
 */
export async function cancelCheckout(sessionId: string): Promise<string> {
  const session = await stripe().checkout.sessions.retrieve(sessionId).catch(() => null);
  if (!session) return "/collections";
  if (session.status === "open") await stripe().checkout.sessions.expire(sessionId).catch(() => null);
  const lang = toLang(session.metadata?.lang);
  if (session.metadata?.kind === "booking") {
    const id = session.metadata.booking_id;
    const booking = id ? await getBooking(id).catch(() => null) : null;
    if (booking?.status === "pending" && session.payment_status !== "paid") await deleteBooking(booking.id).catch(() => null);
    return localePath(session.metadata.workshop ? `/workshops/${session.metadata.workshop}` : "/workshops", lang);
  }
  return localePath("/collections", lang);
}
