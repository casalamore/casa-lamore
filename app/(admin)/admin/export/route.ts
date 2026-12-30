import { STATUS_LABEL } from "@/components/admin/StatusBadge";
import { isAdmin } from "@/lib/admin/session";
import { countryName } from "@/lib/countries";
import { toOrderView } from "@/lib/orders";
import { stripe } from "@/lib/stripe";

/** CSV de los pedidos (leídos de Stripe), con «;» y BOM para que Excel lo abra bien en español. */
export async function GET() {
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  const euros = (c: number) => (c / 100).toFixed(2).replace(".", ",");
  const cell = (v: unknown) => {
    const s = String(v ?? "");
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    "Número", "Fecha", "Estado", "Nombre", "Email", "Teléfono", "Dirección", "Piso", "Código postal", "Ciudad", "Provincia",
    "País", "Productos", "Subtotal", "Envío", "Descuento", "Total", "Reembolsado", "Transportista", "Seguimiento", "Packlink", "Nota",
  ];
  const lines: string[] = [];
  // Como mucho los 1.000 últimos pedidos.
  let count = 0;
  for await (const s of stripe().checkout.sessions.list({ status: "complete", limit: 100, expand: ["data.line_items", "data.payment_intent.latest_charge"] })) {
    if (++count > 1000) break;
    if (s.metadata?.kind !== "order") continue;
    const o = toOrderView(s);
    if (o.archived) continue;
    const a = o.address;
    lines.push(
      [
        o.number, new Date(o.date).toLocaleString("es-ES", { timeZone: "Europe/Madrid" }), STATUS_LABEL[o.status], o.name, o.email, o.phone,
        a?.line1, a?.line2, a?.postalCode, a?.city, a?.state, a ? countryName(a.country, "es") : "",
        s.metadata?.summary ?? "", euros(o.subtotalCents), euros(o.shippingCents), euros(o.discountCents), euros(o.totalCents),
        euros(o.refundedCents), o.tracking.carrier, o.tracking.number, o.packlinkRef, o.note,
      ]
        .map(cell)
        .join(";"),
    );
  }
  const day = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + [header.join(";"), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="pedidos-casa-lamore-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
