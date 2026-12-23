import { defineEnableDraftMode } from "next-sanity/draft-mode";
import { previewClient } from "@/lib/sanity/client";

/** Lo abre la vista previa del Studio (Presentación): comprueba que viene del Studio y activa el modo borrador. */
export const { GET } = defineEnableDraftMode({ client: previewClient() });
