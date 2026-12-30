import type { Metadata } from "next";
import { CollectionsMenu } from "@/components/CollectionsMenu";
import { HomeIntro } from "@/components/HomeIntro";
import { Picture } from "@/components/Picture";
import { getAbout, getHome, getMenuData } from "@/lib/content";
import { sized } from "@/lib/sanity/image";
import { toLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const home = await getHome();
  return { ...pageMetadata({ path: "/", image: home.photos[0], lang: toLang((await params).lang) }), title: { absolute: "Casa Lamore" } };
}

/**
 * Home: las dos fotos a pantalla completa: en escritorio una al lado de la otra (medio ancho cada
 * una) y en móvil y tableta una encima de la otra (media altura cada una). Encima,
 * en blanco, «Collections» con las colecciones y «The fragrances» (components/CollectionsMenu.tsx),
 * a --page-top (la separación común bajo la cabecera), con las fotos un 40 % más oscuras (brightness-[0.6], igual que un velo negro al 40 %) para que se lea bien el blanco; va en la propia foto, así mientras carga no oscurece el crema.
 * Ocupa justo una pantalla, sin scroll; las fotos la cubren entera, centradas. En pantallas bajas el
 * menú sube (menos que --page-top) para que quepa. Sin fundido: las dos se piden de las primeras y ya optimizadas (sized), para que salgan con la página. En la cabecera no sale «Explore the
 * collection» (components/ExploreMenu.tsx): el menú ya está aquí. Al entrar, primero el lema del
 * About aparece letra por letra en el centro y luego sale el menú (components/HomeIntro.tsx).
 */
export default async function HomePage({ params }: PageProps<"/[lang]">) {
  const lang = toLang((await params).lang);
  const [home, menu, about] = await Promise.all([getHome(), getMenuData(lang), getAbout(lang)]);
  // Dos fotos de portada (del Studio); si aún no hay, dos huecos grises.
  // Cada una ocupa como mucho media pantalla: a 2000 px de ancho (WebP/AVIF, calidad alta) en vez de
  // la original, para que salgan a la vez que la página, sin un momento de fondo liso.
  const photos = [sized(home.photos[0] ?? null, 2000), sized(home.photos[1] ?? null, 2000)];
  return (
    <section className="relative h-svh overflow-hidden bg-brown">
      <h1 className="sr-only">Casa Lamore</h1>
      <div className="absolute inset-0 grid grid-rows-2 lg:grid-cols-2 lg:grid-rows-1">
        {photos.map((p, i) => (
          <Picture key={p?.src ?? i} photo={p} alt="" preload className="h-full w-full brightness-[0.6]" />
        ))}
      </div>
      <HomeIntro lines={about.tagline}>
        <div className="relative px-[var(--margin)] pt-[max(calc(var(--header-h)+var(--margin)),min(var(--page-top),calc(100svh-400px)))]">
          <CollectionsMenu tone="light" collections={menu.collections} fragrances={menu.fragrances} />
        </div>
      </HomeIntro>
    </section>
  );
}
