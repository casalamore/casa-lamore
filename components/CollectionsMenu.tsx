"use client";

import { useDict } from "@/lib/use-lang";
import { LocalLink as Link } from "./LocalLink";
import { COLLECTIONS_HREF, collectionHref, FRAGRANCES_HREF, type MenuData } from "@/lib/navigation";

/**
 * «Collections» (lleva a la página de las colecciones) con cada colección, y «The fragrances» (lleva a
 * todas las fragancias) con cada fragancia (a su página).
 * Del Studio, en su orden. En la Home va en blanco sobre las fotos (light) y en el desplegable de
 * «Explore the collection», en negro sobre el crema (dark).
 */
export function CollectionsMenu({
  tone,
  collections,
  fragrances,
  onNavigate,
}: Pick<MenuData, "collections" | "fragrances"> & { tone: "light" | "dark"; /** Solo desde el menú de la cabecera (componente de cliente); en la Home (servidor) no se pasa. */
  onNavigate?: (href: string) => void }) {
  const t = useDict().menu;
  const muted = tone === "light" ? "text-white/70" : "text-muted";
  return (
    <div className={tone === "light" ? "text-white" : "text-black"}>
      <h2 className={`eyebrow ${tone === "dark" ? muted : ""}`}>
        <Link href={COLLECTIONS_HREF} onClick={onNavigate && (() => onNavigate(COLLECTIONS_HREF))}>
          {t.collections}
        </Link>
      </h2>
      <ul className="mt-[24px]">
        {collections.map((c, i) => (
          <li key={c.slug} className="menu-item">
            <Link href={collectionHref(c.slug)} onClick={onNavigate && (() => onNavigate(collectionHref(c.slug)))}>
              {String(i + 1).padStart(3, "0")}. {c.name}
            </Link>
          </li>
        ))}
      </ul>
      {fragrances.length > 0 && (
        <>
          <h2 className={`eyebrow mt-[56px] ${muted}`}>
            <Link href={FRAGRANCES_HREF} onClick={onNavigate && (() => onNavigate(FRAGRANCES_HREF))}>
              {t.fragrances}
            </Link>
          </h2>
          <ul className="mt-[28px]">
            {fragrances.map((f) => (
              <li key={f.id} className="menu-item">
                <Link href={f.href} onClick={onNavigate && (() => onNavigate(f.href))}>
                  {f.season} · {f.name}
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}
