import { STATUS_LABEL } from "@/components/admin/StatusBadge";
import { isAdmin } from "@/lib/admin/session";
import { countryName } from "@/lib/countries";
import { listInquiries, STATUSES, type InquiryStatus } from "@/lib/inquiries";

/** CSV de las solicitudes (todas, o las de un estado), con «;» y BOM para que Excel lo abra bien en español. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  const estado = new URL(request.url).searchParams.get("estado") as InquiryStatus | null;
  const rows = await listInquiries(estado && STATUSES.includes(estado) ? estado : undefined);
  const euros = (c: number | null) => (c == null ? "" : (c / 100).toFixed(2).replace(".", ","));
  const cell = (v: unknown) => {
    const s = String(v ?? "");
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const header = [
    "Número", "Fecha", "Estado", "Nombre", "Email", "Teléfono", "Dirección", "Piso", "Código postal", "Ciudad", "Provincia",
    "País", "Productos", "Subtotal", "Envío", "Total", "Pago", "Pagada", "Transportista", "Seguimiento", "Enviada", "Mensaje", "Notas",
  ];
  const lines = rows.map((i) =>
    [
      i.number, new Date(i.createdAt).toLocaleString("es-ES", { timeZone: "Europe/Madrid" }), STATUS_LABEL[i.status], i.name, i.email,
      i.phone, i.addressLine1, i.addressLine2, i.postalCode, i.city, i.region, countryName(i.country, "es"),
      i.items.map((it) => `${it.name} × ${it.quantity}`).join(", "), euros(i.subtotalCents), euros(i.shippingCents), euros(i.totalCents),
      i.paymentMethod ?? "", i.paidAt ? new Date(i.paidAt).toLocaleDateString("es-ES") : "", i.trackingCarrier, i.trackingNumber,
      i.shippedAt ? new Date(i.shippedAt).toLocaleDateString("es-ES") : "", i.message, i.notes,
    ]
      .map(cell)
      .join(";"),
  );
  const day = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + [header.join(";"), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="solicitudes-casa-lamore-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
