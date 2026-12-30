import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BookingForm } from "@/components/BookingForm";
import { Picture } from "@/components/Picture";
import { WorkshopContent } from "@/components/WorkshopContent";
import { getWorkshop, getWorkshops, staticSlugs } from "@/lib/content";
import { dict, monthYear, toLang } from "@/lib/i18n";
import { workshopHref } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

// Como la ficha de producto: entera antes de responder (404 de verdad) y sin «cargando».
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs((await getWorkshops()).map((w) => w.slug));
}

export async function generateMetadata({ params }: PageProps<"/[lang]/workshops/[slug]">): Promise<Metadata> {
  const { lang, slug } = await params;
  const w = await getWorkshop(slug, toLang(lang));
  return w ? pageMetadata({ title: w.title, description: w.text, path: workshopHref(w.slug), image: w.cover, lang: toLang(lang) }) : {};
}

/**
 * Un workshop (del Studio), todo centrado en una columna (en escritorio, el 40 % del ancho; en móvil,
 * todo): título y fecha; la foto principal (sin ella, un hueco gris); el contenido, como lo componga
 * Aina en el Studio (components/WorkshopContent.tsx), y la reserva: día, hora, lugar y precio y el
 * formulario «Book a place» (components/BookingForm.tsx), o «Bookings are closed» si Aina las ha
 * cerrado en el Studio.
 */
export default async function WorkshopPage({ params }: PageProps<"/[lang]/workshops/[slug]">) {
  const { lang: raw, slug } = await params;
  const lang = toLang(raw);
  const t = dict(lang).workshop;
  const w = await getWorkshop(slug, lang);
  if (!w) notFound();
  const b = w.booking;
  return (
    <article className="mx-auto grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-[50px] px-[var(--margin)] pb-[100px] pt-[var(--page-top-wide)] text-center lg:w-[calc(40vw+var(--margin)*2)] lg:gap-[70px] lg:pb-[140px]">
      <Picture photo={w.cover} preload className="aspect-[4/5] w-full max-w-[900px]" />
      <header>
        <h1 className="text-menu-sm lg:text-menu">{w.title}</h1>
        {w.date && <p className="mt-[12px] font-sans text-caption text-muted">{monthYear(w.date, lang)}</p>}
      </header>
      <WorkshopContent value={w.content} />
      <section aria-label={t.book} className="grid w-full max-w-[460px] justify-items-center gap-[30px]">
        <h2 className="sr-only">{t.book}</h2>
        {b.open ? (
          <BookingForm workshop={w.slug} questions={b.questions} payments={b.payments} priceCents={b.priceCents} />
        ) : (
          <p className="font-sans text-caption text-muted">{t.closed}</p>
        )}
      </section>
    </article>
  );
}
