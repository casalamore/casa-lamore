// Prueba la conexión con Neon: guarda una solicitud de prueba, la lee y la borra.
// Uso: node --env-file=.env.local scripts/probar-neon.mjs        (añade --dejar para no borrarla)
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("✗ Falta DATABASE_URL en .env.local");
  process.exit(1);
}
const sql = neon(url);
const keep = process.argv.includes("--dejar");

try {
  const t = Date.now();
  const [row] = await sql`
    insert into inquiries (request_key, name, email, address_line1, postal_code, city, country, items, subtotal_cents)
    values (gen_random_uuid(), 'Cliente de prueba', 'prueba@example.com', 'Calle de Prueba 1', '07001', 'Palma', 'ES',
      ${JSON.stringify([{ productId: "prueba", name: "El Ritual", quantity: 2, unitPriceCents: 4500 }])}::jsonb, 9000)
    returning id, number, status, total_cents`;
  console.log(`✓ Guardada la solicitud nº ${row.number} (${row.status}, total ${row.total_cents / 100} €) en ${Date.now() - t} ms`);
  const [{ n }] = await sql`select count(*)::int as n from inquiries`;
  console.log(`✓ Hay ${n} solicitud(es) en la tabla`);
  if (keep) {
    console.log("  La dejo en la tabla: puedes verla en Neon → Tables → inquiries");
  } else {
    await sql`delete from inquiries where id = ${row.id}`;
    console.log("✓ Solicitud de prueba borrada");
  }
} catch (e) {
  console.error("✗ Error:", e.message);
  process.exit(1);
}
