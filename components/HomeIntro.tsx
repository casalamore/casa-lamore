"use client";

import { useEffect, useState } from "react";

const LETTER_MS = 45; // cada letra aparece 45 ms después de la anterior
const LETTER_FADE_MS = 400; // y tarda 400 ms en verse del todo
const HOLD_MS = 1200; // la frase entera se queda 1,2 s
const OUT_MS = 600; // y se funde en 0,6 s

/**
 * Entrada de la Home: el lema del About (Studio) aparece letra por letra en el centro de la
 * pantalla, en blanco y espaciado, se queda un momento y se funde; entonces aparece el menú de la
 * Home (children). Si el dispositivo pide reducir el movimiento, o no hay lema, el menú sale directo.
 */
export function HomeIntro({ lines, children }: { lines: string[]; children: React.ReactNode }) {
  const letters = lines.reduce((n, l) => n + l.length, 0);
  const [phase, setPhase] = useState<"letters" | "out" | "done">(letters ? "letters" : "done");

  useEffect(() => {
    if (!letters) return;
    // Reducir movimiento: sin esperas (el menú sale enseguida).
    const total = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : letters * LETTER_MS + LETTER_FADE_MS + HOLD_MS;
    const out = setTimeout(() => setPhase("out"), total);
    const done = setTimeout(() => setPhase("done"), total ? total + OUT_MS : 0);
    return () => {
      clearTimeout(out);
      clearTimeout(done);
    };
  }, [letters]);

  let i = 0;
  return (
    <>
      {phase !== "done" && (
        <p
          aria-hidden
          className={`pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-[var(--margin)] text-center font-serif text-[14px] leading-[1.4] tracking-[0.25em] text-white transition-opacity ease-out lg:text-[19px] ${phase === "out" ? "opacity-0" : "opacity-100"}`}
          style={{ transitionDuration: `${OUT_MS}ms` }}
        >
          {lines.map((line) => (
            <span key={line} className="block whitespace-pre">
              {[...line].map((ch) => {
                const delay = i++ * LETTER_MS;
                return (
                  <span key={delay} className="intro-letter" style={{ animationDelay: `${delay}ms`, animationDuration: `${LETTER_FADE_MS}ms` }}>
                    {ch}
                  </span>
                );
              })}
            </span>
          ))}
        </p>
      )}
      <div className={`transition-opacity duration-700 ease-out ${phase === "done" ? "opacity-100" : "pointer-events-none opacity-0"}`}>{children}</div>
    </>
  );
}
