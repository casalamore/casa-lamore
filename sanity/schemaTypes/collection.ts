import { FolderIcon } from "@sanity/icons/Folder";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";
import { previewText, requiredLocale, slugSource } from "./locale";
import { photo } from "./blocks";

/** Colección (Mallorca, Organic…): su página, /collection/<url>, la de todas (/collections) y el menú de colecciones. */
export const collection = defineType({
  name: "collection",
  title: "Colección",
  icon: FolderIcon,
  type: "document",
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: "collection" }),
    defineField({ name: "name", title: "Nombre", type: "localeString", validation: requiredLocale }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: slugSource("name"), maxLength: 60 }, validation: (r) => r.required() }),
    // En la página de las colecciones (/collections). Sin foto: la del primer producto.
    photo("cover", "Foto de portada"),
  ],
  preview: { select: { title: "name", subtitle: "slug.current" }, prepare: ({ title, subtitle }) => ({ title: previewText(title), subtitle: subtitle && `/collection/${subtitle}` }) },
});
