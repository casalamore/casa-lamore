import { CogIcon } from "@sanity/icons/Cog";
import { HomeIcon } from "@sanity/icons/Home";
import { TrolleyIcon } from "@sanity/icons/Trolley";
import { UserIcon } from "@sanity/icons/User";
import { defineArrayMember, defineField, defineType } from "sanity";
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
 * de entrega, las cajas (los «Paquetes» de Shopify) y la dirección de recogida (lib/shipping.ts).
 */
export const shipping = defineType({
  name: "shipping",
  title: "Envío y entrega",
  icon: TrolleyIcon,
  type: "document",
  fieldsets: [
    { name: "time", title: "Estimación de entrega", options: { columns: 2 } },
    { name: "sender", title: "Dirección de recogida", options: { columns: 2 } },
  ],
  fields: [
    // En el carrito: «Home delivery in about N days after payment», con N = estos días + lo que tarda
    // la mensajería (lo da Packlink).
    defineField({ name: "prepDays", title: "Días para preparar el pedido", type: "number", fieldset: "time", initialValue: 2, validation: (r) => r.required().integer().min(0) }),

    // Las cajas que usa Aina. Para cada pedido se coge la más pequeña en la que caben todas las velas
    // (si no caben ni en la más grande, las que hagan falta), con el peso de las velas más el de la caja.
    defineField({
      name: "boxes",
      title: "Cajas",
      type: "array",
      of: [defineArrayMember({ type: "shippingBox" })],
      validation: (r) => r.required().min(1),
    }),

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

/** Una caja de envío: medidas, peso vacía y cuántas velas caben. */
export const shippingBox = defineType({
  name: "shippingBox",
  title: "Caja",
  type: "object",
  fieldsets: [{ name: "size", title: "Medidas", options: { columns: 3 } }],
  fields: [
    defineField({ name: "name", title: "Nombre", type: "string" }),
    defineField({ name: "length", title: "Largo (cm)", type: "number", fieldset: "size", validation: (r) => r.required().positive() }),
    defineField({ name: "width", title: "Ancho (cm)", type: "number", fieldset: "size", validation: (r) => r.required().positive() }),
    defineField({ name: "height", title: "Alto (cm)", type: "number", fieldset: "size", validation: (r) => r.required().positive() }),
    defineField({ name: "weight", title: "Peso de la caja vacía (g)", type: "number", validation: (r) => r.required().min(0) }),
    defineField({ name: "capacity", title: "Velas que caben", type: "number", validation: (r) => r.required().integer().min(1) }),
  ],
  preview: {
    select: { name: "name", l: "length", w: "width", h: "height", n: "capacity" },
    prepare: ({ name, l, w, h, n }) => ({
      title: name || (l && w && h ? `${l} × ${w} × ${h} cm` : "Caja"),
      subtitle: [name && l && w && h ? `${l} × ${w} × ${h} cm` : "", n ? `hasta ${n} ${n === 1 ? "vela" : "velas"}` : ""].filter(Boolean).join(" · "),
    }),
  },
});
