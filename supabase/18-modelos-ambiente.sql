-- Atualização 18 (16/12/2026): "Meus modelos" do Ambiente 3D ficam no banco (antes ficavam só no navegador).
-- Cada linha é um módulo salvo pelo ADM para usar de novo; o nome é único (salvar com o mesmo nome substitui).
create table if not exists public.modelos_ambiente (
  id bigint generated always as identity primary key,
  nome text not null unique,
  modulo jsonb not null,
  atualizado_em timestamptz not null default now()
);
alter table public.modelos_ambiente enable row level security;
drop policy if exists "modelos_ambiente: adm tudo" on public.modelos_ambiente;
create policy "modelos_ambiente: adm tudo" on public.modelos_ambiente for all to authenticated using (true) with check (true);
