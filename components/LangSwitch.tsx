"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { localePath, stripLocale, type Lang } from "@/lib/i18n";
import { useDict, useLang } from "@/lib/use-lang";

const OPTIONS: { lang: Lang; label: string; name: string }[] = [
  { lang: "en", label: "EN", name: "English" },
  { lang: "es", label: "ES", name: "Español" },
];

/**
 * Selector de idioma «EN / ES»: lleva a la misma página en el otro idioma. El idioma de ahora, en
 * negro; el otro, en gris. En la cabecera (escritorio) y en el menú del móvil.
 */
export function LangSwitch({ className = "" }: { className?: string }) {
  const lang = useLang();
  const t = useDict();
  const path = stripLocale(usePathname());
  return (
    <nav aria-label={t.menu.language} className={`flex items-center gap-[6px] ${className}`}>
      {OPTIONS.map((o, i) => (
        <span key={o.lang} className="flex items-center gap-[6px]">
          {i > 0 && <span aria-hidden>/</span>}
          <Link
            href={localePath(path, o.lang)}
            hrefLang={o.lang}
            lang={o.lang}
            aria-label={o.name}
            aria-current={o.lang === lang ? "true" : undefined}
            className={o.lang === lang ? "" : "opacity-40"}
            scroll={false}
          >
            {o.label}
          </Link>
        </span>
      ))}
    </nav>
  );
}
