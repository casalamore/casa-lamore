"use client";

import { useRef, useState } from "react";
import { useDict } from "@/lib/use-lang";

/**
 * Fotos que se pasan en horizontal: con el dedo o pulsando la foto (va a la siguiente; desde la
 * última, a la primera). Con ratón o trackpad no se desliza: solo al pulsar. Si hay más de una, abajo a la izquierda «1 / 3». Ocupa el alto y
 * el ancho de su caja (className); cada hijo es una foto que la llena.
 */
export function Slider({ children, className = "" }: { children: React.ReactNode[]; className?: string }) {
  const track = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const t = useDict();
  const many = children.length > 1;
  const go = (i: number) => {
    const el = track.current;
    if (el) el.scrollTo({ left: (i % children.length) * el.clientWidth, behavior: "smooth" });
  };
  return (
    <div className={`relative ${className}`}>
      <div
        ref={track}
        onScroll={(e) => setCurrent(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain pointer-fine:overflow-x-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children.map((child, i) =>
          many ? (
            <button
              key={i}
              type="button"
              aria-label={t.slider(((i + 1) % children.length) + 1, children.length)}
              onClick={() => go(i + 1)}
              className="h-full w-full shrink-0 snap-start"
            >
              {child}
            </button>
          ) : (
            <div key={i} className="h-full w-full shrink-0">
              {child}
            </div>
          ),
        )}
      </div>
      {many && (
        <p aria-live="polite" className="pointer-events-none absolute bottom-[var(--margin)] left-[var(--margin)] font-sans text-caption">
          {current + 1} / {children.length}
        </p>
      )}
    </div>
  );
}
