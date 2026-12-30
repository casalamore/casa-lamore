import type { Metadata } from "next";
import { IndexList } from "@/components/IndexList";
import { getCollections } from "@/lib/content";
import { COLLECTIONS_HREF } from "@/lib/navigation";
import { dict, toLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/collections">): Promise<Metadata> {
  const lang = toLang((await params).lang);
  const t = dict(lang).meta;
  const collections = await getCollections(lang);
  return pageMetadata({
    title: t.collections,
    description: t.collectionsDescription(collections.map((c) => c.name).join(", ")),
    path: COLLECTIONS_HREF,
    image: collections[0]?.cover,
    lang,
  });
}

/**
 * Las colecciones, agrupadas (sin los productos): el índice con la foto de portada de cada una (sin
 * portada, la del primer producto) y cuántas velas tiene (components/IndexList.tsx). Lleva a la colección.
 */
export default async function CollectionsPage({ params }: PageProps<"/[lang]/collections">) {
  const lang = toLang((await params).lang);
  const t = dict(lang);
  const collections = (await getCollections(lang)).filter((c) => c.count > 0);
  return (
    <IndexList
      title={t.meta.collections}
      items={collections.map((c) => ({ key: c.slug, href: c.href, title: c.name, meta: t.candles(c.count), photo: c.cover }))}
    />
  );
}
