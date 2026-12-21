import { createImageUrlBuilder, type SanityImageSource } from "@sanity/image-url";
import { dataset, projectId } from "@/sanity/env";

const builder = createImageUrlBuilder({ projectId, dataset });

/** Dirección de una foto de Sanity, en el formato que mejor admita el navegador (WebP o AVIF). */
export const urlFor = (source: SanityImageSource) => builder.image(source).auto("format").quality(90);
