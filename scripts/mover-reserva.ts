/**
 * Pasa una reserva a otro workshop (p. ej. una que se quedó suelta al cambiar el título y la URL del
 * workshop en el Studio). Busca el workshop por su título y guarda en la reserva su id, su URL, su
 * título y su fecha de ahora.
 *
 * Se ejecuta en el Mac, desde la carpeta del proyecto (lee DATABASE_URL de .env.local):
 *   npx sanity exec scripts/mover-reserva.ts --with-user-token -- 20615 "Workshop 1"
 */
import { neon } from "@neondatabase/serverless";
import { getCliClient } from "sanity/cli";

const client = getCliClient({ apiVersion: "2026-12-16" });

async function main() {
  // sanity exec pasa los argumentos con o sin el «--» delante: se busca el número y, detrás, el título.
  const args = process.argv.slice(2).filter((a) => a !== "--" && !a.startsWith("--"));
  const at = args.findIndex((a) => /^\d+$/.test(a));
  const [number, title] = [at < 0 ? NaN : Number(args[at]), args.slice(at + 1).join(" ").trim()];
  if (!Number.isInteger(number) || !title) {
    console.log('Uso: npx sanity exec scripts/mover-reserva.ts --with-user-token -- <nº de reserva> "<título del workshop>"');
    process.exit(1);
  }
  try {
    process.loadEnvFile(".env.local");
  } catch {
    // sin .env.local: DATABASE_URL tiene que venir del entorno
  }
  if (!process.env.DATABASE_URL) throw new Error("Falta DATABASE_URL en .env.local.");

  const workshops = await client.fetch<{ _id: string; title: string; slug: string; date: string | null }[]>(
    `*[_type == "workshop" && !(_id in path("drafts.**")) && lower(title) == lower($title)] { _id, title, "slug": slug.current, date }`,
    { title },
  );
  if (workshops.length !== 1) {
    console.log(workshops.length ? `Hay ${workshops.length} workshops con ese título.` : `No hay ningún workshop publicado con el título «${title}».`);
    process.exit(1);
  }
  const w = workshops[0];
  const sql = neon(process.env.DATABASE_URL);
  // Por si aún no se ha abierto el panel desde que existe la columna.
  await sql.query(`alter table workshop_bookings add column if not exists workshop_id text`);
  const rows = (await sql.query(
    `update workshop_bookings set workshop_id = $2, workshop_slug = $3, workshop_title = $4, workshop_date = $5, updated_at = now()
     where number = $1 returning number`,
    [number, w._id, w.slug, w.title, w.date || null],
  )) as { number: number }[];
  console.log(rows.length ? `Reserva nº ${number} → ${w.title}.` : `No hay ninguna reserva con el nº ${number}.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
