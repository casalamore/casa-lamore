/**
 * Correos de la web con Resend (resend.com, plan gratuito). Hacen falta RESEND_API_KEY y un remitente
 * de un dominio verificado en Resend (EMAIL_FROM, p. ej. «Casa Lamore <hello@casalamore.com>»). Sin
 * ellos, el correo no se envía y se avisa en los registros del servidor; lo demás sigue funcionando.
 */
import { LOGO_CID, LOGO_FILENAME, LOGO_PNG_BASE64 } from "./emails/logo";

/** Archivo adjunto: nombre, contenido en texto y su tipo (p. ej. el evento .ics de una reserva). */
export type Attachment = { filename: string; content: string; contentType: string };

export async function sendEmail(msg: {
  to: string | string[];
  bcc?: string[];
  subject: string;
  html: string;
  replyTo?: string;
  attachments?: Attachment[];
}) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM?.trim().replace(/^["']|["']$/g, "");
  if (!key || !from) {
    console.warn("[correo] Sin RESEND_API_KEY o EMAIL_FROM: no se envía «%s».", msg.subject);
    return false;
  }
  const attachments = [
    ...(msg.attachments ?? []).map((a) => ({
      filename: a.filename,
      content: Buffer.from(a.content, "utf8").toString("base64"),
      content_type: a.contentType,
    })),
    // El logo de la cabecera, dentro del correo (se enseña en el texto, no como adjunto).
    ...(msg.html.includes(`cid:${LOGO_CID}`)
      ? [{ filename: LOGO_FILENAME, content: LOGO_PNG_BASE64, content_type: "image/png", content_id: LOGO_CID }]
      : []),
  ];
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from,
      to: msg.to,
      ...(msg.bcc?.length ? { bcc: msg.bcc } : {}),
      subject: msg.subject,
      html: msg.html,
      // Versión en texto plano: los correos solo con HTML puntúan peor en los filtros de spam.
      text: htmlToText(msg.html),
      reply_to: msg.replyTo,
      ...(attachments.length ? { attachments } : {}),
    }),
    signal: AbortSignal.timeout(8_000),
  }).catch((e) => {
    console.error("[correo] Error:", e);
    return null;
  });
  if (!res?.ok) {
    console.error("[correo] Resend respondió", res?.status, await res?.text().catch(() => ""));
    return false;
  }
  return true;
}

/** Correo de la tienda (SHOP_EMAIL): a quien llegan los pedidos y las reservas. */
export const shopEmail = () => process.env.SHOP_EMAIL?.trim() || null;

/** Copia oculta de los avisos a la tienda (SHOP_BCC, uno o varios separados por comas). */
export const shopBcc = () =>
  (process.env.SHOP_BCC ?? process.env.INQUIRIES_BCC ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);

/** Texto a HTML seguro (para meter en un correo lo que escribe el cliente). */
export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function htmlToText(html: string) {
  return html
    .replace(/<(head|style|title)[^>]*>[\s\S]*?<\/\1>/gi, "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|tr|h1)>/gi, "\n")
    .replace(/<\/td>/gi, "  ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .split("\n")
    .map((l) => l.replace(/[ \t]+/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
