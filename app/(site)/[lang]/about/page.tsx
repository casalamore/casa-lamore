import type { Metadata } from "next";
import Image from "next/image";
import { getAbout } from "@/lib/content";
import { dict, toLang } from "@/lib/i18n";
import { pageMetadata } from "@/lib/seo";

export async function generateMetadata({ params }: PageProps<"/[lang]/about">): Promise<Metadata> {
  const lang = toLang((await params).lang);
  const about = await getAbout(lang);
  return pageMetadata({ title: dict(lang).meta.about, description: about.letter.map((p) => p.text).join(" "), path: "/about", lang });
}

// Firma de Casa Lamore en vector (public/brand), girada para leerse de abajo arriba.
const SIGNATURE = { src: "/brand/firma-casa-lamore-vertical.svg", width: 1472, height: 7560 };

/**
 * About (textos del Studio: carta, con la despedida al final, y lema; la firma es fija). Escritorio: la carta a la izquierda, centrada en vertical; la firma «Casa Lamore» en vertical
 * al 84 % de la altura (sin pasar bajo la cabecera), alineada abajo con el lema, que va a la derecha abajo
 * en vertical, de abajo arriba. Móvil: la carta, la firma y el lema, uno debajo de otro.
 */
export default async function AboutPage({ params }: PageProps<"/[lang]/about">) {
  const about = await getAbout(toLang((await params).lang));
  return (
    <section className="relative flex flex-1 flex-col lg:min-h-svh lg:justify-center">
      <div className="px-[var(--margin)] pb-[60px] pt-[var(--page-top)] text-body leading-4 lg:py-[var(--header-h)]">
        <div className="grid gap-[16px] whitespace-pre-line lg:whitespace-pre">
          {about.letter.map((p, i) => (
            <p key={i} className={p.wide ? "mt-[16px]" : undefined}>
              {p.text}
            </p>
          ))}
        </div>
      </div>

      <Image
        src={SIGNATURE.src}
        alt="Casa Lamore"
        width={SIGNATURE.width}
        height={SIGNATURE.height}
        unoptimized
        className="mx-auto h-[420px] w-auto lg:absolute lg:bottom-[var(--margin)] lg:left-[64.4%] lg:mx-0 lg:h-[min(84svh,calc(100svh-var(--header-h)-var(--margin)*2))]"
      />

      <p className="px-[var(--margin)] pb-[40px] pt-[40px] text-display-sm lg:absolute lg:bottom-[var(--margin)] lg:right-[var(--margin)] lg:p-0 lg:text-display lg:[transform:rotate(180deg)] lg:[writing-mode:vertical-rl]">
        {about.tagline.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>
    </section>
  );
}
