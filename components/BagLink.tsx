"use client";

import { toggleQuickBag, useBag } from "@/lib/bag-store";
import { dict, LANGS } from "@/lib/i18n";
import { useDict } from "@/lib/use-lang";

/**
 * El carrito en la cabecera, con las unidades que lleva: «Cart (2)» / «Carrito (2)» en escritorio, «(2)» en móvil.
 * Pulsarlo abre o cierra el carrito lateral (también vacío) (components/QuickBag.tsx), desde donde se
 * paga.
 */
export function BagLink() {
  const items = useBag();
  const label = useDict().cart.label;
  const count = items?.reduce((n, i) => n + i.quantity, 0) ?? 0;
  return (
    <button
      type="button"
      data-bag-link
      onClick={toggleQuickBag}
      aria-label={count > 0 ? `${label} (${count})` : label}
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
      {/* Los dos idiomas en la misma celda («Cart» y «Carrito»), el otro invisible: siempre mide lo del
          más largo, así al cambiar de idioma ni el carrito ni el selector de idioma se mueven. */}
      <span aria-hidden className="hidden justify-items-end lg:inline-grid">
        {LANGS.map((l) => {
          const text = dict(l).cart.label;
          return (
            <span key={l} className={`[grid-area:1/1] ${text === label ? "" : "invisible"}`}>
              {text}
              {count > 0 && ` (${count})`}
            </span>
          );
        })}
      </span>
    </button>
  );
}
