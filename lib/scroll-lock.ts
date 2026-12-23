/**
 * Bloquea el scroll de la página mientras hay un menú abierto, sin tocar overflow: así no desaparece
 * la barra de scroll y nada de la cabecera se mueve al abrir y cerrar. Se cortan la rueda, el dedo
 * y las teclas de desplazamiento, salvo dentro de `inside` (el menú del móvil, que sí se puede bajar
 * si no cabe). Devuelve la función que lo desbloquea.
 */
export function lockScroll(inside?: () => Element | null) {
  const allowed = (t: EventTarget | null) => {
    const el = inside?.();
    return !!el && t instanceof Node && el.contains(t);
  };
  const stop = (e: Event) => {
    if (!allowed(e.target)) e.preventDefault();
  };
  const keys = new Set([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"]);
  const onKey = (e: KeyboardEvent) => {
    const t = e.target as Element | null;
    if (keys.has(e.key) && !allowed(t) && !t?.closest("input, textarea, select, [contenteditable]")) e.preventDefault();
  };
  const opts = { passive: false } as const;
  window.addEventListener("wheel", stop, opts);
  window.addEventListener("touchmove", stop, opts);
  window.addEventListener("keydown", onKey);
  return () => {
    window.removeEventListener("wheel", stop);
    window.removeEventListener("touchmove", stop);
    window.removeEventListener("keydown", onKey);
  };
}
