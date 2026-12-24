"use client";

import { useRef } from "react";

type Item = { title: string; text: string };

const DURATION = 300;
const EASING = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * Apartados desplegables de la ficha, con el <details> del propio navegador (funcionan con teclado y,
 * sin JavaScript, se abren igual). Al abrir uno se cierra el otro. Se abren y cierran con una
 * animación de altura hecha aquí (Web Animations): la de CSS (::details-content con height auto) no
 * funciona en Safari, y en iPhone se abrían de golpe. A la derecha, «+» cerrado y «−» abierto.
 *
 * El acordeón (en móvil y en escritorio) ocupa siempre el alto que tendría con su apartado más largo abierto: debajo hay copias
 * invisibles, una con cada apartado abierto, en la misma celda. Así al abrir o cerrar no se mueve
 * nada de lo que hay alrededor: ni «Añadir al carrito» de debajo ni, en escritorio, el bloque centrado
 * en vertical.
 */
export function Accordion({ items, name }: { items: Item[]; name: string }) {
  const list = useRef<HTMLDivElement>(null);

  /** Anima el texto de un apartado de una altura a otra; al acabar, `done`. */
  const animate = (details: HTMLDetailsElement, open: boolean) => {
    const body = details.querySelector<HTMLElement>("[data-body]");
    if (!body) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      details.dataset.state = open ? "open" : "closed";
      details.open = open;
      return;
    }
    body.getAnimations().forEach((a) => a.cancel());
    // El estado al momento (para el «+»/«−» y por si se vuelve a pulsar mientras se cierra).
    details.dataset.state = open ? "open" : "closed";
    if (open) {
      details.open = true;
      const h = body.scrollHeight;
      body.animate({ height: ["0px", `${h}px`], opacity: [0, 1] }, { duration: DURATION, easing: EASING });
    } else {
      const h = body.offsetHeight;
      const a = body.animate({ height: [`${h}px`, "0px"], opacity: [1, 0] }, { duration: DURATION, easing: EASING });
      a.onfinish = () => {
        if (details.dataset.state === "closed") details.open = false;
      };
    }
  };

  const toggle = (e: React.MouseEvent<HTMLElement>) => {
    e.preventDefault();
    const details = e.currentTarget.parentElement as HTMLDetailsElement;
    const opening = details.dataset.state !== "open";
    // Los demás, cerrados (solo uno abierto a la vez).
    list.current?.querySelectorAll<HTMLDetailsElement>("details[data-state=open]").forEach((d) => d !== details && animate(d, false));
    animate(details, opening);
  };

  return (
    <div className="grid font-sans text-caption">
      {items.map((open) => (
        <div key={`sizer-${open.title}`} aria-hidden inert className="invisible [grid-area:1/1]">
          {items.map((item) => (
            <div key={item.title} className="hairline-b">
              <div className="pb-[4.5px] pt-[15px]">{item.title}</div>
              {item === open && <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>}
            </div>
          ))}
        </div>
      ))}
      <div ref={list} className="self-start [grid-area:1/1]">
        {items.map((item, i) => (
          <div key={item.title} className="hairline-b">
            {/* El primero, abierto al entrar. */}
            <details name={name} open={i === 0} data-state={i === 0 ? "open" : "closed"} className="accordion group">
              <summary onClick={toggle} className="flex justify-between gap-[15px] pb-[4.5px] pt-[15px] text-muted">
                {item.title}
                <span aria-hidden>
                  <span className="group-data-[state=open]:hidden">+</span>
                  <span className="hidden group-data-[state=open]:inline">−</span>
                </span>
              </summary>
              <div data-body className="overflow-hidden">
                <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>
              </div>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}
