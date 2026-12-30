import { isAdmin } from "@/lib/admin/session";
import { bookingKey, listBookings, workshopOf } from "@/lib/bookings";
import { getWorkshops } from "@/lib/content";

/** CSV de las reservas de un workshop (una columna por pregunta), con «;» y BOM para Excel en español. */
export async function GET(request: Request) {
  if (!(await isAdmin())) return new Response("No autorizado", { status: 401 });
  const slug = new URL(request.url).searchParams.get("workshop") ?? "";
  const [all, workshops] = await Promise.all([listBookings(), getWorkshops("es")]);
  const rows = slug ? all.filter((b) => bookingKey(b, workshops) === slug) : all;
  const questions = [...new Set(rows.flatMap((b) => b.answers.map((a) => a.question)))];
  const cell = (v: unknown) => {
    const s = String(v ?? "");
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const STATUS = { pending: "Pago a medias", new: "Sin pagar", paid: "Pagada", cancelled: "Cancelada" } as const;
  const PAYMENT = { card: "Tarjeta", cash: "Efectivo", bizum: "Bizum", paypal: "PayPal" } as const;
  const header = ["Número", "Fecha", "Estado", "Workshop", "Nombre", "Email", "Teléfono", "Pago", "Precio", ...questions, "Notas"];
  const lines = rows.map((b) =>
    [
      b.number,
      new Date(b.createdAt).toLocaleString("es-ES", { timeZone: "Europe/Madrid" }),
      STATUS[b.status],
      workshopOf(b, workshops)?.title ?? b.workshopTitle,
      b.name,
      b.email,
      b.phone,
      b.paymentMethod ? PAYMENT[b.paymentMethod] : "",
      (b.priceCents / 100).toFixed(2).replace(".", ","),
      ...questions.map((q) => b.answers.find((a) => a.question === q)?.answer ?? ""),
      b.notes,
    ]
      .map(cell)
      .join(";"),
  );
  const day = new Date().toISOString().slice(0, 10);
  return new Response("\uFEFF" + [header.join(";"), ...lines].join("\r\n"), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="reservas-${slug || "workshops"}-${day}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
