import { deleteBooking, getBooking } from "@/lib/bookings";
import { stripe } from "@/lib/stripe";

/**
 * El cliente se ha ido del pago sin pagar (vuelve atrás, o empieza otro pago desde el mismo
 * navegador): se cierra en Stripe. Si era una reserva de workshop a medias (sin pagar), se borra.
 * Devuelve a dónde volver: el workshop de la reserva o la colección (con el carrito como estaba).
 */
export async function cancelCheckout(sessionId: string): Promise<string> {
  const session = await stripe().checkout.sessions.retrieve(sessionId).catch(() => null);
  if (!session) return "/collections";
  if (session.status === "open") await stripe().checkout.sessions.expire(sessionId).catch(() => null);
  if (session.metadata?.kind === "booking") {
    const id = session.metadata.booking_id;
    const booking = id ? await getBooking(id).catch(() => null) : null;
    if (booking?.status === "pending" && session.payment_status !== "paid") await deleteBooking(booking.id).catch(() => null);
    return session.metadata.workshop ? `/workshops/${session.metadata.workshop}` : "/workshops";
  }
  return "/collections";
}
