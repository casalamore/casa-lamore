import type { NewBooking } from "@/lib/bookings";
import type { BookingPayment, WorkshopBooking } from "@/lib/content";
import { dayLabel, type Lang } from "@/lib/i18n";
import { escapeHtml, sendEmail, shopBcc, shopEmail } from "@/lib/email";
import { calendarEvent } from "./calendar";
import { formatPrice } from "@/lib/format";
import { columns, heading, layout, muted, p, section } from "./layout";

const PAYMENT: Record<Lang, Record<BookingPayment, string>> = {
  es: { card: "Tarjeta (pagado)", cash: "Efectivo", bizum: "Bizum", paypal: "PayPal" },
  en: { card: "Card (paid)", cash: "Cash, on the day", bizum: "Bizum", paypal: "PayPal" },
};

/**
 * Correos de una reserva de workshop: el aviso a Aina (siempre en español, con todas las respuestas;
 * al responder, va directo a quien reserva) y la confirmación a quien reserva, en el idioma en que
 * reservó (inglés o español), con la fecha, el lugar, cómo paga (con tarjeta ya está pagado; en
 * efectivo, el día) y el evento para su calendario. En efectivo salen al reservar (app/api/booking);
 * con tarjeta, al pagar (app/api/stripe/webhook).
 */
type Sent = NewBooking & { number: number | null; booking: WorkshopBooking };

/** Textos de la confirmación a quien reserva. */
const CUSTOMER = {
  en: {
    booked: "Thank you, your place is booked. Here are the details.",
    paid: "Thank you, we have received your payment and your place is booked.",
    cash: (price: string) => `Thank you, your place is booked. You will pay ${price} in cash on the day.`,
    calendar: "The event for your calendar is attached.",
    subject: (title: string, n: number | null) => `Your booking: ${title}${n ? ` (No. ${n})` : ""}`,
    title: "Booking received",
    number: (n: number) => `Booking No. ${n}`,
    you: "Your details",
    payment: "Payment",
    answers: "Your answers",
    footer: "If you have any questions, just reply to this email.",
    ics: "casa-lamore-workshop.ics",
  },
  es: {
    booked: "Gracias, tu plaza está reservada. Aquí tienes los detalles.",
    paid: "Gracias, hemos recibido tu pago y tu plaza está reservada.",
    cash: (price: string) => `Gracias, tu plaza está reservada. Pagarás ${price} en efectivo el día del taller.`,
    calendar: "Te adjuntamos el evento para tu calendario.",
    subject: (title: string, n: number | null) => `Tu reserva: ${title}${n ? ` (nº ${n})` : ""}`,
    title: "Reserva recibida",
    number: (n: number) => `Reserva nº ${n}`,
    you: "Tus datos",
    payment: "Pago",
    answers: "Tus respuestas",
    footer: "Si tienes cualquier pregunta, responde a este correo.",
    ics: "casa-lamore-taller.ics",
  },
};

const row = (label: string, value: string) => `<tr>
  <td style="padding:4px 16px 4px 0;vertical-align:top;white-space:nowrap;">${muted(escapeHtml(label))}</td>
  <td align="right" style="padding:4px 0;text-align:right;">${p(escapeHtml(value).replace(/\n/g, "<br>"))}</td>
</tr>`;
const table = (rows: [string, string][]) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
    .filter(([, v]) => v)
    .map(([l, v]) => row(l, v))
    .join("")}</table>`;

/** Fecha, hora, lugar y precio del workshop. */
function details(s: Sent, lang: Lang) {
  const b = s.booking;
  const t = lang === "es" ? { title: "Workshop", date: "Fecha", time: "Hora", place: "Lugar", price: "Precio" } : { title: "Workshop", date: "Date", time: "Time", place: "Place", price: "Price" };
  return section(
    heading(s.workshopTitle) +
      table([
        [t.date, dayLabel(s.workshopDate, lang)],
        [t.time, b.time && b.endTime ? `${b.time} – ${b.endTime}` : b.time],
        [t.place, [b.place, b.address].filter(Boolean).join("\n")],
        [t.price, s.priceCents ? formatPrice(s.priceCents) : ""],
      ]),
  );
}

/** Las respuestas: en español (Aina) o como las vio quien reservó (local), si reservó en inglés. */
const answersBlock = (s: Sent, title: string, local = false) =>
  s.answers.length ? section(heading(title) + table(s.answers.map((a) => (local && a.local ? a.local : a)).map((a) => [a.question, a.answer || "—"]))) : "";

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
          ...(s.paymentMethod ? [{ title: "Pago", lines: [PAYMENT.es[s.paymentMethod]] }] : []),
        ]) +
        answersBlock(s, "Respuestas"),
    }),
  });
}

/** Confirmación a quien reserva, en su idioma. */
export async function sendCustomerBooking(s: Sent) {
  const lang = s.lang;
  const t = CUSTOMER[lang];
  let intro = t.booked;
  if (s.priceCents > 0 && s.paymentMethod === "card") intro = t.paid;
  else if (s.priceCents > 0 && s.paymentMethod === "cash") intro = t.cash(formatPrice(s.priceCents));
  // El evento para su calendario (adjunto .ics), si el workshop tiene fecha.
  const b = s.booking;
  const ics = s.workshopDate
    ? calendarEvent({
        uid: `workshop-${s.workshopSlug}-${s.number ?? s.requestKey}@casalamoreee.com`,
        date: s.workshopDate,
        start: b.time,
        end: b.endTime,
        title: `Casa Lamore · ${s.workshopTitle}`,
        location: [b.place, b.address].filter(Boolean).join(", "),
        description: s.number ? t.number(s.number) : "",
      })
    : "";
  return sendEmail({
    to: s.email,
    replyTo: shopEmail() ?? undefined,
    subject: t.subject(s.workshopTitle, s.number),
    ...(ics ? { attachments: [{ filename: t.ics, content: ics, contentType: "text/calendar; charset=utf-8; method=PUBLISH" }] } : {}),
    html: layout({
      lang,
      title: t.title,
      number: s.number ? t.number(s.number) : undefined,
      intro: ics ? `${intro} ${t.calendar}` : intro,
      preheader: intro,
      content:
        details(s, lang) +
        columns([
          { title: t.you, lines: [s.name, s.email, s.phone] },
          ...(s.paymentMethod ? [{ title: t.payment, lines: [PAYMENT[lang][s.paymentMethod]] }] : []),
        ]) +
        answersBlock(s, t.answers, true),
      footer: t.footer,
    }),
  });
}
