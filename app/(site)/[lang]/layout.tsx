import type { Metadata, Viewport } from "next";
import { notFound } from "next/navigation";
import { fontVariables } from "@/app/fonts";
import { DraftTools } from "@/components/DraftTools";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getHome, getMenuData } from "@/lib/content";
import { dict, isLang, LANGS, localePath, toLang } from "@/lib/i18n";
import { languageAlternates, SITE_NAME, siteUrl } from "@/lib/seo";
import "../../globals.css";

// Sin zoom al tocar un campo del formulario en iPhone: public/boot.js (solo en iPhone/iPad; en
// Android, maximum-scale impediría ampliar con los dedos).
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fdfcf7" /* = --color-cream */ };

/** Los dos idiomas, preparados de antemano: /… (inglés) y /es/… (español). */
export function generateStaticParams() {
  return LANGS.map((lang) => ({ lang }));
}

/** SEO de toda la web: el título de cada página va «Página – Casa Lamore»; descripción fija y, al compartir, la primera foto de la Home. */
export async function generateMetadata({ params }: LayoutProps<"/[lang]">): Promise<Metadata> {
  const lang = toLang((await params).lang);
  const description = dict(lang).meta.description;
  const image = (await getHome()).photos[0];
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: SITE_NAME, template: `%s – ${SITE_NAME}` },
    description,
    applicationName: SITE_NAME,
    alternates: { canonical: localePath("/", lang), languages: languageAlternates("/") },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: dict(lang).meta.ogLocale,
      title: SITE_NAME,
      description,
      url: localePath("/", lang),
      images: image ? [{ url: image.src, width: image.width, height: image.height, alt: SITE_NAME }] : undefined,
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

/**
 * Web pública, en inglés (/…) o en español (/es/…): proxy.ts lleva /… a la carpeta [lang] = en. El
 * Studio tiene su propio <html> (app/(studio)/layout.tsx): no comparten estilos.
 */
export default async function SiteLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang: raw } = await params;
  if (!isLang(raw)) notFound();
  const lang = raw;
  const { contact } = await getMenuData(lang);
  return (
    <html lang={lang} className={`site ${fontVariables}`} suppressHydrationWarning>
      <body>
        {/* Firma del desarrollador: comentario HTML visible solo en el código fuente. */}
        <div
          style={{ display: "none" }}
          dangerouslySetInnerHTML={{
            __html: `<!--
  Code and Design by Elvis Fabricio
  2026
  www.elvisfabricio.com
-->`,
          }}
        />
        <Header lang={lang} />
        <main>
          <div className="flex flex-1 flex-col">{children}</div>
        </main>
        <Footer contact={contact} />
        <DraftTools />
        {/* Arranque (zoom de los campos en iPhone): public/boot.js. */}
        <script async src="/boot.js" />
      </body>
    </html>
  );
}
