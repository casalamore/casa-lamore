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
  // Vista previa del Studio (Presentación): los textos llevan marcas invisibles para poder pulsarlos y
  // editarlos. Solo en los textos que se leen (nunca en URLs, correos, enlaces ni fechas).
  stega: {
    studioUrl: "/studio",
    filter: (props) => {
      const key = props.sourcePath.at(-1);
      return typeof key === "string" && STEGA_FIELDS.has(key) && props.filterDefault(props);
    },
  },
});
const STEGA_FIELDS = new Set(["name", "title", "summary", "description", "scent", "season", "letter", "tagline", "text", "place"]);

/** Token de lectura (Viewer) para ver borradores en la vista previa del Studio. Solo en el servidor. */
export const readToken = process.env.SANITY_API_READ_TOKEN;

/** Cliente de la vista previa: borradores incluidos y textos con marcas para editar. */
export const previewClient = () => sanity.withConfig({ token: readToken, perspective: "drafts", stega: { enabled: true } });
