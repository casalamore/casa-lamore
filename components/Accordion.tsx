/**
 * Apartados desplegables de la ficha, con el <details> del propio navegador: funcionan con teclado y
 * sin JavaScript. Con el mismo «name», al abrir uno se cierra el otro.
 */
export function Accordion({ items, name }: { items: { title: string; text: string }[]; name: string }) {
  return (
    <div className="font-sans text-[11px] leading-[14px]">
      {items.map((item) => (
        <details key={item.title} name={name} className="accordion border-b-[0.5px] border-black">
          <summary className="pb-[4.5px] pt-[15px] text-muted">{item.title}</summary>
          <p className="whitespace-pre-line pb-[15px] pt-[8px]">{item.text}</p>
        </details>
      ))}
    </div>
  );
}
