"use client";

import { useDict } from "@/lib/use-lang";
import { LocalLink as Link } from "./LocalLink";

/** El logo, siempre del mismo tamaño. El margen negativo quita el espacio que deja la última letra, para que quede centrado. */
export function Logo() {
  return (
    <Link href="/" aria-label={useDict().logo} data-no-hover className="mr-[-0.2em] select-none whitespace-nowrap text-[22px] sm:text-logo uppercase tracking-label">
      Casa Lamore
    </Link>
  );
}
