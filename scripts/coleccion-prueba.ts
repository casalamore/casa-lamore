/**
 * Crea una 2ª colección de prueba, «Summer collection», con 2 velas (Brisa y Salitre), para ver la
 * página de las colecciones (/collections). Las fotos son las de las velas que ya hay. Después se
 * puede borrar desde el Studio (o este script, con --borrar).
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto:
 *   npx sanity exec scripts/coleccion-prueba.ts --with-user-token
 *   npx sanity exec scripts/coleccion-prueba.ts --with-user-token -- --borrar
 */
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });
const IDS = ["collection-summer", "product-brisa", "product-salitre"];

async function main() {
  if (process.argv.includes("--borrar")) {
    const tx = client.transaction();
    for (const id of [...IDS].reverse()) tx.delete(id).delete(`drafts.${id}`);
    await tx.commit();
    console.log("Borradas la colección de prueba y sus 2 velas.");
    return;
  }
  // Fotos y textos de las dos primeras velas que ya hay.
  const existing = await client.fetch<{ photos?: unknown[]; description?: string; details?: unknown[] }[]>(
    `*[_type == "product" && !(_id in path("drafts.**")) && !(_id in $ids)] | order(orderRank) [0...2] { photos, description, details }`,
    { ids: IDS },
  );
  // Al final de las listas ordenables (colecciones y productos): detrás del último que hay.
  const lastCollection = await client.fetch<string | null>(`*[_type == "collection"] | order(orderRank desc) [0].orderRank`);
  const lastProduct = await client.fetch<string | null>(`*[_type == "product"] | order(orderRank desc) [0].orderRank`);
  const after = (last: string | null, n: number) => `${(last ?? "0|zzzzzz:").split(":")[0]}${"z".repeat(n)}:`;
  const tx = client.transaction();
  tx.createOrReplace({ _id: "collection-summer", _type: "collection", name: "Summer collection", slug: { _type: "slug", current: "summer" }, orderRank: after(lastCollection, 1) });
  const candles = [
    { id: "product-brisa", name: "Brisa", slug: "brisa", price: 36, scent: "Sea salt, fig", weight: 180 },
    { id: "product-salitre", name: "Salitre", slug: "salitre", price: 40, scent: "Neroli, cedar", weight: 220 },
  ];
  candles.forEach((c, i) => {
    const from = existing[i] ?? existing[0] ?? {};
    tx.createOrReplace({
      _id: c.id,
      _type: "product",
      orderRank: after(lastProduct, i + 1),
      name: c.name,
      slug: { _type: "slug", current: c.slug },
      collection: { _type: "reference", _ref: "collection-summer" },
      summary: "A test candle for the Summer collection.",
      description: from.description ?? "",
      details: from.details ?? [],
      price: c.price,
      scent: c.scent,
      weight: c.weight,
      photos: from.photos ?? [],
    });
  });
  await tx.commit();
  console.log("Listo: «Summer collection» con Brisa y Salitre.");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
