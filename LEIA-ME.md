# Plano de corte de retalhos

Site para gerar planos de corte de retalhos de MDF e baixar o arquivo da seccionadora:
- **Nanxing:** arquivo `.CUT` (formato AutoCUT ver 500 / King-stone, validado na máquina em 07/12/2026);
- **SCM Star 3.4:** arquivo `.cutplanning` (formato GeekSystem, lido pelo Titanium Supervisório, validado na máquina em 09/12/2026). A SCM não abre `.CUT`.

- **Operador:** https://diegogrizzi.github.io/plano-corte/ (não pede login). Escolhe a espessura, informa a medida do retalho, vê o plano e baixa o arquivo da marca da seccionadora daquele computador.
- **ADM:** https://diegogrizzi.github.io/plano-corte/admin/ (entra com e-mail e senha). Cadastra as medidas por espessura, configura serra e refilo e consulta o histórico, com filtros e relatório em Excel e PDF.

## Como funciona

| Parte | Onde roda |
|---|---|
| Telas, cálculo do plano, geração do `.CUT` / `.cutplanning`, Excel e PDF | No navegador. Os arquivos ficam na pasta `docs/` e são publicados pelo GitHub Pages |
| Medidas, serra/refilo, histórico e login do ADM | No Supabase, projeto `plano-corte`, região São Paulo |

As regras de acesso estão em [`supabase/schema.sql`](supabase/schema.sql), [`supabase/02-seccionadoras.sql`](supabase/02-seccionadoras.sql), [`supabase/03-prioridade.sql`](supabase/03-prioridade.sql), [`supabase/04-marcas.sql`](supabase/04-marcas.sql) [`supabase/05-codigo-medida.sql`](supabase/05-codigo-medida.sql) e [`supabase/06-usinagem.sql`](supabase/06-usinagem.sql). Num banco novo, rode os seis, nessa ordem:
- **Visitante (operador):** só lê as medidas ativas e a configuração. Registra os planos baixados por meio da função `registrar_plano`.
- **Usuário logado (ADM):** lê e altera tudo.
- **Cadastro público:** fica desligado no Supabase (Authentication → Sign In / Providers). Por isso todo usuário logado é ADM.

A chave do Supabase que aparece em `docs/js/banco.js` é a chave **pública** (publishable). Pode ficar no código.

## Tarefas comuns

- **Esqueci a senha:** na tela de login do ADM, clique em "Esqueci minha senha". O link chega por e-mail e abre a tela para criar a nova senha. O e-mail gratuito do Supabase manda poucos e-mails por hora. Os endereços de retorno ficam em Authentication → URL Configuration.
- **Seccionadoras:** cadastre em ADM → Seccionadoras, escolhendo a **marca** (Nanxing ou SCM). Em cada computador, abra a tela do operador e digite uma vez o código de 6 números da seccionadora. "Novo código" ou desativar faz os computadores ligados a ela pedirem o código de novo.
- **Usinagem (Giben Flexdrill / WS_Drill):** tela `usinagem.html` (link no topo da tela do operador). O operador informa a peça, adiciona cava 45° (ponta a ponta, do canto em L ou trecho em U, em qualquer borda; arrasta com o mouse), furos na face (um ou uma fila), furos de topo (na borda, `Horizontal Hole`) e muxarabi (pela quantidade de quadrados: juntos num bloco centralizado e arrastável, ou espalhados por igual na peça), e baixa o `.xml` (formato `KDTPanelFormat`, gerado em `docs/js/arquivoKdt.js`). Os valores iniciais ficam em ADM → Usinagem (chaves `usin_*` da tabela `config`). A cava sai como caminho (Path) com a FRESA SUPERIOR 45, sempre entrando e saindo fora da peça. Formato validado na máquina em 11/12/2026 (arquivos de teste em ADM → Usinagem, gerados por `node testes/kdt/gerar-testes-kdt.js`).
- **Ambiente 3D, meus modelos:** ficam na tabela `modelos_ambiente` (rode [`supabase/18-modelos-ambiente.sql`](supabase/18-modelos-ambiente.sql) uma vez). Sem ela, cada navegador guarda os seus; depois de rodar, os do navegador sobem sozinhos na próxima vez que o Ambiente 3D abrir.
- **Marca da seccionadora:** define o arquivo que o computador baixa (Nanxing: `.CUT`; SCM: `.cutplanning`) e qual serra e refilo o plano usa. Serra e refilo de cada marca ficam em ADM → Serra e refilo (no banco: `serra`/`refilo` para a Nanxing e `serra_scm`/`refilo_scm` para a SCM).
- **Quantidade de cortes:** é calculada pelo plano, fase por fase, como a máquina corta. A chapa e cada grupo de faixas levam 1 refilo, os cortes entre peças e 1 corte no fim. Faixas iguais são cortadas juntas. A regra foi conferida com 2 planos reais, de 14 e 8 cortes, e está em `contarCortes`, em `docs/js/plano.js`. Para conferir mais casos, use `testes/cortes/`.
- **Prioridade das medidas:** em ADM → Medidas, cada medida pode ser Normal, ★ Alta ou ★★ Máxima. O plano prefere as prioritárias e completa o retalho com as outras. Alta vale 15% a mais na escolha e Máxima vale 50% a mais (`PESOS_PRIORIDADE` em `docs/js/otimizador.js`). A tela do operador marca com ★ as medidas prioritárias.
- **Código da medida:** em ADM → Medidas, cada medida pode ter um código (opcional, até 40 caracteres). Ele aparece na tela do operador, no histórico e nos relatórios em Excel e PDF ("Medidas cortadas" e "Peças por medida"). Planos antigos guardam a medida como era no dia, sem código.
- **Criar outro ADM:** Supabase → Authentication → Users → Add user, marcando "Auto Confirm User".
- **Backup dos dados:** Supabase → Database → Backups, ou Table Editor → Export to CSV.
- **Publicar uma alteração:** faça commit e push na branch `main`. O GitHub Pages atualiza sozinho em cerca de 1 minuto.

## Como o plano é calculado

- O corte é guilhotinado em faixas, depois colunas, depois peças, com até 4 níveis (como no Cortecloud). Ver `docs/js/otimizador.js`.
- O sistema testa as faixas na horizontal e na vertical e fica com o plano de maior área aproveitada. As peças podem girar.
- A serra é somada depois de cada peça e de cada contêiner. O refilo é aplicado nas 4 bordas do retalho.
- **SCM:** a máquina faz um corte de limpeza do tamanho da serra no começo de cada coluna dividida e de cada recorte de peça mais estreita. O plano da SCM reserva esse espaço (`refiloInterno` em `docs/js/otimizador.js`). O arquivo `.cutplanning` é uma lista de cortes em sequência (`docs/js/arquivoCutplanning.js`); plano com faixas verticais vai com a chapa girada.

## Desenvolvimento

```
npm install
npm test          # testes do otimizador e dos geradores .CUT e .cutplanning
npm run vendor    # copia as bibliotecas do navegador para docs/vendor
```

Para testar localmente, sirva a pasta `docs/`, por exemplo com `python -m http.server 3100 --directory docs`.

A pasta `testes/` guarda os arquivos usados para validar o formato com as máquinas: `.CUT` da Nanxing e, em `testes/scm-cutplanning/`, os `.cutplanning` da SCM (`node testes/gerar-cutplanning.js` refaz os arquivos).

**Publicar:** antes de cada commit rode `node scripts-versao.js`. Ele põe `?v=<data-hora>` nos `.js`/`.css` das páginas, para o navegador não ficar com a versão antiga (o GitHub Pages guarda os arquivos 10 minutos em cache).
