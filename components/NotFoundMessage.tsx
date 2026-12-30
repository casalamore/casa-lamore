"use client";

import { useDict } from "@/lib/use-lang";
import { LocalLink as Link } from "./LocalLink";

/** Página no encontrada, en el centro de la pantalla (en el idioma de la dirección). */
export function NotFoundMessage() {
  const t = useDict().notFound;
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[15px]">
      <h1 className="text-body">{t.title}</h1>
      <Link href="/collections" className="cta">
        {t.cta}
      </Link>
    </div>
  );
}
