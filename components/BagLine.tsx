"use client";

import Link from "next/link";
import { MAX_QUANTITY, setQuantity, type BagItem } from "@/lib/bag-store";
import { formatPrice } from "@/lib/format";
import { productHref } from "@/lib/navigation";

/**
 * Un producto del carrito: foto, nombre, precio, unidades (− +) y «Remove». En la página del carrito y
 * en el rápido. `compact`: en escritorio, foto y separación más pequeñas (página del carrito, para que
 * quepan más productos en la pantalla).
 */
/**
 * Miniatura de la foto: de Sanity, ya pequeña (3:4, a 3× para pantallas retina) y no la original, que
 * pesa mucho y tardaba en pintarse (el carrito rápido parpadeaba al abrirse).
 */
export const thumb = (src: string) =>
  src.startsWith("https://cdn.sanity.io/") ? `${src}${src.includes("?") ? "&" : "?"}w=240&h=320&fit=crop&auto=format` : src;

export function BagLine({ item, compact = false }: { item: BagItem; compact?: boolean }) {
  const photo = `aspect-[3/4] w-[80px] ${compact ? "lg:w-[60px]" : ""}`;
  return (
    <li className={`flex gap-[15px] border-b-[0.5px] border-black py-[20px] first:pt-0 ${compact ? "last:pb-[26px] lg:py-[16px] lg:last:pb-[23px]" : ""}`}>
      <Link href={productHref(item.slug)} className="shrink-0">
        {item.image ? (
          // <img> normal, sin carga diferida (la de next/image hacía que la foto apareciera un instante
          // después de abrir el carrito rápido) y descodificada antes de pintarse.
          // eslint-disable-next-line @next/next/no-img-element
          <img src={thumb(item.image)} alt={item.name} width={80} height={107} decoding="sync" className={`${photo} bg-[#d9d8d3] object-cover`} />
        ) : (
          <div aria-hidden className={`${photo} bg-[#d9d8d3]`} />
        )}
      </Link>
      <div className="flex flex-1 flex-col">
        <div className="flex justify-between gap-[15px]">
          <Link href={productHref(item.slug)} className="text-body uppercase">
            {item.name}
          </Link>
          <span>{formatPrice(item.priceCents * item.quantity)}</span>
        </div>
        <p className="mt-[6px] font-sans text-caption text-muted">{formatPrice(item.priceCents)}</p>
        <div className="mt-auto flex items-center gap-[14px] pt-[10px] font-sans text-caption">
          <button type="button" aria-label={`One less ${item.name}`} onClick={() => setQuantity(item.slug, item.quantity - 1)} className="px-[2px]">
            −
          </button>
          <span aria-label="Quantity">{item.quantity}</span>
          <button
            type="button"
            aria-label={`One more ${item.name}`}
            disabled={item.quantity >= MAX_QUANTITY}
            onClick={() => setQuantity(item.slug, item.quantity + 1)}
            className="px-[2px] disabled:opacity-30"
          >
            +
          </button>
          <button type="button" onClick={() => setQuantity(item.slug, 0)} className="ml-[10px] text-muted">
            Remove
          </button>
        </div>
      </div>
    </li>
  );
}
