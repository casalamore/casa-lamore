"use client";

import { useEffect } from "react";
import { clearBag } from "@/lib/bag-store";

/** Vacía el carrito del navegador (en «Thank you», después de pagar). No pinta nada. */
export function ClearBag() {
  useEffect(() => clearBag(), []);
  return null;
}
