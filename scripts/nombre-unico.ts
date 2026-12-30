/**
 * El nombre de los productos es el mismo en los dos idiomas: lo pasa de { es, en } a un solo texto
 * (el español o, si no hay, el inglés). Publicados y borradores. Se puede ejecutar más de una vez.
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto:
 *   npx sanity exec scripts/nombre-unico.ts --with-user-token
 */
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });

async function main() {
  const docs = await client.fetch<{ _id: string; name: { es?: string; en?: string } }[]>(
    `*[_type == "product" && defined(name) && name._type == "localeString"] { _id, name }`,
  );
  for (const d of docs) {
    const name = (d.name.es || d.name.en || "").trim();
    await client.patch(d._id).set({ name }).commit();
    console.log(`${d._id}: ${name}`);
  }
  console.log(docs.length ? `Listo: ${docs.length} productos.` : "No había nada que cambiar.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
