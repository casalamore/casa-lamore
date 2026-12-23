import { HorizontalScroll } from "@/components/HorizontalScroll";
import { ProductCard } from "@/components/ProductCard";
import { twoDigits, type Product } from "@/lib/content";

/**
 * Página de productos (todos o los de una colección). Escritorio: los productos en una fila que se
 * mueve en horizontal al hacer scroll (components/HorizontalScroll.tsx), abajo, con el margen general
 * (--margin) a los lados. Debajo, un margen que crece con el alto de la pantalla (--row-pb: 140 px
 * hasta unos 850 de alto, el 16,5 % del alto en pantallas más grandes); ahí va la barra que indica
 * cuánto queda. Arriba a la izquierda, quieto, el título, a la misma altura que «Collections» en la
 * Home y en el desplegable (--page-top). Diseño a 1512: 218 px entre productos; la foto mide
 * el 23,1 % del ancho, sin pasar del alto disponible (siempre por debajo del título).
 * Móvil: el título arriba y los productos uno debajo de otro.
 */
export function ProductRow({ title, items }: { title: string; items: Product[] }) {
  return (
    <section className="flex flex-1 flex-col [--row-pb:max(calc(var(--margin)*4),16.5svh)] [--photo-w:min(23.1vw,calc((100svh-var(--row-pb)-var(--page-top)-45px)*0.75))]">
      <HorizontalScroll
        fixed={
          <h1 className="px-[var(--margin)] pt-[var(--page-top)] eyebrow text-muted lg:absolute lg:left-[var(--margin)] lg:top-[var(--page-top)] lg:z-10 lg:p-0">
            {title}
          </h1>
        }
        className="px-[var(--margin)] pb-[80px] pt-[30px] lg:flex lg:h-full lg:w-max lg:items-end lg:px-[var(--margin)] lg:pb-[var(--row-pb)] lg:pt-0"
      >
        <ul className="grid gap-y-[60px] sm:grid-cols-2 sm:gap-x-[var(--margin)] lg:flex lg:gap-x-[14.4vw]">
          {items.map((p, i) => (
            <ProductCard key={p.slug} product={p} number={twoDigits(i)} />
          ))}
        </ul>
      </HorizontalScroll>
    </section>
  );
}
