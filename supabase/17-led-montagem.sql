-- Atualização 17 (14/12/2026): rasgo de LED em peça por cima da lateral começa a 10 mm da borda
-- (o furo do fio agora fica logo depois da espessura da lateral, que o operador escolhe; usin_led_furo_dist não é mais usado).
insert into public.config (chave, valor) values ('usin_led_folga', 10) on conflict (chave) do nothing;
delete from public.config where chave = 'usin_led_furo_dist';
