import type { Metadata } from "next";
import { IndexList } from "@/components/IndexList";
import { getFragrances } from "@/lib/content";
import { FRAGRANCES_HREF } from "@/lib/navigation";
import { dict, toLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/fragrances">): Promise<Metadata> {
  const lang = toLang((await params).lang);
  const t = dict(lang).meta;
  const fragrances = await getFragrances(lang);
  return pageMetadata({
    title: t.fragrances,
    description: t.fragrancesDescription(fragrances.map((f) => `${f.season}, ${f.name.toLowerCase()}`).join("; ")),
    path: FRAGRANCES_HREF,
    image: fragrances[0]?.photo,
    lang,
  });
}

/**
 * Las fragancias: el índice de los rituales, con la estación, el aroma y su foto
 * (components/IndexList.tsx). Cada uno lleva a su página (app/(site)/fragrances/[slug]).
 */
export default async function FragrancesPage({ params }: PageProps<"/[lang]/fragrances">) {
  const lang = toLang((await params).lang);
  const fragrances = await getFragrances(lang);
  return <IndexList title={dict(lang).meta.fragrances} items={fragrances.map((f) => ({ key: f.id, href: f.href, title: f.season, meta: f.name, photo: f.photo }))} />;
}
