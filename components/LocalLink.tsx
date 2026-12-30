"use client";

import Link from "next/link";
import { localePath } from "@/lib/i18n";
import { useLang } from "@/lib/use-lang";

/**
 * Enlace interno en el idioma de la página: «/about» lleva a «/es/about» si se está en español.
 * Se usa en vez de next/link en toda la web (los enlaces se escriben siempre sin idioma).
 */
export function LocalLink({ href, ...rest }: React.ComponentProps<typeof Link> & { href: string }) {
  const lang = useLang();
  return <Link href={localePath(href, lang)} {...rest} />;
}
