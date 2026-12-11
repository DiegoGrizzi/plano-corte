-- Atualização 9 (11/12/2026): profundidade do puxador vira padrão do ADM (0 = passante).
insert into public.config (chave, valor) values ('usin_pux_prof', 0) on conflict (chave) do nothing;
