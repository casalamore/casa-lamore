"use server";

import { redirect } from "next/navigation";
import { BOOKING_STATUSES, getBooking, updateBooking, type BookingStatus } from "@/lib/bookings";
import { setFlash } from "./flash";
import { requireAdmin } from "./session";

const DONE: Record<BookingStatus, string> = { new: "Reserva restaurada.", paid: "Reserva marcada como pagada.", cancelled: "Reserva cancelada." };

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
  redirect(`/admin/reservas?workshop=${encodeURIComponent(booking.workshopSlug)}`);
}
