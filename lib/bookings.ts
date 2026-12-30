import { db } from "./db";
import type { BookingPayment } from "./content";

/**
 * Reservas de los workshops (tabla «workshop_bookings», ver db/003-reservas.sql). Cada reserva es de
 * una persona. Importes en céntimos. La tabla se crea sola la primera vez (así no hay que pegar el
 * SQL en Neon, tampoco en la base de datos de Aina).
 */
export type BookingStatus = "new" | "paid" | "cancelled";
export const BOOKING_STATUSES: BookingStatus[] = ["new", "paid", "cancelled"];

export type BookingAnswer = { question: string; answer: string };

export type NewBooking = {
  requestKey: string;
  workshopSlug: string;
  workshopTitle: string;
  workshopDate: string | null;
  name: string;
  email: string;
  phone: string;
  answers: BookingAnswer[];
  paymentMethod: BookingPayment | null;
  priceCents: number;
};

export type Booking = NewBooking & {
  id: string;
  number: number;
  createdAt: string;
  status: BookingStatus;
  paidAt: string | null;
  notes: string;
};

const COLUMNS = `id, number, request_key as "requestKey", created_at as "createdAt", status,
  workshop_slug as "workshopSlug", workshop_title as "workshopTitle", to_char(workshop_date, 'YYYY-MM-DD') as "workshopDate",
  name, email, phone, answers, payment_method as "paymentMethod", price_cents as "priceCents", paid_at as "paidAt", notes`;

const SCHEMA = [
  `create or replace function random_booking_number() returns integer
   language plpgsql volatile as $$
   declare n integer;
   begin
     loop
       n := 10000 + floor(random() * 90000)::integer;
       exit when not exists (select 1 from workshop_bookings where number = n);
     end loop;
     return n;
   end $$`,
  `create table if not exists workshop_bookings (
     id uuid primary key default gen_random_uuid(),
     number integer not null unique default random_booking_number(),
     request_key uuid not null unique,
     created_at timestamptz not null default now(),
     updated_at timestamptz not null default now(),
     status text not null default 'new' check (status in ('new', 'paid', 'cancelled')),
     workshop_slug text not null,
     workshop_title text not null,
     workshop_date date,
     name text not null,
     email text not null,
     phone text not null default '',
     answers jsonb not null default '[]',
     payment_method text check (payment_method in ('bizum', 'cash', 'paypal')),
     price_cents integer not null default 0 check (price_cents >= 0),
     paid_at timestamptz,
     notes text not null default ''
   )`,
  `create index if not exists workshop_bookings_workshop_idx on workshop_bookings (workshop_slug, created_at)`,
];

let ready: Promise<void> | null = null;
/** Crea la tabla si aún no existe (una vez por arranque del servidor). */
function ensureTable() {
  ready ??= (async () => {
    const sql = db();
    const [{ exists }] = (await sql.query(`select to_regclass('public.workshop_bookings') is not null as exists`)) as { exists: boolean }[];
    if (exists) return;
    // Lo mismo que db/003-reservas.sql, sentencia a sentencia.
    for (const stmt of SCHEMA) await sql.query(stmt);
  })().catch((e) => {
    ready = null;
    throw e;
  });
  return ready;
}

/** Guarda una reserva y la devuelve con su número; si ya estaba (doble clic), devuelve la que había. */
export async function createBooking(b: NewBooking): Promise<{ booking: Booking; isNew: boolean }> {
  await ensureTable();
  const sql = db();
  const inserted = (await sql.query(
    `insert into workshop_bookings (request_key, workshop_slug, workshop_title, workshop_date, name, email, phone, answers, payment_method, price_cents)
     values ($1, $2, $3, $4, $5, $6, $7, $8::jsonb, $9, $10)
     on conflict (request_key) do nothing
     returning ${COLUMNS}`,
    [b.requestKey, b.workshopSlug, b.workshopTitle, b.workshopDate || null, b.name, b.email, b.phone, JSON.stringify(b.answers), b.paymentMethod, b.priceCents],
  )) as Booking[];
  if (inserted[0]) return { booking: inserted[0], isNew: true };
  const [existing] = (await sql.query(`select ${COLUMNS} from workshop_bookings where request_key = $1`, [b.requestKey])) as Booking[];
  return { booking: existing, isNew: false };
}

/** Reservas del panel: todas (o las de un workshop), por orden de llegada. */
export async function listBookings(workshopSlug?: string): Promise<Booking[]> {
  await ensureTable();
  const sql = db();
  return (await (workshopSlug
    ? sql.query(`select ${COLUMNS} from workshop_bookings where workshop_slug = $1 order by created_at`, [workshopSlug])
    : sql.query(`select ${COLUMNS} from workshop_bookings order by created_at`))) as Booking[];
}

export async function getBooking(id: string): Promise<Booking | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  await ensureTable();
  const [row] = (await db().query(`select ${COLUMNS} from workshop_bookings where id = $1`, [id])) as Booking[];
  return row ?? null;
}

/** Borra una reserva (desde el panel, para siempre). */
export async function deleteBooking(id: string): Promise<void> {
  await ensureTable();
  await db().query(`delete from workshop_bookings where id = $1`, [id]);
}

/** Cambia el estado (pagada / cancelada / nueva) o las notas de una reserva. */
export async function updateBooking(id: string, patch: { status?: BookingStatus; notes?: string }): Promise<void> {
  await ensureTable();
  const sets: string[] = [];
  const values: unknown[] = [id];
  if (patch.status) {
    values.push(patch.status);
    sets.push(`status = $${values.length}`, `paid_at = case when $${values.length} = 'paid' then coalesce(paid_at, now()) else null end`);
  }
  if (patch.notes !== undefined) {
    values.push(patch.notes);
    sets.push(`notes = $${values.length}`);
  }
  if (!sets.length) return;
  sets.push("updated_at = now()");
  await db().query(`update workshop_bookings set ${sets.join(", ")} where id = $1`, values);
}
