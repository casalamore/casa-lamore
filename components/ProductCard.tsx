import { LocalLink as Link } from "@/components/LocalLink";
import { formatPrice } from "@/lib/format";
import { Picture } from "@/components/Picture";
import type { Product } from "@/lib/content";

/**
 * Producto de la colección. Escritorio: a la izquierda «( 01 )» arriba y, abajo, el nombre, la
 * descripción corta y el precio; a la derecha la foto (3:4). Medidas del diseño a 1512: columna de
 * texto de 253 px y foto de 349 × 466. Móvil: la foto arriba y los textos debajo.
 */
export function ProductCard({ product, number, className = "" }: { product: Product; number: string; className?: string }) {
  const href = product.href;
  return (
    <li className={`flex flex-col gap-[20px] lg:shrink-0 lg:flex-row-reverse lg:gap-0 ${className}`}>
      <Link href={href} prefetch tabIndex={-1} aria-hidden className="block w-full lg:w-[var(--photo-w)] lg:shrink-0">
        <Picture photo={product.image} fade className="aspect-[3/4] w-full" />
      </Link>
      <div className="flex flex-col justify-between text-body lg:w-[16.7vw] lg:pb-[22px] lg:pt-[4px]">
        <p className="hidden lg:block">( {number} )</p>
        <div>
          <h2 className="uppercase">
            <Link href={href} prefetch>
              {product.name}
            </Link>
          </h2>
          <p className="mt-[18px] max-w-[180px]">{product.summary}</p>
          <p className="mt-[24px] lg:mt-[60px]">{formatPrice(product.priceCents)}</p>
        </div>
      </div>
    </li>
  );
}
