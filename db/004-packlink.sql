-- Referencia del envío creado en Packlink PRO desde el panel (/admin, «Crear envío en Packlink») y el
-- servicio con el que se calculó el envío al pedir (para crearlo con el mismo).
-- No hace falta ejecutarlo a mano: la web añade la columna sola (lib/inquiries.ts).
alter table inquiries add column if not exists packlink_ref text not null default '',
  add column if not exists packlink_service text not null default '';
