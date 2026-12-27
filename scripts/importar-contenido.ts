/**
 * Sube al Studio de Sanity el contenido con el que se ha maquetado la web (colecciones, productos
 * con sus fotos, fragancias, workshops de prueba, Home, About y Ajustes), para no tener que
 * meterlo a mano. Se puede repetir: deja cada documento como aquí (mismos identificadores) y las
 * fotos que ya están subidas no se vuelven a subir (Sanity las reconoce).
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto, con la sesión de Sanity del ordenador (la
 * de «npm create sanity»; sin token):
 *   npx sanity exec scripts/importar-contenido.ts --with-user-token
 * (Si pide iniciar sesión: npx sanity login.)
 */
import { createReadStream, existsSync } from "node:fs";
import { basename, join } from "node:path";
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });
const root = process.cwd();

/** Orden de las listas que se ordenan arrastrando (@sanity/orderable-document-list). */
const rank = (i: number) => `0|${(100000 + i * 100).toString(36)}:`;

const uploaded = new Map<string, string>();
/** Sube una foto de public/ (si no estaba ya) y devuelve el campo de imagen para el documento. */
async function image(path: string, key?: string) {
  const file = join(root, "public", path);
  if (!existsSync(file)) throw new Error(`No existe ${file}`);
  let id = uploaded.get(file);
  if (!id) {
    const asset = await client.assets.upload("image", createReadStream(file), { filename: basename(file) });
    id = asset._id;
    uploaded.set(file, id);
    console.log(`  foto: ${path}`);
  }
  return { ...(key && { _key: key }), _type: "image", asset: { _type: "reference", _ref: id } };
}
const slug = (current: string) => ({ _type: "slug", current });
/** Un párrafo de texto enriquecido (contenido de los workshops). */
const block = (key: string, style: string, text: string) => ({
  _key: key,
  _type: "block",
  style,
  markDefs: [],
  children: [{ _key: `${key}-texto`, _type: "span", text, marks: [] }],
});

const DETAILS = ["Notas olfativas", "La pieza", "Detalles", "Modo de uso"];
const DESCRIPTION = [
  "Consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
  "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam.",
].join("\n\n");
const LOREM_SHORT = "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.";

const COLLECTIONS = [
  { slug: "mallorca", name: "Mallorca collection" },
];
const PRODUCTS: { collection: string; slug: string; name: string; photos: string[] }[] = [
  { collection: "mallorca", slug: "deia", name: "Deià", photos: ["deia.jpg", "deia-2.jpg"] },
  { collection: "mallorca", slug: "soller", name: "Sóller", photos: ["soller.jpg", "soller-2.jpg", "soller-3.jpg"] },
  { collection: "mallorca", slug: "inca", name: "Inca", photos: ["inca.jpg"] },
  { collection: "mallorca", slug: "pollenca", name: "Pollença", photos: ["pollenca.jpg"] },
  { collection: "mallorca", slug: "alaro", name: "Alaró", photos: ["alaro.jpg", "alaro-2.jpg", "alaro-3.jpg"] },
  { collection: "mallorca", slug: "formentor", name: "Formentor", photos: ["formentor.jpg"] },
];
const FRAGRANCES = [
  { season: "Primavera", name: "Lirios de seda" },
  { season: "Verano", name: "Higos y flor de loto" },
  { season: "Otoño", name: "Canela y cedro de Atlas" },
  { season: "Invierno", name: "Flor de almendra dulce" },
  { season: "Bali", name: "Jazmín" },
];
const WORKSHOPS = [
  { slug: "lorem-ipsum", title: "Lorem ipsum by Dolor Sit", date: "2027-01-15" },
  { slug: "consectetur", title: "Consectetur adipiscing", date: "2026-11-15" },
  { slug: "sed-do-eiusmod", title: "Sed do eiusmod by Tempor", date: "2026-09-15" },
];
const LETTER = [
  "Dear reader,",
  "I'm so happy you're here.",
  "For a long time, I didn't know how to explain\nwhat Casa Lamore was.\nI only knew I wanted to create a world that truly reflected who I am.\nA space to slow down,\nthat reminded me to take care of myself.",
  "To create more, consume less.\nTo feel inspired.\nTo choose calm over noise.\nAnd one day I realised...\nMaybe I wasn't the only one looking for a place like this.\nSo I decided to build it.",
  "Not just as a candle brand, but as a space where beauty finds simple rituals.\nWhere movement, creativity and meaningful conversations become part of\neveryday life.\nIf you're here, perhaps you're looking for that feeling too.",
  "A softer way to live.\nA place to breathe.",
  "A community to belong to.",
].join("\n\n") + "\n\n\nWelcome to Casa Lamore.";

