import { PackageIcon } from "@sanity/icons/Package";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineArrayMember, defineField, defineType } from "sanity";
import { photos } from "./blocks";
import { previewText, requiredLocale, slugSource } from "./locale";

/** Apartados desplegables de la ficha, ya creados al hacer un producto nuevo (en los dos idiomas). */
const DETAILS = [
  { es: "Notas olfativas", en: "Scent notes" },
  { es: "La pieza", en: "The piece" },
  { es: "Detalles", en: "Details" },
  { es: "Modo de uso", en: "How to use" },
];

/**
 * Producto (vela). Todo en una sola página, de arriba abajo como en la ficha de la web: nombre,
 * colección, fotos, textos, precio y apartados. El número de la ficha («No. 01») sale solo, por el
 * orden dentro de su colección (se ordenan arrastrando en «Productos»).
 */
export const product = defineType({
  name: "product",
  title: "Producto",
  icon: PackageIcon,
  type: "document",
  orderings: [orderRankOrdering],
  fieldsets: [{ name: "info", title: "Datos", options: { columns: 2 } }],
  fields: [
    orderRankField({ type: "product" }),
    // El nombre es el mismo en los dos idiomas (Deià, Sóller…): un solo campo.
    defineField({ name: "name", title: "Nombre", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: slugSource("name"), maxLength: 80 }, validation: (r) => r.required() }),
    defineField({
      name: "collection",
      title: "Colección",
      type: "reference",
      to: [{ type: "collection" }],
      options: { disableNew: true },
      validation: (r) => r.required(),
    }),
    photos("photos", "Fotos"),
    defineField({ name: "summary", title: "Descripción corta", type: "localeText" }),
    defineField({ name: "description", title: "Descripción", type: "localeText" }),
    defineField({ name: "price", title: "Precio (€)", type: "number", fieldset: "info", validation: (r) => r.required().min(0) }),
    defineField({ name: "scent", title: "Aroma", type: "localeString" }),
    // También para el envío (con la caja de «Envío y entrega»), como el peso de un producto en Shopify.
    defineField({ name: "weight", title: "Peso de la vela (g)", type: "number", fieldset: "info", validation: (r) => r.required().positive() }),
    defineField({
      name: "details",
      title: "Apartados desplegables",
      type: "array",
      initialValue: DETAILS.map((title) => ({ _type: "detail", title: { _type: "localeString", ...title } })),
      of: [
        defineArrayMember({
          type: "object",
          name: "detail",
          title: "Apartado",
          fields: [
            defineField({ name: "title", title: "Título", type: "localeString", validation: requiredLocale }),
            defineField({ name: "text", title: "Texto", type: "localeText" }),
          ],
          preview: { select: { title: "title", subtitle: "text" }, prepare: ({ title, subtitle }) => ({ title: previewText(title), subtitle: previewText(subtitle) }) },
        }),
      ],
    }),
  ],
  preview: {
    select: { title: "name", collection: "collection.name", price: "price", media: "photos.0" },
    prepare: ({ title, collection, price, media }) => ({
      title: previewText(title),
      subtitle: [previewText(collection), price != null ? `${price} €` : null].filter(Boolean).join(" · "),
      media,
    }),
  },
});
