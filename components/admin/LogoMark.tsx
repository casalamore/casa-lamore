import Image from "next/image";

/** El logo de la web («CASA LAMORE» en Amiri, espaciada) en vector: public/brand/logo-casa-lamore.svg. */
export function LogoMark({ height, className = "" }: { height: number; className?: string }) {
  return <Image src="/brand/logo-casa-lamore.svg" alt="Casa Lamore" width={Math.round(height * 12.93)} height={height} unoptimized priority className={`block select-none ${className}`} />;
}
