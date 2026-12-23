import type { Metadata, Viewport } from "next";
import { fontVariables } from "../fonts";
import "../globals.css";

// Panel de solicitudes (/admin): su propio <html>, sin la cabecera de la web y con su propio estilo
// (components/admin/ui.ts). Nunca en buscadores.
export const metadata: Metadata = {
  title: { default: "Solicitudes – Casa Lamore", template: "%s – Casa Lamore" },
  robots: { index: false, follow: false },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1 };

const SYSTEM_FONT = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={`h-full antialiased ${fontVariables}`}>
      <body className="min-h-full bg-[#f7f7f7] text-[14px] leading-[20px] text-[#111111]" style={{ fontFamily: SYSTEM_FONT }}>
        <div className="min-h-svh">{children}</div>
      </body>
    </html>
  );
}
