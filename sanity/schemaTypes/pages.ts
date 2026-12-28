import { CogIcon } from "@sanity/icons/Cog";
import { HomeIcon } from "@sanity/icons/Home";
import { TrolleyIcon } from "@sanity/icons/Trolley";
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
    defineField({ name: "instagram", title: "Instagram", type: "url", fieldset: "contact" }),
    defineField({ name: "place", title: "Lugar", type: "string", fieldset: "contact" }),
  ],
  preview: { prepare: () => ({ title: "Ajustes" }) },
});

/**
 * Envío y entrega (documento único «shipping»), en el orden de la misma pantalla de Shopify: el plazo
 * de entrega, el paquete y la dirección de recogida (lib/shipping.ts).
 */
export const shipping = defineType({
  name: "shipping",
  title: "Envío y entrega",
  icon: TrolleyIcon,
  type: "document",
  fieldsets: [
    { name: "time", title: "Estimación de entrega", options: { columns: 2 } },
    { name: "box", title: "Paquete", options: { columns: 2 } },
    { name: "sender", title: "Dirección de recogida", options: { columns: 2 } },
  ],
  fields: [
    // En el carrito: «Home delivery in about N days after payment», con N = estos días + lo que tarda
    // la mensajería (lo da Packlink).
    defineField({ name: "prepDays", title: "Días para preparar el pedido", type: "number", fieldset: "time", initialValue: 2, validation: (r) => r.required().integer().min(0) }),

    // El envío se calcula con esta caja, el peso de las velas y el de la caja; si el pedido lleva más
    // velas de las que caben, con las cajas que hagan falta.
    defineField({ name: "boxLength", title: "Largo (cm)", type: "number", fieldset: "box", validation: (r) => r.required().positive() }),
    defineField({ name: "boxWidth", title: "Ancho (cm)", type: "number", fieldset: "box", validation: (r) => r.required().positive() }),
    defineField({ name: "boxHeight", title: "Alto (cm)", type: "number", fieldset: "box", validation: (r) => r.required().positive() }),
    defineField({ name: "boxWeight", title: "Peso de la caja vacía (g)", type: "number", fieldset: "box", validation: (r) => r.required().min(0) }),
    defineField({ name: "perBox", title: "Velas por caja", type: "number", fieldset: "box", validation: (r) => r.required().integer().min(1) }),

    // Para crear los envíos en Packlink PRO desde el panel (/admin, «Crear envío en Packlink»).
    defineField({ name: "senderName", title: "Nombre", type: "string", fieldset: "sender", validation: (r) => r.required() }),
    defineField({ name: "senderSurname", title: "Apellidos", type: "string", fieldset: "sender", validation: (r) => r.required() }),
    defineField({ name: "senderStreet", title: "Dirección", type: "string", fieldset: "sender", validation: (r) => r.required() }),
    defineField({ name: "senderZip", title: "Código postal", type: "string", fieldset: "sender", validation: (r) => r.required() }),
    defineField({ name: "senderCity", title: "Ciudad", type: "string", fieldset: "sender", validation: (r) => r.required() }),
    defineField({ name: "senderPhone", title: "Teléfono", type: "string", fieldset: "sender", validation: (r) => r.required() }),
    defineField({ name: "senderEmail", title: "Correo", type: "string", fieldset: "sender", validation: (r) => r.required().email() }),
  ],
  preview: { prepare: () => ({ title: "Envío y entrega" }) },
});
