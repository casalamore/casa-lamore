import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { Accordion } from "@/components/Accordion";
import { getProduct, products } from "@/lib/products";

// La ficha se prepara entera antes de responder: así una que no existe devuelve un 404 de verdad (si
// no, Next.js empieza a responder con un 200 antes de saberlo).
export const ensureStatic = "navigation";

// Toda la ficha depende del producto: se muestra cuando está lista, sin un «cargando» de por medio. La
// colección la precarga entera (prefetch en components/ProductCard.tsx), así que al pulsar ya está.
export const instant = false;

export function generateStaticParams() {
  return products.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/product/[slug]">): Promise<Metadata> {
  const found = getProduct((await params).slug);
  return found ? { title: found.product.name, description: found.product.summary } : {};
}

/**
 * Ficha de producto. Escritorio: textos a la izquierda y foto en la mitad derecha, quieta y a toda la
 * altura aunque los textos bajen. Móvil: la foto arriba y los textos debajo.
 */
export default async function ProductPage({ params }: PageProps<"/product/[slug]">) {
  const found = getProduct((await params).slug);
  if (!found) notFound();
  const { product, number } = found;

  return (
    <article className="flex flex-1 flex-col lg:flex-row-reverse">
      <div className="lg:sticky lg:top-0 lg:h-svh lg:w-1/2">
        <Image
          src={product.photo.src}
          alt={product.photo.alt}
          width={product.photo.width}
          height={product.photo.height}
          unoptimized
          preload
          className="aspect-[4/5] w-full object-cover lg:aspect-auto lg:h-full"
        />
      </div>

      {/* Escritorio: todo el bloque, centrado en vertical en el espacio que queda bajo la cabecera. Las dos separaciones grandes (85 y 145 px en el
          diseño, a 945 de alto) se reducen en pantallas bajas, para que quepa todo sin bajar. Margen
          proporcional al ancho: 136 px a 1512. */}
      <div className="flex flex-col items-start px-[var(--margin)] pb-[80px] pt-[40px] lg:min-h-svh lg:w-1/2 lg:justify-center lg:pb-[50px] lg:pt-[calc(var(--header-h)+50px)] lg:pl-[9vw]">
        <h1 className="flex gap-[19px] text-[16px] uppercase">
          <span className="normal-case">( No. {number} )</span>
          {product.name}
        </h1>
        <p className="mt-[20px] font-sans text-[11px] leading-[14px] text-muted">
          {product.scent}
          <span className="mx-[6px]">-</span>
          {product.weight}gr
        </p>
        <div className="mt-[26px] grid w-full max-w-[352px] gap-[14px] font-sans text-[11px] leading-[14px]">
          {product.description.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <div className="mt-[45px] w-full max-w-[331px] lg:mt-[clamp(30px,23.3svh-135px,85px)]">
          <Accordion items={product.details} name="product-details" />
        </div>
        <div className="mt-[60px] lg:mt-[clamp(35px,49.2svh-320px,145px)]">
          {/* Sin acción hasta que esté hecha la Bag. */}
          <button type="button" className="text-[16px]">
            Add to cart
          </button>
        </div>
      </div>
    </article>
  );
}
