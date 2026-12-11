-- Atualização 10 (11/12/2026): espessuras que a furadeira (Flexdrill) usina, cadastradas pelo ADM.
-- O operador escolhe a espessura num botão em vez de digitar. A máquina não usina abaixo de 15 mm.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.
create table if not exists public.espessuras_usinagem (
  id bigint generated always as identity primary key,
  espessura numeric not null unique check (espessura >= 15 and espessura <= 100),
  criado_em timestamptz not null default now()
);
alter table public.espessuras_usinagem enable row level security;
drop policy if exists "espessuras_usinagem: todos leem" on public.espessuras_usinagem;
create policy "espessuras_usinagem: todos leem" on public.espessuras_usinagem for select to anon, authenticated using (true);
drop policy if exists "espessuras_usinagem: adm altera" on public.espessuras_usinagem;
create policy "espessuras_usinagem: adm altera" on public.espessuras_usinagem for all to authenticated using (true) with check (true);
-- espessuras mais comuns de MDF para começar (o ADM tira ou põe outras)
insert into public.espessuras_usinagem (espessura) values (15), (18), (25) on conflict (espessura) do nothing;
