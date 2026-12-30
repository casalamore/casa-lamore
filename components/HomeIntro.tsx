"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

const LETTER_MS = 45; // cada letra aparece 45 ms después de la anterior
const LETTER_FADE_MS = 400; // y tarda 400 ms en verse del todo
const HOLD_MS = 1200; // la frase entera se queda 1,2 s
const OUT_MS = 600; // y se funde en 0,6 s

/**
 * Entrada de la Home: el lema del About (Studio) aparece letra por letra en el centro de la
 * pantalla, en blanco y espaciado, se queda un momento y se funde; entonces aparece el menú de la
 * Home (children). Si el dispositivo pide reducir el movimiento, o no hay lema, el menú sale directo.
 * Solo una vez por visita (pestaña del navegador, sessionStorage): al volver a la Home, el menú sale
 * directo. Un script mínimo lo mira antes de pintar la página (html[data-intro-seen], globals.css),
 * para que la frase no asome ni un instante.
 */
const SEEN_KEY = "casa-lamore-intro";
const noop = () => () => {};
const SEEN_SCRIPT = `try{if(sessionStorage.getItem("${SEEN_KEY}"))document.documentElement.setAttribute("data-intro-seen","")}catch(e){}`;
export function HomeIntro({ lines, children }: { lines: string[]; children: React.ReactNode }) {
  const letters = lines.reduce((n, l) => n + l.length, 0);
  const [running, setPhase] = useState<"letters" | "out" | "done">(letters ? "letters" : "done");
  // Ya vista en esta visita (html[data-intro-seen]): el menú, directo. En el servidor no se sabe (el
  // script de abajo y globals.css lo resuelven antes de pintar).
  const seen = useSyncExternalStore(noop, () => document.documentElement.hasAttribute("data-intro-seen"), () => false);
  const phase = seen ? "done" : running;

  // Terminada (o al salir de la Home a mitad): marcada como vista, también para volver sin recargar.
  useEffect(() => {
    const seen = () => document.documentElement.setAttribute("data-intro-seen", "");
    if (phase === "done") seen();
    return seen;
  }, [phase]);

  useEffect(() => {
    if (!letters || document.documentElement.hasAttribute("data-intro-seen")) return;
    try {
      sessionStorage.setItem(SEEN_KEY, "1");
    } catch {}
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
      <script dangerouslySetInnerHTML={{ __html: SEEN_SCRIPT }} />
      {phase !== "done" && (
        <p
          aria-hidden
          className={`home-intro-text pointer-events-none absolute inset-0 z-10 flex flex-col items-center justify-center px-[var(--margin)] text-center font-serif text-[14px] leading-[1.4] tracking-[0.25em] text-white transition-opacity ease-out lg:text-[19px] ${phase === "out" ? "opacity-0" : "opacity-100"}`}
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
      <div className={`home-intro-menu transition-opacity duration-700 ease-out ${phase === "done" ? "opacity-100" : "pointer-events-none opacity-0"}`}>{children}</div>
    </>
  );
}
