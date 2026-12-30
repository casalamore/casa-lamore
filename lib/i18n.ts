/**
 * Idiomas de la web: inglés (por defecto, sin prefijo: /about) y español (con /es delante: /es/about).
 * Solo se traducen los textos fijos de la web (menú, botones, carrito, formularios, avisos, cookies…);
 * el contenido del Studio sale tal cual en los dos. Los correos al cliente y el pago de Stripe van en
 * el idioma en el que compró o reservó. Los correos a Aina y el panel, siempre en español.
 *
 * proxy.ts reescribe /about → /en/about por dentro (la carpeta es app/(site)/[lang]) y redirige
 * /en/about → /about, para que el inglés no tenga dos direcciones.
 */
export const LANGS = ["en", "es"] as const;
export type Lang = (typeof LANGS)[number];
export const DEFAULT_LANG: Lang = "en";

export const isLang = (v: unknown): v is Lang => typeof v === "string" && (LANGS as readonly string[]).includes(v);
export const toLang = (v: unknown): Lang => (isLang(v) ? v : DEFAULT_LANG);

/** Dirección en un idioma: «/about» → «/es/about» en español; en inglés, igual. */
export function localePath(path: string, lang: Lang) {
  if (lang === DEFAULT_LANG || !path.startsWith("/") || path.startsWith("//")) return path;
  return path === "/" ? "/es" : `/es${path}`;
}

/** Al revés: la dirección sin el idioma («/es/about» → «/about»), para comparar con los enlaces. */
export function stripLocale(pathname: string) {
  if (pathname === "/es") return "/";
  return pathname.startsWith("/es/") ? pathname.slice(3) : pathname;
}

/** Idioma de una dirección del navegador («/es/…» → es). */
export const langOfPath = (pathname: string): Lang => (pathname === "/es" || pathname.startsWith("/es/") ? "es" : "en");

