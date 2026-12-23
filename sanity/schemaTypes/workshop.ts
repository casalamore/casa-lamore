import { CalendarIcon } from "@sanity/icons/Calendar";
import { ImagesIcon } from "@sanity/icons/Images";
import { defineArrayMember, defineField, defineType } from "sanity";
import { photo, photos } from "./blocks";

/** Galería (en el contenido de un workshop): fotos que se pasan, como en la ficha de producto. */
export const gallery = defineType({
  name: "gallery",
  title: "Galería",
  icon: ImagesIcon,
  type: "object",
  fields: [photos("photos", "Fotos")],
  preview: {
    select: { photos: "photos" },
    prepare: ({ photos }: { photos?: unknown[] }) => ({ title: "Galería", subtitle: photos?.length ? `${photos.length} fotos` : undefined, media: ImagesIcon }),
  },
});

/** Workshop: su página, /workshops/<url>. En la lista, del más reciente al más antiguo. */
export const workshop = defineType({
  name: "workshop",
  title: "Workshop",
  icon: CalendarIcon,
  type: "document",
  orderings: [{ title: "Fecha", name: "date", by: [{ field: "date", direction: "desc" }] }],
  fields: [
    defineField({ name: "title", title: "Título", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: "title", maxLength: 80 }, validation: (r) => r.required() }),
    defineField({ name: "date", title: "Fecha", type: "date", options: { dateFormat: "DD/MM/YYYY" }, validation: (r) => r.required() }),
    photo("cover", "Foto principal"),
    defineField({
      name: "content",
      title: "Contenido",
      type: "array",
      of: [
        defineArrayMember({
          type: "block",
          styles: [
            { title: "Normal", value: "normal" },
            { title: "Pequeño", value: "small" },
            { title: "Subtítulo", value: "h2" },
          ],
          lists: [{ title: "Lista", value: "bullet" }],
          marks: {
            decorators: [
              { title: "Negrita", value: "strong" },
              { title: "Cursiva", value: "em" },
            ],
            annotations: [
              defineArrayMember({
                name: "link",
                title: "Enlace",
                type: "object",
                fields: [defineField({ name: "href", title: "Dirección", type: "url", validation: (r) => r.uri({ scheme: ["http", "https", "mailto"] }) })],
              }),
            ],
          },
        }),
        defineArrayMember({ type: "image", title: "Foto", options: { hotspot: true } }),
        defineArrayMember({ type: "gallery" }),
      ],
    }),
  ],
  preview: {
    select: { title: "title", date: "date", media: "cover" },
    prepare: ({ title, date, media }) => ({ title, subtitle: date ? new Date(date).toLocaleDateString("es-ES", { month: "long", year: "numeric" }) : undefined, media }),
  },
});
