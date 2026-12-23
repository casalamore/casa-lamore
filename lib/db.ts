import { neon } from "@neondatabase/serverless";

/**
 * Conexión a Neon (Postgres), solo en el servidor: DATABASE_URL no lleva NEXT_PUBLIC_, así que nunca
 * llega al navegador. Neon contesta por HTTPS, sin conexiones abiertas: va bien en Vercel. Si la base
 * de datos estaba dormida (5 min sin uso), se despierta sola en la primera consulta.
 */
export function db() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("Falta DATABASE_URL (ver .env.example).");
  return neon(url);
}
