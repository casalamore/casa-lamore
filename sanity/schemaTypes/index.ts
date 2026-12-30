import { type SchemaTypeDefinition } from "sanity";
import { collection } from "./collection";
import { fragrance } from "./fragrance";
import { localeContent, localeString, localeText } from "./locale";
import { aboutPage, homePage, settings, shipping, shippingBox } from "./pages";
import { product } from "./product";
import { bookingQuestion, gallery, workshop } from "./workshop";

export const schema: { types: SchemaTypeDefinition[] } = {
  types: [product, collection, fragrance, workshop, gallery, bookingQuestion, homePage, aboutPage, settings, shipping, shippingBox, localeString, localeText, localeContent],
};
