import Link from "next/link";
import { ALL_PRODUCTS_HREF, collectionHref, FRAGRANCES_HREF, type MenuData } from "@/lib/navigation";

/**
 * «Collections» (lleva a todos los productos) con las colecciones, y «The fragrances» (lleva a
 * todas las fragancias) con cada fragancia (también lleva a las fragancias; no tienen ficha propia).
 * Del Studio, en su orden. En la Home va en blanco sobre las fotos (light) y en el desplegable de
 * «Explore the collection», en negro sobre el crema (dark).
 */
export function CollectionsMenu({
  tone,
  collections,
  fragrances,
  onNavigate,
}: Pick<MenuData, "collections" | "fragrances"> & { tone: "light" | "dark"; onNavigate?: () => void }) {
  const muted = tone === "light" ? "text-white/70" : "text-muted";
  return (
    <div className={tone === "light" ? "text-white" : "text-black"}>
      <h2 className={`eyebrow ${tone === "dark" ? muted : ""}`}>
        <Link href={ALL_PRODUCTS_HREF} onClick={onNavigate}>
          Collections
        </Link>
      </h2>
      <ul className="mt-[24px]">
        {collections.map((c, i) => (
          <li key={c.slug} className="menu-item">
            <Link href={collectionHref(c.slug)} onClick={onNavigate}>
              {String(i + 1).padStart(3, "0")}. {c.name}
            </Link>
          </li>
        ))}
      </ul>
      {fragrances.length > 0 && (
        <>
          <h2 className={`eyebrow mt-[96px] ${muted}`}>
            <Link href={FRAGRANCES_HREF} onClick={onNavigate}>
              The fragrances
            </Link>
          </h2>
          <ul className="mt-[28px]">
            {fragrances.map((f) => (
              <li key={f.id} className="menu-item">
                <Link href={FRAGRANCES_HREF} onClick={onNavigate}>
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
