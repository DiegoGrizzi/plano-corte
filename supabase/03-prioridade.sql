-- Prioridade das medidas (rodar depois de schema.sql e 02-seccionadoras.sql).
-- 0 = normal, 1 = alta, 2 = máxima. Definida pelo ADM; o operador só lê.
alter table public.medidas
  add column if not exists prioridade smallint not null default 0
  check (prioridade between 0 and 2);
