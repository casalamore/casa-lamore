import { defineArrayMember, defineField } from "sanity";

/** Una foto, con centro de interés (el punto que no se corta al encuadrarla). */
export const photo = (name: string, title: string) => defineField({ name, title, type: "image", options: { hotspot: true } });

/** Varias fotos, ordenables arrastrando. */
export const photos = (name: string, title: string) =>
  defineField({
    name,
    title,
    type: "array",
    options: { layout: "grid" },
    of: [defineArrayMember({ type: "image", options: { hotspot: true } })],
  });
