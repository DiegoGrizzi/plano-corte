-- Atualização 8 (11/12/2026): padrões de dobradiça de caneco e puxador na tela de usinagem.
-- O ADM muda em ADM → Usinagem. Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.
insert into public.config (chave, valor) values
  ('usin_dob_diam', 35),        -- dobradiça: diâmetro do caneco (mm)
  ('usin_dob_prof', 12),        -- dobradiça: profundidade do caneco (mm)
  ('usin_dob_recuo', 22.5),     -- dobradiça: da borda da porta até o centro do caneco (mm)
  ('usin_dob_canto', 100),      -- dobradiça: da ponta da porta até o centro da primeira/última (mm)
  ('usin_dob_fix_diam', 8),     -- dobradiça de cavilha/pressão: diâmetro dos 2 furos de fixação (mm)
  ('usin_dob_fix_prof', 10),    -- dobradiça: profundidade dos furos de fixação (mm)
  ('usin_dob_fix_entre', 45),   -- dobradiça: distância entre os 2 furos de fixação (mm)
  ('usin_dob_fix_recuo', 9.5),  -- dobradiça: do centro do caneco até a linha dos furos de fixação, para dentro (mm)
  ('usin_pux_diam', 5),         -- puxador: diâmetro do furo do parafuso (mm)
  ('usin_pux_entre', 128)       -- puxador: distância entre os furos que já vem marcada (mm)
on conflict (chave) do nothing;
