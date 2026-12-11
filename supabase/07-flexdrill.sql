-- Atualização 7 (11/12/2026): a furadeira Giben Flexdrill entra no cadastro de máquinas (ADM → Máquinas).
-- O computador da furadeira é vinculado pelo código de 6 números, igual à seccionadora, e só ele abre a tela de usinagem.
-- Cole no SQL Editor do Supabase e clique em "Run". Pode rodar de novo sem problema.
alter table public.seccionadoras drop constraint if exists seccionadoras_marca_check;
alter table public.seccionadoras add constraint seccionadoras_marca_check check (marca in ('nanxing', 'scm', 'flexdrill'));
