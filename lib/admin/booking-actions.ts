"use server";

import { redirect } from "next/navigation";
import { BOOKING_STATUSES, bookingKey, deleteBooking, getBooking, updateBooking, type BookingStatus } from "@/lib/bookings";
import { getWorkshops } from "@/lib/content";
import { setFlash } from "./flash";
import { requireAdmin } from "./session";

const DONE: Record<BookingStatus, string> = { pending: "", new: "Reserva restaurada.", paid: "Reserva marcada como pagada.", cancelled: "Reserva cancelada." };

/** Cambia el estado de una reserva (pagada, cancelada o de vuelta a nueva) y vuelve a su workshop. */
export async function setBookingStatus(id: string, status: BookingStatus) {
  await requireAdmin();
  const booking = await getBooking(id);
  if (!booking || !BOOKING_STATUSES.includes(status)) {
    await setFlash("No se encuentra la reserva.", true);
    redirect("/admin/reservas");
  }
  await updateBooking(id, { status });
  await setFlash(`${DONE[status]} (nº ${booking.number})`);
  redirect(`/admin/reservas?workshop=${encodeURIComponent(bookingKey(booking, await getWorkshops("es")))}`);
}

/** Borra una reserva del panel para siempre (p. ej. una de prueba) y vuelve a su workshop. */
export async function removeBooking(id: string) {
  await requireAdmin();
  const booking = await getBooking(id);
  if (!booking) {
    await setFlash("No se encuentra la reserva.", true);
    redirect("/admin/reservas");
  }
  await deleteBooking(id);
  await setFlash(`Reserva nº ${booking.number} borrada.`);
  redirect(`/admin/reservas?workshop=${encodeURIComponent(bookingKey(booking, await getWorkshops("es")))}`);
}
