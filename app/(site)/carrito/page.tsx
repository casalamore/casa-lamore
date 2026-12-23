import type { Metadata } from "next";
import { Bag } from "@/components/Bag";
import { COUNTRIES } from "@/lib/countries";

export const metadata: Metadata = { title: "Carrito", robots: { index: false } };

/** Carrito: lo que se ha añadido, los datos de envío y el botón «Inquiry» (components/Bag.tsx). Alto mínimo
 * de una pantalla mientras se lee el carrito del navegador y si tiene productos (así el pie no salta);
 * vacío o ya enviado (gracias), el pie se ve abajo. */
export default function BagPage() {
  return (
    <section className="flex min-h-svh flex-1 flex-col px-[var(--margin)] has-[[data-empty]]:min-h-0 pb-[80px] pt-[var(--page-top-wide)] lg:pb-[120px]">
      <Bag countries={COUNTRIES} />
    </section>
  );
}
