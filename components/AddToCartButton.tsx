"use client";

import { useEffect, useState } from "react";
import { addToBag, showQuickBag, type BagItem } from "@/lib/bag-store";
import { useDict } from "@/lib/use-lang";

/** «Add to cart» / «Añadir al carrito»: lo añade, abre el carrito rápido y durante un momento dice «Added to cart». */
export function AddToCartButton({ item, className }: { item: Omit<BagItem, "quantity">; className?: string }) {
  const t = useDict().cart;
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
      {added ? t.added : t.add}
    </button>
  );
}
