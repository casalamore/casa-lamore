import Link from "next/link";

/** Página no encontrada, en el centro de la pantalla. */
export function NotFoundMessage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[15px]">
      <h1 className="text-[16px]">Page not found</h1>
      <Link href="/collection" className="font-sans text-[11px] text-muted">
        Explore the collection
      </Link>
    </div>
  );
}
