"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";

/**
 * Fotos que aparecen en orden, de izquierda a derecha (las de una fila de productos): cada una se
 * muestra cuando ya han llegado ella y todas las de antes. Así, al entrar por primera vez, no aparece
 * antes la de la derecha (si pesa menos) que la de la izquierda. Si una de antes tarda mucho, la
 * siguiente no la espera más de un momento (WAIT_MS).
 */
const WAIT_MS = 250;

type Reveal = { ready: (index: number) => boolean; done: (index: number) => void };
const RevealContext = createContext<Reveal | null>(null);

export function RevealInOrder({ children }: { children: React.ReactNode }) {
  const [loaded, setLoaded] = useState<Set<number>>(() => new Set());
  const done = useCallback((index: number) => setLoaded((s) => (s.has(index) ? s : new Set(s).add(index))), []);
  const ready = useCallback(
    (index: number) => {
      for (let i = 0; i < index; i++) if (!loaded.has(i)) return false;
      return true;
    },
    [loaded],
  );
  return <RevealContext.Provider value={{ ready, done }}>{children}</RevealContext.Provider>;
}

/** Para una foto en la posición `index`: si ya le toca aparecer. Sin RevealInOrder alrededor, siempre. */
export function useRevealTurn(index: number | undefined, loaded: boolean) {
  const ctx = useContext(RevealContext);
  const [waited, setWaited] = useState(false);
  const inGroup = !!ctx && index !== undefined;
  // Al llegar: avisa (las de después ya pueden aparecer) y, por si alguna de antes tarda, espera un poco y sale igual.
  useEffect(() => {
    if (!inGroup || !loaded) return;
    ctx.done(index);
    const t = setTimeout(() => setWaited(true), WAIT_MS);
    return () => clearTimeout(t);
  }, [ctx, inGroup, index, loaded]);
  if (!inGroup) return true;
  return loaded && (waited || ctx.ready(index));
}
