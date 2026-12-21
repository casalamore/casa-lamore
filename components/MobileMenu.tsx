"use client";

import Link from "next/link";
import { useRef } from "react";
import type { NavLink } from "@/lib/navigation";

/**
 * Menú del móvil y la tableta, a pantalla completa. Usa el «popover» del propio navegador: se abre y
 * se cierra con los botones y con Esc sin código; aquí solo se cierra al pulsar un enlace.
 */
export function MobileMenu({ links }: { links: NavLink[] }) {
  const panel = useRef<HTMLDivElement>(null);
  return (
    <div className="lg:hidden">
      <button type="button" popoverTarget="mobile-menu" className="uppercase">
        Menu
      </button>
      <div ref={panel} id="mobile-menu" popover="auto" className="m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-white text-black">
        <div className="flex h-[var(--header-h)] items-center px-[var(--margin)]">
          <button type="button" popoverTarget="mobile-menu" popoverTargetAction="hide" className="uppercase">
            Close
          </button>
        </div>
        <nav aria-label="Main" className="grid justify-items-start gap-[22px] px-[var(--margin)] pt-[60px] text-[20px]">
          {links.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => panel.current?.hidePopover()}>
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  );
}
