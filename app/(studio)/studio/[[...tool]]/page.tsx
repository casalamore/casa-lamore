"use client";

/** Studio de Sanity: el panel donde Aina gestiona los productos y las páginas. */
import { NextStudio } from "next-sanity/studio";
import config from "@/sanity.config";

export default function StudioPage() {
  return <NextStudio config={config} />;
}
