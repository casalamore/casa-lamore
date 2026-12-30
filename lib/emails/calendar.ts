/**
 * Evento de calendario (.ics) para la confirmación de una reserva de workshop: al abrirlo, se añade
 * a Google Calendar, Apple Calendar, Outlook… Las horas del Studio son de Barcelona; en el archivo van
 * en UTC (con la «Z»), que todos los calendarios entienden sin más.
 */
type CalendarEvent = {
  uid: string;
  /** «2026-12-20». */
  date: string;
  /** «09:30», o "" para un evento de todo el día. */
  start: string;
  /** «11:30», o "": 2 horas después del inicio. */
  end: string;
  title: string;
  location: string;
  description: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Minutos que Madrid va por delante de UTC en ese momento (60 en invierno, 120 en verano). */
function madridOffset(utcMs: number) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Madrid",
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(new Date(utcMs));
  const v = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  return (Date.UTC(v("year"), v("month") - 1, v("day"), v("hour"), v("minute")) - utcMs) / 60000;
}

/** «2026-12-20» y «09:30» en Barcelona → «20261220T083000Z». */
function utcStamp(date: string, time: string, plusMinutes = 0) {
  const [y, m, d] = date.split("-").map(Number);
  const [h, min] = time.split(":").map(Number);
  const local = Date.UTC(y, m - 1, d, h, min) + plusMinutes * 60000;
  const t = new Date(local - madridOffset(local) * 60000);
  return `${t.getUTCFullYear()}${pad(t.getUTCMonth() + 1)}${pad(t.getUTCDate())}T${pad(t.getUTCHours())}${pad(t.getUTCMinutes())}00Z`;
}

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Líneas de más de 75 bytes, partidas como pide el formato (con un espacio al empezar la siguiente). */
function fold(line: string) {
  const out: string[] = [];
  let cur = "";
  for (const ch of line) {
    if (Buffer.byteLength(cur + ch) > (out.length ? 74 : 75)) {
      out.push(cur);
      cur = "";
    }
    cur += ch;
  }
  out.push(cur);
  return out.join("\r\n ");
}

const minutesOf = (t: string) => {
  const [h, m] = t.split(":").map(Number);
  return h * 60 + m;
};

export function calendarEvent(e: CalendarEvent): string {
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}${pad(now.getUTCMonth() + 1)}${pad(now.getUTCDate())}T${pad(now.getUTCHours())}${pad(now.getUTCMinutes())}${pad(now.getUTCSeconds())}Z`;
  let when: string[];
  if (/^\d{2}:\d{2}$/.test(e.start)) {
    const length = /^\d{2}:\d{2}$/.test(e.end) && minutesOf(e.end) > minutesOf(e.start) ? minutesOf(e.end) - minutesOf(e.start) : 120;
    when = [`DTSTART:${utcStamp(e.date, e.start)}`, `DTEND:${utcStamp(e.date, e.start, length)}`];
  } else {
    // Sin hora: todo el día.
    const [y, m, d] = e.date.split("-").map(Number);
    const next = new Date(Date.UTC(y, m - 1, d + 1));
    when = [
      `DTSTART;VALUE=DATE:${e.date.replace(/-/g, "")}`,
      `DTEND;VALUE=DATE:${next.getUTCFullYear()}${pad(next.getUTCMonth() + 1)}${pad(next.getUTCDate())}`,
    ];
  }
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Casa Lamore//Workshops//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${e.uid}`,
    `DTSTAMP:${stamp}`,
    ...when,
    `SUMMARY:${escapeText(e.title)}`,
    ...(e.location ? [`LOCATION:${escapeText(e.location)}`] : []),
    ...(e.description ? [`DESCRIPTION:${escapeText(e.description)}`] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ]
    .map(fold)
    .join("\r\n")
    .concat("\r\n");
}
