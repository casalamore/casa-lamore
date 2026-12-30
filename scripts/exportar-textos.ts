/**
 * Guarda en scripts/textos.json todos los textos que se van a traducir (productos, colecciones,
 * fragancias, workshops, About y Ajustes), publicados y borradores, tal como están ahora. Con eso se
 * preparan las traducciones (scripts/traducir.ts). No cambia nada en Sanity.
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto:
 *   npx sanity exec scripts/exportar-textos.ts --with-user-token
 */
import { writeFileSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });

async function main() {
  const docs = await client.fetch(`{
    "product": *[_type == "product"] { _id, _rev, name, summary, description, scent, details },
    "collection": *[_type == "collection"] { _id, _rev, name },
    "fragrance": *[_type == "fragrance"] { _id, _rev, season, name, description },
    "workshop": *[_type == "workshop"] { _id, _rev, title, content, questions },
    "aboutPage": *[_type == "aboutPage"] { _id, _rev, letter, tagline },
    "settings": *[_type == "settings"] { _id, _rev, place }
  }`);
  writeFileSync("scripts/textos.json", JSON.stringify(docs, null, 2));
  const count = Object.values(docs as Record<string, unknown[]>).reduce((n, list) => n + list.length, 0);
  console.log(`Guardados ${count} documentos en scripts/textos.json.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
