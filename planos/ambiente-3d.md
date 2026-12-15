# Ambiente 3D — plano (15/12/2026)

Objetivo: modulação parecida com a do Cortecloud, mas muito melhor e menos engessada. Uso interno da Araujo.
Produção (salvar no banco, plano de corte, .CUT, XML Flexdrill, etiquetas, orçamento) só depois que o ambiente estiver validado.

## O que o Cortecloud faz (pesquisa)
- Biblioteca fechada de módulos, configurados por formulário em 3 abas: Geral (medidas), Preferências (prateleiras,
  veio, puxador), Materiais (chapa, fundo até 12 mm, fita).
- **Vãos e submódulos**: o módulo tem vãos (ex.: maleiro, inferior) que liga/desliga e muda a altura; em cada vão
  entra um submódulo (ex.: gaveteiro). Vão pode virar subvãos.
- Ambiente 3D: caixa com largura/altura/profundidade, módulo movido por setas X/Y/Z ou digitando, giro de 90°,
  raio‑x, ocultar frentes, salvar imagem, "impedir colisão". Sem paredes desenhadas.
- Saídas: lista de peças e ferragens, plano de corte, furação automática, orçamento, imagem.
- Fraquezas: não cria módulo próprio, documentação rasa, reclamação de colisão não avisada num guarda-roupa
  de 31 módulos (Reclame Aqui, jun/2025).

Fontes: ajuda.cortecloud.com.br (serviço com módulos, vãos e submódulos, ambiente, colisão), cortecloud.com.br,
wooddesigner.org (Polyboard), ajuda do Mozaik.

## Como ser melhor (proposta)
1. **Padrão de construção da fábrica** (ideia do Polyboard): as regras ficam num lugar só e valem para todos os módulos;
   cada módulo pode trocar só o que precisar.
   - montagem (laterais por fora / base e tampo por fora), rodapé em quadro por dentro com reforço a cada 600,
     fundo (encaixado/pregado), travessas, folgas de porta, recuo de prateleira;
   - gaveta: corrediça, folga, caixa, contra fundo, fundo;
   - (futuro) dobradiça, minifix, puxador.
2. **Módulo = caixa + vãos** (melhor que o Cortecloud): o interior é dividido livremente, clicando no 3D ou na lista:
   - dividir na horizontal (prateleira fixa) ou na vertical (divisória), quantas vezes quiser, com medida ou "igual";
   - cada vão recebe: vazio/nicho, prateleiras soltas, gavetas, porta(s) de abrir, porta de correr, basculante,
     cabideiro, gaveta interna;
   - as frentes seguem o vão (porta só no vão de cima, gavetas embaixo, etc.).
   Isso acaba com o "engessado": balcão, torre, guarda-roupa e gaveteiro viram só modelos de partida.
3. **Ambiente de verdade**: paredes (reta, L, U) com comprimento e altura; módulos encostam na parede, arrastam com o
   mouse ao longo dela com encaixe no vizinho, giram; colisão de verdade (avisa e pinta de vermelho);
   depois janela, coluna e porta como obstáculos.
4. **Biblioteca + meus modelos**: modelos prontos (balcão pia, balcão gaveteiro, aéreo, torre forno/micro, canto L,
   guarda-roupa, painel) e "salvar como modelo" de qualquer módulo montado.
5. **Peças especiais**: tamponamento (aí o rodapé vai por fora), engrossamento, tampo/bancada (só referência),
   painel ripado/cabeceira mais tarde.
6. **Ver e conferir**: raio‑x, ocultar frentes, explodir peças, clicar numa peça e ver a medida; **vista frontal 2D com
   cotas** (como o marceneiro desenha) e PDF do projeto.
7. **Validações**: peça maior que a chapa, peça pequena demais para a máquina, colisão, corrediça que não cabe,
   prateleira longa demais sem apoio (flecha).

## Fases
- **A — Fundação** (FEITA 15/12): padrão da fábrica + motor de vãos (dividir e preencher) + editar vão clicando no 3D. Motor em docs/ambiente/modelo.js, testes em test/ambiente.test.mjs.
- **B — Ambiente** (ADIADA a pedido, 15/12: prioridade é mais opções nos módulos): paredes, arrastar/encaixar/girar módulos, colisão.
- **C — Biblioteca**: modelos prontos, salvar meus modelos, tamponamento, porta de correr, cabideiro, basculante.
- **D — Conferência**: vista frontal 2D com cotas, PDF, validações de chapa e máquina.
- **Depois — Produção**: salvar no banco, plano de corte, .CUT, XML Flexdrill, etiquetas, orçamento.

## Já decidido (validado com a fábrica)
- Rodapé: sempre quadro fechado nos 4 lados, por dentro das laterais (por fora só com tamponamento), reforço só quando o vão interno passa de 600 (um a cada 600).
- Gaveta: laterais por fora, contra frente e contra fundo por dentro, frente sobreposta (folga 2); telescópica 12,5 por lado;
  oculta pela regra Blum/Salice (vão − 42 / − 49, caixa − 10, fundo ≥ 13 da borda); corrediças 250–650 de 50 em 50.
- Pendente: fundo reforçado (15 mm, parafusado/rebaixo).
