import { Amiri, Geist } from "next/font/google";

/** Clásica: casi todos los textos. */
export const amiri = Amiri({ variable: "--font-amiri", subsets: ["latin"], weight: "400", style: ["normal", "italic"] });
/** Palo seco: textos pequeños y descripciones largas. */
export const geist = Geist({ variable: "--font-geist", subsets: ["latin"] });

export const fontVariables = `${amiri.variable} ${geist.variable}`;
