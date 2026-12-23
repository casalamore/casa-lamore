const eur = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" });

/** Céntimos → «34,95€» (sin espacio antes del €, como en el diseño). */
export const formatPrice = (cents: number) => eur.format(cents / 100).replace(/\s/g, "");
