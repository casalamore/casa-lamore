/** Países que se pueden elegir en el carrito (código de dos letras). Confirmar con Aina a cuáles envía. */
export const COUNTRIES = [
  "ES", "PT", "FR", "IT", "DE", "NL", "BE", "LU", "AT", "IE", "DK", "SE", "FI", "PL", "CZ", "SK", "SI", "HR",
  "HU", "RO", "BG", "GR", "CY", "MT", "EE", "LV", "LT", "GB", "CH", "NO", "AD",
];

/** Nombre del país en el idioma indicado («ES» → «Spain» o «España»). */
export function countryName(code: string, locale = "en") {
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}
