"use client";

import { useEffect, useRef } from "react";

/**
 * Vídeo de fondo, sin sonido y en bucle. Arranca solo; además se reanuda al volver a la pestaña o con
 * el botón atrás, porque el iPhone lo deja pausado.
 */
export function BackgroundVideo({ src, className }: { src: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const play = () => {
      const video = ref.current;
      if (!video || document.visibilityState !== "visible") return;
      video.muted = true;
      video.play().catch(() => {}); // en modo de bajo consumo el iPhone no lo deja: se queda quieto
    };
    play();
    document.addEventListener("visibilitychange", play);
    window.addEventListener("pageshow", play);
    return () => {
      document.removeEventListener("visibilitychange", play);
      window.removeEventListener("pageshow", play);
    };
  }, []);
  return <video ref={ref} src={src} autoPlay muted loop playsInline preload="auto" aria-hidden tabIndex={-1} className={className} />;
}
