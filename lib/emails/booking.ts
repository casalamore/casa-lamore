import type { NewBooking } from "@/lib/bookings";
import type { BookingPayment, WorkshopBooking } from "@/lib/content";
import { escapeHtml, sendEmail, shopBcc, shopEmail } from "@/lib/email";
import { calendarEvent } from "./calendar";
import { formatPrice } from "@/lib/format";
import { columns, heading, layout, muted, p, section } from "./layout";
import { bizumNumber } from "./status";

const PAYMENT_ES: Record<BookingPayment, string> = { bizum: "Bizum", cash: "Efectivo", paypal: "PayPal" };
const PAYMENT_EN: Record<BookingPayment, string> = { bizum: "Bizum", cash: "Cash", paypal: "PayPal" };

/**
 * Correos de una reserva de workshop: el aviso a Aina (en español, con todas las respuestas; al
 * responder, va directo a quien reserva) y la confirmación a quien reserva (en inglés como la web),
 * con la fecha, el lugar y cómo pagar según lo que eligió.
 */
type Sent = NewBooking & { number: number | null; dateLabel: string; booking: WorkshopBooking };


const row = (label: string, value: string) => `<tr>
  <td style="padding:4px 16px 4px 0;vertical-align:top;white-space:nowrap;">${muted(escapeHtml(label))}</td>
  <td align="right" style="padding:4px 0;text-align:right;">${p(escapeHtml(value).replace(/\n/g, "<br>"))}</td>
</tr>`;
const table = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .filter(([, v]) => v)
    .map(([l, v]) => row(l, v))
    .join("")}</table>`;

/** «domingo, 20 de diciembre» (para el correo de Aina, en español). */
const dayEs = (date: string | null) =>
  date ? new Date(`${date}T12:00:00Z`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }) : "";

/** Fecha, hora, lugar y precio del workshop. */
function details(s: Sent, lang: "es" | "en") {
  const b = s.booking;
  const t = lang === "es" ? { title: "Workshop", date: "Fecha", time: "Hora", place: "Lugar", price: "Precio" } : { title: "Workshop", date: "Date", time: "Time", place: "Place", price: "Price" };
  return section(
    heading(s.workshopTitle) +
      table([
        [t.date, lang === "es" ? dayEs(s.workshopDate) || s.dateLabel : s.dateLabel],
        [t.time, b.time && b.endTime ? `${b.time} – ${b.endTime}` : b.time],
        [t.place, [b.place, b.address].filter(Boolean).join("\n")],
        [t.price, s.priceCents ? formatPrice(s.priceCents) : ""],
      ]),
  );
}

const answersBlock = (s: Sent, title: string) => (s.answers.length ? section(heading(title) + table(s.answers.map((a) => [a.question, a.answer || "—"]))) : "");

/** Aviso a Aina. */
export async function sendShopBooking(s: Sent, saved: boolean) {
  const to = shopEmail();
  if (!to) {
    console.warn("[correo] Sin SHOP_EMAIL: no se avisa de la reserva.");
    return false;
  }
  return sendEmail({
    to,
    bcc: shopBcc(),
    replyTo: s.email,
    subject: `Nueva reserva${s.number ? ` nº ${s.number}` : ""} · ${s.workshopTitle.slice(0, 60)} · ${s.name.slice(0, 60)}`,
    html: layout({
      lang: "es",
      title: "Nueva reserva",
      number: s.number ? `Reserva nº ${s.number}` : undefined,
      intro: saved
        ? "Está en el panel, en «Reservas». Responde a este correo para escribir a quien ha reservado."
        : "<strong>No se ha podido guardar en el panel</strong>: apunta los datos de este correo.",
      content:
        details(s, "es") +
        columns([
          { title: "Quién", lines: [s.name, s.email, s.phone] },
          ...(s.paymentMethod ? [{ title: "Pago", lines: [PAYMENT_ES[s.paymentMethod]] }] : []),
        ]) +
        answersBlock(s, "Respuestas"),
    }),
  });
}

/** Confirmación a quien reserva, con cómo pagar. */
export async function sendCustomerBooking(s: Sent) {
  const bizum = bizumNumber();
  const concept = s.number ? `Workshop No. ${s.number}` : s.workshopTitle;
  let intro = "Thank you, your place is booked. Here are the details.";
  let pay = "";
  const method = s.paymentMethod;
  if (s.priceCents > 0 && method) {
    if (method === "bizum") {
      intro = `Thank you. To confirm your place, please pay ${formatPrice(s.priceCents)} by Bizum (details below).`;
      pay = section(heading("How to pay") + table([["Amount", formatPrice(s.priceCents)], ["Bizum", bizum], ["Payment concept", concept]]));
    } else if (method === "paypal") {
      intro = `Thank you. To confirm your place, please pay ${formatPrice(s.priceCents)} by PayPal: reply to this email and we will send you a payment request.`;
    } else {
      intro = `Thank you, your place is booked. You will pay ${formatPrice(s.priceCents)} in cash on the day.`;
    }
  }
  // El evento para su calendario (adjunto .ics), si el workshop tiene fecha.
  const b = s.booking;
  const ics = s.workshopDate
    ? calendarEvent({
        uid: `workshop-${s.workshopSlug}-${s.number ?? s.requestKey}@casalamoree.com`,
        date: s.workshopDate,
        start: b.time,
        end: b.endTime,
        title: `Casa Lamore · ${s.workshopTitle}`,
        location: [b.place, b.address].filter(Boolean).join(", "),
        description: s.number ? `Booking No. ${s.number}` : "",
      })
    : "";
  return sendEmail({
    to: s.email,
    replyTo: shopEmail() ?? undefined,
    subject: `Your booking: ${s.workshopTitle}${s.number ? ` (No. ${s.number})` : ""}`,
    ...(ics ? { attachments: [{ filename: "casa-lamore-workshop.ics", content: ics, contentType: "text/calendar; charset=utf-8; method=PUBLISH" }] } : {}),
    html: layout({
      lang: "en",
      title: "Booking received",
      number: s.number ? `Booking No. ${s.number}` : undefined,
      intro: ics ? `${intro} The event for your calendar is attached.` : intro,
      preheader: intro,
      content:
        details(s, "en") +
        pay +
        columns([
          { title: "Your details", lines: [s.name, s.email, s.phone] },
          ...(s.paymentMethod ? [{ title: "Payment", lines: [PAYMENT_EN[s.paymentMethod]] }] : []),
        ]) +
        answersBlock(s, "Your answers"),
      footer: "If you have any questions, just reply to this email.",
    }),
  });
}
