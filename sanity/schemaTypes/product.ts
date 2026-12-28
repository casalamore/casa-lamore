import { PackageIcon } from "@sanity/icons/Package";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineArrayMember, defineField, defineType } from "sanity";
import { photos } from "./blocks";

/** Apartados desplegables de la ficha, ya creados al hacer un producto nuevo. */
const DETAILS = ["Notas olfativas", "La pieza", "Detalles", "Modo de uso"];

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
    defineField({ name: "name", title: "Nombre", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: "name", maxLength: 80 }, validation: (r) => r.required() }),
    defineField({
      name: "collection",
      title: "Colección",
      type: "reference",
      to: [{ type: "collection" }],
      options: { disableNew: true },
      validation: (r) => r.required(),
    }),
    photos("photos", "Fotos"),
    defineField({ name: "summary", title: "Descripción corta", type: "text", rows: 2 }),
    defineField({
      name: "description",
      title: "Descripción",
      type: "text",
      rows: 8,
    }),
    defineField({ name: "price", title: "Precio (€)", type: "number", fieldset: "info", validation: (r) => r.required().min(0) }),
    defineField({ name: "scent", title: "Aroma", type: "string", fieldset: "info" }),
    // También para el envío (con la caja de «Envío y entrega»), como el peso de un producto en Shopify.
    defineField({ name: "weight", title: "Peso de la vela (g)", type: "number", fieldset: "info", validation: (r) => r.required().positive() }),
    defineField({
      name: "details",
      title: "Apartados desplegables",
      type: "array",
      initialValue: DETAILS.map((title) => ({ _type: "detail", title })),
      of: [
        defineArrayMember({
          type: "object",
          name: "detail",
          title: "Apartado",
          fields: [
            defineField({ name: "title", title: "Título", type: "string", validation: (r) => r.required() }),
            defineField({ name: "text", title: "Texto", type: "text", rows: 4 }),
          ],
          preview: { select: { title: "title", subtitle: "text" } },
        }),
      ],
    }),
  ],
  preview: {
    select: { title: "name", collection: "collection.name", price: "price", media: "photos.0" },
    prepare: ({ title, collection, price, media }) => ({ title, subtitle: [collection, price != null ? `${price} €` : null].filter(Boolean).join(" · "), media }),
  },
});
