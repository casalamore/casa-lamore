import type { Metadata } from "next";
import { ProductCard } from "@/components/ProductCard";
import { productNumber, products } from "@/lib/products";

export const metadata: Metadata = { title: "Explore the collection" };

/**
 * Colección. Como en el diseño, los productos van abajo en la pantalla (a 115 px del borde). Escritorio:
 * 5 por fila; márgenes y separaciones proporcionales al ancho (134 y 69 px a 1512).
 */
export default function CollectionPage() {
  return (
    <section className="flex min-h-svh flex-1 flex-col justify-end px-[var(--margin)] pb-[80px] pt-[calc(var(--header-h)+60px)] lg:px-[8.86vw] lg:pb-[115px]">
      <h1 className="sr-only">Explore the collection</h1>
      <ul className="grid grid-cols-2 gap-x-[20px] gap-y-[70px] md:grid-cols-3 lg:grid-cols-5 lg:gap-x-[4.6vw] lg:gap-y-[120px]">
        {products.map((p, i) => (
          <ProductCard key={p.slug} product={p} number={productNumber(i)} />
        ))}
      </ul>
    </section>
  );
}
