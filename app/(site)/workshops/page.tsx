import type { Metadata } from "next";
import Link from "next/link";
import { Picture } from "@/components/Picture";
import { getWorkshops } from "@/lib/content";
import { WORKSHOPS_HREF } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const workshops = await getWorkshops();
  return pageMetadata({ title: "Workshops", description: "Casa Lamore workshops in Barcelona: candles, rituals and slow moments together.", path: WORKSHOPS_HREF, image: workshops[0]?.cover });
}

/**
 * Workshops (del Studio, del más reciente al más antiguo): uno debajo de otro, cada uno centrado en
 * horizontal: la foto y debajo «Título — Fecha». Cada uno lleva a su página.
 */
export default async function WorkshopsPage() {
  const workshops = await getWorkshops();
  return (
    <section className="px-[var(--margin)] pb-[100px] pt-[var(--page-top-wide)] lg:pb-[160px]">
      <h1 className="sr-only">Workshops</h1>
      <ul className="grid grid-cols-[minmax(0,1fr)] justify-items-center gap-[90px] lg:gap-[140px]">
        {workshops.map((w, i) => (
          <li key={w.slug}>
            <Link href={w.href} prefetch className="grid justify-items-center text-center">
              <Picture photo={w.cover} preload={i === 0} className="aspect-[4/5] w-[min(72vw,320px)] lg:w-[max(260px,16vw)]" />
              <p className="mt-[20px] text-body">
                {w.title}
                {w.dateLabel && ` — ${w.dateLabel}`}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
