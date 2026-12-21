-- Tabla de solicitudes (inquiries) de la Bag. Se pega una sola vez en Neon → SQL Editor → Run.
-- Importes en céntimos (9000 = 90,00 €). El total se calcula solo al añadir el envío.

create table if not exists inquiries (
  id               uuid primary key default gen_random_uuid(),
  number           integer generated always as identity (start with 1001) unique,
  -- Evita duplicados si alguien pulsa «Inquiry» dos veces.
  request_key      uuid not null unique,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  status           text not null default 'new'
                   check (status in ('new', 'awaiting_payment', 'paid', 'shipped', 'cancelled')),

  name             text not null,
  email            text not null,
  phone            text not null default '',
  address_line1    text not null,
  address_line2    text not null default '',
  postal_code      text not null,
  city             text not null,
  region           text not null default '',
  country          text not null check (country ~ '^[A-Z]{2}$'),
  message          text not null default '',

  -- Productos tal como estaban al pedir: [{ productId, name, quantity, unitPriceCents }]
  items            jsonb not null check (jsonb_typeof(items) = 'array' and jsonb_array_length(items) > 0),
  subtotal_cents   integer not null check (subtotal_cents >= 0),
  shipping_cents   integer check (shipping_cents >= 0),
  total_cents      integer generated always as (subtotal_cents + coalesce(shipping_cents, 0)) stored,

  payment_method   text check (payment_method in ('bizum', 'paypal', 'transfer', 'other')),
  paid_at          timestamptz,

  tracking_carrier text not null default '',
  tracking_number  text not null default '',
  tracking_url     text not null default '',
  shipped_at       timestamptz,

  -- Correos ya enviados al cliente, para no repetirlos.
  notified         text[] not null default '{}',
  -- Notas privadas de Aina.
  notes            text not null default ''
);

create index if not exists inquiries_created_at_idx on inquiries (created_at desc);
create index if not exists inquiries_status_idx on inquiries (status, created_at desc);
