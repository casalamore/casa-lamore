import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { FragranceDetail } from "@/components/FragranceDetail";
import { getFragrance, getFragrances, staticSlugs } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

// Como la ficha de producto: se prepara entera antes de responder (una que no existe da un 404 de verdad).
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs((await getFragrances()).map((f) => f.slug));
}

export async function generateMetadata({ params }: PageProps<"/fragrances/[slug]">): Promise<Metadata> {
  const f = await getFragrance((await params).slug);
  if (!f) return {};
  return pageMetadata({
    title: `${f.season} · ${f.name}`,
    description: f.description[0] || `Ritual ${f.number}: ${f.season}, ${f.name.toLowerCase()}. A Casa Lamore fragrance.`,
    path: f.href,
    image: f.photo,
  });
}

/** Página de una fragancia (components/FragranceDetail.tsx). */
export default async function FragrancePage({ params }: PageProps<"/fragrances/[slug]">) {
  const f = await getFragrance((await params).slug);
  if (!f) notFound();
  return <FragranceDetail fragrance={f} />;
}
