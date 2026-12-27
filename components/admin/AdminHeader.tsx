import Link from "next/link";
import { logout } from "@/lib/admin/actions";
import { LogoMark } from "./LogoMark";
import { ui } from "./ui";

/** Barra superior del panel: el logo (lleva a los pedidos) · «Pedidos», «Reservas», «Studio», «Web» y «Salir». */
export function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white">
      <div className={`${ui.page} flex h-[60px] items-center justify-between gap-6`}>
        <Link href="/admin" aria-label="Solicitudes">
          <LogoMark height={12} />
        </Link>
        <nav className="flex items-center gap-1 text-[13px] text-[#404040]">
          <Link href="/admin" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
            Pedidos
          </Link>
          <Link href="/admin/reservas" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
            Reservas
          </Link>
          {/* En el móvil no caben: Studio y Web, solo desde tableta. */}
          <span aria-hidden className="mx-1 h-4 w-px bg-[#e5e5e5] max-sm:hidden" />
          <a href="/studio" target="_blank" rel="noopener noreferrer" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7] max-sm:hidden">
            Studio ↗
          </a>
          <a href="/" target="_blank" rel="noopener noreferrer" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7] max-sm:hidden">
            Web ↗
          </a>
          <form action={logout}>
            <button type="submit" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
              Salir
            </button>
          </form>
        </nav>
      </div>
    </header>
  );
}
