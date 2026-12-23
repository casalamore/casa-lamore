"use client";

import { useEffect } from "react";
import { FLASH_COOKIE, type Flash as FlashData } from "@/lib/admin/flash-cookie";

/**
 * Aviso tras una acción del panel (verde, o rojo si es un error). Al verse, se borra su cookie y la
 * página sube del todo para que se lea (tras enviar un formulario de abajo, Next deja el scroll donde
 * estaba).
 */
export function Flash({ flash }: { flash: FlashData | null }) {
  useEffect(() => {
    if (!flash) return;
    document.cookie = `${FLASH_COOKIE}=; path=/admin; max-age=0`;
    // Después de que Next coloque el scroll tras la navegación.
    const t = setTimeout(() => window.scrollTo({ top: 0, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }), 50);
    return () => clearTimeout(t);
  }, [flash]);
  if (!flash) return null;
  return (
    <p
      role="status"
      className={`mb-6 rounded-md border px-4 py-2.5 ${
        flash.error ? "border-[#ffc5cf] bg-[#fff5f7] text-[#a41c4e]" : "border-[#b5e3a7] bg-[#efffed] text-[#05690d]"
      }`}
    >
      {flash.text}
    </p>
  );
}
