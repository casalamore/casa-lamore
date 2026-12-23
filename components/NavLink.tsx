"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

/** Enlace del menú: el de la página en la que se está, en gris (como «About» en el diseño). */
export function NavLink({
  href,
  className = "",
  children,
  ...rest
}: React.ComponentProps<typeof Link> & { href: string; className?: string }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link href={href} aria-current={active ? "page" : undefined} className={`${className} ${active ? "text-muted" : ""}`} {...rest}>
      {children}
    </Link>
  );
}
