import { defineDocuments, type PresentationPluginOptions } from "sanity/presentation";

/**
 * Vista previa del Studio (Presentación): qué documento se edita en cada página de la web. Sin
 * «locations»: así no sale encima de cada documento el recuadro «Usado en N páginas».
 */
export const resolve: PresentationPluginOptions["resolve"] = {
  mainDocuments: defineDocuments([
    { route: "/", filter: `_id == "home"` },
    { route: "/about", filter: `_id == "about"` },
    { route: "/product/:slug", filter: `_type == "product" && slug.current == $slug` },
    { route: "/collection/:slug", filter: `_type == "collection" && slug.current == $slug` },
    { route: "/workshops/:slug", filter: `_type == "workshop" && slug.current == $slug` },
    { route: "/fragrances/:slug", filter: `_type == "fragrance" && slug.current == $slug` },
    // Lo mismo en español (/es/…).
    { route: "/es", filter: `_id == "home"` },
    { route: "/es/about", filter: `_id == "about"` },
    { route: "/es/product/:slug", filter: `_type == "product" && slug.current == $slug` },
    { route: "/es/collection/:slug", filter: `_type == "collection" && slug.current == $slug` },
    { route: "/es/workshops/:slug", filter: `_type == "workshop" && slug.current == $slug` },
    { route: "/es/fragrances/:slug", filter: `_type == "fragrance" && slug.current == $slug` },
  ]),
};
