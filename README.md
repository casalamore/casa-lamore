# Casa Lamore

Web de [Casa Lamore](https://casalamoree.com), la tienda de velas de Aina. Funciona como expositor con carrito: el cliente elige las velas, pone sus datos y manda una **solicitud** («Inquiry»). Aina cobra a mano por Bizum o PayPal y lo gestiona todo desde el panel `/admin`. También tiene las **reservas de los workshops** («Book a place»).

Hecha por [Elvis Fabricio](https://www.elvisfabricio.com).

## Stack

- **Next.js 16** (App Router, Cache Components) + React 19 + Tailwind CSS 4, en **Vercel**.
- **Sanity** (Studio en `/studio`) para el contenido: productos, colecciones, fragancias, workshops, páginas, envío y ajustes.
- **Neon** (Postgres) para las solicitudes y las reservas.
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

Para comprobar la conexión con Neon: `node --env-file=.env.local scripts/probar-neon.mjs`.

## Estructura

```
app/
  (site)/        La web: home, colecciones, producto, fragancias, workshops, about, carrito y cookies
  (studio)/      Sanity Studio (/studio)
  (admin)/admin/ Panel de Aina: pedidos (solicitudes), reservas y exportar a CSV
  api/           inquiry (solicitud), booking (reserva), shipping (precio del envío),
                 revalidate (aviso de Sanity) y draft-mode (vista previa del Studio)
components/      Componentes de la web (y components/admin/, los del panel)
lib/             Contenido de Sanity, solicitudes y reservas (Neon), envío (Packlink), correos, panel…
sanity/          Esquemas y menú del Studio
db/              SQL de las tablas de Neon (referencia; las columnas y tablas nuevas se crean solas)
public/          boot.js (zoom de los campos en iPhone), logo y logo de los correos
```

## Cómo funciona

### Contenido (Sanity)

- Todo el contenido se lee de una vez y se guarda en caché (`lib/content.ts`).
- Al publicar en el Studio, el webhook de Sanity avisa a `/api/revalidate` y la web se actualiza al momento. En local lo hace `lib/sanity/dev-listener.ts`.
- La vista previa del Studio («Vista previa») usa el modo borrador de Next.js con `SANITY_API_READ_TOKEN`.

### Solicitudes (carrito)

1. El carrito se guarda en el navegador. Al poner país y código postal, `/api/shipping` calcula el envío con Packlink.
2. Al enviar, `/api/inquiry` comprueba los precios, guarda la solicitud en Neon con un número aleatorio de 5 cifras y manda dos correos: el aviso a Aina y la confirmación al cliente, con el total y cómo pagar.
3. En el panel, Aina sigue tres pasos. Cada paso manda su correo al cliente y, una vez enviado, queda bloqueado:
   - datos de pago;
   - pago recibido;
   - enviada, con el seguimiento.
4. Con «Crear envío en Packlink» se crea el envío como borrador en Packlink PRO. Aina lo paga y descarga la etiqueta allí.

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
- `/api/booking` guarda la reserva en Neon y manda el aviso a Aina y la confirmación con cómo pagar.
- En el panel, en «Reservas», Aina puede marcar como pagada, cancelar, restaurar y exportar a CSV.

### Panel (`/admin`)

- Protegido con contraseña: `ADMIN_PASSWORD`. La sesión se firma con `ADMIN_SESSION_SECRET`.
- `proxy.ts` deja fuera a quien no ha iniciado sesión.

## Publicar

- Se publica en Vercel con cada push a `main`.
- Las variables de `.env.example` tienen que estar también en Vercel. Después de cambiarlas, hay que volver a publicar.
- Para usar el Studio publicado (`/studio`) y su vista previa, la dirección de la web tiene que estar en Sanity → API → CORS origins, con «Allow credentials», y `SANITY_API_READ_TOKEN` en Vercel.
- **Al conectar el dominio:**
  1. Poner `SITE_URL=https://casalamoree.com`.
  2. Cambiar la URL del webhook de Sanity a `https://casalamoree.com/api/revalidate`.
  3. Añadir el dominio en Sanity → API → CORS origins.
  4. Verificar el dominio en Resend y usarlo en `EMAIL_FROM`.
