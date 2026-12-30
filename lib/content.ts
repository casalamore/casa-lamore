import { cacheLife, cacheTag } from "next/cache";
import { draftMode } from "next/headers";
import { stegaClean } from "next-sanity";
import { DEFAULT_LANG, type Lang } from "@/lib/i18n";
import { previewClient, readToken, sanity } from "@/lib/sanity/client";
import { collectionHref, fragranceHref, productHref, workshopHref, type MenuData } from "@/lib/navigation";
import { toPhoto, toPhotos, type Photo, type SanityImage } from "@/lib/sanity/image";

/*
 * Todo lo que se edita en el Studio de Sanity (/studio): colecciones, productos, fragancias,
 * workshops, Home, About, Ajustes y Envío y entrega. La web es pequeña, así que se lee todo de una vez y se guarda
 * («use cache», etiqueta «content»). Al publicar en el Studio, Sanity avisa a /api/revalidate y se
 * vuelve a leer; en local, lib/sanity/dev-listener.ts hace lo mismo.
 *
 * Los textos están en español y en inglés (sanity/schemaTypes/locale.ts): cada función recibe el
 * idioma (por defecto, inglés) y devuelve los textos en ese idioma; si uno está vacío, el del otro.
 */

export type { Photo };
export type Collection = {
  slug: string;
  name: string;
  href: string;
  /** Foto de portada (o, si no tiene, la del primer producto) y cuántos productos tiene. */
  cover: Photo | null;
  count: number;
};
export type Product = {
  slug: string;
  /** Colección (su URL) y su nombre. */
  collection: string;
  collectionName: string;
  /** Su ficha: /product/<slug>. */
  href: string;
  name: string;
  /** Descripción corta, en la colección. */
  summary: string;
  /** Precio en céntimos (4500 = 45,00 €). */
  priceCents: number;
  scent: string;
  /** Peso de la vela, en gramos. */
  weight: number | null;
  /** Descripción de la ficha: un texto por párrafo. */
  description: string[];
  /** Apartados desplegables de la ficha. */
  details: { title: string; text: string }[];
  /** Foto de la colección y del carrito (la primera). */
  image: Photo | null;
  /** Fotos de la ficha. */
  photos: Photo[];
};
export type Fragrance = {
  id: string;
  /** Su URL (la del Studio o, si no tiene, la del aroma: «Lavender» → lavender) y su página. */
  slug: string;
  href: string;
  number: string;
  season: string;
  name: string;
  photo: Photo | null;
  /** Texto de su página: un párrafo por línea en blanco. */
  description: string[];
  /** Todas sus fotos: la principal y las demás. */
  photos: Photo[];
};
/**
 * Un trozo del contenido de un workshop (texto enriquecido del Studio): texto; fotos (las que Aina pone
 * seguidas van juntas, de dos en dos) o galería.
 */
export type WorkshopBlock =
  | ({ _type: "block"; _key: string } & Record<string, unknown>)
  | { _type: "photos"; _key: string; photos: Photo[] }
  | { _type: "gallery"; _key: string; photos: Photo[] };
export type Workshop = {
  /** Id del documento en Sanity: no cambia aunque cambien el título o la URL (las reservas lo guardan). */
  id: string;
  slug: string;
  href: string;
  title: string;
  date: string;
  dateLabel: string;
  /** Foto principal: arriba del todo y en la lista de workshops. */
  cover: Photo | null;
  content: WorkshopBlock[];
  /** El texto del contenido, sin formato (para la descripción de Google). */
  text: string;
  booking: WorkshopBooking;
};
/** Formas de pago de una reserva de workshop. */
/** Formas de pago de una reserva: tarjeta (Stripe) o efectivo; Bizum y PayPal, solo en reservas antiguas. */
export type BookingPayment = "card" | "cash" | "bizum" | "paypal";
const BOOKING_PAYMENTS: BookingPayment[] = ["card", "cash"];
/** Pregunta propia del formulario de reserva (además de nombre, email y teléfono). */
export type BookingQuestion = { key: string; label: string; kind: "short" | "long" | "single" | "multi"; options: string[]; other: boolean; required: boolean };
/** Reserva de un workshop («Book a place»): datos del Studio. */
export type WorkshopBooking = {
  open: boolean;
  /** «09:30». */
  time: string;
  /** Hora de fin («11:30»), o "". */
  endTime: string;
  place: string;
  address: string;
  priceCents: number;
  /** Si no hay ninguna, el formulario no pregunta cómo se paga. */
  payments: BookingPayment[];
  questions: BookingQuestion[];
};
export type Contact = { email: string; instagram: string; place: string };
/** Caja de un envío, en cm. */
export type Box = { length: number; width: number; height: number };
/** Dirección de recogida de Packlink (Envío y entrega → «Dirección de recogida»). */
export type Sender = { name: string; surname: string; street1: string; zip_code: string; city: string; country: "ES"; phone: string; email: string };
/**
 * Envío y entrega: la caja de los envíos, su peso vacía, cuántas velas caben y la dirección de
 * recogida (null si falta algo: sin ella no se pueden crear envíos en Packlink).
 */
