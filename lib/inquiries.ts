import { db } from "./db";

/** Solicitudes del carrito (tabla «inquiries», ver db/001-inquiries.sql). Importes en céntimos. */
export type InquiryStatus = "new" | "awaiting_payment" | "paid" | "shipped" | "cancelled";
export const STATUSES: InquiryStatus[] = ["new", "awaiting_payment", "paid", "shipped", "cancelled"];

/** Cómo paga el cliente: solo Bizum o PayPal. */
export type PaymentMethod = "bizum" | "paypal";
export const PAYMENT_METHODS: PaymentMethod[] = ["bizum", "paypal"];

/** Correos al cliente desde el panel (se apuntan en «notified» al enviarlos). */
export type CustomerEmail = "payment_request" | "paid" | "shipped";

export type InquiryItem = { productId: string; name: string; quantity: number; unitPriceCents: number };

export type NewInquiry = {
  /** Lo genera el navegador al abrir el carrito: si se envía dos veces, se guarda una sola. */
  requestKey: string;
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  postalCode: string;
  city: string;
  region: string;
  /** Código de país de dos letras (ES, FR…). */
  country: string;
  message: string;
  items: InquiryItem[];
  /** Envío a domicilio de Packlink en céntimos, o null si no se pudo calcular (se confirma por correo). */
  shippingCents: number | null;
  /** El servicio de Packlink de ese precio (para crear luego el envío con el mismo), o "". */
  packlinkService: string;
};

export type Inquiry = {
  id: string;
  number: number;
  createdAt: string;
  status: InquiryStatus;
  name: string;
  email: string;
  phone: string;
  addressLine1: string;
  addressLine2: string;
  postalCode: string;
  city: string;
  region: string;
  country: string;
  message: string;
  items: InquiryItem[];
  subtotalCents: number;
  shippingCents: number | null;
  totalCents: number;
  paymentMethod: PaymentMethod | null;
  paidAt: string | null;
  shippedAt: string | null;
  trackingCarrier: string;
  trackingNumber: string;
  trackingUrl: string;
  notified: string[];
  notes: string;
  /** Referencia del envío creado en Packlink PRO desde el panel, o "". */
  packlinkRef: string;
  /** Servicio de Packlink con el que se calculó el envío al pedir, o "". */
  packlinkService: string;
};

const COLUMNS = `id, number, created_at as "createdAt", status, name, email, phone,
  address_line1 as "addressLine1", address_line2 as "addressLine2", postal_code as "postalCode",
  city, region, country, message, items, subtotal_cents as "subtotalCents",
  shipping_cents as "shippingCents", total_cents as "totalCents", payment_method as "paymentMethod", paid_at as "paidAt", shipped_at as "shippedAt",
  tracking_carrier as "trackingCarrier", tracking_number as "trackingNumber",
  tracking_url as "trackingUrl", notified, notes, packlink_ref as "packlinkRef", packlink_service as "packlinkService"`;

/*
 * Columnas añadidas después de db/001 (ver db/004-packlink.sql): se crean solas la primera vez que se
 * usa la tabla tras arrancar el servidor.
 */
let ready: Promise<unknown> | null = null;
function sqlReady() {
  const sql = db();
  ready ??= sql
    .query(
      `alter table inquiries add column if not exists packlink_ref text not null default '',
         add column if not exists packlink_service text not null default ''`,
    )
    .catch((e) => {
      ready = null;
      throw e;
    });
  return ready.then(() => sql);
}

/**
 * Guarda una solicitud y la devuelve con su número (aleatorio, de 5 cifras: db/002). Si ya se había guardado (mismo
 * requestKey, p. ej. dos clics en «Inquiry»), devuelve la que había, sin duplicarla.
 */