async function main() {
  const tx = client.transaction();

  console.log("Colecciones");
  COLLECTIONS.forEach((c, i) => tx.createOrReplace({ _id: `collection-${c.slug}`, _type: "collection", orderRank: rank(i), name: c.name, slug: slug(c.slug) }));

  console.log("Productos");
  for (const [i, p] of PRODUCTS.entries()) {
    const photos = [];
    for (const [j, f] of p.photos.entries()) photos.push(await image(`products/${f}`, `foto-${j}`));
    tx.createOrReplace({
      _id: `product-${p.slug}`,
      _type: "product",
      orderRank: rank(i),
      name: p.name,
      slug: slug(p.slug),
      collection: { _type: "reference", _ref: `collection-${p.collection}` },
      photos,
      summary: "Lorem ipsum dolor sit amet, consectetur adipiscing elit.",
      description: DESCRIPTION,
      price: 0,
      scent: "Lorem ipsum & dolor",
      weight: 144,
      details: DETAILS.map((title, k) => ({ _key: `apartado-${k}`, _type: "detail", title, text: LOREM_SHORT })),
    });
  }

  console.log("Fragancias");
  for (const [i, f] of FRAGRANCES.entries()) {
    tx.createOrReplace({
      _id: `fragrance-${String(i + 1).padStart(2, "0")}`,
      _type: "fragrance",
      orderRank: rank(i),
      season: f.season,
      name: f.name,
      photo: await image(`fragrances/ritual-${String(i + 1).padStart(2, "0")}.jpg`),
    });
  }

  console.log("Workshops");
  WORKSHOPS.forEach((w) =>
    tx.createOrReplace({
      _id: `workshop-${w.slug}`,
      _type: "workshop",
      title: w.title,
      slug: slug(w.slug),
      date: w.date,
      // Reserva de ejemplo (como el Google Form de Aina): se cambia todo en el Studio → «Reservas».
      bookingOpen: true,
      time: "09:30",
      place: "Maldita Barra",
      address: "Carrer del Rosselló, 242, Barcelona",
      price: 25,
      payments: ["bizum", "cash"],
      questions: [
        { _key: "dieta", _type: "bookingQuestion", label: "Dietary restrictions", kind: "single", options: ["None", "Vegetarian", "Vegan", "Gluten free"], other: true, required: true },
        { _key: "esterilla", _type: "bookingQuestion", label: "Do you have a yoga mat?", kind: "single", options: ["Yes", "No"], other: false, required: false },
      ],
      content: [
        block("intro", "normal", "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."),
        block("cuerpo", "normal", "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum."),
      ],
    }),
  );

  console.log("Home, About y Ajustes");
  tx.createOrReplace({
    _id: "home",
    _type: "homePage",
    photos: [await image("home/portada-1.jpg", "portada-1"), await image("home/portada-2.jpg", "portada-2")],
  });
  tx.createOrReplace({ _id: "about", _type: "aboutPage", letter: LETTER, tagline: "The Beauty Of Simplicity In Your\nEveryday Rituals ." });
  tx.createOrReplace({
    _id: "settings",
    _type: "settings",
    email: "casalamoreee@gmail.com",
    instagram: "https://www.instagram.com/casalamoree/",
    place: "Barcelona, España",
  });

  await tx.commit();
  console.log(`\nListo: ${COLLECTIONS.length} colecciones, ${PRODUCTS.length} productos, ${FRAGRANCES.length} fragancias, ${WORKSHOPS.length} workshops, Home, About y Ajustes (${uploaded.size} fotos).`);
}

main().catch((e) => {
  console.error("\nNo se ha podido importar:", e.message ?? e);
  process.exit(1);
});
