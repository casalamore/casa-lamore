/** Productos de prueba, fijos en el código mientras se maqueta. Después saldrán de Sanity. */
type Photo = { src: string; alt: string; width: number; height: number };

export type Product = {
  slug: string;
  name: string;
  /** Descripción corta, en la colección. */
  summary: string;
  scent: string;
  /** Peso neto, en gramos. */
  weight: number;
  /** Descripción de la ficha: un texto por párrafo. */
  description: string[];
  /** Apartados desplegables de la ficha. */
  details: { title: string; text: string }[];
  /** Foto de la colección y foto grande de la ficha. */
  image: Photo;
  photo: Photo;
};

export const products: Product[] = Array.from({ length: 5 }, (_, i) => ({
  slug: `el-ritual-${i + 1}`,
  name: "El Ritual",
  summary: "Handmade candle made with Soy Wax and Essential Oils.",
  scent: "Almendro en flor & miel",
  weight: 144,
  description: [
    "Llegar a casa. Encender una vela. Respirar.",
    "Cada año, en pleno invierno, los almendros de Mallorca florecen antes que todo lo demás. Es un momento breve y silencioso, y esta vela quiere guardarlo.",
    "Una fragancia fresca y cálida a la vez: la claridad del eucalipto y la menta se abre paso hacia el dulzor suave del almendro en flor y la miel, y se asienta en un fondo amaderado que envuelve sin pesar. Despeja el espacio, baja el ruido y te devuelve a ti.",
    "Para empezar el día con la mente clara, para concentrarte o para cerrar la jornada despacio. Sin añadir nada a tu lista. Solo una pausa.",
  ],
  details: ["Notas olfativas", "La pieza", "Detalles", "Modo de uso"].map((title) => ({
    title,
    text: "Texto de prueba, pendiente del definitivo. Ocupa un par de líneas para ver cómo queda el apartado abierto.",
  })),
  image: { src: "/temp/producto-prueba.png", alt: "El Ritual", width: 408, height: 460 },
  photo: { src: "/temp/producto-prueba-grande.jpg", alt: "El Ritual", width: 1775, height: 2226 },
}));

/** Un producto y su número en la colección (01, 02…), o null si no existe. */
export function getProduct(slug: string): { product: Product; number: string } | null {
  const i = products.findIndex((p) => p.slug === slug);
  return i < 0 ? null : { product: products[i], number: productNumber(i) };
}

export const productNumber = (index: number) => String(index + 1).padStart(2, "0");
