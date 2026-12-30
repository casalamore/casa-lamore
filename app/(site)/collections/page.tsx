import type { Metadata } from "next";
import { IndexList } from "@/components/IndexList";
import { getCollections } from "@/lib/content";
import { COLLECTIONS_HREF } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const collections = await getCollections();
  return pageMetadata({
    title: "Collections",
    description: `Casa Lamore collections: ${collections.map((c) => c.name).join(", ")}.`,
    path: COLLECTIONS_HREF,
    image: collections[0]?.cover,
  });
}

/**
 * Las colecciones, agrupadas (sin los productos): el índice con la foto de portada de cada una (sin
 * portada, la del primer producto) y cuántas velas tiene (components/IndexList.tsx). Lleva a la colección.
 */
export default async function CollectionsPage() {
  const collections = (await getCollections()).filter((c) => c.count > 0);
  return (
    <IndexList
      title="Collections"
      items={collections.map((c) => ({ key: c.slug, href: c.href, title: c.name, meta: `${c.count} ${c.count === 1 ? "candle" : "candles"}`, photo: c.cover }))}
    />
  );
}
