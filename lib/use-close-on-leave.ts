"use client";

import { useEffect, useRef } from "react";

/**
 * Cierra al momento (sin animación) un menú o el carrito rápido en los casos en que no tiene sentido
 * que siga abierto, como en Tatsmood:
 * - «Atrás» / «Adelante» del navegador (popstate).
 * - Al volver a una página que el navegador tenía guardada tal cual (bfcache: Safari y Chrome la
 *   restauran con el panel abierto) y al salir de ella (pageshow / pagehide).
 * - Al cambiar de pestaña o de aplicación (la página deja de estar visible).
 * - Al cruzar el ancho de escritorio (1024 px), si se pasa `breakpoint`: el menú del móvil en
 *   escritorio o el desplegable de escritorio en móvil.
 */
export function useCloseOnLeave(close: () => void, breakpoint = false) {
  const latest = useRef(close);
  useEffect(() => {
    latest.current = close;
  });
  useEffect(() => {
    const run = () => latest.current();
    const onShow = (e: PageTransitionEvent) => e.persisted && run();
    const onVisibility = () => document.visibilityState === "hidden" && run();
    const desktop = window.matchMedia("(min-width: 1024px)");
    window.addEventListener("popstate", run);
    window.addEventListener("pageshow", onShow);
    window.addEventListener("pagehide", run);
    document.addEventListener("visibilitychange", onVisibility);
    if (breakpoint) desktop.addEventListener("change", run);
    return () => {
      window.removeEventListener("popstate", run);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("pagehide", run);
      document.removeEventListener("visibilitychange", onVisibility);
      if (breakpoint) desktop.removeEventListener("change", run);
    };
  }, [breakpoint]);
}
