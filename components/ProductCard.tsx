import Image from "next/image";
import Link from "next/link";
import type { Product } from "@/lib/products";

/** Tarjeta de la colección: número, foto, nombre, descripción corta, añadir y enlace a la ficha. */
export function ProductCard({ product, number }: { product: Product; number: string }) {
  const href = `/product/${product.slug}`;
  return (
    <li className="flex flex-col items-start">
      <p className="text-[16px]">( {number} )</p>
      <Link href={href} prefetch tabIndex={-1} aria-hidden className="mt-[31px] block w-full">
        {/* Proporción del diseño: 193,5 × 218. */}
        <Image
          src={product.image.src}
          alt={product.image.alt}
          width={product.image.width}
          height={product.image.height}
          unoptimized
          className="aspect-[387/436] w-full object-cover"
        />
      </Link>
      <h2 className="mt-[15px] text-[16px] uppercase">
        <Link href={href} prefetch>{product.name}</Link>
      </h2>
      <p className="mt-[13px] max-w-[175px]">{product.summary}</p>
      <div className="mt-auto flex flex-col items-start pt-[31px]">
        {/* Sin acción hasta que esté hecha la Bag. */}
        <button type="button">Add to cart</button>
        <Link href={href} prefetch className="mt-[6px] font-sans text-[11px] text-muted">
          More info about the product
        </Link>
      </div>
    </li>
  );
}
