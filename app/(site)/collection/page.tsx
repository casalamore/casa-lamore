import type { Metadata } from "next";
import { ProductRow } from "@/components/ProductRow";
import { getProducts } from "@/lib/content";
import { ALL_PRODUCTS_HREF } from "@/lib/navigation";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const products = await getProducts();
  return pageMetadata({ title: "Collections", description: "All Casa Lamore candles, collection by collection.", path: ALL_PRODUCTS_HREF, image: products[0]?.image });
}

/** Todos los productos de todas las colecciones (components/ProductRow.tsx). */
export default async function AllProductsPage() {
  return <ProductRow title="Collections" items={await getProducts()} />;
}
