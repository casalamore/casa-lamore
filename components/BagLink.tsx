"use client";

import { toggleQuickBag, useBag } from "@/lib/bag-store";

/**
 * El carrito en la cabecera, con las unidades que lleva: «Carrito (2)» en escritorio, «(2)» en móvil.
 * Pulsarlo abre o cierra el carrito lateral (también vacío) (components/QuickBag.tsx), desde donde se
 * paga.
 */
export function BagLink() {
  const items = useBag();
  const count = items?.reduce((n, i) => n + i.quantity, 0) ?? 0;
  return (
    <button
      type="button"
      data-bag-link
      onClick={toggleQuickBag}
      aria-label={count > 0 ? `Carrito (${count})` : "Carrito"}
      // Un <button> no hereda las mayúsculas de la cabecera (el navegador se las quita): se ponen aquí.
      className="flex items-center gap-[6px] whitespace-nowrap uppercase"
    >
      {/* Móvil y tableta: solo las unidades entre paréntesis, «(0)». Escritorio: «Carrito (2)». */}
      <span aria-hidden className={`bag-count inline-block lg:hidden ${items ? "" : "invisible"}`}>({count})</span>
      {/* Con el carrito lateral abierto, en su lugar una X para cerrarlo (app/globals.css). */}
      <span
        aria-hidden
        className="bag-close relative block size-[18px] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:rotate-45 before:bg-current after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-rotate-45 after:bg-current lg:hidden"
      />
      <span aria-hidden className="hidden lg:inline">Carrito{count > 0 && ` (${count})`}</span>
    </button>
  );
}
