import { isValidSignature, SIGNATURE_HEADER_NAME } from "@sanity/webhook";
import { revalidateTag } from "next/cache";
import { after } from "next/server";
import { getProducts } from "@/lib/content";

/**
 * Aviso de Sanity (webhook) cada vez que Aina publica, cambia o borra algo en el Studio: se renueva
 * la caché y el cambio se ve en la web enseguida. Como en Cousas.
 *
 * Alta en sanity.io/manage → el proyecto → API → Webhooks → «Create webhook»:
 *   - URL: https://<dominio>/api/revalidate
 *   - Dataset: production · Trigger on: Create, Update, Delete
 *   - Filter: _type in ["product", "collection", "fragrance", "workshop", "homePage", "aboutPage", "settings", "shipping"]
 *   - HTTP method: POST · Secret: el mismo valor que SANITY_WEBHOOK_SECRET.
 */
export async function POST(request: Request) {
  const secret = process.env.SANITY_WEBHOOK_SECRET;
  if (!secret) return new Response("SANITY_WEBHOOK_SECRET no configurado", { status: 500 });

  const body = await request.text();
  const signature = request.headers.get(SIGNATURE_HEADER_NAME) ?? "";
  if (!(await isValidSignature(body, signature, secret))) {
    // Si pasa siempre, SANITY_WEBHOOK_SECRET no coincide con el «Secret» del webhook en sanity.io/manage.
    console.warn("[revalidate] Aviso de Sanity rechazado: la firma no coincide con SANITY_WEBHOOK_SECRET.");
    return new Response(null, { status: 401 });
  }

  // Lo guardado caduca al momento; justo después se vuelve a leer, así las visitas no esperan.
  revalidateTag("content", { expire: 0 });
  after(() => getProducts().catch(() => null));
  return Response.json({ revalidated: true });
}
