import Link from "next/link";
import { logout } from "@/lib/admin/actions";
import { LogoMark } from "./LogoMark";
import { ui } from "./ui";

/** Barra superior del panel: el nombre (lleva a la lista) · «Studio», «Web» y «Salir». */
export function AdminHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e5e5e5] bg-white">
      <div className={`${ui.page} flex h-[60px] items-center justify-between gap-6`}>
        <Link href="/admin" aria-label="Solicitudes">
          <LogoMark height={12} />
        </Link>
        <nav className="flex items-center gap-1 text-[13px] text-[#404040]">
          <a href="/studio" target="_blank" rel="noopener noreferrer" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
            Studio ↗
          </a>
          <a href="/" target="_blank" rel="noopener noreferrer" className="rounded-md px-2 py-1 hover:bg-[#f7f7f7]">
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
