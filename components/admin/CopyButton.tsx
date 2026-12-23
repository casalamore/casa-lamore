"use client";

import { useState } from "react";

/** Copia un dato (correo, importe…) para pegarlo en otra app, p. ej. en PayPal. */
export function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="shrink-0 text-[13px] font-medium text-[#111111] transition hover:text-[#6b6b6b]"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {}
      }}
    >
      {copied ? "Copiado ✓" : "Copiar"}
    </button>
  );
}
