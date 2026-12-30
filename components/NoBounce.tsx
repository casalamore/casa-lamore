"use client";

import { useEffect } from "react";

/**
 * Quita el rebote y la inercia del final de la página mientras esta página está a la vista
 * (globals.css, html[data-no-bounce]). Va con un efecto y no con :has() en el CSS porque Next.js deja
 * las páginas anteriores ocultas en la página (para volver atrás al momento): con :has() la regla
 * seguía puesta en la página siguiente. Al ocultarse o salir, el efecto se deshace.
 */
export function NoBounce() {
  useEffect(() => {
    document.documentElement.setAttribute("data-no-bounce", "");
    return () => document.documentElement.removeAttribute("data-no-bounce");
  }, []);
  return null;
}
