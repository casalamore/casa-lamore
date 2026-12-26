import { HorizontalScroll } from "@/components/HorizontalScroll";
import { ProductCard } from "@/components/ProductCard";
import { twoDigits, type Product } from "@/lib/content";

/**
 * Página de productos (todos o los de una colección). Escritorio: los productos en una fila que se
 * mueve en horizontal al hacer scroll (components/HorizontalScroll.tsx), abajo, con el margen general
 * (--margin) a los lados. Debajo, tanto aire como alto tiene la cabecera (--row-pb); ahí va la
 * barra que indica cuánto queda. Arriba a la izquierda, quieto, el título, a la misma altura que «Collections» en la
 * Home y en el desplegable (--page-top). Diseño a 1512: 218 px entre productos; la foto mide
 * el 23,1 % del ancho, sin pasar del alto disponible (siempre por debajo del título).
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
      <HorizontalScroll
        fixed={
          <h1 className="eyebrow absolute left-[var(--margin)] top-[var(--page-top)] z-10 text-muted">
            {title}
          </h1>
        }
        // Móvil y tableta: la fila abajo de la pantalla, con el alto de la cabecera de aire (65 px) (el título va encima, aparte;
        // el relleno de arriba evita que la fila lo toque en pantallas bajas).
        className="flex min-h-svh flex-col justify-end px-[var(--margin)] pb-[var(--header-h)] pt-[calc(var(--page-top)+28px)] lg:h-full lg:min-h-0 lg:w-max lg:flex-row lg:items-end lg:justify-start lg:pb-[var(--row-pb)] lg:pt-0"
      >
        <ul className={layout.ul}>
          {items.map((p, i) => (
            <ProductCard key={p.slug} product={p} number={twoDigits(i)} className={layout.item} />
          ))}
        </ul>
      </HorizontalScroll>
    </section>
  );
}
