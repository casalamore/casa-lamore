"use client";

import type Link from "next/link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { LocalLink } from "./LocalLink";

/** Enlace del menú (en el idioma de la página): el de la página en la que se está queda marcado (aria-current), pero en el mismo color. */
export function NavLink({
  href,
  className = "",
  children,
  ...rest
}: React.ComponentProps<typeof Link> & { href: string; className?: string }) {
  const pathname = stripLocale(usePathname());
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <LocalLink href={href} aria-current={active ? "page" : undefined} className={className} {...rest}>
      {children}
    </LocalLink>
  );
}
