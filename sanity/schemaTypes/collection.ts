import { FolderIcon } from "@sanity/icons/Folder";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";

/** Colección (Mallorca, Organic…): su página, /collection/<url>, y el menú de colecciones. */
export const collection = defineType({
  name: "collection",
  title: "Colección",
  icon: FolderIcon,
  type: "document",
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: "collection" }),
    defineField({ name: "name", title: "Nombre", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: "name", maxLength: 60 }, validation: (r) => r.required() }),
  ],
  preview: { select: { title: "name", subtitle: "slug.current" }, prepare: ({ title, subtitle }) => ({ title, subtitle: subtitle && `/collection/${subtitle}` }) },
});
