"use client";

import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { LIGHT_HEADER } from "@/lib/navigation";

/**
 * La etiqueta <header> de la cabecera: siempre fija arriba y transparente; en blanco en las páginas
 * que empiezan con un fondo oscuro (LIGHT_HEADER). Se decide por la dirección de la página y no por
 * lo que hay en ella: Next.js deja montadas (ocultas) las páginas visitadas, y un selector como
 * :has() las seguía viendo.
 */
export function HeaderShell({ className, children }: { className: string; children: React.ReactNode }) {
  const pathname = stripLocale(usePathname());
  const matches = (list: string[]) =>
    list.some((p) => (p.endsWith("/*") ? pathname.startsWith(p.slice(0, -1)) : pathname === p));
  const light = matches(LIGHT_HEADER);
  const tone = light ? "text-white" : "";
  return <header className={`${className} fixed ${tone}`}>{children}</header>;
}
