-- Atualização 6 (11/12/2026): padrões da tela de usinagem (furadeira Giben Flexdrill / WS_Drill).
-- O ADM muda esses valores em ADM → Usinagem; o operador recebe já preenchido e pode mudar na peça.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.
insert into public.config (chave, valor) values
  ('usin_cava_dist', 20),    -- cava 45°: distância do centro da fresa até a borda da peça (mm)
  ('usin_cava_prof', 10),    -- cava 45°: profundidade (mm)
  ('usin_cava_sobra', 50),   -- cava 45°: quanto a fresa entra/sai fora da peça (mm)
  ('usin_mux_lado', 50),     -- muxarabi: lado do quadrado (mm)
  ('usin_mux_espaco', 20),   -- muxarabi em bloco: espaço de madeira entre os quadrados (mm)
  ('usin_mux_margem', 50),   -- muxarabi: margem mínima até a borda da peça (mm)
  ('usin_mux_fresa', 6),     -- muxarabi: diâmetro da fresa que recorta os quadrados (mm)
  ('usin_furo_diam', 8),     -- furos: diâmetro da broca (mm)
  ('usin_furo_prof', 10),    -- furos: profundidade (mm)
  ('usin_topo_diam', 8),     -- furo de topo (na borda): diâmetro da broca (mm)
  ('usin_topo_prof', 20)     -- furo de topo: profundidade (mm)
on conflict (chave) do nothing;
-- O muxarabi passou a ser pela quantidade de quadrados (o sistema calcula o espaço): o passo não é mais usado.
delete from public.config where chave = 'usin_mux_passo';
