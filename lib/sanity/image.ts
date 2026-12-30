import { createImageUrlBuilder } from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";

const builder = createImageUrlBuilder({ projectId, dataset });

/** Foto tal como la pide GROQ (IMAGE en lib/content.ts). */
export type SanityImage = {
  _key?: string;
  alt?: string | null;
  crop?: { top: number; bottom: number; left: number; right: number } | null;
  hotspot?: { x: number; y: number } | null;
  asset?: { _id: string; url: string; metadata?: { dimensions?: { width: number; height: number }; lqip?: string | null } } | null;
};

/** Foto lista para la web (next/image). */
export type Photo = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Centro de interés del Studio, para encuadrar la foto en cada hueco (CSS object-position). */
  focal: string;
  /** Versión diminuta y borrosa (la da Sanity): se ve de fondo mientras llega la foto. */
  lqip?: string;
};

/**
 * Convierte una foto de Sanity en una foto de la web. De momento, a su calidad original: la
 * dirección del archivo tal cual subido (si se ha recortado en el Studio, recortado, sin cambiar
 * calidad ni formato). El centro de interés se pasa a % de la foto ya recortada.
 */
export function toPhoto(img: SanityImage | null | undefined, fallbackAlt = ""): Photo | null {
  if (!img?.asset?.url) return null;
  const dims = img.asset.metadata?.dimensions ?? { width: 1200, height: 1600 };
  const c = img.crop ?? { top: 0, bottom: 0, left: 0, right: 0 };
  const cropW = Math.max(0.01, 1 - c.left - c.right);
  const cropH = Math.max(0.01, 1 - c.top - c.bottom);
  const cropped = c.top || c.bottom || c.left || c.right;
  const clamp = (v: number) => Math.round(Math.min(100, Math.max(0, v)));
  const x = clamp((((img.hotspot?.x ?? 0.5) - c.left) / cropW) * 100);
  const y = clamp((((img.hotspot?.y ?? 0.5) - c.top) / cropH) * 100);
  return {
    src: cropped ? builder.image(img).url() : img.asset.url,
    alt: img.alt || fallbackAlt,
    width: Math.round(dims.width * cropW),
    height: Math.round(dims.height * cropH),
    focal: `${x}% ${y}%`,
    lqip: img.asset.metadata?.lqip ?? undefined,
  };
}

/**
 * La misma foto, pedida a Sanity a un ancho concreto y en el formato más ligero que acepte el
 * navegador (WebP/AVIF), con calidad alta: pesa mucho menos que la original y se pinta enseguida.
 */
export function sized(photo: Photo | null, width: number): Photo | null {
  if (!photo || !photo.src.startsWith("https://cdn.sanity.io/")) return photo;
  return { ...photo, src: `${photo.src}${photo.src.includes("?") ? "&" : "?"}w=${width}&q=90&auto=format` };
}

/** Varias fotos (las que no tienen archivo se quitan). */
export const toPhotos = (imgs: (SanityImage | null)[] | null | undefined, fallbackAlt = "") =>
  (imgs ?? []).map((i) => toPhoto(i, fallbackAlt)).filter((p): p is Photo => p !== null);

/**
 * Miniatura recortada a 3:4, como en la web, en JPG (para Stripe y los correos: no todos aceptan WebP
 * ni recortan la foto), por su centro de interés. Fotos que no son de Sanity: tal cual.
 */
export function cropThumb(photo: Photo | null | undefined, width: number, height: number): string | null {
  if (!photo) return null;
  if (!photo.src.startsWith("https://cdn.sanity.io/")) return /^https:\/\//.test(photo.src) ? photo.src : null;
  const [x, y] = photo.focal.split(" ").map((v) => (parseFloat(v) / 100).toFixed(2));
  const sep = photo.src.includes("?") ? "&" : "?";
  return `${photo.src}${sep}w=${width}&h=${height}&fit=crop&crop=focalpoint&fp-x=${x}&fp-y=${y}&fm=jpg&q=85`;
}
