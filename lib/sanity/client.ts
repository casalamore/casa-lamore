import { createClient } from "next-sanity";
import { apiVersion, dataset, projectId } from "@/sanity/env";

/**
 * Lecturas de Sanity para la web (solo lo publicado). Sin la caché de Sanity (useCdn: false): la web
 * guarda cada lectura con «use cache» y Sanity avisa al publicar, así siempre se lee lo último.
 */
export const sanity = createClient({
  projectId,
  dataset,
  apiVersion,
  useCdn: false,
  perspective: "published",
});
