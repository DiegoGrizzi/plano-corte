-- Atualização 14 (14/12/2026): rebaixo para fundo de gaveta (encostado na borda).
insert into public.config (chave, valor) values ('usin_rebaixo_prof', 11) on conflict (chave) do nothing;
