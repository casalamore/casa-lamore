"use client";

import { useEffect, useState } from "react";
import { addToBag, showQuickBag, type BagItem } from "@/lib/bag-store";

/** «Añadir al carrito»: lo añade, abre el carrito rápido y durante un momento dice «Añadido al carrito». */
export function AddToCartButton({
  item,
  className,
  label = "Añadir al carrito",
  addedLabel = "Añadido al carrito",
}: {
  item: Omit<BagItem, "quantity">;
  className?: string;
  label?: string;
  addedLabel?: string;
}) {
  const [added, setAdded] = useState(false);
  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(false), 1500);
    return () => clearTimeout(t);
  }, [added]);
  return (
    <button
      type="button"
      data-add-to-cart
      className={className}
      onClick={() => {
        addToBag(item);
        setAdded(true);
        // Se abre el carrito rápido: en escritorio al momento; en móvil y tableta, un segundo después.
        if (window.matchMedia("(min-width: 1024px)").matches) showQuickBag();
        else setTimeout(showQuickBag, 1000);
      }}
    >
      {added ? addedLabel : label}
    </button>
  );
}
