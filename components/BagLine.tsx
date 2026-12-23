"use client";

import Image from "next/image";
import Link from "next/link";
import { MAX_QUANTITY, setQuantity, type BagItem } from "@/lib/bag-store";
import { formatPrice } from "@/lib/format";
import { productHref } from "@/lib/navigation";

/**
 * Un producto del carrito: foto, nombre, precio, unidades (− +) y «Remove». En la página del carrito y
 * en el rápido. `compact`: en escritorio, foto y separación más pequeñas (página del carrito, para que
 * quepan más productos en la pantalla).
 */
export function BagLine({ item, compact = false }: { item: BagItem; compact?: boolean }) {
  const photo = `aspect-[3/4] w-[80px] ${compact ? "lg:w-[60px]" : ""}`;
  return (
    <li className={`flex gap-[15px] border-b-[0.5px] border-black py-[15px] first:pt-0 ${compact ? "last:pb-[21px] lg:py-[12px] lg:last:pb-[18px]" : ""}`}>
      <Link href={productHref(item.slug)} className="shrink-0">
        {item.image ? (
          <Image src={item.image} alt={item.name} width={80} height={107} unoptimized className={`${photo} object-cover`} />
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
