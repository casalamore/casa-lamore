"use client";

/**
 * Configuración del Studio de Sanity (el panel de Aina), en /studio de la propia web
 * (app/(studio)/studio/[[...tool]]/page.tsx). Como el de Cousas.
 */
import { esESLocale } from "@sanity/locale-es-es";
import { defineConfig } from "sanity";
import { media, mediaAssetSource } from "sanity-plugin-media";
import { presentationTool } from "sanity/presentation";
import { structureTool } from "sanity/structure";
import { dataset, projectId } from "./sanity/env";
import { schema } from "./sanity/schemaTypes";
import { resolve } from "./sanity/presentation";
import { SINGLETONS, structure } from "./sanity/structure";

const SINGLETON_TYPES = new Set([...SINGLETONS.map((s) => s.type), "settings", "shipping"]);

export default defineConfig({
  name: "casa-lamore",
  title: "Casa Lamore",
  basePath: "/studio",
  projectId,
  dataset,
  schema: {
    ...schema,
    // Las páginas fijas y los ajustes no se crean desde «+» (ya existen, una de cada).
    templates: (prev) => prev.filter((t) => !SINGLETON_TYPES.has(t.schemaType)),
  },
  // …ni se duplican ni se borran.
  document: {
    actions: (prev, { schemaType }) =>
      SINGLETON_TYPES.has(schemaType) ? prev.filter(({ action }) => action && ["publish", "discardChanges", "restore"].includes(action)) : prev,
  },
  // Barra de arriba: «Contenido» y «Media» (todas las fotos subidas, con búsqueda y etiquetas, y
  // aviso si una ya está subida; sanity-plugin-media). El Studio, en español. Sin «Vision» (consultas
  // GROQ, solo para programar), «Releases» ni publicaciones programadas.
  plugins: [
    structureTool({ structure, title: "Contenido" }),
    // «Vista previa»: la web al lado del formulario, con los cambios sin publicar (app/api/draft-mode).
    presentationTool({ title: "Vista previa", resolve, previewUrl: { previewMode: { enable: "/api/draft-mode/enable" } } }),
    media(),
    esESLocale(),
  ],
  tools: (prev) => prev.map((tool) => (tool.name === "media" ? { ...tool, title: "Media" } : tool)),
  releases: { enabled: false },
  scheduledDrafts: { enabled: false },
  // Al elegir una foto o un vídeo en cualquier campo, solo la biblioteca de «Media» (que también
  // sube archivos nuevos): sin las opciones repetidas de Sanity («Subir» y «Buscar») al lado.
  form: {
    image: { assetSources: (prev) => prev.filter((source) => source === mediaAssetSource) },
    file: { assetSources: (prev) => prev.filter((source) => source === mediaAssetSource) },
  },
});
