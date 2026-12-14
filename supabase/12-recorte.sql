-- Atualização 12 (14/12/2026): padrões do recorte retangular (puxador de embutir, cooktop, tomada).
insert into public.config (chave, valor) values
  ('usin_rec_fresa', 6),   -- recorte: diâmetro da fresa (mm)
  ('usin_rec_prof', 8)     -- recorte em rebaixo: profundidade (mm); o vazado sempre atravessa (espessura + 0,1)
on conflict (chave) do nothing;
