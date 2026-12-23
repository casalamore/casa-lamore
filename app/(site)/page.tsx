import type { Metadata } from "next";
import { CollectionsMenu } from "@/components/CollectionsMenu";
import { Picture } from "@/components/Picture";
import { getHome, getMenuData } from "@/lib/content";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const home = await getHome();
  return { ...pageMetadata({ path: "/", image: home.photos[0] }), title: { absolute: "Casa Lamore" } };
}

/**
 * Home: las dos fotos a pantalla completa: en escritorio una al lado de la otra (medio ancho cada
 * una) y en móvil y tableta una encima de la otra (media altura cada una). Encima,
 * en blanco, «Collections» con las colecciones y «The fragrances» (components/CollectionsMenu.tsx),
 * a --page-top (la separación común bajo la cabecera), con un velo negro suave encima de las fotos para que se lean bien.
 * Ocupa justo una pantalla, sin scroll; las fotos la cubren entera, centradas. En pantallas bajas el
 * menú sube (menos que --page-top) para que quepa. Detrás, el marrón (bg-brown) mientras cargan las fotos. En la cabecera no sale «Explore the
 * collection» (components/ExploreMenu.tsx): el menú ya está aquí.
 */
export default async function HomePage() {
  const [home, menu] = await Promise.all([getHome(), getMenuData()]);
  // Dos fotos de portada (del Studio); si aún no hay, dos huecos grises.
  const photos = [home.photos[0] ?? null, home.photos[1] ?? null];
  return (
    <section className="relative h-svh overflow-hidden bg-brown">
      <h1 className="sr-only">Casa Lamore</h1>
      <div className="absolute inset-0 grid grid-rows-2 lg:grid-cols-2 lg:grid-rows-1">
        {photos.map((p, i) => (
          <Picture key={p?.src ?? i} photo={p} alt="" preload={i === 0} className="h-full w-full" />
        ))}
        {/* Velo negro suave encima de las fotos, para que se lean mejor los textos en blanco. */}
        <div aria-hidden className="absolute inset-0 bg-black/25" />
      </div>
      <div className="relative px-[var(--margin)] pt-[max(calc(var(--header-h)+var(--margin)),min(var(--page-top),calc(100svh-440px)))]">
        <CollectionsMenu tone="light" collections={menu.collections} fragrances={menu.fragrances} />
      </div>
    </section>
  );
}