/** Una caja de envío (Envío y entrega → «Cajas»): medidas, peso vacía (g) y cuántas velas caben. */
export type ShippingBox = { box: Box; weightG: number; capacity: number };
export type ShippingSettings = { boxes: ShippingBox[]; prepDays: number; sender: Sender | null };
export type Settings = Contact;

/** «01», «02»…: el número de un producto en su colección o de una fragancia. */
export const twoDigits = (index: number) => String(index + 1).padStart(2, "0");

const IMAGE = `{ _key, crop, hotspot, asset->{ _id, url, metadata { dimensions { width, height }, lqip } } }`;
const CONTENT = `{ ..., _type == "image" => ${IMAGE}, _type == "gallery" => { _key, _type, "photos": photos[]${IMAGE} } }`;

/** Un texto del Studio en los dos idiomas ({ es, en }) o, si es de antes de traducir, uno solo. */
type Loc = string | { es?: string | null; en?: string | null } | null | undefined;
/** El texto en un idioma; si está vacío, el del otro idioma. */
export function pick(v: Loc, lang: Lang): string {
  if (v == null) return "";
  if (typeof v === "string") return v;
  const own = v[lang]?.trim() ? v[lang] : null;
  return own ?? v[lang === "es" ? "en" : "es"] ?? "";
}
type RawBlock = { _type: string; _key: string; photos?: SanityImage[] | null } & SanityImage & Record<string, unknown>;

type Raw = {
  collections: { name: Loc; slug: string; cover: SanityImage | null }[];
  products: {
    name: Loc;
    slug: string;
    collection: string | null;
    collectionName: Loc;
    summary: Loc;
    description: Loc;
    price: number | null;
    scent: Loc;
    weight: number | null;
    details: { title?: Loc; text?: Loc }[] | null;
    photos: SanityImage[] | null;
  }[];
  fragrances: { _id: string; season: Loc; name: Loc; slug: string | null; photo: SanityImage | null; description: Loc; photos: SanityImage[] | null }[];
  workshops: {
    _id: string;
    title: Loc;
    slug: string;
    date: string | null;
    cover: SanityImage | null;
    /** Contenido por idioma o, si es de antes de traducir, uno solo («legacy»). */
    content: { es?: RawBlock[] | null; en?: RawBlock[] | null; legacy?: RawBlock[] | null } | null;
    bookingOpen: boolean | null;
    time: string | null;
    endTime: string | null;
    place: string | null;
    address: string | null;
    price: number | null;
    payments: string[] | null;
    questions: { _key: string; label: Loc; kind: string | null; options: Loc[] | null; other: boolean | null; required: boolean | null }[] | null;
  }[];
  home: { photos: SanityImage[] | null } | null;
  about: { letter: Loc; tagline: Loc } | null;
  settings: { email: string | null; instagram: string | null; place: Loc } | null;
  shipping: RawShipping | null;
};
type RawShipping = {
  boxes: { length: number | null; width: number | null; height: number | null; weight: number | null; capacity: number | null }[] | null;
  prepDays: number | null;
  senderName: string | null;
  senderSurname: string | null;
  senderStreet: string | null;
  senderZip: string | null;
  senderCity: string | null;
  senderPhone: string | null;
  senderEmail: string | null;
};
// Envío y entrega (documento «shipping»).
const SHIPPING_FIELDS = "boxes[] { length, width, height, weight, capacity }, prepDays, senderName, senderSurname, senderStreet, senderZip, senderCity, senderPhone, senderEmail";

// En local, por si no llega el aviso del Studio, lo guardado se renueva cada minuto; publicada, cada
// hora como mucho (el aviso de Sanity lo renueva al momento).
const REVALIDATE = process.env.NODE_ENV === "production" ? 60 * 60 : 60;

