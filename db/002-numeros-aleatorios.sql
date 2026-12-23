-- Números de solicitud aleatorios (5 cifras, p. ej. 48291) en vez de seguidos (1001, 1002…), para
-- que los clientes no sepan cuántos pedidos hay. Se pega una sola vez en Neon → SQL Editor → Run.

-- Un número de 10000 a 99999 que no tenga ninguna otra solicitud.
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

alter table inquiries alter column number drop identity if exists;
alter table inquiries alter column number set default random_inquiry_number();

-- Las solicitudes de prueba que ya hay también pasan a un número aleatorio de 5 cifras.
update inquiries set number = random_inquiry_number();
