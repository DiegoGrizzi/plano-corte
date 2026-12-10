-- Código da medida (opcional), cadastrado pelo ADM. Vai junto no resumo de cada plano do histórico e nos relatórios.
-- Rode depois de schema.sql, 02, 03 e 04.
alter table public.medidas add column if not exists codigo text;
alter table public.medidas drop constraint if exists medidas_codigo_tamanho;
alter table public.medidas add constraint medidas_codigo_tamanho check (codigo is null or char_length(codigo) between 1 and 40);
