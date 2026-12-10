-- Plano de corte de retalhos: estrutura do banco no Supabase.
-- Depois de rodar este arquivo, rode também 02-seccionadoras.sql (seccionadoras e quantidade de cortes).
-- Depois rode também supabase/03-prioridade.sql, supabase/04-marcas.sql e supabase/05-codigo-medida.sql.
-- Cole tudo no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.
--
-- Regras de acesso (RLS):
--   * visitante (operador, sem login): lê medidas ativas e a config; registra planos via função registrar_plano.
--   * usuário logado (ADM): lê e altera tudo.
--   IMPORTANTE: desative o cadastro público em Authentication > Sign In / Providers ("Allow new users to sign up" = OFF),
--   pois qualquer usuário logado é tratado como ADM.

create table if not exists public.medidas (
  id bigint generated always as identity primary key,
  espessura numeric not null check (espessura > 0 and espessura <= 100),
  comprimento numeric not null check (comprimento > 0 and comprimento <= 6000),
  largura numeric not null check (largura > 0 and largura <= 6000),
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);

create table if not exists public.config (
  chave text primary key,
  valor numeric not null
);
insert into public.config (chave, valor) values ('serra', 4.4), ('refilo', 7.5)
on conflict (chave) do nothing;

create table if not exists public.historico (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  espessura numeric not null,
  comprimento numeric not null,
  largura numeric not null,
  total_pecas integer not null,
  aproveitamento numeric not null,
  area_pecas numeric not null,
  area_sobra numeric not null,
  serra numeric not null,
  refilo numeric not null,
  resumo jsonb not null,
  pecas jsonb not null,
  xml text not null,
  nome_arquivo text not null
);
create index if not exists ix_historico_data on public.historico (criado_em desc);

alter table public.medidas enable row level security;
alter table public.config enable row level security;
alter table public.historico enable row level security;

-- medidas
drop policy if exists "medidas: visitante le ativas" on public.medidas;
create policy "medidas: visitante le ativas" on public.medidas for select to anon using (ativa);
drop policy if exists "medidas: adm le tudo" on public.medidas;
create policy "medidas: adm le tudo" on public.medidas for select to authenticated using (true);
drop policy if exists "medidas: adm altera" on public.medidas;
create policy "medidas: adm altera" on public.medidas for all to authenticated using (true) with check (true);

-- config
drop policy if exists "config: todos leem" on public.config;
create policy "config: todos leem" on public.config for select to anon, authenticated using (true);
drop policy if exists "config: adm altera" on public.config;
create policy "config: adm altera" on public.config for update to authenticated using (true) with check (true);

-- historico: só o ADM lê/apaga; o registro é feito pela função abaixo
drop policy if exists "historico: adm le" on public.historico;
create policy "historico: adm le" on public.historico for select to authenticated using (true);
drop policy if exists "historico: adm apaga" on public.historico;
create policy "historico: adm apaga" on public.historico for delete to authenticated using (true);

-- Registra um plano baixado pelo operador e devolve o número (id). Valida os dados básicos.
create or replace function public.registrar_plano(
  p_espessura numeric, p_comprimento numeric, p_largura numeric, p_total_pecas integer,
  p_aproveitamento numeric, p_area_pecas numeric, p_area_sobra numeric, p_serra numeric, p_refilo numeric,
  p_resumo jsonb, p_pecas jsonb, p_xml text, p_nome_arquivo text
) returns bigint
language plpgsql security definer set search_path = public as $$
declare novo_id bigint;
begin
  if p_espessura <= 0 or p_comprimento <= 0 or p_largura <= 0 or p_comprimento > 6000 or p_largura > 6000 then
    raise exception 'Medidas inválidas';
  end if;
  if p_total_pecas < 1 or p_total_pecas > 5000 or p_aproveitamento < 0 or p_aproveitamento > 100 then
    raise exception 'Plano inválido';
  end if;
  if length(p_xml) > 2000000 or left(p_xml, 9) <> '<AutoCUT ' then
    raise exception 'Arquivo inválido';
  end if;
  insert into historico (espessura, comprimento, largura, total_pecas, aproveitamento, area_pecas, area_sobra,
                         serra, refilo, resumo, pecas, xml, nome_arquivo)
  values (p_espessura, p_comprimento, p_largura, p_total_pecas, p_aproveitamento, p_area_pecas, p_area_sobra,
          p_serra, p_refilo, p_resumo, p_pecas, p_xml, left(p_nome_arquivo, 200))
  returning id into novo_id;
  return novo_id;
end $$;

revoke all on function public.registrar_plano from public;
grant execute on function public.registrar_plano to anon, authenticated;
