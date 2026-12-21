import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import { Header } from "@/components/Header";
import { NotFoundMessage } from "@/components/NotFoundMessage";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found – Casa Lamore" };

/** Direcciones que no existen. Lleva su propio <html>: la web y el Studio no comparten layout. */
export default function GlobalNotFound() {
  return (
    <html lang="en" className={`site ${fontVariables}`} suppressHydrationWarning>
      <body>
        <Header />
        <main>
          <NotFoundMessage />
        </main>
      </body>
    </html>
  );
}
