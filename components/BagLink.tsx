"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toggleQuickBag, useBag } from "@/lib/bag-store";

/**
 * El carrito en la cabecera, con las unidades que lleva: «Carrito (2)» en escritorio, «(2)» en móvil.
 * Si lleva algo, pulsarlo abre o cierra el carrito lateral (components/QuickBag.tsx) en vez de ir a
 * la página del carrito; desde el lateral, «Checkout» lleva a ella. En la propia página del carrito,
 * «Checkout» (en móvil, «(2)») sin enlace: ya se está ahí.
 */
export function BagLink() {
  const items = useBag();
  const count = items?.reduce((n, i) => n + i.quantity, 0) ?? 0;
  // Al subir las unidades (se ha añadido algo), el «(2)» da un salto (animate-bump); cada salto, un key nuevo.
  const [bump, setBump] = useState(0);
  const prev = useRef<number | null>(null);
  useEffect(() => {
    if (items === null) return;
    if (prev.current !== null && count > prev.current) setBump((n) => n + 1);
    prev.current = count;
  }, [count, items]);
  const pathname = usePathname();
  if (pathname === "/carrito") {
    return (
      <span aria-current="page" className="flex items-center whitespace-nowrap">
        <span className={`inline-block lg:hidden ${items ? "" : "invisible"}`}>({count})</span>
        <span className="hidden lg:inline">Checkout</span>
      </span>
    );
  }
  return (
    <Link
      href="/carrito"
      data-bag-link
      onClick={(e) => {
        if (!count || window.location.pathname === "/carrito") return;
        e.preventDefault();
        toggleQuickBag();
      }}
      aria-label={count > 0 ? `Carrito (${count})` : "Carrito"} className="flex items-center gap-[6px] whitespace-nowrap">
      {/* Móvil y tableta: solo las unidades entre paréntesis, «(0)». Escritorio: «Carrito (2)». */}
      <span key={bump} aria-hidden className={`bag-count inline-block lg:hidden ${items ? "" : "invisible"} ${bump ? "motion-safe:animate-bump" : ""}`}>({count})</span>
      {/* Con el carrito lateral abierto, en su lugar una X para cerrarlo (app/globals.css). */}
      <span
        aria-hidden
        className="bag-close relative block size-[18px] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:rotate-45 before:bg-current after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-rotate-45 after:bg-current lg:hidden"
      />
      <span aria-hidden className="hidden lg:inline">Carrito{count > 0 && ` (${count})`}</span>
    </Link>
  );
}
