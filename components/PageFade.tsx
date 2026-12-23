"use client";

import { usePathname } from "next/navigation";
import { useLayoutEffect, useRef } from "react";

/**
 * Al cambiar de página, la nueva aparece fundiéndose desde el crema del fondo. La cabecera y el pie
 * no se mueven. Va por dirección (pathname) y no con app/(site)/template.tsx, que solo se rehace al
 * cambiar de sección: entre «Workshops» y un workshop, o entre colecciones, no había fundido. Así
 * también se ve al volver atrás. Sin animación si el dispositivo pide reducir el movimiento.
 */
export function PageFade({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const box = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const a = box.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, easing: "ease-out" });
    return () => a?.cancel();
  }, [pathname]);
  return (
    <div ref={box} className="flex flex-1 flex-col">
      {children}
    </div>
  );
}
