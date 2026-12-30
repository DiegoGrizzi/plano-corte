-- Atualização 19 (30/12/2026): projetos do Ambiente 3D. Cada projeto tem um número único que nunca se repete.
-- dados = móveis, cômodo e o padrão da fábrica de quando foi feito. rev = quantas vezes foi salvo: serve para
-- não deixar um computador apagar o que outro salvou. chave e gravacao = identificam o envio (repetir não duplica).
create table if not exists public.projetos_ambiente (
  numero bigint generated always as identity primary key,
  chave uuid not null unique,
  nome text not null default 'Projeto sem nome',
  cliente text not null default '',
  modulos integer not null default 0,
  imagem text,
  dados jsonb not null,
  rev integer not null default 1,
  gravacao uuid,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index if not exists projetos_ambiente_atualizado on public.projetos_ambiente (atualizado_em desc);
alter table public.projetos_ambiente enable row level security;
drop policy if exists "projetos_ambiente: adm tudo" on public.projetos_ambiente;
create policy "projetos_ambiente: adm tudo" on public.projetos_ambiente for all to authenticated using (true) with check (true);
