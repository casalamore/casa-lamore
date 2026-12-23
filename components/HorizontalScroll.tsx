"use client";

import { useEffect, useRef } from "react";

/**
 * Fila que se mueve en horizontal con el scroll vertical normal (escritorio, ≥ 1024 px): la página
 * se alarga lo que mide la fila de más, el panel se queda fijo (sticky) y la fila se desplaza según
 * lo bajado. Al llegar al final, la página sigue con normalidad. Si con el teclado se pasa a un
 * enlace que está fuera de la vista, se baja hasta él. Abajo, una barra fina negra (sobre una línea
 * gris clara) indica qué parte de la fila se ve y cuánto queda. En el móvil, scroll normal.

 */
export function HorizontalScroll({
  children,
  fixed,
  className = "",
}: {
  children: React.ReactNode;
  /** Lo que se queda quieto mientras la fila se mueve (p. ej. el nombre de la colección). */
  fixed?: React.ReactNode;
  className?: string;
}) {
  const outer = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const o = outer.current;
    const t = track.current;
    const bar = thumb.current;
    if (!o || !t || !bar) return;
    const desktop = window.matchMedia("(min-width: 1024px)");
    let distance = 0;
    let frame = 0;

    const update = () => {
      frame = 0;
      if (!distance) return;
      const x = Math.min(distance, Math.max(0, -o.getBoundingClientRect().top));
      t.style.transform = `translate3d(${-x}px, 0, 0)`;
      // Barra: tan larga como la parte de la fila que se ve, y avanza con ella.
      const visible = document.documentElement.clientWidth / (document.documentElement.clientWidth + distance);
      bar.style.width = `${visible * 100}%`;
      bar.style.transform = `translateX(${(x / distance) * ((1 - visible) / visible) * 100}%)`;
    };
    const measure = () => {
      if (!desktop.matches) {
        distance = 0;
        o.style.height = "";
        t.style.transform = "";
        bar.parentElement!.hidden = true;
        return;
      }
      distance = Math.max(0, t.scrollWidth - document.documentElement.clientWidth);
      o.style.height = `${window.innerHeight + distance}px`;
      bar.parentElement!.hidden = !distance;
      update();
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // Teclado (Tab): llevar a la vista el producto que recibe el foco. Con el ratón no (al pulsar un
    // producto a medio ver, la fila saltaba un instante antes de cambiar de página).
    const onFocus = (e: FocusEvent) => {
      if (!distance || !(e.target instanceof HTMLElement) || !e.target.matches(":focus-visible")) return;
      const item = e.target.closest("li") ?? e.target;
      const left = item.offsetLeft - parseFloat(getComputedStyle(t).paddingLeft);
      window.scrollTo({ top: o.offsetTop + Math.min(distance, Math.max(0, left)) });
    };

    // Trackpad o ratón con rueda lateral: el gesto horizontal también mueve la fila (la página
    // baja o sube lo mismo que se desliza). El vertical sigue igual.
    const onWheel = (e: WheelEvent) => {
      if (!distance || !desktop.matches || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      const top = o.offsetTop;
      const y = window.scrollY;
      // Solo mientras la fila está en pantalla y le queda recorrido en ese sentido.
      if ((e.deltaX > 0 && y >= top + distance) || (e.deltaX < 0 && y <= top)) return;
      e.preventDefault();
      window.scrollBy({ top: e.deltaX * (e.deltaMode === 1 ? 16 : 1) });
    };

    const resize = new ResizeObserver(measure);
    resize.observe(t);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", measure);
    desktop.addEventListener("change", measure);
    t.addEventListener("focusin", onFocus);
    o.addEventListener("wheel", onWheel, { passive: false });
    measure();
    return () => {
      resize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", measure);
      desktop.removeEventListener("change", measure);
      t.removeEventListener("focusin", onFocus);
      o.removeEventListener("wheel", onWheel);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={outer} className="relative">
      <div className="lg:sticky lg:top-0 lg:h-svh lg:overflow-hidden">
        {fixed}
        <div ref={track} className={`will-change-transform ${className}`}>
          {children}
        </div>
        <div hidden aria-hidden className="absolute inset-x-[var(--margin)] bottom-[var(--margin)] h-px bg-black/10">
          <div ref={thumb} className="h-full bg-black" />
        </div>
      </div>
    </div>
  );
}
