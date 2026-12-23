import type { Metadata, Viewport } from "next";
import { StudioTitle } from "./StudioTitle";

// El Studio nunca sale en buscadores.
export const metadata: Metadata = {
  title: "Studio – Casa Lamore",
  referrer: "same-origin",
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Layout propio del Studio (/studio): sin la cabecera, el pie ni los estilos de la web. */
export default function StudioLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es">
      <body style={{ margin: 0 }}>
        <StudioTitle />
        {children}
      </body>
    </html>
  );
}
