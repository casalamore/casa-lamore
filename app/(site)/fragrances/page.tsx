import type { Metadata } from "next";
import { IndexList } from "@/components/IndexList";
import { getFragrances } from "@/lib/content";
import { FRAGRANCES_HREF } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const fragrances = await getFragrances();
  return pageMetadata({
    title: "The fragrances",
    description: `Casa Lamore rituals: ${fragrances.map((f) => `${f.season}, ${f.name.toLowerCase()}`).join("; ")}.`,
    path: FRAGRANCES_HREF,
    image: fragrances[0]?.photo,
  });
}

/**
 * Las fragancias: el índice de los rituales, con la estación, el aroma y su foto
 * (components/IndexList.tsx). Cada uno lleva a su página (app/(site)/fragrances/[slug]).
 */
export default async function FragrancesPage() {
  const fragrances = await getFragrances();
  return <IndexList title="The fragrances" items={fragrances.map((f) => ({ key: f.id, href: f.href, title: f.season, meta: f.name, photo: f.photo }))} />;
}
