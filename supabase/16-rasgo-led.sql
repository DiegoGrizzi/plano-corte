-- Atualização 16 (14/12/2026): rasgo para LED (até 3 perfis; largura 0 = não usa) e furo do fio nas 2 pontas.
insert into public.config (chave, valor) values
  ('usin_led1_larg', 11.2), ('usin_led1_prof', 11),
  ('usin_led2_larg', 19.2), ('usin_led2_prof', 10),
  ('usin_led3_larg', 0), ('usin_led3_prof', 0),
  ('usin_led_furo_diam', 10), ('usin_led_furo_dist', 25)
on conflict (chave) do nothing;
