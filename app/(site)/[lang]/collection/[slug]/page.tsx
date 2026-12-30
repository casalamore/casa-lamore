import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductRow } from "@/components/ProductRow";
import { getCollection, getCollections, productsOf, staticSlugs } from "@/lib/content";
import { dict, toLang } from "@/lib/i18n";
import { collectionHref } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

// Como la ficha de producto: se prepara entera antes de responder (una colección que no existe da
// un 404 de verdad) y se muestra cuando está lista, sin un «cargando» de por medio.
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs((await getCollections()).map((c) => c.slug));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/collection/[slug]">): Promise<Metadata> {
  const { lang: raw, slug } = await params;
  const lang = toLang(raw);
  const collection = await getCollection(slug, lang);
  if (!collection) return {};
  const items = await productsOf(collection.slug, lang);
  return pageMetadata({
    title: collection.name,
    description: dict(lang).meta.collectionDescription(collection.name, items.map((p) => p.name).join(", ")),
    path: collectionHref(collection.slug),
    image: items[0]?.image,
    lang,
  });
}

/** Una colección: sus productos (components/ProductRow.tsx). */
export default async function CollectionPage({ params }: PageProps<"/[lang]/collection/[slug]">) {
  const { lang: raw, slug } = await params;
  const lang = toLang(raw);
  const collection = await getCollection(slug, lang);
  if (!collection) notFound();
  return <ProductRow title={collection.name} items={await productsOf(collection.slug, lang)} />;
}
