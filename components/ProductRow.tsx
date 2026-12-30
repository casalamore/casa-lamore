import { HorizontalScroll } from "@/components/HorizontalScroll";
import { NoBounce } from "@/components/NoBounce";
import { ProductCard } from "@/components/ProductCard";
import { RevealInOrder } from "@/components/RevealInOrder";
import { twoDigits, type Product } from "@/lib/content";

/**
 * Página de productos (todos o los de una colección). Escritorio: los productos en una fila que se
 * mueve en horizontal al hacer scroll (components/HorizontalScroll.tsx), abajo, con el margen general
 * (--margin) a los lados. Debajo, tanto aire como alto tiene la cabecera (--row-pb); ahí va la
 * barra que indica cuánto queda. Centrado justo debajo del logo, fijo como la cabecera, el nombre de la colección. Diseño a 1512: 218 px entre productos; la foto mide el 23,1 % del ancho, sin pasar del
 * alto disponible (el nombre de encima nunca llega a la cabecera).
 * Móvil y tableta (MOBILE): «row», los productos en una fila que se desliza en horizontal con el dedo,
 * o «list», uno debajo de otro (en tableta, de dos en dos), como
 * estaba antes. Para volver a la lista basta con cambiar MOBILE.
 */
const MOBILE: "row" | "list" = "row";

const LIST = {
  ul: "grid gap-y-[60px] sm:grid-cols-2 sm:gap-x-[var(--margin)] lg:flex lg:gap-x-[14.4vw]",
  item: "",
};
const ROW = {
  // A todo el ancho (sin el margen de los lados, que pasa a ser relleno: el primero empieza en el
  // margen y la fila llega hasta el borde), sin barra de scroll.
  // Sin encajar al soltar (deslizamiento libre) y dejando pasar el gesto vertical a la página
  // (touch-action pan-x pan-y): con el dedo encima de la fila también se baja. overflow-y-hidden: con
  // overflow-x en auto, el navegador también deja la fila desplazable en vertical si sobresale algo
  // (aunque sea 1 px), y entonces el gesto vertical se lo quedaba la fila y no la página.
  ul: "-mx-[var(--margin)] flex touch-pan-x touch-pan-y gap-x-[52px] overflow-x-auto overflow-y-hidden px-[var(--margin)] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden lg:mx-0 lg:gap-x-[14.4vw] lg:overflow-visible lg:px-0",
  item: "w-[72vw] shrink-0 sm:w-[42vw] lg:w-auto",
};

export function ProductRow({ title, items }: { title: string; items: Product[] }) {
  const layout = MOBILE === "row" ? ROW : LIST;
  return (
    <section className="flex flex-1 flex-col [--row-pb:var(--header-h)] [--photo-w:min(23.1vw,calc((100svh-var(--row-pb)-var(--page-top)-45px)*0.75))]">
      <NoBounce />
      <h1 className="sr-only">{title}</h1>
      <HorizontalScroll
        fixed={
          // El nombre de la colección, fijo como la cabecera y centrado justo debajo del logo (el logo va
          // centrado en la cabecera: desde su mitad, medio logo y unos 10 px más).
          <p aria-hidden className="eyebrow fixed left-1/2 top-[calc(var(--header-h)/2+22px)] z-10 -translate-x-1/2 whitespace-nowrap text-muted">
            {title}
          </p>
        }
        // Móvil y tableta: la fila abajo de la pantalla, con el alto de la cabecera de aire (65 px).
        className="flex min-h-svh flex-col justify-end px-[var(--margin)] pb-[var(--header-h)] pt-[var(--page-top)] lg:h-full lg:min-h-0 lg:w-max lg:flex-row lg:items-end lg:justify-start lg:pb-[var(--row-pb)] lg:pt-0"
      >
        <RevealInOrder>
          <ul className={layout.ul}>
            {items.map((p, i) => (
              <ProductCard key={p.slug} product={p} number={twoDigits(i)} index={i} className={layout.item} />
            ))}
          </ul>
        </RevealInOrder>
      </HorizontalScroll>
    </section>
  );
}
