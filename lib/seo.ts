import type { Metadata } from "next";
import { stegaClean } from "next-sanity";
import type { Photo } from "@/lib/content";
import { dict, localePath, type Lang } from "@/lib/i18n";

// SEO automático: cada página saca su título, descripción y foto para compartir de lo que ya hay en
// el Studio. Títulos
// «Deià – Casa Lamore» (plantilla en app/(site)/layout.tsx).

export const SITE_NAME = "Casa Lamore";

/**
 * Dirección pública de la web (SEO y correos): SITE_URL (el dominio real) o, en Vercel, la de
 * producción; en local, localhost. Un SITE_URL de local en Vercel no vale (se ignora).
 */
export const siteUrl = () => {
  const env = process.env;
  const vercel = env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${env.VERCEL_PROJECT_PRODUCTION_URL}` : "";
  const site = env.VERCEL && /\/\/(localhost|127\.0\.0\.1|192\.168\.)/.test(env.SITE_URL ?? "") ? "" : env.SITE_URL;
  return (site || vercel || "http://localhost:3000").replace(/\/+$/, "");
};

/** Texto plano recortado a `max` caracteres (sin cortar palabras), para la descripción. */
function clip(text: string | null | undefined, max = 160): string {
  const t = (text ?? "").replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  return `${t.slice(0, t.lastIndexOf(" ", max - 1)).replace(/[,.;:\s]+$/, "")}…`;
}

/** La misma página en los dos idiomas (para Google: hreflang). «x-default», la inglesa. */
export const languageAlternates = (path: string) => ({ en: path, es: localePath(path, "es"), "x-default": path });

/**
 * Metadatos de una página: título, descripción, dirección canónica (la del idioma de la página),
 * la misma página en el otro idioma y foto para redes. `path`, sin el idioma.
 */
export function pageMetadata({
  title,
  description,
  path,
  image,
  lang,
}: {
  title?: string;
  description?: string;
  path: string;
  image?: Photo | null;
  lang: Lang;
}): Metadata {
  // Sin las marcas invisibles de la vista previa del Studio.
  const t = stegaClean(title);
  const d = clip(stegaClean(description)) || undefined;
  const img = image;
  const images = img ? [{ url: img.src, width: img.width, height: img.height, alt: t || SITE_NAME }] : undefined;
  return {
    title: t,
    description: d,
    alternates: { canonical: localePath(path, lang), languages: languageAlternates(path) },
    openGraph: { title: t ? `${t} – ${SITE_NAME}` : SITE_NAME, description: d, url: localePath(path, lang), locale: dict(lang).meta.ogLocale, images },
    twitter: { card: "summary_large_image", images: img ? [img.src] : undefined },
  };
}
