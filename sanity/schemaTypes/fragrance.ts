import { SparklesIcon } from "@sanity/icons/Sparkles";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";
import { photo, photos } from "./blocks";

/** Fragancia («ritual»): «Ritual 01» sale solo, por el orden (se ordenan arrastrando). Su página: /fragrances/<url>. */
export const fragrance = defineType({
  name: "fragrance",
  title: "Fragancia",
  icon: SparklesIcon,
  type: "document",
  orderings: [orderRankOrdering],
  fields: [
    orderRankField({ type: "fragrance" }),
    defineField({ name: "season", title: "Estación", type: "string", validation: (r) => r.required() }),
    defineField({ name: "name", title: "Aroma", type: "string", validation: (r) => r.required() }),
    defineField({ name: "slug", title: "URL", type: "slug", options: { source: "name", maxLength: 60 } }),
    photo("photo", "Foto"),
    defineField({ name: "description", title: "Texto", type: "text", rows: 8 }),
    photos("photos", "Más fotos"),
  ],
  preview: { select: { title: "season", subtitle: "name", media: "photo" } },
});
