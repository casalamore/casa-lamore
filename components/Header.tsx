import { getMenuData } from "@/lib/content";
import { NAV_LEFT } from "@/lib/navigation";
import { BagLink } from "./BagLink";
import { QuickBag } from "./QuickBag";
import { ExploreMenu } from "./ExploreMenu";
import { HeaderShell } from "./HeaderShell";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";
import { NavLink } from "./NavLink";

/** Cabecera transparente sobre el comienzo de la página. Color y si va fija: components/HeaderShell.tsx. */
export async function Header() {
  const menu = await getMenuData();
  return (
    <HeaderShell className="site-header absolute inset-x-0 top-0 z-30 grid h-[var(--header-h)] grid-cols-[1fr_auto_1fr] items-center gap-x-[12px] px-[var(--margin)] text-nav uppercase">
      <div className="flex">
        <MobileMenu links={NAV_LEFT} menu={menu} />
        <nav aria-label="Main" className="hidden whitespace-nowrap lg:flex lg:gap-[26px] xl:gap-[52px]">
          {NAV_LEFT.map((l) =>
            l.href === "/collections" ? (
              <ExploreMenu key={l.href} href={l.href} label={l.label} className="xl:mr-[10px]" menu={menu} />
            ) : (
              <NavLink key={l.href} href={l.href}>
                {l.label}
              </NavLink>
            ),
          )}
        </nav>
      </div>
      <Logo />
      <div className="flex justify-end">
        <BagLink />
        <QuickBag />
      </div>
    </HeaderShell>
  );
}
