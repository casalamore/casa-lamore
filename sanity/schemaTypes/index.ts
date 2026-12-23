import { type SchemaTypeDefinition } from "sanity";
import { collection } from "./collection";
import { fragrance } from "./fragrance";
import { aboutPage, homePage, settings } from "./pages";
import { product } from "./product";
import { gallery, workshop } from "./workshop";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, collection, fragrance, workshop, gallery, homePage, aboutPage, settings],
};
