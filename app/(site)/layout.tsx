import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/app/fonts";
import { Header } from "@/components/Header";
import "../globals.css";

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export const metadata: Metadata = {
  title: { default: "Casa Lamore", template: "%s – Casa Lamore" },
  applicationName: "Casa Lamore",
};

/** Web pública. El Studio tiene su propio <html> (app/(studio)/layout.tsx): no comparten estilos. */
export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`site ${fontVariables}`} suppressHydrationWarning>
      <body>
        <Header />
        <main>{children}</main>
      </body>
    </html>
  );
}
