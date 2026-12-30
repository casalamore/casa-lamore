import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FragranceDetail } from "@/components/FragranceDetail";
import { getFragrance, getFragrances, staticSlugs } from "@/lib/content";
import { dict, toLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

// Como la ficha de producto: se prepara entera antes de responder (una que no existe da un 404 de verdad).
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs((await getFragrances()).map((f) => f.slug));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/fragrances/[slug]">): Promise<Metadata> {
  const { lang: raw, slug } = await params;
  const lang = toLang(raw);
  const f = await getFragrance(slug, lang);
  if (!f) return {};
  return pageMetadata({
    title: `${f.season} · ${f.name}`,
    description: f.description[0] || dict(lang).meta.fragranceDescription(f.number, f.season, f.name.toLowerCase()),
    path: f.href,
    image: f.photo,
    lang,
  });
}

/** Página de una fragancia (components/FragranceDetail.tsx). */
export default async function FragrancePage({ params }: PageProps<"/[lang]/fragrances/[slug]">) {
  const { lang, slug } = await params;
  const f = await getFragrance(slug, toLang(lang));
  if (!f) notFound();
  return <FragranceDetail fragrance={f} lang={toLang(lang)} />;
}
