import Link from "next/link";
import { BAG, NAV_LEFT, NAV_RIGHT } from "@/lib/navigation";
import { Logo } from "./Logo";
import { MobileMenu } from "./MobileMenu";

/** Cabecera transparente sobre el comienzo de la página. El color cambia con data-header (globals.css). */
export function Header() {
  return (
    <header className="site-header absolute inset-x-0 top-0 z-30 grid h-[var(--header-h)] grid-cols-[1fr_auto_1fr] items-center px-[var(--margin)] text-[14px] uppercase">
      <div className="flex">
        <MobileMenu links={[...NAV_LEFT, ...NAV_RIGHT]} />
        <nav aria-label="Main" className="hidden whitespace-nowrap lg:flex lg:gap-[25px] xl:gap-[57px]">
          {NAV_LEFT.map((l) => (
            <Link key={l.href} href={l.href} className="xl:first:mr-[20px]">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
      <Logo />
      <div className="flex justify-end lg:gap-[25px] xl:gap-[57px]">
        {NAV_RIGHT.map((l) => (
          <Link key={l.href} href={l.href} className="hidden lg:block">
            {l.label}
          </Link>
        ))}
        <Link href={BAG.href}>{BAG.label}</Link>
      </div>
    </header>
  );
}
