/**
 * Al cambiar de página, la nueva aparece fundiéndose desde el crema del fondo (animate-page-in,
 * app/globals.css). La cabecera y el pie no se mueven. Sin animación si el dispositivo pide reducir
 * el movimiento.
 */
export default function SiteTemplate({ children }: { children: React.ReactNode }) {
  return <div className="flex flex-1 flex-col motion-safe:animate-page-in">{children}</div>;
}
