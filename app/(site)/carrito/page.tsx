import type { Metadata } from "next";
import { Bag } from "@/components/Bag";
import { COUNTRIES } from "@/lib/countries";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

/** Carrito: lo que se ha añadido, los datos de envío y el botón «Inquiry» (components/Bag.tsx). Ocupa
 * lo que quede de pantalla: si cabe todo (pantallas grandes, carrito vacío, gracias), el pie se ve
 * abajo sin scroll. Mientras se lee el carrito del navegador, una pantalla entera (así el pie no salta). */
export default function BagPage() {
  return (
    <section className="flex flex-1 flex-col px-[var(--margin)] has-[[data-loading]]:min-h-svh pb-[80px] pt-[var(--page-top-wide)] lg:pb-[120px]">
      <Bag countries={COUNTRIES} />
    </section>
  );
}
