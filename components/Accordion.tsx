"use client";

import { useState } from "react";

type Item = { title: string; text: string };

/**
 * Apartados desplegables de la ficha: uno abierto a la vez (el primero, al entrar). A la derecha,
 * «+» cerrado y «−» abierto. La animación es solo CSS: cada texto va en una rejilla cuya fila pasa
 * de 0 a su alto (grid-template-rows 0fr → 1fr), suave y igual en todos los navegadores.
 *
 * El acordeón ocupa siempre el alto que tendría con su apartado más largo abierto: debajo hay copias
 * invisibles, una con cada apartado abierto, en la misma celda. Así al abrir o cerrar no se mueve
 * nada de lo que hay alrededor: ni «Añadir al carrito» de debajo ni, en escritorio, el bloque
 * centrado en vertical.
 */
export function Accordion({ items }: { items: Item[]; name?: string }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="grid font-sans text-caption">
      {items.map((sized) => (
        <div key={`sizer-${sized.title}`} aria-hidden inert className="invisible [grid-area:1/1]">
          {items.map((item) => (
            <div key={item.title} className="hairline-b">
              <div className="pb-[4.5px] pt-[15px]">{item.title}</div>
              {item === sized && <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>}
            </div>
          ))}
        </div>
      ))}
      <div className="self-start [grid-area:1/1]">
        {items.map((item, i) => {
          const isOpen = open === i;
          const id = `accordion-${i}`;
          return (
            <div key={item.title} className="hairline-b">
              <button
                type="button"
                data-no-hover
                aria-expanded={isOpen}
                aria-controls={id}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full justify-between gap-[15px] pb-[4.5px] pt-[15px] text-left text-muted"
              >
                {item.title}
                <span aria-hidden>{isOpen ? "−" : "+"}</span>
              </button>
              <div
                id={id}
                className={`grid transition-[grid-template-rows,opacity] duration-500 ease-in-out motion-reduce:transition-none ${isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"}`}
              >
                <div className="min-h-0 overflow-hidden">
                  <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
