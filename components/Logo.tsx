import Link from "next/link";

/** El logo, siempre del mismo tamaño. El margen negativo quita el espacio que deja la última letra, para que quede centrado. */
export function Logo() {
  return (
    <Link href="/" aria-label="Casa Lamore, home" data-no-hover className="mr-[-0.2em] select-none whitespace-nowrap text-[22px] sm:text-logo uppercase tracking-label">
      Casa Lamore
    </Link>
  );
}
