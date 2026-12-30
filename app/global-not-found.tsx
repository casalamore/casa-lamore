import type { Metadata } from "next";
import { fontVariables } from "@/app/fonts";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { getMenuData } from "@/lib/content";
import { NotFoundMessage } from "@/components/NotFoundMessage";
import "./globals.css";

export const metadata: Metadata = { title: "Page not found – Casa Lamore" };

/** Direcciones que no existen (en inglés). Lleva su propio <html>: la web y el Studio no comparten layout. */
export default async function GlobalNotFound() {
  const { contact } = await getMenuData();
  return (
    <html lang="en" className={`site ${fontVariables}`} suppressHydrationWarning>
      <body>
        <Header lang="en" />
        <main>
          <NotFoundMessage />
        </main>
        <Footer contact={contact} />
        <script async src="/boot.js" />
      </body>
    </html>
  );
}
