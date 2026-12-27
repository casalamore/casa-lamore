"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BagLine, thumb } from "@/components/BagLine";
import { QUICK_BAG_EVENT, QUICK_BAG_TOGGLE, useBag } from "@/lib/bag-store";
import { formatPrice } from "@/lib/format";
import { reducedMotion } from "@/lib/motion";
import { useCloseOnLeave } from "@/lib/use-close-on-leave";

/**
 * Carrito rápido: se abre al añadir un producto, a la derecha y a toda la altura (en móvil, a todo
 * el ancho), con el mismo fondo crema al 95 % que el desplegable de «Explore the collection», por
 * debajo de la cabecera. Arriba los productos y abajo del todo el subtotal y «Checkout». Lleva los productos, el subtotal y «Checkout» (texto
 * subrayado), que lleva a la página del carrito. Al añadir se va solo a los 2 segundos (no mientras
 * el ratón está encima o se está usando) o al sacar el ratón del panel. Pulsando «Carrito» de la
 * cabecera se abre y se queda abierto hasta volver a pulsarlo (o la X en móvil), pulsar fuera, Esc,
 * cambiar de página o vaciarlo.
 * Va directamente en <body> para no heredar el color ni las mayúsculas de la cabecera.
 */
export function QuickBag() {
  const items = useBag();
  const pathname = usePathname();
  const panel = useRef<HTMLDivElement>(null);
  const [openOn, setOpenOn] = useState<string | null>(null);
  /** Cada vez que se añade algo cuenta uno más: vuelve a empezar la cuenta de los 2 segundos. */
  const [shownAt, setShownAt] = useState(0);
  /** Ratón encima o foco dentro: no se va. */
  const [busy, setBusy] = useState(false);
  /** Cerrándose: sale hacia la derecha y, al terminar, se quita. */
  const [closing, setClosing] = useState(false);
  /** Abierto pulsando el carrito de la cabecera: no se va solo, se cierra pulsándolo otra vez (o con la X). */
  const [pinned, setPinned] = useState(false);
  const hide = () => (reducedMotion() ? setOpenOn(null) : setClosing(true));
  // Atrás/adelante, página restaurada, otra pestaña…: cerrado al momento.
  useCloseOnLeave(() => {
    setOpenOn(null);
    setClosing(false);
    setBusy(false);
    setPinned(false);
  });
  // Al cambiar de página (también yendo a «Checkout» y volviendo luego con un enlace a la misma
  // página), cerrado: si no, volvería a salir abierto en la página donde se abrió.
  const [lastPath, setLastPath] = useState(pathname);
  if (pathname !== lastPath) {
    setLastPath(pathname);
    setOpenOn(null);
    setClosing(false);
    setBusy(false);
    setPinned(false);
  }
  // Abierto también vacío (pulsando «Carrito» sin nada): sale el aviso de carrito vacío.
  const open = openOn === pathname && items !== null;

  // Las miniaturas, descargadas y descodificadas de antemano (en cuanto hay productos), para que al
  // abrir el carrito aparezcan ya pintadas y no parpadeen.
  const warmed = useRef(new Map<string, HTMLImageElement>());
  useEffect(() => {
    for (const i of items ?? []) {
      if (!i.image || warmed.current.has(i.image)) continue;
      const img = new Image();
      img.src = thumb(i.image);
      img.decode?.().catch(() => {});
      warmed.current.set(i.image, img);
    }
  }, [items]);

  // Abierto: la cabecera que queda encima va en negro (app/globals.css).
  useEffect(() => {
    // Mientras se cierra ya no cuenta como abierto: la X vuelve a ser el «(2)» al momento.
    document.documentElement.toggleAttribute("data-bag-open", open && !closing);
    return () => document.documentElement.removeAttribute("data-bag-open");
  }, [open, closing]);

  useEffect(() => {
    if (!open || busy || pinned) return;
    const t = setTimeout(hide, 2000);
    return () => clearTimeout(t);
  }, [open, busy, pinned, shownAt]);

  // Pulsar el carrito de la cabecera lo abre o lo cierra.
  const openRef = useRef(false);
  useEffect(() => {
    // Abierto o cerrándose: pulsar la X (o «Carrito») lo cierra, nunca lo vuelve a abrir.
    openRef.current = open;
  });
  useEffect(() => {
    const toggle = () => {
      if (openRef.current) {
        setClosing(true);
        return;
      }
      setOpenOn(window.location.pathname);
      setClosing(false);
      setPinned(true);
    };
    window.addEventListener(QUICK_BAG_TOGGLE, toggle);
    return () => window.removeEventListener(QUICK_BAG_TOGGLE, toggle);
  }, []);

  useEffect(() => {
    const show = () => {
      setOpenOn(window.location.pathname);
      setClosing(false);
      setPinned(false);
      setShownAt((n) => n + 1);
      setBusy(false);
    };
    window.addEventListener(QUICK_BAG_EVENT, show);
    return () => {
      window.removeEventListener(QUICK_BAG_EVENT, show);
    };
  }, []);

  useEffect(() => {
    if (!open) return;
    const close = () => {
      hide();
      setBusy(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    const onDown = (e: PointerEvent) => {
      const t = e.target as Element;
      // Fuera del panel; volver a pulsar «Añadir al carrito» lo deja abierto.
      if (
        !panel.current?.contains(t) &&
        !t.closest("[data-add-to-cart], [data-bag-link]")
      )
        close();
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  if (!open) return null;
  const subtotal = items.reduce((n, i) => n + i.priceCents * i.quantity, 0);
  return createPortal(
    <div
      ref={panel}
      role="dialog"
      aria-label="Carrito"
      onPointerEnter={(e) => e.pointerType === "mouse" && setBusy(true)}
      onPointerLeave={(e) => {
        setBusy(false);
        // Abierto al añadir: con el ratón, al salir del panel se cierra (salvo hacia la cabecera, que
        // está encima). Abierto pulsando «Carrito», no.
        if (
          !pinned &&
          e.pointerType === "mouse" &&
          !(e.relatedTarget as Element | null)?.closest?.(".site-header")
        )
          hide();
      }}
      onFocus={() => setBusy(true)}
      onBlur={(e) =>
        !e.currentTarget.contains(e.relatedTarget) && setBusy(false)
      }
      onAnimationEnd={(e) => {
        if (closing && e.target === e.currentTarget) {
          setOpenOn(null);
          setClosing(false);
        }
      }}
      className={`fixed inset-y-0 right-0 z-20 flex w-full flex-col bg-cream pt-[var(--header-h)] lg:bg-cream/95 text-black sm:w-[440px] ${closing ? "animate-slide-out" : "motion-safe:animate-slide-in"}`}
    >
      {items.length === 0 ? (
        // Vacío: el aviso y «Continue shopping» (a todos los productos), centrados.
        <div className="grid flex-1 place-content-center justify-items-center gap-[24px] px-[var(--margin)] pb-[var(--header-h)] text-center">
          <p>Your bag is currently empty</p>
          <Link href="/collection" className="cta">
            Continue shopping
          </Link>
        </div>
      ) : (
        <>
          {/* En móvil, los productos empiezan a la misma distancia de la cabecera que el menú (48 px). */}
          <ul className="flex-1 overflow-y-auto overscroll-contain px-[var(--margin)] pt-[48px] lg:pt-[var(--margin)]">
            {items.map((i) => (
              <BagLine key={i.slug} item={i} />
            ))}
          </ul>
          <div className="px-[var(--margin)] pb-[calc(var(--margin)*2+env(safe-area-inset-bottom))] lg:pb-[calc(var(--margin)+env(safe-area-inset-bottom))]">
            {/* Mismo espacio bajo la línea que encima: 20 px, el del último producto. */}
        <div className="flex justify-between pt-[20px] uppercase">
              <span>Subtotal</span>
              <span>{formatPrice(subtotal)}</span>
            </div>
            <Link href="/carrito" className="cta mt-[26px] block text-center">
              Checkout
            </Link>
          </div>
        </>
      )}
    </div>,
    document.body,
  );
}
