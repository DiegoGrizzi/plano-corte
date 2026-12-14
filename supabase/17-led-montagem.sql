-- Atualização 17 (14/12/2026): rasgo de LED em peça por cima da lateral começa a 10 mm da borda.
-- O furo do fio agora fica logo depois da espessura da lateral (o operador escolhe); usin_led_furo_dist ficou sem uso.
insert into public.config (chave, valor) values ('usin_led_folga', 10) on conflict (chave) do nothing;
