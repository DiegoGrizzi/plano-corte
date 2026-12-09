# Plano de corte de retalhos

Site para gerar planos de corte de retalhos de MDF e baixar o arquivo `.CUT` para a seccionadora (formato AutoCUT ver 500 / King-stone, validado na máquina em 07/12/2026).

- **Operador:** https://diegogrizzi.github.io/plano-corte/ (não pede login). Escolhe a espessura, informa a medida do retalho, vê o plano e baixa o `.CUT`.
- **ADM:** https://diegogrizzi.github.io/plano-corte/admin/ (entra com e-mail e senha). Cadastra as medidas por espessura, configura serra e refilo e consulta o histórico, com filtros e relatório em Excel e PDF.

## Como funciona

| Parte | Onde roda |
|---|---|
| Telas, cálculo do plano, geração do `.CUT`, Excel e PDF | No navegador. Os arquivos ficam na pasta `docs/` e são publicados pelo GitHub Pages |
| Medidas, serra/refilo, histórico e login do ADM | No Supabase, projeto `plano-corte`, região São Paulo |

As regras de acesso estão em [`supabase/schema.sql`](supabase/schema.sql) , [`supabase/02-seccionadoras.sql`](supabase/02-seccionadoras.sql) e [`supabase/03-prioridade.sql`](supabase/03-prioridade.sql). Num banco novo, rode os três, nessa ordem:
- **Visitante (operador):** só lê as medidas ativas e a configuração. Registra os planos baixados por meio da função `registrar_plano`.
- **Usuário logado (ADM):** lê e altera tudo.
- **Cadastro público:** fica desligado no Supabase (Authentication → Sign In / Providers). Por isso todo usuário logado é ADM.

A chave do Supabase que aparece em `docs/js/banco.js` é a chave **pública** (publishable). Pode ficar no código.

## Tarefas comuns

- **Esqueci a senha:** na tela de login do ADM, clique em "Esqueci minha senha". O link chega por e-mail e abre a tela para criar a nova senha. O e-mail gratuito do Supabase manda poucos e-mails por hora. Os endereços de retorno ficam em Authentication → URL Configuration.
- **Seccionadoras:** cadastre em ADM → Seccionadoras. Em cada computador, abra a tela do operador e digite uma vez o código de 6 números da seccionadora. "Novo código" ou desativar faz os computadores ligados a ela pedirem o código de novo.
- **Quantidade de cortes:** é calculada a partir do plano. Conta 4 cortes de refilo, 1 corte entre peças ou faixas vizinhas e 1 corte para soltar cada sobra. Faixas iguais são cortadas juntas, então contam uma vez só. A regra foi conferida na máquina com um plano real: 895 × 526 com 13 peças de 390 × 80 deu 14 cortes. Ver `contarCortes` em `docs/js/plano.js`. Para conferir com a máquina, use os arquivos e o guia em `testes/cortes/`.
- **Prioridade das medidas:** em ADM → Medidas, cada medida pode ser Normal, ★ Alta ou ★★ Máxima. O plano prefere as prioritárias e completa o retalho com as outras. Alta vale 15% a mais na escolha e Máxima vale 50% a mais (`PESOS_PRIORIDADE` em `docs/js/otimizador.js`). A tela do operador marca com ★ as medidas prioritárias.
- **Criar outro ADM:** Supabase → Authentication → Users → Add user, marcando "Auto Confirm User".
- **Backup dos dados:** Supabase → Database → Backups, ou Table Editor → Export to CSV.
- **Publicar uma alteração:** faça commit e push na branch `main`. O GitHub Pages atualiza sozinho em cerca de 1 minuto.

## Como o plano é calculado

- O corte é guilhotinado em faixas, depois colunas, depois peças, com até 4 níveis (como no Cortecloud). Ver `docs/js/otimizador.js`.
- O sistema testa as faixas na horizontal e na vertical e fica com o plano de maior área aproveitada. As peças podem girar.
- A serra é somada depois de cada peça e de cada contêiner. O refilo é aplicado nas 4 bordas do retalho.

## Desenvolvimento

```
npm install
npm test          # testes do otimizador e do gerador .CUT
npm run vendor    # copia as bibliotecas do navegador para docs/vendor
```

Para testar localmente, sirva a pasta `docs/`, por exemplo com `python -m http.server 3100 --directory docs`.

A pasta `testes/` guarda os arquivos `.CUT` usados para validar o formato com a máquina.
