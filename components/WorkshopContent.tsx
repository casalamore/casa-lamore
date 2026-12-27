import { PortableText, type PortableTextComponents } from "next-sanity";
import { Picture } from "@/components/Picture";
import { Slider } from "@/components/Slider";
import type { WorkshopBlock } from "@/lib/content";

/**
 * El contenido de un workshop (texto enriquecido del Studio), centrado: párrafos, listas y enlaces. Más pequeñas que la foto principal (del ancho del formulario de reserva): una
 * foto sola, sin recortar; varias
 * seguidas, de dos en dos, una al lado de la otra (si sobra una, al final a todo el ancho). La
 * galería (del mismo ancho), como la de la ficha de producto: se pasan con el dedo o pulsando, con «1 / 4».
 */
const components: PortableTextComponents = {
  block: {
    // Todo como texto normal (los «Pequeño» y «Subtítulo» de antes, también).
    normal: ({ children }) => <p className="w-full max-w-[900px] whitespace-pre-line text-body">{children}</p>,
    small: ({ children }) => <p className="w-full max-w-[900px] whitespace-pre-line text-body">{children}</p>,
    h2: ({ children }) => <p className="w-full max-w-[900px] whitespace-pre-line text-body">{children}</p>,
  },
  list: { bullet: ({ children }) => <ul className="grid w-full max-w-[900px] gap-[6px] text-body">{children}</ul> },
  listItem: { bullet: ({ children }) => <li>{children}</li> },
  marks: {
    link: ({ value, children }) => {
      const href = (value as { href?: string } | undefined)?.href ?? "";
      const external = /^https?:/.test(href);
      return (
        <a href={href} className="underline decoration-[0.5px] underline-offset-[3px]" {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
          {children}
        </a>
      );
    },
  },
  types: {
    photos: ({ value }: { value: Extract<WorkshopBlock, { _type: "photos" }> }) => {
      const { photos } = value;
      if (photos.length === 1) return <Picture photo={photos[0]} className="h-auto w-full max-w-[460px] my-[31px] first:mt-0 last:mb-0 lg:my-[51px]" />;
      const lone = photos.length % 2 === 1;
      return (
        <div className="grid w-full max-w-[460px] grid-cols-2 gap-[var(--margin)] my-[31px] first:mt-0 last:mb-0 lg:my-[51px]">
          {photos.map((p, i) =>
            lone && i === photos.length - 1 ? (
              <Picture key={i} photo={p} className="col-span-2 h-auto w-full" />
            ) : (
              <Picture key={i} photo={p} className="aspect-[4/5] w-full" />
            ),
          )}
        </div>
      );
    },
    gallery: ({ value }: { value: Extract<WorkshopBlock, { _type: "gallery" }> }) => (
      <Slider className="aspect-[4/5] w-full max-w-[460px] my-[31px] first:mt-0 last:mb-0 lg:my-[51px]">
        {value.photos.map((p, i) => (
          <Picture key={i} photo={p} className="h-full w-full" />
        ))}
      </Slider>
    ),
  },
};

export function WorkshopContent({ value }: { value: WorkshopBlock[] }) {
  if (!value.length) return null;
  // Entre párrafos, una línea en blanco; alrededor de las fotos y galerías, el mismo aire que entre
  // los bloques de la página.
  return (
    <div className="grid w-full grid-cols-[minmax(0,1fr)] justify-items-center gap-[19px]">
      <PortableText value={value} components={components} />
    </div>
  );
}
