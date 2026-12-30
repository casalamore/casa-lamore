"use client";

import { useSyncExternalStore } from "react";

const noop = () => () => {};

/** «Salir de la vista previa»: solo con la web abierta en modo borrador fuera del Studio (no dentro de su vista previa). */
export function DraftExit() {
  const outsideStudio = useSyncExternalStore(noop, () => window.self === window.top, () => false);
  if (!outsideStudio) return null;
  return (
    // Es una ruta de la API (no una página): un enlace normal, con recarga.
    // eslint-disable-next-line @next/next/no-html-link-for-pages
    <a
      href="/api/draft-mode/disable"
      className="fixed bottom-[var(--margin)] left-1/2 z-50 -translate-x-1/2 rounded-full bg-black px-[14px] py-[8px] font-sans text-caption text-white"
    >
      Salir de la vista previa
    </a>
  );
}
