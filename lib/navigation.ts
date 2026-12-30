export type NavLink = { label: string; href: string };

/** Cabecera, a la izquierda del logo (a la derecha, el carrito). En el móvil van en el menú. */
export const NAV_LEFT: NavLink[] = [
  { label: "Explore the collection", href: "/collections" },
  { label: "About", href: "/about" },
  { label: "Workshops", href: "/workshops" },
];

/** Direcciones de la web (aquí y no en lib/content.ts, que solo se usa en el servidor). */
/** Las colecciones, agrupadas (sin los productos). */
export const COLLECTIONS_HREF = "/collections";
export const FRAGRANCES_HREF = "/fragrances";
export const WORKSHOPS_HREF = "/workshops";
export const collectionHref = (slug: string) => `/collection/${slug}`;
export const productHref = (slug: string) => `/product/${slug}`;
export const fragranceHref = (slug: string) => `/fragrances/${slug}`;
export const workshopHref = (slug: string) => `/workshops/${slug}`;

/** Lo que llega a la cabecera, el menú y el pie (del Studio): colecciones, fragancias y contacto. */
export type MenuData = {
  collections: { slug: string; name: string }[];
  fragrances: { id: string; season: string; name: string; href: string }[];
  contact: { email: string; instagram: string; place: string };
};

/** Cabecera en blanco (empiezan con un fondo oscuro): la Home. «/x» es solo esa página; «/x/*», también las de dentro. */
export const LIGHT_HEADER = ["/"];
