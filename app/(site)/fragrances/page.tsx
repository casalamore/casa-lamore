import type { Metadata } from "next";
import { HorizontalScroll } from "@/components/HorizontalScroll";
import { Picture } from "@/components/Picture";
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
 * Fragancias, con la misma estructura que las colecciones (components/HorizontalScroll.tsx): la fila
 * abajo y, si no cabe entera, se mueve en horizontal al hacer scroll, con la barra de abajo. Cada
 * ritual: «RITUAL 01» y la estación con el aroma; debajo, la foto vertical (2:3).
 * Escritorio: se ven 4 a la vez (cada uno, un cuarto de la pantalla menos las separaciones) y la
 * quinta asoma con el scroll. Fotos de borde a borde y casi juntas (1,4 % del ancho entre ellas),
 * con los textos metidos --margin (alineados con la cabecera). Margen de abajo: 70 px, más en
 * pantallas altas. Si la pantalla es baja y no caben, las fotos se hacen más pequeñas (siguen en
 * 2:3) para que los textos no lleguen a la cabecera. Móvil: uno debajo de otro.
 */
export default async function FragrancesPage() {
  const fragrances = await getFragrances();
  return (
    <section className="flex flex-1 flex-col [container-type:inline-size] [--row-pb:max(calc(var(--margin)*2),calc(16.5svh-70px))] [--item-w:calc((100cqw-1.4vw*3)/4)] [--photo-h:min(calc(var(--item-w)*1.5),calc(100svh-var(--row-pb)-var(--header-h)-var(--margin)-73px))]">
      <h1 className="sr-only">The fragrances</h1>
      <HorizontalScroll className="px-[var(--margin)] pb-[80px] pt-[var(--page-top)] lg:flex lg:h-full lg:w-max lg:items-end lg:px-0 lg:pb-[var(--row-pb)] lg:pt-0">
        <ul className="grid gap-y-[60px] sm:grid-cols-2 sm:gap-x-[var(--margin)] lg:flex lg:gap-x-[1.4vw]">
          {fragrances.map((f, i) => (
            <li key={f.id} className="flex flex-col lg:w-[calc(var(--photo-h)/1.5)] lg:shrink-0">
              <h2 className="text-body uppercase lg:pl-[var(--margin)]">Ritual {f.number}</h2>
              <p className="mb-[27px] mt-[8px] text-body lg:pl-[var(--margin)]">
                {f.season} · {f.name}
              </p>
              <Picture photo={f.photo} preload={i === 0} className="aspect-[2/3] w-full lg:mt-auto" />
            </li>
          ))}
        </ul>
      </HorizontalScroll>
    </section>
  );
}
