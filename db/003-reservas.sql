-- Reservas de los workshops («Book a place»). No hace falta pegarlo a mano: la web crea la tabla
-- sola la primera vez que se usa (lib/bookings.ts). Se deja aquí por si se quiere crear antes.

create or replace function random_booking_number() returns integer
language plpgsql volatile as $$
declare n integer;
begin
  loop
    n := 10000 + floor(random() * 90000)::integer;
    exit when not exists (select 1 from workshop_bookings where number = n);
  end loop;
  return n;
end $$;

create table if not exists workshop_bookings (
  id              uuid primary key default gen_random_uuid(),
  number          integer not null unique default random_booking_number(),
  request_key     uuid not null unique,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  status          text not null default 'new' check (status in ('pending', 'new', 'paid', 'cancelled')),
  -- Id del workshop en Sanity: no cambia aunque cambien el título o la URL.
  workshop_id     text,
  workshop_slug   text not null,
  workshop_title  text not null,
  workshop_date   date,
  name            text not null,
  email           text not null,
  phone           text not null default '',
  -- Respuestas a las preguntas del workshop, tal como estaban al reservar: [{ question, answer }]
  answers         jsonb not null default '[]',
  payment_method  text check (payment_method in ('card', 'cash', 'bizum', 'paypal')),
  price_cents     integer not null default 0 check (price_cents >= 0),
  paid_at         timestamptz,
  notes           text not null default '',
  -- Idioma en el que reservó: «en» o «es» (el correo de confirmación va en ese idioma).
  lang            text not null default 'en'
);

create index if not exists workshop_bookings_workshop_idx on workshop_bookings (workshop_slug, created_at);
