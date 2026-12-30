"use client";

import { LocalLink as Link } from "./LocalLink";
import { useState } from "react";
import { Picture } from "@/components/Picture";
import type { Photo } from "@/lib/sanity/image";

export type IndexItem = { key: string; href: string; title: string; meta: string; photo: Photo | null };

/**
 * Índice de las colecciones o de las fragancias. Escritorio: la lista a la izquierda, centrada en
 * vertical (número, nombre en mayúsculas y un dato en gris), y a la derecha una sola foto grande (2:3),
 * la del que tiene el ratón encima (o el foco); al principio, la del primero. Los nombres, en
 * negro; al pasar por encima, en gris. Móvil y tableta: uno debajo de otro, cada uno con su foto.
 */
export function IndexList({ title, items }: { title: string; items: IndexItem[] }) {
  const [active, setActive] = useState(0);
  return (
    <section className="flex flex-1 flex-col px-[var(--margin)] pb-[80px] pt-[var(--page-top)] lg:min-h-svh lg:flex-row lg:items-center lg:justify-center lg:gap-[clamp(40px,8vw,160px)] lg:pb-[var(--margin)] lg:pt-[calc(var(--header-h)+var(--margin))]">
      <h1 className="sr-only">{title}</h1>
      <ul className="grid gap-y-[60px] lg:w-[min(36vw,480px)] lg:gap-y-[14px]">
        {items.map((it, i) => (
          <li key={it.key}>
            <Link
              href={it.href}
              onPointerEnter={() => setActive(i)}
              onFocus={() => setActive(i)}
              className="group grid gap-[14px] transition-colors duration-300 hover:text-muted focus-visible:text-muted lg:flex lg:items-baseline lg:gap-[19px]"
              data-no-hover
            >
              <span className="flex items-baseline gap-[19px]">
                <span className="text-body">{String(i + 1).padStart(2, "0")}</span>
                <span className="text-menu-sm uppercase lg:text-menu">{it.title}</span>
              </span>
              <span className="font-sans text-caption text-muted lg:ml-auto">{it.meta}</span>
              {/* Móvil y tableta: la foto de cada uno, debajo. */}
              <Picture photo={it.photo} preload={i === 0} className="aspect-[2/3] w-full sm:w-2/3 lg:hidden" />
            </Link>
          </li>
        ))}
      </ul>
      {/* Escritorio: la foto del que se señala, todas apiladas y cambiando con un fundido. */}
      <div className="relative hidden aspect-[2/3] w-[min(30vw,calc((100svh-var(--header-h)-var(--margin)*2)/1.5))] shrink-0 lg:block">
        {items.map((it, i) => (
          <Picture
            key={it.key}
            photo={it.photo}
            preload={i === 0}
            className={`absolute inset-0 h-full w-full transition-opacity duration-500 ${active === i ? "opacity-100" : "opacity-0"}`}
          />
        ))}
      </div>
    </section>
  );
}
