import { CogIcon } from "@sanity/icons/Cog";
import { HomeIcon } from "@sanity/icons/Home";
import { UserIcon } from "@sanity/icons/User";
import { defineField, defineType } from "sanity";
import { photos } from "./blocks";

/** Home (documento único «home»): las dos fotos de portada. El menú sale solo de las colecciones y fragancias. */
export const homePage = defineType({
  name: "homePage",
  title: "Home",
  icon: HomeIcon,
  type: "document",
  fields: [
    { ...photos("photos", "Fotos de portada"), validation: (r) => r.max(2) },
  ],
  preview: { prepare: () => ({ title: "Home" }) },
});

/** About (documento único «about»): la carta (con la despedida al final) y el lema. La firma «Casa Lamore» es fija. */
export const aboutPage = defineType({
  name: "aboutPage",
  title: "About",
  icon: UserIcon,
  type: "document",
  fields: [
    defineField({ name: "letter", title: "Carta", type: "text", rows: 24 }),
    defineField({ name: "tagline", title: "Lema", type: "text", rows: 2 }),
  ],
  preview: { prepare: () => ({ title: "About" }) },
});

/** Ajustes (documento único «settings»): contacto del pie y del menú. */
export const settings = defineType({
  name: "settings",
  title: "Ajustes",
  icon: CogIcon,
  type: "document",
  fieldsets: [{ name: "contact", title: "Contacto", options: { columns: 2 } }],
  fields: [
    defineField({ name: "email", title: "Correo", type: "string", fieldset: "contact", validation: (r) => r.email() }),
    defineField({
      name: "instagram",
      title: "Instagram",
      type: "url",
      fieldset: "contact",
    }),
    defineField({ name: "place", title: "Lugar", type: "string", fieldset: "contact" }),
  ],
  preview: { prepare: () => ({ title: "Ajustes" }) },
});
