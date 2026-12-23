import { PortableText, type PortableTextComponents } from "next-sanity";
import { Picture } from "@/components/Picture";
import { Slider } from "@/components/Slider";
import type { WorkshopBlock } from "@/lib/content";

/**
 * El contenido de un workshop (texto enriquecido del Studio), centrado: párrafos, texto pequeño,
 * subtítulos, listas y enlaces. Una foto sola, a todo el ancho de la columna y sin recortar; varias
 * seguidas, de dos en dos, una al lado de la otra (si sobra una, al final a todo el ancho). La
 * galería, como la de la ficha de producto: se pasan con el dedo o pulsando, con «1 / 4».
 */
const components: PortableTextComponents = {
  block: {
    normal: ({ children }) => <p className="max-w-[460px] whitespace-pre-line text-body">{children}</p>,
    small: ({ children }) => <p className="max-w-[400px] whitespace-pre-line font-sans text-caption">{children}</p>,
    h2: ({ children }) => <h2 className="text-body">{children}</h2>,
  },
  list: { bullet: ({ children }) => <ul className="grid max-w-[460px] gap-[6px] text-body">{children}</ul> },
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
      if (photos.length === 1) return <Picture photo={photos[0]} className="h-auto w-full" />;
      const lone = photos.length % 2 === 1;
      return (
        <div className="grid w-full grid-cols-2 gap-[var(--margin)]">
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
      <Slider className="aspect-[4/5] w-full">
        {value.photos.map((p, i) => (
          <Picture key={i} photo={p} className="h-full w-full" />
        ))}
      </Slider>
    ),
  },
};

export function WorkshopContent({ value }: { value: WorkshopBlock[] }) {
  return <PortableText value={value} components={components} />;
}
