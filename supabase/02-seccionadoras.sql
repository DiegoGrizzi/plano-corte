-- Atualização 2 (09/12/2026): seccionadoras + quantidade de cortes no histórico.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.

create table if not exists public.seccionadoras (
  id bigint generated always as identity primary key,
  nome text not null check (length(trim(nome)) between 1 and 60),
  codigo text not null unique default lpad((floor(random() * 1000000))::int::text, 6, '0') check (codigo ~ '^[0-9]{6}$'),
  ativa boolean not null default true,
  criado_em timestamptz not null default now()
);
alter table public.seccionadoras enable row level security;
-- só o ADM vê a lista (com os códigos); o operador só consegue conferir um código pela função abaixo
drop policy if exists "seccionadoras: adm" on public.seccionadoras;
create policy "seccionadoras: adm" on public.seccionadoras for all to authenticated using (true) with check (true);

alter table public.historico add column if not exists seccionadora_id bigint references public.seccionadoras(id) on delete set null;
alter table public.historico add column if not exists seccionadora_nome text;
alter table public.historico add column if not exists total_cortes integer;
create index if not exists ix_historico_seccionadora on public.historico (seccionadora_id);

-- Confere o código digitado no computador do operador. Devolve id e nome se a seccionadora estiver ativa.
create or replace function public.seccionadora_por_codigo(p_codigo text)
returns table (id bigint, nome text)
language sql stable security definer set search_path = public as $$
  select s.id, s.nome from seccionadoras s where s.codigo = trim(p_codigo) and s.ativa;
$$;
revoke all on function public.seccionadora_por_codigo from public;
grant execute on function public.seccionadora_por_codigo to anon, authenticated;

-- Nova versão do registro de plano: exige o código da seccionadora e guarda a quantidade de cortes.
drop function if exists public.registrar_plano(numeric, numeric, numeric, integer, numeric, numeric, numeric, numeric, numeric, jsonb, jsonb, text, text);
create or replace function public.registrar_plano(
  p_codigo text, p_espessura numeric, p_comprimento numeric, p_largura numeric, p_total_pecas integer, p_total_cortes integer,
  p_aproveitamento numeric, p_area_pecas numeric, p_area_sobra numeric, p_serra numeric, p_refilo numeric,
  p_resumo jsonb, p_pecas jsonb, p_xml text, p_nome_arquivo text
) returns bigint
language plpgsql security definer set search_path = public as $$
declare novo_id bigint; v_sec seccionadoras%rowtype;
begin
  select * into v_sec from seccionadoras where codigo = trim(p_codigo) and ativa;
  if not found then
    raise exception 'Computador não vinculado a uma seccionadora ativa';
  end if;
  if p_espessura <= 0 or p_comprimento <= 0 or p_largura <= 0 or p_comprimento > 6000 or p_largura > 6000 then
    raise exception 'Medidas inválidas';
  end if;
  if p_total_pecas < 1 or p_total_pecas > 5000 or p_total_cortes < 0 or p_total_cortes > 20000
     or p_aproveitamento < 0 or p_aproveitamento > 100 then
    raise exception 'Plano inválido';
  end if;
  if length(p_xml) > 2000000 or left(p_xml, 9) <> '<AutoCUT ' then
    raise exception 'Arquivo inválido';
  end if;
  insert into historico (seccionadora_id, seccionadora_nome, espessura, comprimento, largura, total_pecas, total_cortes,
                         aproveitamento, area_pecas, area_sobra, serra, refilo, resumo, pecas, xml, nome_arquivo)
  values (v_sec.id, v_sec.nome, p_espessura, p_comprimento, p_largura, p_total_pecas, p_total_cortes,
          p_aproveitamento, p_area_pecas, p_area_sobra, p_serra, p_refilo, p_resumo, p_pecas, p_xml, left(p_nome_arquivo, 200))
  returning id into novo_id;
  return novo_id;
end $$;
revoke all on function public.registrar_plano from public;
grant execute on function public.registrar_plano to anon, authenticated;
