-- Atualização 15 (14/12/2026): minifix (peça do tambor e peça do parafuso) e passada de acabamento.
insert into public.config (chave, valor) values
  ('usin_acabamento', 1),
  ('usin_mfx_canto', 37), ('usin_mfx_tam_diam', 15), ('usin_mfx_tam_prof', 12), ('usin_mfx_tam_recuo', 25),
  ('usin_mfx_pino_diam', 8), ('usin_mfx_pino_prof', 24), ('usin_mfx_par_diam', 5), ('usin_mfx_par_prof', 11)
on conflict (chave) do nothing;
