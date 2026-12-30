/**
 * Pasa los textos de Sanity al formato de dos idiomas (español e inglés) con las traducciones de
 * scripts/traducciones.json (preparadas a partir de scripts/textos.json). Si un documento ha
 * cambiado desde que se exportó, no lo toca y lo avisa (para no pisar nada). También los borradores.
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto:
 *   npx sanity exec scripts/traducir.ts --with-user-token
 */
import { readFileSync } from "node:fs";
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });

type Change = { id: string; rev: string; set: Record<string, unknown>; setIfMissing?: Record<string, unknown> };

async function main() {
  const changes = JSON.parse(readFileSync("scripts/traducciones.json", "utf8")) as Change[];
  let done = 0;
  const skipped: string[] = [];
  for (const c of changes) {
    try {
      let patch = client.patch(c.id).ifRevisionId(c.rev).set(c.set);
      if (c.setIfMissing) patch = patch.setIfMissing(c.setIfMissing);
      await patch.commit();
      done++;
    } catch (e) {
      skipped.push(`${c.id} (${(e as Error).message.slice(0, 80)})`);
      continue;
    }
    // Si tiene un borrador (cambios sin publicar), también.
    const draft = await client.getDocument(`drafts.${c.id}`);
    if (draft) {
      let patch = client.patch(`drafts.${c.id}`).set(c.set);
      if (c.setIfMissing) patch = patch.setIfMissing(c.setIfMissing);
      await patch.commit();
    }
  }
  console.log(`Traducidos ${done} de ${changes.length} documentos.`);
  if (skipped.length) console.log(`Sin tocar (han cambiado desde la exportación; vuelve a exportar):\n  ${skipped.join("\n  ")}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
