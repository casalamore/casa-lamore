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

/** Pregunta propia del formulario de reserva de un workshop (además de nombre, email y teléfono). */
export const bookingQuestion = defineType({
  name: "bookingQuestion",
  title: "Pregunta",
  type: "object",
  fields: [
    defineField({ name: "label", title: "Pregunta", type: "string", validation: (r) => r.required() }),
    defineField({
      name: "kind",
      title: "Tipo de respuesta",
      type: "string",
      initialValue: "short",
      options: {
        list: [
          { title: "Respuesta corta", value: "short" },
          { title: "Párrafo", value: "long" },
          { title: "Una opción", value: "single" },
          { title: "Varias opciones", value: "multi" },
        ],
        layout: "radio",
      },
      validation: (r) => r.required(),
    }),
    defineField({
      name: "options",
      title: "Opciones",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      hidden: ({ parent }) => !["single", "multi"].includes(parent?.kind),
    }),
    defineField({ name: "other", title: "Añadir «Otra» (con texto libre)", type: "boolean", initialValue: false, hidden: ({ parent }) => !["single", "multi"].includes(parent?.kind) }),
    defineField({ name: "required", title: "Obligatoria", type: "boolean", initialValue: false }),
  ],
  preview: {
    select: { title: "label", kind: "kind", required: "required" },
    prepare: ({ title, kind, required }) => ({
      title,
      subtitle: [{ short: "Respuesta corta", long: "Párrafo", single: "Una opción", multi: "Varias opciones" }[kind as string], required && "obligatoria"].filter(Boolean).join(" · "),
    }),
  },
});

/** Workshop: su página, /workshops/<url>. En la lista, del más reciente al más antiguo. */
/** De 07:00 a 22:00, cada 15 minutos. */
const TIMES = Array.from({ length: (22 - 7) * 4 + 1 }, (_, i) => {
  const m = 7 * 60 + i * 15;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

export const workshop = defineType({
  name: "workshop",
  title: "Workshop",
  icon: CalendarIcon,
  type: "document",
  orderings: [{ title: "Fecha", name: "date", by: [{ field: "date", direction: "desc" }] }],
  groups: [
    { name: "content", title: "Contenido", default: true },
    { name: "booking", title: "Reservas" },
  ],
  fields: [
    defineField({ name: "title", title: "Título", type: "string", validation: (r) => r.required(), group: "content" }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: "title", maxLength: 80 }, validation: (r) => r.required(), group: "content" }),
    defineField({ name: "date", title: "Fecha", type: "date", options: { dateFormat: "DD/MM/YYYY" }, validation: (r) => r.required(), group: ["content", "booking"] }),
    // Reserva («Book a place»): el formulario de la página del workshop. Las respuestas, en el panel.
    defineField({ name: "bookingOpen", title: "Reservas abiertas", type: "boolean", initialValue: true, group: "booking" }),
    // Desplegable con las horas cada cuarto de hora («09:30»), en vez de escribirla a mano.
    defineField({ name: "time", title: "Hora", type: "string", group: "booking", options: { list: TIMES } }),
    // Para el evento del calendario que va con la confirmación (sin ella, dura 2 horas).
    defineField({ name: "endTime", title: "Hora de fin", type: "string", group: "booking", options: { list: TIMES } }),
    defineField({ name: "place", title: "Lugar", type: "string", group: "booking" }),
    defineField({ name: "address", title: "Dirección", type: "string", group: "booking" }),
    defineField({ name: "price", title: "Precio (€)", type: "number", validation: (r) => r.min(0), group: "booking" }),
    defineField({
      name: "payments",
      title: "Formas de pago",
      type: "array",
      of: [defineArrayMember({ type: "string" })],
      options: {
        list: [
          { title: "Tarjeta (se paga al reservar, con Stripe)", value: "card" },
          { title: "Efectivo (el día del workshop)", value: "cash" },
        ],
        layout: "grid",
      },
      initialValue: ["card", "cash"],
      group: "booking",
    }),
    defineField({
      name: "questions",
      title: "Preguntas del formulario",
      type: "array",
      of: [defineArrayMember({ type: "bookingQuestion" })],
      group: "booking",
    }),
    { ...photo("cover", "Foto principal"), group: "content" },
    defineField({
      name: "content",
      title: "Contenido",
      type: "array",
      group: "content",
      of: [
        defineArrayMember({
          type: "block",
          // Un solo estilo: el Studio no muestra el desplegable.
          styles: [{ title: "Normal", value: "normal" }],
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
