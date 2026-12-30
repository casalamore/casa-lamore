"use client";

import Image from "next/image";
import { useLayoutEffect, useRef, useState } from "react";
import type { Photo } from "@/lib/sanity/image";
import { useRevealTurn } from "./RevealInOrder";

/**
 * Foto del Studio a su calidad original, encuadrada por su centro de interés (object-position). Sin
 * foto todavía, un rectángulo gris del mismo tamaño (className pone el ancho y la proporción).
 * Con `fade` (las fotos de las páginas de productos, components/ProductCard.tsx): mientras se
 * descarga no se ve, y al llegar aparece con un fundido; si ya estaba descargada (volver a una
 * página, fotos en caché), sale directamente, sin fundido. Con `order` (dentro de RevealInOrder), además
 * espera a que hayan llegado las de antes: aparecen de izquierda a derecha.
 */
export function Picture({
  photo,
  className = "",
  preload,
  alt,
  fade = false,
  order,
}: {
  photo: Photo | null | undefined;
  className?: string;
  preload?: boolean;
  alt?: string;
  fade?: boolean;
  order?: number;
}) {
  const img = useRef<HTMLImageElement>(null);
  const [loaded, setLoaded] = useState(!fade);
  // Ya descargada al aparecer: visible antes de pintarse (sin fundido).
  useLayoutEffect(() => {
    if (fade && img.current?.complete && img.current.naturalWidth) setLoaded(true);
  }, [fade, photo?.src]);
  const visible = useRevealTurn(order, loaded);
  if (!photo) return <div aria-hidden className={`bg-[#d9d8d3] ${className}`} />;
  return (
    <Image
      ref={img}
      src={photo.src}
      alt={alt ?? photo.alt}
      width={photo.width}
      height={photo.height}
      unoptimized
      preload={preload}
      // Las fotos importantes (preload: las de arriba del todo) se descodifican antes de pintar la
      // página: con «async» (lo normal de next/image) la página salía un instante sin ellas, con el
      // fondo liso, aunque ya estuvieran descargadas.
      decoding={preload ? "sync" : undefined}
      onLoad={() => setLoaded(true)}
      // Si no carga, no deja esperando a las de después.
      onError={() => setLoaded(true)}
      style={{ objectPosition: photo.focal }}
      className={`object-cover ${fade ? `transition-opacity duration-500 ease-out motion-reduce:transition-none ${visible ? "opacity-100" : "opacity-0"}` : ""} ${className}`}
    />
  );
}