async function getRaw(): Promise<Raw> {
  "use cache";
  cacheLife({ stale: 300, revalidate: REVALIDATE, expire: 60 * 60 * 24 * 7 });
  cacheTag("content");
  // Vista previa del Studio (modo borrador): Next.js no guarda nada en caché y se leen los borradores.
  const preview = (await draftMode()).isEnabled && !!readToken;
  return (preview ? previewClient() : sanity).fetch<Raw>(`{
    "collections": *[_type == "collection" && defined(slug.current)] | order(orderRank) { name, "slug": slug.current, "cover": cover${IMAGE} },
    "products": *[_type == "product" && defined(slug.current) && defined(collection)] | order(orderRank) {
      name, "slug": slug.current, "collection": collection->slug.current, "collectionName": collection->name,
      summary, description, price, scent, weight, details[] { title, text }, "photos": photos[]${IMAGE}
    },
    "fragrances": *[_type == "fragrance"] | order(orderRank) { _id, season, name, "slug": slug.current, "photo": photo${IMAGE}, description, "photos": photos[]${IMAGE} },
    "workshops": *[_type == "workshop" && defined(slug.current)] | order(date desc) {
      _id, title, "slug": slug.current, date, "cover": cover${IMAGE},
      "content": select(
        content._type == "localeContent" => { "es": content.es[]${CONTENT}, "en": content.en[]${CONTENT} },
        { "legacy": content[]${CONTENT} }
      ),
      bookingOpen, time, endTime, place, address, price, payments, questions[] { _key, label, kind, options, other, required }
    },
    "home": *[_id == "home"][0] { "photos": photos[]${IMAGE} },
    "about": *[_id == "about"][0] { letter, tagline },
    "settings": *[_id == "settings"][0] { email, instagram, place },
    "shipping": *[_id == "shipping"][0] { ${SHIPPING_FIELDS} }
  }`);
}

/** Párrafos de un texto del Studio (separados por una línea en blanco). */
/** «Lavanda & Bergamota» → «lavanda-bergamota» (URL de una fragancia sin URL en el Studio). */
const slugify = (text: string) =>
  text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

