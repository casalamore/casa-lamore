"use client";

import { useParams } from "next/navigation";
import { dict, toLang, type Lang } from "./i18n";

/** Idioma de la página (de la dirección: /es/… → es; si no, inglés). Para componentes de cliente. */
export function useLang(): Lang {
  return toLang(useParams<{ lang?: string }>()?.lang);
}

/** Los textos fijos del idioma de la página. */
export const useDict = () => dict(useLang());
