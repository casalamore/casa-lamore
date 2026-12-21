export type NavLink = { label: string; href: string };

/** Cabecera, a la izquierda y a la derecha del logo. En el móvil van todas (menos Bag) en el menú. */
export const NAV_LEFT: NavLink[] = [
  { label: "Explore the collection", href: "/collection" },
  { label: "About", href: "/about" },
  { label: "Workshops", href: "/workshops" },
];
export const NAV_RIGHT: NavLink[] = [{ label: "Journal", href: "/journal" }];
export const BAG: NavLink = { label: "Bag", href: "/bag" };