const paragraphs = (text: string | null | undefined) =>
  (text ?? "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);
/**
 * Párrafos de la carta del About: separados por una línea en blanco; con dos o más líneas en blanco
 * antes, el párrafo va más separado (como la despedida, «Welcome to Casa Lamore.»).
 */
const letterParagraphs = (text: string | null | undefined) =>
  (text ?? "")
    .trim()
    .split(/(\n[ \t]*\n(?:[ \t]*\n)*)/)
    .reduce<{ text: string; wide: boolean }[]>((out, part, i, all) => {
      if (i % 2 === 0 && part.trim()) out.push({ text: part.trim(), wide: (all[i - 1]?.match(/\n/g)?.length ?? 0) > 2 });
      return out;
    }, []);
/** «Enero 2027» (en el panel, en español). */
const monthYear = (date: string | null) => {
  if (!date) return "";
  const label = new Date(`${date}T12:00:00Z`).toLocaleDateString("es-ES", { month: "long", year: "numeric", timeZone: "UTC" }).replace(" de ", " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
};

/** El texto sin formato de un contenido (para la descripción de Google). */
const plainText = (blocks: RawBlock[]) =>
  blocks
    .filter((b) => b._type === "block")
    .map((b) => ((b.children as { text?: string }[] | undefined) ?? []).map((c) => c.text ?? "").join(""))
    .join("\n\n");

/** Todo lo del Studio, ya listo para la web, en un idioma. */
async function getSite(lang: Lang) {
  const raw = await getRaw();
  const t = (v: Loc) => pick(v, lang);
  const collections: Collection[] = raw.collections.map((c) => ({ slug: c.slug, name: t(c.name), href: collectionHref(c.slug), cover: toPhoto(c.cover, t(c.name)), count: 0 }));
  const order = new Map(collections.map((c, i) => [c.slug, i]));
  const products: Product[] = raw.products
    .filter((p) => p.collection && order.has(p.collection))
    .map((p) => {
      const name = t(p.name);
      const photos = toPhotos(p.photos, name);
      return {
        slug: p.slug,
        collection: p.collection!,
        collectionName: t(p.collectionName),
        href: productHref(p.slug),
        name,
        summary: t(p.summary),
        priceCents: Math.round((p.price ?? 0) * 100),
        scent: t(p.scent),
        weight: p.weight ?? null,
        description: paragraphs(t(p.description)),
        details: (p.details ?? []).map((d) => ({ title: t(d.title), text: t(d.text) })).filter((d) => d.title),
        image: photos[0] ?? null,
        photos,
      };
    })
    // Por colección (en el orden de las colecciones) y, dentro, en su orden.
    .sort((a, b) => order.get(a.collection)! - order.get(b.collection)!);
  // Colecciones: sin portada, la foto del primer producto; y cuántos productos tiene cada una.
  for (const c of collections) {
    const own = products.filter((p) => p.collection === c.slug);
    c.count = own.length;
    c.cover ??= own[0]?.image ?? null;
  }
  const fragrances: Fragrance[] = raw.fragrances.map((f, i) => {
    const alt = [t(f.season), t(f.name)].filter(Boolean).join(" · ");
    const main = toPhoto(f.photo, alt);
    const slug = f.slug || slugify(pick(f.name, "en")) || f._id;
    return {
      id: f._id,
      slug,
      href: fragranceHref(slug),
      number: twoDigits(i),
      season: t(f.season),
      name: t(f.name),
      photo: main,
      description: paragraphs(t(f.description)),
      photos: [...(main ? [main] : []), ...toPhotos(f.photos, alt)],
    };
  });
  const workshops: Workshop[] = raw.workshops.map((w) => {
    const title = t(w.title);
    // El contenido en el idioma (si está vacío, el del otro).
    const other = lang === "es" ? "en" : "es";
    const c = Array.isArray(w.content) ? { legacy: w.content as RawBlock[] } : w.content;
    const blocks = (c?.[lang]?.length ? c[lang] : c?.[other]?.length ? c[other] : c?.legacy) ?? [];
    return {
    id: w._id.replace(/^drafts\./, ""),
    slug: w.slug,
    href: workshopHref(w.slug),
    title,
    date: w.date ?? "",
    dateLabel: monthYear(w.date),
    cover: toPhoto(w.cover, title),
    booking: {
      open: w.bookingOpen !== false,
      time: w.time?.trim() ?? "",
      endTime: w.endTime?.trim() ?? "",
      place: w.place?.trim() ?? "",
      address: w.address?.trim() ?? "",
      priceCents: Math.round((w.price ?? 0) * 100),
      payments: (w.payments ?? []).filter((p): p is BookingPayment => BOOKING_PAYMENTS.includes(p as BookingPayment)),
      questions: (w.questions ?? [])
        .filter((q) => t(q.label).trim())
        .map((q) => {
          const kind = (["short", "long", "single", "multi"].includes(q.kind ?? "") ? q.kind : "short") as BookingQuestion["kind"];
          const options = (q.options ?? []).map((o) => t(o).trim()).filter(Boolean);
          return { key: q._key, label: t(q.label).trim(), kind, options, other: !!q.other, required: !!q.required };
        })
        // Una pregunta de opciones sin opciones (ni «Otra») no se puede contestar: fuera.
        .filter((q) => (q.kind !== "single" && q.kind !== "multi") || q.options.length || q.other),
    },
    content: blocks.reduce<WorkshopBlock[]>((out, b) => {
      if (b._type === "image") {
        const photo = toPhoto(b, title);
        if (!photo) return out;
        // Fotos seguidas: en el mismo grupo.
        const last = out.at(-1);
        if (last?._type === "photos") last.photos.push(photo);
        else out.push({ _type: "photos", _key: b._key, photos: [photo] });
      } else if (b._type === "gallery") {
        const photos = toPhotos(b.photos, title);
        if (photos.length) out.push({ _type: "gallery", _key: b._key, photos });
      } else if (b._type === "block") {
        // Párrafos vacíos (un Intro de más en el Studio): fuera, para que no dejen un hueco doble.
        const children = (b.children as { text?: string }[] | undefined) ?? [];
        if (children.some((c) => c.text?.trim())) out.push(b as WorkshopBlock);
      } else out.push(b as WorkshopBlock);
      return out;
    }, []),
    text: plainText(blocks),
    };
  });
  const s = raw.settings;
  const settings: Settings = {
    email: s?.email ?? "",
    instagram: s?.instagram ?? "",
    place: t(s?.place),
  };
  const sh = raw.shipping;
  const shipping: ShippingSettings = {
    boxes: toBoxes(sh),
    prepDays: Math.max(0, Math.floor(sh?.prepDays ?? 0) || 0),
    sender: toSender(sh),
  };
  return {
    collections,
    products,
    fragrances,
    workshops,
    home: { photos: toPhotos(raw.home?.photos) },
    about: {
      letter: letterParagraphs(t(raw.about?.letter)),
      tagline: t(raw.about?.tagline).split("\n").map((l) => l.trim()).filter(Boolean),
    },
    settings,
    shipping,
  };
}

/**
 * Las cajas, de la que menos velas lleva a la que más. Sin ninguna en el Studio (es obligatorio), una
 * de 15 × 15 × 15 cm y 150 g para una vela.
 */
function toBoxes(s: RawShipping | null): ShippingBox[] {
  const list = (s?.boxes ?? [])
    .map((b) => ({ box: toBox(b.length, b.width, b.height), weightG: Math.max(0, b.weight ?? 0), capacity: Math.floor(b.capacity ?? 0) }))
    .filter((b): b is ShippingBox => !!b.box && b.capacity >= 1)
    .sort((a, b) => a.capacity - b.capacity);
  return list.length ? list : [{ box: { length: 15, width: 15, height: 15 }, weightG: 150, capacity: 1 }];
}

function toSender(s: RawShipping | null): Sender | null {
  const t = (v: string | null | undefined) => (v ?? "").trim();
  const sender: Sender = {
    name: t(s?.senderName),
    surname: t(s?.senderSurname),
    street1: t(s?.senderStreet),
    zip_code: t(s?.senderZip),
    city: t(s?.senderCity),
    country: "ES",
    phone: t(s?.senderPhone),
    email: t(s?.senderEmail),
  };
  return sender.name && sender.street1 && sender.zip_code && sender.city && sender.phone && sender.email ? sender : null;
}

const positive = (n: number | null | undefined) => (typeof n === "number" && n > 0 ? n : null);
/** Caja con sus tres medidas, o null si falta alguna. */
function toBox(length: number | null | undefined, width: number | null | undefined, height: number | null | undefined): Box | null {
  const [l, w, h] = [positive(length), positive(width), positive(height)];
  return l && w && h ? { length: l, width: w, height: h } : null;
}

// Todas con el idioma al final (por defecto, inglés). El panel y los correos a Aina, en español.
export const getCollections = async (lang: Lang = DEFAULT_LANG) => (await getSite(lang)).collections;
export const getCollection = async (slug: string, lang: Lang = DEFAULT_LANG) => (await getCollections(lang)).find((c) => c.slug === slug) ?? null;
export const getProducts = async (lang: Lang = DEFAULT_LANG) => (await getSite(lang)).products;
export const productsOf = async (collection: string, lang: Lang = DEFAULT_LANG) => (await getProducts(lang)).filter((p) => p.collection === collection);
export const getFragrances = async (lang: Lang = DEFAULT_LANG) => (await getSite(lang)).fragrances;
export const getFragrance = async (slug: string, lang: Lang = DEFAULT_LANG) => (await getFragrances(lang)).find((f) => f.slug === slug) ?? null;
export const getWorkshops = async (lang: Lang = DEFAULT_LANG) => (await getSite(lang)).workshops;
export const getWorkshop = async (slug: string, lang: Lang = DEFAULT_LANG) => (await getWorkshops(lang)).find((w) => w.slug === slug) ?? null;
export const getHome = async () => (await getSite(DEFAULT_LANG)).home;
export const getAbout = async (lang: Lang = DEFAULT_LANG) => (await getSite(lang)).about;
export const getSettings = async (lang: Lang = DEFAULT_LANG) => (await getSite(lang)).settings;
export const getShippingSettings = async () => (await getSite(DEFAULT_LANG)).shipping;

/** Cabecera, menús y pie: colecciones, fragancias y contacto. */
export async function getMenuData(lang: Lang = DEFAULT_LANG): Promise<MenuData> {
  const site = await getSite(lang);
  return {
    collections: site.collections.map(({ slug, name }) => ({ slug, name })),
    fragrances: site.fragrances.map(({ id, season, name, href }) => ({ id, season, name, href })),
    contact: { email: site.settings.email, instagram: site.settings.instagram, place: site.settings.place },
  };
}

/** Un producto que se puede comprar (carrito, envío y pago), o null. */
export const findSellable = async (slug: string, lang: Lang = DEFAULT_LANG) => (await getProducts(lang)).find((p) => p.slug === slug) ?? null;

/** Un producto y su número dentro de su colección (01, 02…), o null si no existe. */
export async function getProduct(slug: string, lang: Lang = DEFAULT_LANG): Promise<{ product: Product; number: string } | null> {
  const products = await getProducts(lang);
  const product = products.find((p) => p.slug === slug);
  if (!product) return null;
  return { product, number: twoDigits(products.filter((p) => p.collection === product.collection).indexOf(product)) };
}

/** Lo que el carrito guarda de un producto. */
/** Lo que se guarda en el carrito (sin las marcas de la vista previa del Studio). */
export const bagItemOf = (p: Product) => ({ slug: p.slug, name: stegaClean(p.name), priceCents: p.priceCents, image: p.image?.src ?? "" });

/**
 * Para generateStaticParams: con la caché de Next.js, una página con [slug] necesita al menos uno.
 * Mientras no haya nada en el Studio, uno que no existe (da su 404).
 */
export const staticSlugs = (slugs: string[]) => (slugs.length ? slugs : ["_"]).map((slug) => ({ slug }));