/** «December 2026» / «Diciembre 2026» (fecha de un workshop). */
export function monthYear(date: string | null | undefined, lang: Lang) {
  if (!date) return "";
  const label = new Date(`${date}T12:00:00Z`)
    .toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", { month: "long", year: "numeric", timeZone: "UTC" })
    .replace(" de ", " ");
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** «Saturday 20 December 2026» / «sábado, 20 de diciembre de 2026» (correos y pago). */
export function dayLabel(date: string | null | undefined, lang: Lang) {
  if (!date) return "";
  return new Date(`${date}T12:00:00Z`).toLocaleDateString(lang === "es" ? "es-ES" : "en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

const en = {
  nav: { explore: "Explore the collection", about: "About", workshops: "Workshops" },
  menu: { open: "Menu", close: "Close", collections: "Collections", fragrances: "The fragrances", language: "Language" },
  logo: "Casa Lamore, home",
  footer: { about: "About", workshops: "Workshops", cookies: "Cookies", mail: "Mail", credit: "Site by Elvis Fabricio" },
  notFound: { title: "Page not found", cta: "Explore the collection" },
  slider: (i: number, n: number) => `Photo ${i} of ${n}`,
  cart: {
    label: "Cart",
    empty: "Your cart is currently empty",
    continue: "Continue shopping",
    add: "Add to cart",
    added: "Added to cart",
    oneLess: (name: string) => `One less ${name}`,
    oneMore: (name: string) => `One more ${name}`,
    quantity: "Quantity",
    remove: "Remove",
    country: "Country",
    zip: "Postal code",
    shipping: "Shipping",
    total: "Total",
    enterZip: "Enter your postal code",
    calculating: "Calculating…",
    checkZip: "Check the postal code",
    noQuote: "Could not be calculated",
    delivery: (days: number) => `Home delivery in about ${days} ${days === 1 ? "day" : "days"} after payment.`,
    error: "Something went wrong. Please try again.",
    offline: "No connection. Please check your internet and try again.",
    wait: "One moment…",
    checkout: "Checkout",
  },
  product: { number: (n: string) => `No. ${n}` },
  fragrance: { all: "All the fragrances" },
  candles: (n: number) => `${n} ${n === 1 ? "candle" : "candles"}`,
  workshop: {
    book: "Book a place",
    closed: "Bookings are closed.",
    name: "Full name",
    email: "Email",
    phone: "Phone",
    optional: " (optional)",
    other: "Other",
    otherLabel: (q: string) => `${q}: other`,
    specify: "Please specify",
    payment: "Payment method",
    payments: { card: "Card (pay now)", cash: "Cash, on the day", bizum: "Bizum", paypal: "PayPal" },
    sending: "Sending…",
    thanks: (n: number | null) => `Thank you${n ? `, booking No. ${n}` : ""}`,
    sentTo: (email: string) => `We have sent the details to ${email}.`,
    error: "Your booking could not be sent. Please try again.",
    offline: "Your booking could not be sent. Please check your connection and try again.",
  },
  thanks: {
    title: "Thank you",
    order: "Thank you for your order",
    named: (name: string) => `Thank you, ${name}`,
    booking: (n: number | null) => `Thank you${n ? `, booking No. ${n}` : ""}`,
    booked: "Your place is booked.",
    waiting: "We are waiting for the payment confirmation.",
    sentDetails: (email: string) => `We have sent the details to ${email}.`,
    emailSoon: "You will receive an email with the details.",
    emailOrderSoon: "You will receive an email with all the details in a few minutes.",
    confirmed: "Your order is confirmed. We will prepare it with care and email you the tracking number as soon as it ships.",
    received: "We have received your order and are waiting for the payment confirmation.",
    sentConfirmation: (email: string) => `We have sent the confirmation to ${email}.`,
    orderNo: (n: string) => `Order No. ${n}`,
    backWorkshops: "Back to workshops",
    continue: "Continue shopping",
  },
  meta: {
    description: "Casa Lamore: handmade candles, fragrances and workshops in Barcelona. The beauty of simplicity in your everyday rituals.",
    about: "About",
    collections: "Collections",
    collectionsDescription: (names: string) => `Casa Lamore collections: ${names}.`,
    collectionDescription: (name: string, products: string) => `${name}: ${products}. Handmade candles by Casa Lamore.`,
    fragrances: "The fragrances",
    fragrancesDescription: (list: string) => `Casa Lamore rituals: ${list}.`,
    fragranceDescription: (n: string, season: string, name: string) => `Ritual ${n}: ${season}, ${name}. A Casa Lamore fragrance.`,
    workshops: "Workshops",
    workshopsDescription: "Casa Lamore workshops in Barcelona: candles, rituals and slow moments together.",
    cookies: "Cookies",
    cookiesDescription: "Casa Lamore does not use cookies to track visitors. What this website stores in your browser and why.",
    notFound: "Page not found",
    ogLocale: "en_GB",
  },
  api: {
    tooMany: "Too many attempts. Please wait a few minutes and try again.",
    emptyBag: "Your cart is empty.",
    maxLines: (n: number) => `At most ${n} different products per order.`,
    unavailable: "One of the products is no longer available. Please remove it from your cart.",
    checkAddress: "Please check the country and postal code.",
    noShipping: "Shipping could not be calculated. Please try again in a few minutes.",
    cantShip: "We can't ship to that address yet. Please write to us.",
    paymentFailed: "The payment could not be started. Please try again in a few minutes.",
    shippingLine: (carrier: string) => `Shipping · ${carrier}`,
    workshopLine: (title: string) => `Workshop: ${title}`,
    formUnreadable: "The form could not be read.",
    tooManyBookings: "You have sent several bookings in a row. Please try again later.",
    noWorkshop: "This workshop does not exist.",
    closed: "Bookings for this workshop are closed.",
    reload: "Please reload the page and try again.",
    noCard: "Card payment is not available right now. Please choose another option.",
    notSaved: "Your booking could not be saved. Please try again in a few minutes.",
    notSent: "Your booking could not be sent. Please try again in a few minutes.",
  },
};

export type Dict = typeof en;

const es: Dict = {
  nav: { explore: "Explora la colección", about: "Sobre nosotros", workshops: "Talleres" },
  menu: { open: "Menú", close: "Cerrar", collections: "Colecciones", fragrances: "Las fragancias", language: "Idioma" },
  logo: "Casa Lamore, inicio",
  footer: { about: "Sobre nosotros", workshops: "Talleres", cookies: "Cookies", mail: "Correo", credit: "Site by Elvis Fabricio" },
  notFound: { title: "Página no encontrada", cta: "Explora la colección" },
  slider: (i, n) => `Foto ${i} de ${n}`,
  cart: {
    label: "Carrito",
    empty: "Tu carrito está vacío",
    continue: "Seguir comprando",
    add: "Añadir al carrito",
    added: "Añadido al carrito",
    oneLess: (name) => `Una unidad menos de ${name}`,
    oneMore: (name) => `Una unidad más de ${name}`,
    quantity: "Cantidad",
    remove: "Quitar",
    country: "País",
    zip: "Código postal",
    shipping: "Envío",
    total: "Total",
    enterZip: "Escribe tu código postal",
    calculating: "Calculando…",
    checkZip: "Revisa el código postal",
    noQuote: "No se ha podido calcular",
    delivery: (days) => `Entrega a domicilio en unos ${days} ${days === 1 ? "día" : "días"} después del pago.`,
    error: "Algo ha fallado. Inténtalo de nuevo.",
    offline: "Sin conexión. Revisa tu internet e inténtalo de nuevo.",
    wait: "Un momento…",
    checkout: "Finalizar compra",
  },
  product: { number: (n) => `Nº ${n}` },
  fragrance: { all: "Todas las fragancias" },
  candles: (n) => `${n} ${n === 1 ? "vela" : "velas"}`,
  workshop: {
    book: "Reserva tu plaza",
    closed: "Las reservas están cerradas.",
    name: "Nombre y apellidos",
    email: "Email",
    phone: "Teléfono",
    optional: " (opcional)",
    other: "Otra",
    otherLabel: (q) => `${q}: otra`,
    specify: "Especifica",
    payment: "Forma de pago",
    payments: { card: "Tarjeta (pagar ahora)", cash: "Efectivo, el mismo día", bizum: "Bizum", paypal: "PayPal" },
    sending: "Enviando…",
    thanks: (n) => `Gracias${n ? `, reserva nº ${n}` : ""}`,
    sentTo: (email) => `Te hemos enviado los detalles a ${email}.`,
    error: "No se ha podido enviar tu reserva. Inténtalo de nuevo.",
    offline: "No se ha podido enviar tu reserva. Revisa tu conexión e inténtalo de nuevo.",
  },
  thanks: {
    title: "Gracias",
    order: "Gracias por tu pedido",
    named: (name) => `Gracias, ${name}`,
    booking: (n) => `Gracias${n ? `, reserva nº ${n}` : ""}`,
    booked: "Tu plaza está reservada.",
    waiting: "Estamos esperando la confirmación del pago.",
    sentDetails: (email) => `Te hemos enviado los detalles a ${email}.`,
    emailSoon: "Recibirás un correo con los detalles.",
    emailOrderSoon: "En unos minutos recibirás un correo con todos los detalles.",
    confirmed: "Tu pedido está confirmado. Lo prepararemos con cariño y te enviaremos el número de seguimiento en cuanto salga.",
    received: "Hemos recibido tu pedido y estamos esperando la confirmación del pago.",
    sentConfirmation: (email) => `Te hemos enviado la confirmación a ${email}.`,
    orderNo: (n) => `Pedido nº ${n}`,
    backWorkshops: "Volver a los talleres",
    continue: "Seguir comprando",
  },
  meta: {
    description: "Casa Lamore: velas artesanales, fragancias y talleres en Barcelona. La belleza de lo sencillo en tus rituales de cada día.",
    about: "Sobre nosotros",
    collections: "Colecciones",
    collectionsDescription: (names) => `Colecciones de Casa Lamore: ${names}.`,
    collectionDescription: (name, products) => `${name}: ${products}. Velas artesanales de Casa Lamore.`,
    fragrances: "Las fragancias",
    fragrancesDescription: (list) => `Rituales de Casa Lamore: ${list}.`,
    fragranceDescription: (n, season, name) => `Ritual ${n}: ${season}, ${name}. Una fragancia de Casa Lamore.`,
    workshops: "Talleres",
    workshopsDescription: "Talleres de Casa Lamore en Barcelona: velas, rituales y momentos tranquilos en compañía.",
    cookies: "Cookies",
    cookiesDescription: "Casa Lamore no usa cookies para seguir a quien visita la web. Qué guarda esta web en tu navegador y por qué.",
    notFound: "Página no encontrada",
    ogLocale: "es_ES",
  },
  api: {
    tooMany: "Demasiados intentos. Espera unos minutos e inténtalo de nuevo.",
    emptyBag: "Tu carrito está vacío.",
    maxLines: (n) => `Como mucho ${n} productos distintos por pedido.`,
    unavailable: "Uno de los productos ya no está disponible. Quítalo del carrito.",
    checkAddress: "Revisa el país y el código postal.",
    noShipping: "No se ha podido calcular el envío. Inténtalo de nuevo en unos minutos.",
    cantShip: "Todavía no enviamos a esa dirección. Escríbenos.",
    paymentFailed: "No se ha podido iniciar el pago. Inténtalo de nuevo en unos minutos.",
    shippingLine: (carrier) => `Envío · ${carrier}`,
    workshopLine: (title) => `Taller: ${title}`,
    formUnreadable: "No se ha podido leer el formulario.",
    tooManyBookings: "Has enviado varias reservas seguidas. Inténtalo de nuevo más tarde.",
    noWorkshop: "Este taller no existe.",
    closed: "Las reservas de este taller están cerradas.",
    reload: "Recarga la página e inténtalo de nuevo.",
    noCard: "El pago con tarjeta no está disponible ahora mismo. Elige otra opción.",
    notSaved: "No se ha podido guardar tu reserva. Inténtalo de nuevo en unos minutos.",
    notSent: "No se ha podido enviar tu reserva. Inténtalo de nuevo en unos minutos.",
  },
};

const DICTS: Record<Lang, Dict> = { en, es };

/** Los textos de un idioma. */
export const dict = (lang: Lang): Dict => DICTS[lang];
