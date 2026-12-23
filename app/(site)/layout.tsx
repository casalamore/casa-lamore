import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/app/fonts";
import { DraftTools } from "@/components/DraftTools";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { PageFade } from "@/components/PageFade";
import { getHome, getMenuData } from "@/lib/content";
import { SITE_DESCRIPTION, SITE_NAME, siteUrl } from "@/lib/seo";
import "../globals.css";

// Sin zoom al tocar un campo del formulario en iPhone: public/boot.js (solo en iPhone/iPad; en
// Android, maximum-scale impediría ampliar con los dedos).
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#fdfcf7" /* = --color-cream */ };

/** SEO de toda la web: el título de cada página va «Página – Casa Lamore»; descripción fija y, al compartir, la primera foto de la Home. */
export async function generateMetadata(): Promise<Metadata> {
  const description = SITE_DESCRIPTION;
  const image = (await getHome()).photos[0];
  return {
    metadataBase: new URL(siteUrl()),
    title: { default: SITE_NAME, template: `%s – ${SITE_NAME}` },
    description,
    applicationName: SITE_NAME,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: SITE_NAME,
      locale: "en_GB",
      title: SITE_NAME,
      description,
      url: "/",
      images: image ? [{ url: image.src, width: image.width, height: image.height, alt: SITE_NAME }] : undefined,
    },
    twitter: { card: "summary_large_image" },
    formatDetection: { telephone: false, email: false, address: false },
  };
}

/** Web pública. El Studio tiene su propio <html> (app/(studio)/layout.tsx): no comparten estilos. */
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { contact } = await getMenuData();
  return (
    <html lang="en" className={`site ${fontVariables}`} suppressHydrationWarning>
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
        <Header />
        <main>
          <PageFade>{children}</PageFade>
        </main>
        <Footer contact={contact} />
        <DraftTools />
        {/* Arranque (zoom de los campos en iPhone): public/boot.js. */}
        <script async src="/boot.js" />
      </body>
    </html>
  );
}
