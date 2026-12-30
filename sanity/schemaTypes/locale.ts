import { defineArrayMember, defineField, defineType, type Rule } from "sanity";

/**
 * Textos en dos idiomas (traducción por campo, como recomienda Sanity para tiendas: las fotos, los
 * precios y las medidas son los mismos y solo se traducen los textos). Cada texto tiene su caja en
 * español y su caja en inglés, una al lado de la otra (o una debajo de otra, si son largos). En la
 * web, si un idioma está vacío, sale el otro (lib/content.ts): se puede ir traduciendo poco a poco.
 */
export const LANGUAGES = [
  { id: "es", title: "Español" },
  { id: "en", title: "English" },
] as const;

type Localized = { es?: unknown; en?: unknown } | undefined;
const filled = (v: unknown) => (Array.isArray(v) ? v.length > 0 : typeof v === "string" && v.trim() !== "");

/** Obligatorio: al menos uno de los dos idiomas escrito. */
export const requiredLocale = (r: Rule) =>
  r.custom((value: Localized) => (filled(value?.es) || filled(value?.en) ? true : "Escribe al menos uno de los dos idiomas"));

/** Texto corto (nombre, título…): español e inglés, uno al lado del otro. */
export const localeString = defineType({
  name: "localeString",
  title: "Texto",
  type: "object",
  options: { columns: 2 },
  fields: LANGUAGES.map((l) => defineField({ name: l.id, title: l.title, type: "string" })),
  // En una lista (las opciones de una pregunta): el español y, debajo, el inglés.
  preview: { select: { es: "es", en: "en" }, prepare: ({ es, en }) => ({ title: es || en, subtitle: es ? en : undefined }) },
});

/** Texto largo (descripciones, la carta…): español encima e inglés debajo. */
export const localeText = defineType({
  name: "localeText",
  title: "Texto",
  type: "object",
  fields: LANGUAGES.map((l) => defineField({ name: l.id, title: l.title, type: "text", rows: 6 })),
});

/** Contenido de un workshop (texto con negritas, enlaces, fotos y galerías): uno por idioma. */
const CONTENT_MEMBERS = [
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
];

export const localeContent = defineType({
  name: "localeContent",
  title: "Contenido",
  type: "object",
  fields: LANGUAGES.map((l) => defineField({ name: l.id, title: l.title, type: "array", of: CONTENT_MEMBERS })),
});

/** Para las vistas previas del Studio (listas, títulos): el texto en español o, si no hay, en inglés. */
export const previewText = (v: unknown) => {
  if (typeof v === "string") return v;
  const o = (v ?? {}) as { es?: string; en?: string };
  return o.es || o.en || "";
};

/** La URL se saca del nombre en inglés (o, si no hay, en español). */
export const slugSource = (field: string) => (doc: Record<string, unknown>) => {
  const v = doc[field] as { es?: string; en?: string } | string | undefined;
  return typeof v === "string" ? v : v?.en || v?.es || "";
};
