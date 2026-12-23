import { createImageUrlBuilder } from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";

const builder = createImageUrlBuilder({ projectId, dataset });

/** Foto tal como la pide GROQ (IMAGE en lib/content.ts). */
export type SanityImage = {
  _key?: string;
  alt?: string | null;
  crop?: { top: number; bottom: number; left: number; right: number } | null;
  hotspot?: { x: number; y: number } | null;
  asset?: { _id: string; url: string; metadata?: { dimensions?: { width: number; height: number } } } | null;
};

/** Foto lista para la web (next/image). */
export type Photo = {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Centro de interés del Studio, para encuadrar la foto en cada hueco (CSS object-position). */
  focal: string;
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
  };
}

/** Varias fotos (las que no tienen archivo se quitan). */
export const toPhotos = (imgs: (SanityImage | null)[] | null | undefined, fallbackAlt = "") =>
  (imgs ?? []).map((i) => toPhoto(i, fallbackAlt)).filter((p): p is Photo => p !== null);
