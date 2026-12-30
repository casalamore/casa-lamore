import { NextResponse, type NextRequest } from "next/server";
import { cancelCheckout } from "@/lib/checkout";
import { isSessionId } from "@/lib/stripe";

/**
 * El cliente se va del pago de Stripe sin pagar («Atrás» dentro de Stripe): se cierra ese pago y
 * vuelve a la colección (con el carrito como lo tenía) o, si era una reserva, al workshop.
 */
export async function GET(request: NextRequest) {
  const id = request.nextUrl.searchParams.get("session_id");
  let to = "/collections";
  if (isSessionId(id)) to = await cancelCheckout(id).catch(() => "/collections");
  return NextResponse.redirect(new URL(to, request.url));
}
