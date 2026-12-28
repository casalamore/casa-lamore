import { orderableDocumentListDeskItem } from "@sanity/orderable-document-list";
import { CalendarIcon } from "@sanity/icons/Calendar";
import { CogIcon } from "@sanity/icons/Cog";
import { DocumentsIcon } from "@sanity/icons/Documents";
import { FolderIcon } from "@sanity/icons/Folder";
import { HomeIcon } from "@sanity/icons/Home";
import { PackageIcon } from "@sanity/icons/Package";
import { SparklesIcon } from "@sanity/icons/Sparkles";
import { TrolleyIcon } from "@sanity/icons/Trolley";
import { UserIcon } from "@sanity/icons/User";
import type { StructureResolver } from "sanity/structure";

/** Páginas fijas: cada una, un documento único (no se crean ni se borran). */
export const SINGLETONS = [
  { id: "home", type: "homePage", title: "Home", icon: HomeIcon },
  { id: "about", type: "aboutPage", title: "About", icon: UserIcon },
];

/**
 * Menú del Studio, como en Cousas: productos, colecciones y fragancias (en el orden de la web; se
 * ordenan arrastrando), workshops (del más reciente al más antiguo), las páginas, el envío y los ajustes.
 */
export const structure: StructureResolver = (S, context) =>
  S.list()
    .title("Casa Lamore")
    .items([
      orderableDocumentListDeskItem({ type: "product", title: "Productos", icon: PackageIcon, S, context }),
      orderableDocumentListDeskItem({ type: "collection", title: "Colecciones", icon: FolderIcon, S, context }),
      orderableDocumentListDeskItem({ type: "fragrance", title: "Fragancias", icon: SparklesIcon, S, context }),
      S.documentTypeListItem("workshop").title("Workshops").icon(CalendarIcon),
      S.divider(),
      S.listItem()
        .title("Páginas")
        .icon(DocumentsIcon)
        .child(
          S.list()
            .title("Páginas")
            .items(SINGLETONS.map((p) => S.listItem().id(p.id).title(p.title).icon(p.icon).schemaType(p.type).child(S.document().schemaType(p.type).documentId(p.id).title(p.title)))),
        ),
      S.listItem().title("Envío y entrega").icon(TrolleyIcon).schemaType("shipping").child(S.document().schemaType("shipping").documentId("shipping").title("Envío y entrega")),
      S.listItem().title("Ajustes").icon(CogIcon).schemaType("settings").child(S.document().schemaType("settings").documentId("settings").title("Ajustes")),
    ]);
