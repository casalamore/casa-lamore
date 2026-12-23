import { escapeHtml } from "@/lib/email";
import { formatPrice } from "@/lib/format";
import { siteUrl } from "@/lib/seo";

/*
 * Diseño de los correos, con la estética de la web: fondo blanco, el logo de la web («CASA LAMORE» en
 * Amiri espaciada) como imagen (public/emails/logo-casa-lamore.png, a 3× para que se vea nítido; en SVG
 * no lo muestran ni Gmail ni Outlook) o, sin dirección pública (en local), en texto; títulos en Amiri y textos en Geist, sin negritas, negro y gris (#808080) y líneas finas.
 * Gmail y Outlook no cargan letras propias: ahí salen Georgia y Helvetica, las más parecidas.
 * Todo con tablas y estilos en línea (lo único que respetan todos los programas de correo) y siempre
 * en claro, también con el modo oscuro.
 */
const TEXT = "#000000";
const MUTED = "#808080";
const LINE = "1px solid #e0e0e0";
const SERIF = "Amiri, Georgia, 'Times New Roman', Times, serif";
const SANS = "Geist, -apple-system, BlinkMacSystemFont, 'Helvetica Neue', Helvetica, Arial, sans-serif";

const sans = `font-family:${SANS};color:${TEXT};font-size:12px;line-height:18px;font-weight:400;`;
export const p = (html: string, extra = "") => `<p style="${sans}margin:0;${extra}">${html}</p>`;
export const muted = (html: string, extra = "") => p(html, `color:${MUTED};${extra}`);
const serif = (html: string, size: number, extra = "") =>
  `<p style="font-family:${SERIF};color:${TEXT};font-size:${size}px;line-height:${Math.round(size * 1.3)}px;font-weight:400;margin:0;${extra}">${html}</p>`;

/** Bloque separado del anterior. */
export const section = (html: string) =>
  `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:48px 0 0;"><tr><td>${html}</td></tr></table>`;

/** Título de un bloque, en mayúsculas como en la web. */
export const heading = (text: string) => serif(escapeHtml(text).toUpperCase(), 14, "padding:0 0 14px;");

/** Miniatura de cada producto en los correos: 3:4, como en la web. */
export const THUMB = { width: 52, height: 69 };

export type EmailLine = { name: string; quantity: number; totalCents: number; image: string | null };

/**
 * Productos, cada uno con su miniatura (si tiene una foto pública), «Nombre × unidades» y el precio a
 * la derecha; debajo, subtotal, envío y total. Sin envío: «To be confirmed» / «Por confirmar».
 */
export function itemsTable(
  lines: EmailLine[],
  subtotalCents: number,
  shippingCents: number | null,
  t: { subtotal: string; shipping: string; pending: string; total: string },
) {
  const rows = lines
    .map((l, n) => {
      const cell = `padding:${n ? 14 : 0}px 0 14px;${n < lines.length - 1 ? `border-bottom:${LINE};` : ""}vertical-align:middle;`;
      return `<tr>
  ${l.image ? `<td width="66" style="${cell}"><img src="${escapeHtml(l.image)}" width="${THUMB.width}" height="${THUMB.height}" alt="" style="display:block;width:${THUMB.width}px;height:${THUMB.height}px;object-fit:cover;border:0;"></td>` : ""}
  <td style="${cell}">${serif(`${escapeHtml(l.name).toUpperCase()} × ${l.quantity}`, 14)}</td>
  <td align="right" style="${cell}text-align:right;white-space:nowrap;">${p(formatPrice(l.totalCents))}</td>
</tr>`;
    })
    .join("");
  const row = (label: string, value: string, extra = "") => `<tr>
  <td style="padding:4px 0;${extra}">${muted(escapeHtml(label))}</td>
  <td align="right" style="padding:4px 0;text-align:right;white-space:nowrap;${extra}">${p(escapeHtml(value))}</td>
</tr>`;
  const total = shippingCents == null ? t.pending : formatPrice(subtotalCents + shippingCents);
  return section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-top:${LINE};margin-top:4px;">
  <tr><td colspan="2" style="padding:12px 0 0;"></td></tr>
  ${row(t.subtotal, formatPrice(subtotalCents))}
  ${row(t.shipping, shippingCents == null ? t.pending : formatPrice(shippingCents))}
  ${row(t.total, total, "padding-top:12px;")}
</table>`);
}

/** Enlace de texto subrayado (p. ej. «Track your order»). */
export function textLink(href: string, label: string) {
  return `<a href="${escapeHtml(href)}" style="font-family:${SANS};font-size:12px;line-height:18px;color:${TEXT} !important;text-decoration:underline !important;text-underline-offset:3px;">${escapeHtml(label)}</a>`;
}

/** Título de un bloque centrado. */
export const centeredHeading = (text: string) => serif(escapeHtml(text).toUpperCase(), 14, "padding:0 0 14px;text-align:center;");

/** Botón negro con el texto blanco. */
export function button(href: string, label: string) {
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:28px auto 0;"><tr><td style="background:${TEXT};">
  <a href="${escapeHtml(href)}" style="display:inline-block;padding:11px 18px;font-family:${SANS};font-size:12px;line-height:18px;color:#ffffff !important;text-decoration:none;letter-spacing:1px;">${escapeHtml(label).toUpperCase()}</a>
</td></tr></table>`;
}

