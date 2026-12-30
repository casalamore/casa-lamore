import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/Picture";
import { getWorkshops } from "@/lib/content";
import { dict, localePath, monthYear, toLang } from "@/lib/i18n";
import { WORKSHOPS_HREF } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/workshops">): Promise<Metadata> {
  const lang = toLang((await params).lang);
  const t = dict(lang).meta;
  const workshops = await getWorkshops(lang);
  return pageMetadata({ title: t.workshops, description: t.workshopsDescription, path: WORKSHOPS_HREF, image: workshops[0]?.cover, lang });
}

/**
 * Workshops (del Studio, del más reciente al más antiguo): uno debajo de otro, cada uno centrado en
 * horizontal: la foto y debajo «Título — Fecha». Cada uno lleva a su página.
 */
export default async function WorkshopsPage({ params }: PageProps<"/[lang]/workshops">) {
  const lang = toLang((await params).lang);
  const workshops = await getWorkshops(lang);
  return (
    <section className="px-[var(--margin)] pb-[100px] pt-[var(--page-top-wide)] lg:pb-[160px]">
      <h1 className="sr-only">{dict(lang).meta.workshops}</h1>
      <ul className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-[90px] lg:gap-[140px]">
        {workshops.map((w, i) => (
          <li key={w.slug}>
            <Link href={localePath(w.href, lang)} prefetch className="grid justify-items-center text-center">
              <Picture photo={w.cover} preload={i === 0} className="aspect-[4/5] w-[min(72vw,320px)] lg:w-[max(260px,16vw)]" />
              <p className="mt-[20px] text-body">
                {w.title}
                {w.date && ` — ${monthYear(w.date, lang)}`}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
