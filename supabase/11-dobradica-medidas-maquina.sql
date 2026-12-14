-- Atualização 11 (14/12/2026): medidas da dobradiça conferidas num programa feito na própria Flexdrill.
-- Caneco Ø35 × 12,5 a 21,5 da borda; 2 furos de marcação Ø3 × 1, 48 mm entre eles, a 27 da borda (5,5 para dentro).
update public.config set valor = 12.5 where chave = 'usin_dob_prof';
update public.config set valor = 21.5 where chave = 'usin_dob_recuo';
update public.config set valor = 3    where chave = 'usin_dob_fix_diam';
update public.config set valor = 1    where chave = 'usin_dob_fix_prof';
update public.config set valor = 48   where chave = 'usin_dob_fix_entre';
update public.config set valor = 5.5  where chave = 'usin_dob_fix_recuo';
