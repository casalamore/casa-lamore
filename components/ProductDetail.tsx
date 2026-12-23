import { Accordion } from "@/components/Accordion";
import { AddToCartButton } from "@/components/AddToCartButton";
import { Picture } from "@/components/Picture";
import { Slider } from "@/components/Slider";
import { formatPrice } from "@/lib/format";
import { bagItemOf, type Product } from "@/lib/content";

/**
 * Ficha de producto. Escritorio: textos a la izquierda y fotos a la derecha, quietas y a toda la
 * altura aunque los textos bajen; la columna de las fotos mide lo justo para una foto 3:4 entera
 * (sin cortarla por abajo), como mucho media pantalla. Móvil: las fotos arriba (3:4) y los textos
 * debajo. Si el producto tiene varias fotos, se pasan (components/Slider.tsx).
 */
export function ProductDetail({ product, number }: { product: Product; number: string }) {
  return (
    <article className="flex flex-1 flex-col lg:flex-row-reverse">
      <Slider className="aspect-[3/4] w-full lg:sticky lg:top-0 lg:aspect-auto lg:h-svh lg:w-[min(50vw,75svh)] lg:shrink-0">
        {(product.photos.length ? product.photos : [null]).map((photo, i) => (
          <Picture key={photo?.src ?? i} photo={photo} preload={i === 0} className="h-full w-full" />
        ))}
      </Slider>

      {/* Escritorio: todo el bloque, centrado en vertical en el espacio que queda bajo la cabecera. Las dos separaciones grandes (85 y 145 px en el
          diseño, a 945 de alto) se reducen en pantallas bajas, para que quepa todo sin bajar. Margen
          proporcional al ancho: 136 px a 1512. */}
      <div className="flex flex-col items-start px-[var(--margin)] pb-[80px] pt-[40px] lg:min-h-svh lg:min-w-0 lg:flex-1 lg:justify-center lg:pb-[clamp(14px,9svh-35px,50px)] lg:pt-[calc(var(--header-h)+clamp(14px,9svh-35px,50px))] lg:pl-[9vw]">
        <h1 className="flex gap-[19px] text-body uppercase">
          <span className="normal-case">( No. {number} )</span>
          {product.name}
        </h1>
        {(product.scent || product.weight) && (
          <p className="mt-[20px] font-sans text-caption text-muted">
            {[product.scent, product.weight ? `${product.weight}gr` : ""].filter(Boolean).join("  -  ")}
          </p>
        )}
        <div className="mt-[26px] grid w-full max-w-[560px] gap-[14px] font-sans text-caption lg:max-w-[520px]">
          {product.description.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <p className="mt-[26px] font-sans text-caption">{formatPrice(product.priceCents)}</p>
        <div className="mt-[32px] w-full max-w-[560px] lg:mt-[clamp(10px,12svh-60px,45px)] lg:max-w-[500px]">
          <Accordion items={product.details} name="product-details" />
        </div>
        {/* Móvil y tableta: a la derecha, alineado con el final del acordeón. Descripción, acordeón y
            botón con el mismo ancho (todo el de la pantalla en móvil; hasta 560 px en tableta). */}
        <div className="mt-[52px] flex w-full max-w-[560px] justify-end lg:mt-[clamp(24px,16svh-80px,64px)] lg:block lg:w-auto lg:max-w-none">
          <AddToCartButton item={bagItemOf(product)} className="cta text-[14px]! leading-[18px]! lg:text-caption! lg:leading-[14px]!" />
        </div>
      </div>
    </article>
  );
}
