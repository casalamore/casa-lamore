import { draftMode } from "next/headers";
import { VisualEditing } from "next-sanity/visual-editing";
import { DraftExit } from "@/components/DraftExit";

/**
 * Solo en la vista previa del Studio (modo borrador): las marcas para pulsar un texto y editarlo en el
 * Studio, y que la página se actualice al cambiar algo. Fuera del Studio (la web abierta en modo
 * borrador), un botón para salir.
 */
export async function DraftTools() {
  "use cache";
  if (!(await draftMode()).isEnabled) return null;
  return (
    <>
      <VisualEditing />
      <DraftExit />
    </>
  );
}
