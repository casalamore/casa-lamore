"use client";

import { LocalLink as Link } from "@/components/LocalLink";
import { LangSwitch } from "@/components/LangSwitch";
import { useDict } from "@/lib/use-lang";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { COLLECTIONS_HREF, collectionHref, FRAGRANCES_HREF, type MenuData, type NavLink } from "@/lib/navigation";
import { lockScroll } from "@/lib/scroll-lock";
import { useCloseOnLeave } from "@/lib/use-close-on-leave";

/**
 * Menú del móvil y la tableta, a pantalla completa. Usa el «popover» del propio navegador: se abre y
 * se cierra con los botones y con Esc sin código. Al pulsar un enlace no se cierra enseguida: espera
 * a que la página nueva haya cargado (cambia la dirección), y se cierra en ese momento; si el enlace
 * es a la página en la que ya se está, se cierra sin esperar.
 * «Explore the collection» despliega debajo las colecciones y las fragancias (como el desplegable de
 * escritorio), con calma: el hueco se abre despacio y las líneas aparecen una a una, subiendo un poco;
 * al cerrar el menú vuelve a quedar plegado.
 */
export function MobileMenu({ links, menu }: { links: NavLink[]; menu: MenuData }) {
  const panel = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const t = useDict().menu;
  const hide = () => {
    if (panel.current?.matches(":popover-open")) panel.current.hidePopover();
  };
  // Página nueva ya pintada: se cierra el menú.
  useEffect(hide, [pathname]);
  // Atrás/adelante, página restaurada, otra pestaña, pantalla de escritorio…: cerrado.
  useCloseOnLeave(hide, true);
  const close = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (new URL(e.currentTarget.href).pathname === pathname) hide();
  };
  const [explore, setExplore] = useState(false);
  useEffect(() => {
    const el = panel.current;
    // Abierto, la página de debajo no se mueve (sí el propio menú si no cabe); cerrado, plegado.
    let unlock: (() => void) | null = null;
    const onToggle = (e: Event) => {
      unlock?.();
      unlock = null;
      if ((e as ToggleEvent).newState === "open") unlock = lockScroll(() => panel.current);
      else setExplore(false);
    };
    el?.addEventListener("toggle", onToggle);
    return () => {
      unlock?.();
      el?.removeEventListener("toggle", onToggle);
    };
  }, []);
  return (
    <div className="lg:hidden">
      <button type="button" popoverTarget="mobile-menu" aria-label={t.open} className="-m-[8px] block p-[8px]">
        <span aria-hidden className="block h-[7px] w-[22px] border-y border-current" />
      </button>
      <div ref={panel} id="mobile-menu" popover="auto" className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto overscroll-contain bg-cream text-black opacity-0 transition-[opacity,display,overlay] transition-discrete duration-300 ease-out open:opacity-100 motion-reduce:transition-none starting:open:opacity-0">
        <div className="flex min-h-full flex-col">
          <div className="flex h-[var(--header-h)] items-center px-[var(--margin)]">
            <button type="button" popoverTarget="mobile-menu" popoverTargetAction="hide" aria-label={t.close} className="-m-[8px] block p-[8px]">
              <span aria-hidden className="relative block size-[22px] before:absolute before:inset-x-0 before:top-1/2 before:h-px before:rotate-45 before:bg-current after:absolute after:inset-x-0 after:top-1/2 after:h-px after:-rotate-45 after:bg-current" />
            </button>
          </div>
          <nav aria-label="Main" className="grid gap-[26px] px-[var(--margin)] pb-[40px] pt-[48px] text-menu-sm">
            {links.map((l) =>
              l.href === COLLECTIONS_HREF ? (
                <div key={l.href}>
                  <button type="button" aria-expanded={explore} aria-controls="mobile-explore" onClick={() => setExplore((o) => !o)} className="uppercase">
                    {l.label}
                  </button>
                  {/* Se despliega deslizando (de 0 a su alto) y vuelve a plegarse al tocar otra vez. */}
                  <div
                    id="mobile-explore"
                    inert={!explore}
                    className={`grid transition-[grid-template-rows] duration-500 ease-[cubic-bezier(0.4,0,0.2,1)] motion-reduce:transition-none ${explore ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
                  >
                    <div className="overflow-hidden">
                      <SubItems menu={menu} open={explore} onNavigate={close} />
                    </div>
                  </div>
                </div>
              ) : (
                <Link key={l.href} href={l.href} onClick={close} className="justify-self-start">
                  {l.label}
                </Link>
              ),
            )}
          </nav>
          {/* Abajo a la izquierda: el idioma, Instagram y dónde está el estudio. */}
          <div className="mt-auto grid justify-items-start gap-[2px] px-[var(--margin)] pb-[calc(var(--margin)+env(safe-area-inset-bottom))] font-sans text-[13px] normal-case leading-[16px]">
            {menu.contact.instagram && (
              <a href={menu.contact.instagram} target="_blank" rel="noopener noreferrer">
                Instagram
              </a>
            )}
            {menu.contact.place && <p className="text-muted">{menu.contact.place}</p>}
            <LangSwitch className="mt-[14px]" />
          </div>
        </div>
      </div>
    </div>
  );
}

/** Retraso de cada línea al desplegar (la 1ª, cuando el hueco ya empieza a abrirse). */
const lineDelay = (i: number) => `${120 + i * 70}ms`;

/**
 * Colecciones y fragancias bajo «Explore the collection»: los títulos en gris y los nombres en palo seco.
 * Al abrir, cada línea aparece después de la anterior (fundido y 6 px hacia arriba); al cerrar, todas a la vez.
 */
function SubItems({ menu, open, onNavigate }: { menu: MenuData; open: boolean; onNavigate: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  const t = useDict().menu;
  let n = 0;
  const line = () => {
    const i = n++;
    return {
      className: `transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${open ? "translate-y-0 opacity-100" : "translate-y-[6px] opacity-0"}`,
      style: { transitionDelay: open ? lineDelay(i) : "0ms" },
    };
  };
  const groups = [
    { title: t.collections, href: COLLECTIONS_HREF, items: menu.collections.map((c, i) => ({ key: c.slug, href: collectionHref(c.slug), label: `${String(i + 1).padStart(3, "0")}. ${c.name}` })) },
    { title: t.fragrances, href: FRAGRANCES_HREF, items: menu.fragrances.map((f) => ({ key: f.id, href: f.href, label: `${f.season} · ${f.name}` })) },
  ].filter((g) => g.items.length);
  return (
    <div className="grid gap-[24px] pb-[12px] pt-[20px]">
      {groups.map((g) => (
        <div key={g.title}>
          <div {...line()}>
            <Link href={g.href} onClick={onNavigate} className="eyebrow text-muted">
              {g.title}
            </Link>
          </div>
          <ul className="mt-[12px] grid gap-[8px] font-sans text-[14px] uppercase leading-[18px]">
            {g.items.map((i) => (
              <li key={i.key} {...line()}>
                <Link href={i.href} onClick={onNavigate}>
                  {i.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
