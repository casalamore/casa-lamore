import Image from "next/image";
import type { Photo } from "@/lib/sanity/image";

/**
 * Foto del Studio a su calidad original, encuadrada por su centro de interés (object-position). Sin
 * foto todavía, un rectángulo gris del mismo tamaño (className pone el ancho y la proporción).
 */
export function Picture({ photo, className = "", preload, alt }: { photo: Photo | null | undefined; className?: string; preload?: boolean; alt?: string }) {
  if (!photo) return <div aria-hidden className={`bg-[#d9d8d3] ${className}`} />;
  return (
    <Image
      src={photo.src}
      alt={alt ?? photo.alt}
      width={photo.width}
      height={photo.height}
      unoptimized
      preload={preload}
      style={{ objectPosition: photo.focal }}
      className={`object-cover ${className}`}
    />
  );
}
