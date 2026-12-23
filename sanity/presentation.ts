import { defineDocuments, defineLocations, type PresentationPluginOptions } from "sanity/presentation";

/**
 * Vista previa del Studio (Presentación): qué página de la web enseña cada documento y qué documento
 * se edita en cada página.
 */
export const resolve: PresentationPluginOptions["resolve"] = {
  mainDocuments: defineDocuments([
    { route: "/", filter: `_id == "home"` },
    { route: "/about", filter: `_id == "about"` },
    { route: "/product/:slug", filter: `_type == "product" && slug.current == $slug` },
    { route: "/collection/:slug", filter: `_type == "collection" && slug.current == $slug` },
    { route: "/workshops/:slug", filter: `_type == "workshop" && slug.current == $slug` },
  ]),
  locations: {
    homePage: defineLocations({ message: "La Home", locations: [{ title: "Home", href: "/" }] }),
    aboutPage: defineLocations({ message: "About", locations: [{ title: "About", href: "/about" }] }),
    settings: defineLocations({ message: "En el pie y el menú de todas las páginas", locations: [{ title: "Home", href: "/" }] }),
    product: defineLocations({
      select: { title: "name", slug: "slug.current", collection: "collection.slug.current" },
      resolve: (doc) => ({
        locations: [
          { title: doc?.title || "Producto", href: `/product/${doc?.slug}` },
          ...(doc?.collection ? [{ title: "Su colección", href: `/collection/${doc.collection}` }] : []),
        ],
      }),
    }),
    collection: defineLocations({
      select: { title: "name", slug: "slug.current" },
      resolve: (doc) => ({ locations: [{ title: doc?.title || "Colección", href: `/collection/${doc?.slug}` }, { title: "Todos los productos", href: "/collection" }] }),
    }),
    fragrance: defineLocations({ message: "Fragancias", locations: [{ title: "Fragancias", href: "/fragrances" }] }),
    workshop: defineLocations({
      select: { title: "title", slug: "slug.current" },
      resolve: (doc) => ({ locations: [{ title: doc?.title || "Workshop", href: `/workshops/${doc?.slug}` }, { title: "Workshops", href: "/workshops" }] }),
    }),
  },
};
