-- Atualização 13 (14/12/2026): rasgo para fundo de gaveta (fresa 7 ou 6).
insert into public.config (chave, valor) values
  ('usin_fundo_prof', 8),   -- profundidade do rasgo (mm), como no arquivo exportado pela máquina
  ('usin_fundo_folga', 10)  -- das pontas da peça até onde o rasgo começa/termina (mm)
on conflict (chave) do nothing;
