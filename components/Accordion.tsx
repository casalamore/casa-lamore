type Item = { title: string; text: string };

/**
 * Apartados desplegables de la ficha, con el <details> del propio navegador: funcionan con teclado y
 * sin JavaScript. Con el mismo «name», al abrir uno se cierra el otro.
 *
 * En escritorio, el acordeón ocupa siempre el alto que tendría con su apartado más largo abierto: debajo hay copias
 * invisibles, una con cada apartado abierto, en la misma celda. Así al abrir o cerrar no se mueve
 * nada de lo que hay alrededor (el bloque está centrado en vertical).
 */
export function Accordion({ items, name }: { items: Item[]; name: string }) {
  return (
    <div className="grid font-sans text-caption">
      {items.map((open) => (
        <div key={`sizer-${open.title}`} aria-hidden inert className="invisible [grid-area:1/1] max-lg:hidden">
          {items.map((item) => (
            <div key={item.title} className="border-b-[0.5px] border-black">
              <div className="pb-[4.5px] pt-[15px]">{item.title}</div>
              {item === open && <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>}
            </div>
          ))}
        </div>
      ))}
      <div className="self-start [grid-area:1/1]">
        {items.map((item) => (
          // La línea va en un <div> alrededor y no en el propio <details>: Safari en iPhone a veces no
          // pintaba la del primero.
          <div key={item.title} className="border-b-[0.5px] border-black">
            <details name={name} className="accordion group">
              {/* A la derecha, «+» cerrado y «−» abierto. */}
              <summary className="flex justify-between gap-[15px] pb-[4.5px] pt-[15px] text-muted">
                {item.title}
                <span aria-hidden className="text-black">
                  <span className="group-open:hidden">+</span>
                  <span className="hidden group-open:inline">−</span>
                </span>
              </summary>
              <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>
            </details>
          </div>
        ))}
      </div>
    </div>
  );
}
