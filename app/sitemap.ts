import type { MetadataRoute } from "next";
import { getCollections, getProducts, getWorkshops } from "@/lib/content";
import { ALL_PRODUCTS_HREF, FRAGRANCES_HREF, WORKSHOPS_HREF } from "@/lib/navigation";
import { siteUrl } from "@/lib/seo";

// sitemap.xml automático: las páginas fijas y las colecciones, productos y workshops del Studio.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const [collections, products, workshops] = await Promise.all([
    getCollections().catch(() => []),
    getProducts().catch(() => []),
    getWorkshops().catch(() => []),
  ]);
  const url = (path: string, priority: number) => ({ url: `${base}${path}`, priority });
  return [
    url("/", 1),
    url(ALL_PRODUCTS_HREF, 0.9),
    ...collections.map((c) => url(c.href, 0.9)),
    ...products.map((p) => url(p.href, 0.8)),
    url(FRAGRANCES_HREF, 0.7),
    url(WORKSHOPS_HREF, 0.6),
    ...workshops.map((w) => url(w.href, 0.5)),
    url("/about", 0.6),
    url("/cookies", 0.1),
  ];
}
