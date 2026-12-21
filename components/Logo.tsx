import Link from "next/link";

/** El logo, siempre del mismo tamaño. El margen negativo quita el espacio que deja la última letra, para que quede centrado. */
export function Logo() {
  return (
    <Link href="/" aria-label="Casa Lamore, home" className="mr-[-0.2em] whitespace-nowrap text-[25px] uppercase tracking-[0.2em]">
      Casa Lamore
    </Link>
  );
}
