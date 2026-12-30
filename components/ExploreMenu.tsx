"use client";

import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "@/lib/motion";
import { lockScroll } from "@/lib/scroll-lock";
import { useCloseOnLeave } from "@/lib/use-close-on-leave";
import { createPortal } from "react-dom";
import { CollectionsMenu } from "./CollectionsMenu";
import type { MenuData } from "@/lib/navigation";
import { NavLink } from "./NavLink";

/**
 * «Explore the collection» de la cabecera (escritorio): al pulsarlo se abre, a pantalla completa y
 * debajo de la cabecera, el menú de colecciones en negro sobre el crema al 92 %. Se cierra al
 * pulsarlo otra vez, al pulsar en el fondo, con Esc o al ir a otra página: al pulsar un enlace del menú
 * sigue abierto hasta que la página nueva ya está cargada, y entonces se funde. Mientras está abierto, la cabecera va en negro (globals.css).
 */
export function ExploreMenu({ href, label, className, menu }: { href: string; label: string; className?: string; menu: MenuData }) {
  const [open, setOpen] = useState(false);
  /** Cerrándose: se funde y, al terminar, se quita. */
  const [closing, setClosing] = useState(false);
  const close = () => (reducedMotion() ? setOpen(false) : setClosing(true));
  // Atrás/adelante, página restaurada, otra pestaña, pantalla más estrecha…: cerrado al momento.
  useCloseOnLeave(() => {
    setOpen(false);
    setClosing(false);
  }, true);
  const link = useRef<HTMLAnchorElement>(null);
  const pathname = usePathname();
  const [shownOn, setShownOn] = useState(pathname);
  // Al cambiar de página (ya cargada), se funde y se quita.
  if (shownOn !== pathname) {
    setShownOn(pathname);
    if (open && !reducedMotion()) setClosing(true);
    else {
      setOpen(false);
      setClosing(false);
    }
  }

  useEffect(() => {
    document.documentElement.toggleAttribute("data-menu-open", open);
    if (!open) return;
    const unlock = lockScroll(); // abierto, la página no se mueve
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.removeAttribute("data-menu-open");
      unlock();
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Al pulsarlo se abre (en vez de ir a la página de todos los productos, que está en el menú,
  // «Collections»); pulsándolo otra vez se cierra.
  const toggle = (e: React.MouseEvent) => {
    e.preventDefault();
    if (open && !closing) return close();
    setOpen(true);
    setClosing(false);
  };

  // En la Home no sale: el mismo menú ya está en la página.
  if (stripLocale(pathname) === "/") return null;

  return (
    <>
      <NavLink ref={link} href={href} aria-expanded={open && !closing} className={className} onClick={toggle}>
        {label}
      </NavLink>
      {open &&
        createPortal(
          <div
            className={`fixed inset-0 z-20 bg-cream/92 ${closing ? "animate-fade-out" : "motion-safe:animate-fade-in"}`}
            onClick={(e) => e.target === e.currentTarget && close()}
            onAnimationEnd={(e) => {
              if (closing && e.target === e.currentTarget) {
                setOpen(false);
                setClosing(false);
              }
            }}
          >
            <div className="w-max px-[var(--margin)] pt-[var(--page-top)]">
              <CollectionsMenu tone="dark" collections={menu.collections} fragrances={menu.fragrances} onNavigate={(to) => to === stripLocale(pathname) && close()} />
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
