import { LocalLink as Link } from "@/components/LocalLink";
import { Picture } from "@/components/Picture";
import { Slider } from "@/components/Slider";
import type { Fragrance } from "@/lib/content";
import { dict, type Lang } from "@/lib/i18n";
import { FRAGRANCES_HREF } from "@/lib/navigation";

/**
 * Página de una fragancia: la foto (2:3, como en la página de las fragancias) y, a su derecha, el texto,
 * los dos juntos y en el centro de la pantalla (en horizontal y en vertical). Si hay varias fotos, se
 * pasan (components/Slider.tsx). Arriba del texto, «( Ritual 01 )» y la estación; debajo, el aroma, el
 * texto y «All the fragrances». En móvil, la foto arriba, a todo el ancho, y el texto debajo.
 */
export function FragranceDetail({ fragrance: f, lang }: { fragrance: Fragrance; lang: Lang }) {
  return (
    <article className="flex flex-1 flex-col lg:min-h-svh lg:flex-row lg:items-center lg:justify-center lg:gap-[clamp(40px,6vw,110px)] lg:px-[var(--margin)] lg:pb-[var(--margin)] lg:pt-[calc(var(--header-h)+var(--margin))]">
      <Slider className="aspect-[2/3] w-full lg:w-[min(34vw,calc((100svh-var(--header-h)-var(--margin)*2)/1.5))] lg:shrink-0">
        {(f.photos.length ? f.photos : [null]).map((photo, i) => (
          <Picture key={photo?.src ?? i} photo={photo} preload={i === 0} className="h-full w-full" />
        ))}
      </Slider>

      <div className="flex flex-col items-start px-[var(--margin)] pb-[80px] pt-[40px] lg:w-[min(32vw,420px)] lg:shrink-0 lg:p-0">
        <h1 className="flex gap-[19px] text-body uppercase">
          <span className="normal-case">( Ritual {f.number} )</span>
          {f.season}
        </h1>
        <p className="mt-[20px] font-sans text-caption text-muted">{f.name}</p>
        {f.description.length > 0 && (
          <div className="mt-[26px] grid w-full gap-[14px] font-sans text-caption">
            {f.description.map((text) => (
              <p key={text}>{text}</p>
            ))}
          </div>
        )}
        <Link href={FRAGRANCES_HREF} className="cta mt-[52px] text-[14px]! leading-[18px]! lg:text-caption! lg:leading-[14px]!">
          {dict(lang).fragrance.all}
        </Link>
      </div>
    </article>
  );
}
