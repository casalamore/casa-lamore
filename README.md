# Casa Lamore

Web de [Casa Lamore](https://casalamoreee.com), la tienda de velas de Aina. El cliente elige las velas, ve el envío en el carrito y paga con **Stripe Checkout**, como en Cousas. Aina gestiona los pedidos en el panel `/admin`. También tiene las **reservas de los workshops** («Book a place»), que se pagan con tarjeta al reservar o en efectivo el día.

Hecha por [Elvis Fabricio](https://www.elvisfabricio.com).

## Stack

- **Next.js 16** (App Router, Cache Components) + React 19 + Tailwind CSS 4, en **Vercel**.
- **Sanity** (Studio en `/studio`) para el contenido: productos, colecciones, fragancias, workshops, páginas, envío y ajustes.
- **Stripe** para los pagos: los pedidos se guardan en Stripe (no hay base de datos de pedidos).
- **Neon** (Postgres) para las reservas de los workshops.
- **Resend** para los correos.
- **Packlink PRO** para el precio del envío y para crear los envíos desde el panel.

## Puesta en marcha

```bash
npm install
cp .env.example .env.local   # y rellenarlo (cada variable está explicada ahí)
npm run dev
```

- Web: http://localhost:3000
- Studio: http://localhost:3000/studio
- Panel: http://localhost:3000/admin

Para probar los pagos en local, con la [Stripe CLI](https://docs.stripe.com/stripe-cli): `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Estructura

```
app/
  (site)/[lang]/ La web, en inglés (/…) y en español (/es/…): home, colecciones, producto, fragancias, workshops, about y cookies
  (studio)/      Sanity Studio (/studio)
  (admin)/admin/ Panel de Aina: pedidos (leídos de Stripe), reservas y exportar a CSV
  api/           checkout (pago del carrito), stripe/webhook (aviso de Stripe al pagar), booking (reserva),
                 shipping (precio del envío), revalidate (aviso de Sanity) y draft-mode (vista previa)
components/      Componentes de la web (y components/admin/, los del panel)
lib/             Contenido de Sanity, pedidos (Stripe), reservas (Neon), envío (Packlink), correos, panel…
sanity/          Esquemas y menú del Studio
db/              SQL de las tablas de Neon (referencia; las columnas y tablas nuevas se crean solas)
scripts/         Para ejecutar en el Mac con `npx sanity exec scripts/X.ts --with-user-token`: mover-reserva (pasar una
                 reserva a otro workshop) y portadas-gris (fotos grises provisionales)
public/          boot.js (zoom de los campos en iPhone), logo y logo de los correos
```

## Cómo funciona

### Idiomas (inglés y español)

- Inglés por defecto, sin prefijo (`/about`); español con `/es` delante (`/es/about`). Selector «EN / ES» a la derecha de la cabecera (en el móvil, abajo en el menú).
- `proxy.ts` sirve el inglés desde la carpeta `app/(site)/[lang]` sin cambiar la dirección, y `/en/…` redirige a `/…`.
- Textos fijos (menú, botones, carrito, formularios, avisos, cookies…): en `lib/i18n.ts`.
- Textos del Studio: cada uno con su caja en español y en inglés (`sanity/schemaTypes/locale.ts`). Las fotos, precios, medidas y el nombre de los productos son únicos. Si un idioma está vacío, la web muestra el otro (`pick` en `lib/content.ts`).
- Las respuestas de las reservas se guardan en español (panel, CSV y correo de Aina); quien reserva en inglés las recibe en inglés.
- Enlaces internos siempre sin idioma, con `components/LocalLink.tsx` (pone `/es` si hace falta).
- El pago de Stripe y los correos al cliente (pedido, envío, cancelación, reembolso y reserva) van en el idioma en que compró o reservó. Los correos a Aina y el panel, en español.
- SEO: cada página dice cuál es su versión en el otro idioma (hreflang) y el sitemap lleva las dos.

### Contenido (Sanity)

- Todo el contenido se lee de una vez y se guarda en caché (`lib/content.ts`).
- Al publicar en el Studio, el webhook de Sanity avisa a `/api/revalidate` y la web se actualiza al momento. En local lo hace `lib/sanity/dev-listener.ts`.
- La vista previa del Studio («Vista previa») usa el modo borrador de Next.js con `SANITY_API_READ_TOKEN`.

### Pedidos (carrito y Stripe)

1. El carrito se guarda en el navegador. Al poner país y código postal, `/api/shipping` calcula el envío con Packlink.
2. «Checkout» llama a `/api/checkout`, que vuelve a comprobar los precios y el envío y abre el pago en Stripe Checkout. Allí el cliente pone su dirección, su correo y su teléfono.
3. Al pagar, Stripe avisa a `/api/stripe/webhook`:
   - el pedido queda como «Por enviar»;
   - se crea el envío en Packlink PRO como borrador, con el mismo servicio que vio el cliente;
   - salen los correos: «Nuevo pedido» a Aina y «Thank you for your order» al cliente.
4. En el panel, Aina pone el seguimiento en «Enviado» y le llega el correo al cliente. También puede reembolsar, cancelar o borrar un pedido del panel.

En local, los avisos de Stripe llegan con la Stripe CLI: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

### Envío (Packlink PRO)

Se configura en el Studio, en «Envío y entrega», y se calcula en `lib/shipping.ts`:

- **Paquete:**
  - cada vela tiene su peso en la ficha;
  - en «Envío y entrega» → «Cajas» están las cajas de Aina: medidas, peso vacía y cuántas velas caben;
  - el pedido va en la caja más pequeña en la que caben todas las velas, y pesa lo que las velas más la caja;
  - si no caben ni en la más grande, se cuentan las cajas que hagan falta.
- **Precio:** el envío a domicilio más barato de Packlink para ese paquete. Ya lleva IVA y se redondea al euro siguiente.
- **Plazo:** el carrito muestra los días de preparación más lo que tarda la mensajería.
- **Borrador en Packlink:** se crea con el mismo servicio que vio el cliente y con la dirección de recogida de «Envío y entrega».

### Reservas de workshops

- Se configuran en cada workshop, en la pestaña «Reservas»:
  - abrir o cerrar las reservas;
  - hora, lugar, dirección y precio;
  - formas de pago;
  - preguntas del formulario.
- Cada reserva es de una persona.
- **Efectivo:** `/api/booking` guarda la reserva en Neon y manda el aviso a Aina y la confirmación (con el evento para el calendario).
- **Tarjeta:** la reserva se guarda «pendiente» y se paga en Stripe Checkout; al pagar, el webhook la marca como pagada y manda los correos. Si vuelve atrás sin pagar, se borra.
- En el panel, en «Reservas», Aina puede marcar como pagadas las de efectivo, cancelar, restaurar, borrar y exportar a CSV.

### Panel (`/admin`)

- Protegido con contraseña: `ADMIN_PASSWORD`. La sesión se firma con `ADMIN_SESSION_SECRET`.
- `proxy.ts` deja fuera a quien no ha iniciado sesión.

## Publicar

- Se publica en Vercel con cada push a `main`.
- El repositorio de GitHub es público: en el plan gratuito de Vercel, los commits de alguien que no es el dueño de la cuenta solo se despliegan si el repositorio es público. Nunca se suben claves (`.env.local` está en `.gitignore`).
- Las variables de `.env.example` tienen que estar también en Vercel. Después de cambiarlas, hay que volver a publicar.
- Para usar el Studio publicado (`/studio`) y su vista previa, la dirección de la web tiene que estar en Sanity → API → CORS origins, con «Allow credentials», y `SANITY_API_READ_TOKEN` en Vercel.
- **Al conectar el dominio:**
  1. Poner `SITE_URL=https://casalamoreee.com`.
  2. Cambiar la URL del webhook de Sanity a `https://casalamoreee.com/api/revalidate`.
  3. Añadir el dominio en Sanity → API → CORS origins.
  4. Verificar el dominio en Resend y usarlo en `EMAIL_FROM`.
  5. En Stripe, crear el webhook a `https://casalamoreee.com/api/stripe/webhook` y poner su secreto en `STRIPE_WEBHOOK_SECRET`.