/** Dos columnas (en el móvil, una debajo de otra): p. ej. dirección y contacto. */
export function columns(cols: { title: string; lines: string[] }[]) {
  const td = (c: { title: string; lines: string[] }) =>
    `<td class="col" width="50%" style="padding:0 16px 0 0;vertical-align:top;">${muted(escapeHtml(c.title), "padding-bottom:6px;")}${p(
      c.lines.filter(Boolean).map(escapeHtml).join("<br>"),
    )}</td>`;
  return section(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${cols.map(td).join("")}</tr></table>`);
}

/** El logo de la web (Amiri, espaciada) como imagen, del tamaño de un texto de 20 px; en local, en texto. */
function logo() {
  const site = siteUrl();
  if (!/^https:\/\//.test(site)) return serif("CASA LAMORE", 20, "letter-spacing:4px;text-align:center;");
  return `<img src="${site}/emails/logo-casa-lamore.png" width="173" height="15" alt="CASA LAMORE" style="display:block;width:173px;height:15px;border:0;outline:none;text-decoration:none;font-family:${SERIF};font-size:20px;letter-spacing:4px;color:${TEXT};">`;
}

/** Página entera: el logo, el título, el número, el texto y los bloques; abajo, el pie (opcional). */
export function layout(o: {
  lang: "en" | "es";
  title: string;
  number?: string;
  intro?: string;
  content: string;
  footer?: string;
  preheader?: string;
}) {
  return `<!doctype html>
<html lang="${o.lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light only">
<meta name="supported-color-schemes" content="light">
<title>${escapeHtml(o.title)}</title>
<link href="https://fonts.googleapis.com/css2?family=Amiri&family=Geist:wght@400&display=swap" rel="stylesheet">
<style>
:root { color-scheme: light only; supported-color-schemes: light; }
body, table, td, p, a { -webkit-text-size-adjust: 100%; text-size-adjust: 100%; }
a { color: ${TEXT} !important; text-decoration: none !important; }
@media (max-width: 480px) { .col { display: block !important; width: 100% !important; padding: 0 0 24px !important; } }
</style>
</head>
<body style="margin:0;padding:0;background:#ffffff;">
${o.preheader ? `<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(o.preheader)}</div>` : ""}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#ffffff;">
  <tr><td align="center" style="padding:56px 24px 0;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
      <tr><td align="center" style="padding:0 0 48px;">${logo()}</td></tr>
      <tr><td align="center">${serif(escapeHtml(o.title), 18, "text-align:center;")}</td></tr>
      ${o.number ? `<tr><td align="center" style="padding:8px 0 0;">${muted(escapeHtml(o.number), "text-align:center;")}</td></tr>` : ""}
      ${o.intro ? `<tr><td align="center" style="padding:20px 0 0;">${p(o.intro, "text-align:center;max-width:380px;margin:0 auto;")}</td></tr>` : ""}
      <tr><td style="padding:0 0 56px;">${o.content}</td></tr>
    </table>
  </td></tr>
  ${
    o.footer
      ? `<tr><td align="center" style="border-top:${LINE};padding:32px 24px 56px;">${muted(o.footer, "text-align:center;max-width:380px;margin:0 auto;")}</td></tr>`
      : ""
  }
</table>
</body>
</html>`;
}
