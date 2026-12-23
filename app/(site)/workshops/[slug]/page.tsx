import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Picture } from "@/components/Picture";
import { WorkshopContent } from "@/components/WorkshopContent";
import { getSettings, getWorkshop, getWorkshops, staticSlugs } from "@/lib/content";
import { workshopHref } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

// Como la ficha de producto: entera antes de responder (404 de verdad) y sin «cargando».
export const ensureStatic = "navigation";
export const instant = false;

export async function generateStaticParams() {
  return staticSlugs((await getWorkshops()).map((w) => w.slug));
}

export async function generateMetadata({ params }: PageProps<"/workshops/[slug]">): Promise<Metadata> {
  const w = await getWorkshop((await params).slug);
  return w ? pageMetadata({ title: w.title, description: w.text, path: workshopHref(w.slug), image: w.cover }) : {};
}

/**
 * Un workshop (del Studio), todo centrado en una columna (en escritorio, el 40 % del ancho; en móvil,
 * todo): título y fecha; la foto principal (sin ella, un hueco gris); el contenido, como lo componga
 * Aina en el Studio (components/WorkshopContent.tsx), y «Book a place» (un correo a Casa Lamore con
 * el workshop en el asunto).
 */
export default async function WorkshopPage({ params }: PageProps<"/workshops/[slug]">) {
  const [w, settings] = await Promise.all([getWorkshop((await params).slug), getSettings()]);
  if (!w) notFound();
  const mail = settings.email ? `mailto:${settings.email}?subject=${encodeURIComponent(`Workshop: ${w.title}`)}` : null;
  return (
    <article className="mx-auto grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-[50px] px-[var(--margin)] pb-[100px] pt-[var(--page-top-wide)] text-center lg:w-[calc(40vw+var(--margin)*2)] lg:gap-[70px] lg:pb-[140px]">
      <header>
        <h1 className="text-body">{w.title}</h1>
        {w.dateLabel && <p className="mt-[8px] font-sans text-caption text-muted">{w.dateLabel}</p>}
      </header>
      <Picture photo={w.cover} preload className="aspect-[4/5] w-full" />
      <WorkshopContent value={w.content} />
      {mail && (
        <a href={mail} className="cta">
          Book a place
        </a>
      )}
    </article>
  );
}
