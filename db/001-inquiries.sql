-- Tabla de solicitudes (inquiries) de la Bag. Se pega una sola vez en Neon → SQL Editor → Run
-- (para una base de datos nueva, p. ej. la de Aina; incluye ya el cambio de 002).
-- Importes en céntimos (9000 = 90,00 €). El total se calcula solo al añadir el envío.

-- Número de la solicitud: aleatorio, de 5 cifras (los clientes no saben cuántos pedidos hay).
create or replace function random_inquiry_number() returns integer
language plpgsql volatile as $$
declare n integer;
begin
  loop
    n := 10000 + floor(random() * 90000)::integer;
    exit when not exists (select 1 from inquiries where number = n);
  end loop;
  return n;
end $$;

create table if not exists inquiries (
  id               uuid primary key default gen_random_uuid(),
  number           integer not null unique default random_inquiry_number(),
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
