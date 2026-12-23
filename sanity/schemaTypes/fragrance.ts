import { SparklesIcon } from "@sanity/icons/Sparkles";
import { orderRankField, orderRankOrdering } from "@sanity/orderable-document-list";
import { defineField, defineType } from "sanity";
import { photo } from "./blocks";

/** Fragancia («ritual»): «Ritual 01» sale solo, por el orden (se ordenan arrastrando). */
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
    photo("photo", "Foto"),
  ],
  preview: { select: { title: "season", subtitle: "name", media: "photo" } },
});
