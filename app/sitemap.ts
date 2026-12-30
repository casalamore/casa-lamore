import type { MetadataRoute } from "next";
import { getCollections, getFragrances, getProducts, getWorkshops } from "@/lib/content";
import { COLLECTIONS_HREF, FRAGRANCES_HREF, WORKSHOPS_HREF } from "@/lib/navigation";
import { localePath, type Lang } from "@/lib/i18n";
import { siteUrl } from "@/lib/seo";

// sitemap.xml automático: las páginas fijas y las colecciones, productos, fragancias y workshops del
// Studio, cada una en inglés y en español (con la otra como alternativa, para Google).
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [collections, products, fragrances, workshops] = await Promise.all([
    getCollections().catch(() => []),
    getProducts().catch(() => []),
    getFragrances().catch(() => []),
    getWorkshops().catch(() => []),
  ]);
  const full = (path: string, lang: Lang) => `${base}${localePath(path, lang)}`;
  const url = (path: string, priority: number) =>
    (["en", "es"] as const).map((lang) => ({
      url: full(path, lang),
      priority,
      alternates: { languages: { en: full(path, "en"), es: full(path, "es") } },
    }));
  return [
    ...url("/", 1),
    ...url(COLLECTIONS_HREF, 0.9),
    ...collections.flatMap((c) => url(c.href, 0.9)),
    ...products.flatMap((p) => url(p.href, 0.8)),
    ...url(FRAGRANCES_HREF, 0.7),
    ...fragrances.flatMap((f) => url(f.href, 0.6)),
    ...url(WORKSHOPS_HREF, 0.6),
    ...workshops.flatMap((w) => url(w.href, 0.5)),
    ...url("/about", 0.6),
    ...url("/cookies", 0.1),
  ];
}
