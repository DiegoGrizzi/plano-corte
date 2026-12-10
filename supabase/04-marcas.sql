-- Atualização 4 (09/12/2026): marca da seccionadora (Nanxing ou SCM) e serra/refilo por marca.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.
--
--  * Nanxing  -> arquivo .CUT (AutoCUT / King-stone)
--  * SCM      -> arquivo .cutplanning (GeekSystem, lido pelo Titanium Supervisório)
-- A config antiga (serra / refilo) continua sendo a da Nanxing; a SCM ganha serra_scm / refilo_scm.

alter table public.seccionadoras add column if not exists marca text not null default 'nanxing';
alter table public.seccionadoras drop constraint if exists seccionadoras_marca_check;
alter table public.seccionadoras add constraint seccionadoras_marca_check check (marca in ('nanxing', 'scm'));

insert into public.config (chave, valor) values ('serra_scm', 4.4), ('refilo_scm', 7.5)
on conflict (chave) do nothing;

-- O operador passa a receber também a marca (para gerar o arquivo certo).
drop function if exists public.seccionadora_por_codigo(text);
create or replace function public.seccionadora_por_codigo(p_codigo text)
returns table (id bigint, nome text, marca text)
language sql stable security definer set search_path = public as $$
  select s.id, s.nome, s.marca from seccionadoras s where s.codigo = trim(p_codigo) and s.ativa;
$$;
revoke all on function public.seccionadora_por_codigo from public;
grant execute on function public.seccionadora_por_codigo to anon, authenticated;

-- Registro do plano: aceita os dois formatos de arquivo, conforme a marca da seccionadora.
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
  if length(p_xml) > 2000000
     or (v_sec.marca = 'nanxing' and left(p_xml, 9) <> '<AutoCUT ')
     or (v_sec.marca = 'scm' and position('<com.geeksystem.cutplanning.cutplan ' in left(p_xml, 200)) = 0) then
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
