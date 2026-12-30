import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductDetail } from "@/components/ProductDetail";
import { getProduct, getProducts, staticSlugs } from "@/lib/content";
import { localePath, toLang } from "@/lib/i18n";
import { productHref } from "@/lib/navigation";
import { stegaClean } from "next-sanity";
import { pageMetadata, SITE_NAME, siteUrl } from "@/lib/seo";

// La ficha se prepara entera antes de responder: así una que no existe devuelve un 404 de verdad (si
// no, Next.js empieza a responder con un 200 antes de saberlo).
export const ensureStatic = "navigation";

// Toda la ficha depende del producto: se muestra cuando está lista, sin un «cargando» de por medio. La
// colección la precarga entera (prefetch en components/ProductCard.tsx), así que al pulsar ya está.
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs((await getProducts()).map((p) => p.slug));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/product/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const found = await getProduct(slug, toLang(lang));
  if (!found) return {};
  const { product } = found;
  return pageMetadata({
    title: product.name,
    description: product.summary || product.description[0],
    path: productHref(product.slug),
    image: product.image,
    lang: toLang(lang),
  });
}

/** Ficha de producto (components/ProductDetail.tsx), con sus datos para Google (Product). */
export default async function ProductPage({ params }: PageProps<"/[lang]/product/[slug]">) {
  const { lang: raw, slug } = await params;
  const lang = toLang(raw);
  const found = await getProduct(slug, lang);
  if (!found) notFound();
  const { product } = found;
  const url = `${siteUrl()}${localePath(productHref(product.slug), lang)}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.summary || product.description[0] || undefined,
    image: product.photos.map((p) => (p.src.startsWith("/") ? `${siteUrl()}${p.src}` : p.src)),
    url,
    brand: { "@type": "Brand", name: SITE_NAME },
    category: product.collectionName || undefined,
    ...(product.priceCents > 0 && {
      offers: { "@type": "Offer", url, price: (product.priceCents / 100).toFixed(2), priceCurrency: "EUR", availability: "https://schema.org/InStock" },
    }),
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(stegaClean(jsonLd)).replace(/</g, "\\u003c") }} />
      <ProductDetail product={product} number={found.number} lang={lang} />
    </>
  );
}
