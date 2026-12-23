"use client";

import { useSyncExternalStore } from "react";

/**
 * Carrito en el navegador, guardado en localStorage: añadir y quitar no llama al servidor.
 * Los precios de verdad los vuelve a leer el servidor al enviar la solicitud (app/api/inquiry).
 */
export type BagItem = { slug: string; name: string; priceCents: number; image: string; quantity: number };

export const MAX_QUANTITY = 10;
const KEY = "casa-lamore-bag";

let items: BagItem[] | null = null; // null hasta leer localStorage
const listeners = new Set<() => void>();

function read(): BagItem[] {
  try {
    const value: unknown = JSON.parse(window.localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(value)
      ? value.filter((i): i is BagItem => typeof i?.slug === "string" && Number.isInteger(i?.quantity) && i.quantity > 0)
      : [];
  } catch {
    return [];
  }
}

function save(next: BagItem[]) {
  items = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // Navegación privada o almacenamiento lleno: el carrito sigue funcionando en esta página.
  }
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  // Otra pestaña ha cambiado el carrito: aquí también.
  const onStorage = (e: StorageEvent) => {
    if (e.key !== KEY) return;
    items = read();
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

/** Lo que hay en el carrito; null en el servidor y en el primer pintado (aún no se ha leído). */
export function useBag(): BagItem[] | null {
  return useSyncExternalStore(subscribe, () => (items ??= read()), () => null);
}

export function addToBag(item: Omit<BagItem, "quantity">) {
  const current = items ?? read();
  const existing = current.find((i) => i.slug === item.slug);
  save(
    existing
      ? current.map((i) => (i.slug === item.slug ? { ...item, quantity: Math.min(i.quantity + 1, MAX_QUANTITY) } : i))
      : [...current, { ...item, quantity: 1 }],
  );
}

/** Cambia las unidades de un producto (0 lo quita). */
export function setQuantity(slug: string, quantity: number) {
  const current = items ?? read();
  save(
    quantity <= 0
      ? current.filter((i) => i.slug !== slug)
      : current.map((i) => (i.slug === slug ? { ...i, quantity: Math.min(quantity, MAX_QUANTITY) } : i)),
  );
}

export const clearBag = () => save([]);

/** Abre el carrito rápido (components/QuickBag.tsx): se llama al añadir un producto. */
export const QUICK_BAG_EVENT = "casa-lamore:quick-bag";
export const showQuickBag = () => window.dispatchEvent(new Event(QUICK_BAG_EVENT));
/** Móvil y tableta: tocar el carrito de la cabecera lo abre (y lo cierra), sin irse solo. */
export const QUICK_BAG_TOGGLE = "casa-lamore:quick-bag-toggle";
export const toggleQuickBag = () => window.dispatchEvent(new Event(QUICK_BAG_TOGGLE));