export async function createInquiry(i: NewInquiry): Promise<{ inquiry: Inquiry; isNew: boolean }> {
  const sql = await sqlReady();
  const subtotal = i.items.reduce((n, it) => n + it.unitPriceCents * it.quantity, 0);
  const inserted = (await sql.query(
    `insert into inquiries (request_key, name, email, phone, address_line1, address_line2, postal_code,
       city, region, country, message, items, subtotal_cents, shipping_cents, packlink_service)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12::jsonb, $13, $14, $15)
     on conflict (request_key) do nothing
     returning ${COLUMNS}`,
    [i.requestKey, i.name, i.email, i.phone, i.addressLine1, i.addressLine2, i.postalCode, i.city,
      i.region, i.country, i.message, JSON.stringify(i.items), subtotal, i.shippingCents, i.packlinkService],
  )) as Inquiry[];
  if (inserted[0]) return { inquiry: inserted[0], isNew: true };
  const [existing] = (await sql.query(`select ${COLUMNS} from inquiries where request_key = $1`, [i.requestKey])) as Inquiry[];
  return { inquiry: existing, isNew: false };
}

/** Solicitudes del panel, de la más reciente a la más antigua (todas, o solo las de un estado). */
export async function listInquiries(status?: InquiryStatus): Promise<Inquiry[]> {
  const sql = await sqlReady();
  return (await (status
    ? sql.query(`select ${COLUMNS} from inquiries where status = $1 order by created_at desc`, [status])
    : sql.query(`select ${COLUMNS} from inquiries order by created_at desc`))) as Inquiry[];
}

/** Una solicitud por su id, o null. */
export async function getInquiry(id: string): Promise<Inquiry | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const [row] = (await (await sqlReady()).query(`select ${COLUMNS} from inquiries where id = $1`, [id])) as Inquiry[];
  return row ?? null;
}

/** Una solicitud por su número (p. ej. 48291), o null. */
export async function getInquiryByNumber(number: number): Promise<Inquiry | null> {
  if (!Number.isInteger(number) || number < 1) return null;
  const [row] = (await (await sqlReady()).query(`select ${COLUMNS} from inquiries where number = $1`, [number])) as Inquiry[];
  return row ?? null;
}

/** Borra una solicitud (desde el panel, para siempre). */
export async function deleteInquiryById(id: string): Promise<void> {
  await (await sqlReady()).query(`delete from inquiries where id = $1`, [id]);
}

/** Lo que el panel puede cambiar de una solicitud (columna de la tabla → valor). */
export type InquiryPatch = Partial<{
  status: InquiryStatus;
  shipping_cents: number | null;
  payment_method: PaymentMethod | null;
  paid_at: Date | null;
  tracking_carrier: string;
  tracking_number: string;
  tracking_url: string;
  shipped_at: Date | null;
  notes: string;
  packlink_ref: string;
}>;
const PATCHABLE = new Set(["status", "shipping_cents", "payment_method", "paid_at", "tracking_carrier", "tracking_number", "tracking_url", "shipped_at", "notes", "packlink_ref"]);

/** Cambia una solicitud y, si se indica, apunta un correo enviado. Devuelve la solicitud ya cambiada. */
export async function updateInquiry(id: string, patch: InquiryPatch, notified?: CustomerEmail): Promise<Inquiry> {
  const keys = Object.keys(patch).filter((k) => PATCHABLE.has(k));
  const values: unknown[] = keys.map((k) => patch[k as keyof InquiryPatch]);
  const sets = keys.map((k, i) => `${k} = $${i + 2}`);
  if (notified) {
    values.push(notified);
    sets.push(`notified = case when $${values.length + 1} = any(notified) then notified else array_append(notified, $${values.length + 1}) end`);
  }
  sets.push("updated_at = now()");
  const [row] = (await (await sqlReady()).query(`update inquiries set ${sets.join(", ")} where id = $1 returning ${COLUMNS}`, [id, ...values])) as Inquiry[];
  if (!row) throw new Error("No se encuentra la solicitud.");
  return row;
}
