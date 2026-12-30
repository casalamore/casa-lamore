import Link from "next/link";

/** Página no encontrada, en el centro de la pantalla. */
export function NotFoundMessage() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-[15px]">
      <h1 className="text-body">Page not found</h1>
      <Link href="/collections" className="cta">
        Explore the collection
      </Link>
    </div>
  );
}
