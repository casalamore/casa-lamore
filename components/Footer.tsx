"use client";

import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import type { MenuData } from "@/lib/navigation";
import { useDict } from "@/lib/use-lang";
import { LocalLink as Link } from "./LocalLink";

/**
 * Pie de la web: tres columnas sin título, con una línea fina encima (en móvil, una debajo de otra). En todas
 * las páginas menos la Home, que es solo el menú sobre marrón a pantalla completa.
 */
export function Footer({ contact }: { contact: MenuData["contact"] }) {
  const t = useDict().footer;
  if (stripLocale(usePathname()) === "/") return null;
  const columns = [
    {
      title: "Casa Lamore",
      items: [
        <Link key="about" href="/about">{t.about}</Link>,
        <Link key="workshops" href="/workshops">{t.workshops}</Link>,
        <Link key="cookies" href="/cookies">{t.cookies}</Link>,
      ],
    },
    {
      title: "Contact",
      items: [
        contact.email && (
          <a key="email" href={`mailto:${contact.email}`}>
            {t.mail}
          </a>
        ),
        contact.instagram && (
          <a key="instagram" href={contact.instagram} target="_blank" rel="noopener noreferrer">
            Instagram
          </a>
        ),
      ].filter(Boolean) as React.ReactElement[],
    },
    {
      title: "Studio",
      items: [
        contact.place && <span key="place">{contact.place}</span>,
        <a key="credit" href="https://www.instagram.com/donthillhere/" target="_blank" rel="noopener noreferrer" className="text-black/30">
          {t.credit}
        </a>,
      ].filter(Boolean) as React.ReactElement[],
    },
  ];
  // Móvil: el mismo espacio encima y debajo de cada línea (14 px).
  return (
    <footer className="grid gap-y-[14px] bg-cream px-[var(--margin)] pb-[24px] pt-[60px] font-sans text-[13px] leading-[17px] text-black lg:grid-cols-3 lg:gap-x-[var(--margin)] lg:pb-[40px] lg:pt-[120px]">
      {columns.map((c) => (
        <div key={c.title} className="border-t-[0.5px] border-black pt-[14px] lg:pt-[22px]">
          <ul className="grid justify-items-start gap-[4px]">
            {c.items.map((item) => (
              <li key={item.key}>{item}</li>
            ))}
          </ul>
        </div>
      ))}
    </footer>
  );
}
