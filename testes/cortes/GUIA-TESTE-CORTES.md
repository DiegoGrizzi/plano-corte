# Teste: quantidade de cortes (sistema × seccionadora)

O objetivo é conferir se o número de **cortes** que o sistema mostra é igual ao que a seccionadora faz.

Os testes usam MDF 15 mm, serra de 4,4 mm e refilo de 7,5 mm. Cada teste tem um arquivo `.CUT` e um desenho `.svg` com o plano esperado.

## Como fazer

1. Copie os arquivos `.CUT` desta pasta para a seccionadora.
2. Abra cada um no software da máquina e anote:
   - quantas **peças** ela mostra;
   - quantos **cortes** ela mostra. Se não mostrar, conte as passadas da serra durante o corte.
3. Preencha a tabela e me passe os números.

Não é preciso cortar um retalho de verdade se o software da máquina já mostrar a quantidade de cortes.

| Teste | Arquivo | Retalho (mm) | Peças do plano | Peças (sistema) | Cortes (sistema) | Peças (máquina) | Cortes (máquina) |
|---|---|---|---|---|---|---|---|
| A | TESTE-CORTES-A-615x415.CUT | 615 × 415 | 1× 600×400 | **1** | **4** | ____ | ____ |
| B | TESTE-CORTES-B-1000x615.CUT | 1000 × 615 | 7× 300×200 | **7** | **12** | ____ | ____ |
| C | TESTE-CORTES-C-1200x800.CUT | 1200 × 800 | 11× 300×200, 2× 200×200 | **13** | **15** | ____ | ____ |
| D | TESTE-CORTES-D-1830x700.CUT | 1830 × 700 | 4× 600×400, 1× 300×200, 1× 200×200 | **6** | **13** | ____ | ____ |

> **Atualização (2026-12-09):** a regra foi ajustada com 2 planos reais conferidos na máquina: 895 × 526 com 13 peças de 390 × 80 deu 14 cortes, e 760 × 385 com 4 peças de 390 × 80 e 4 de 310 × 80 deu 8. Os números acima já são da regra nova.

## O que cada teste confere

- **A:** só o refilo. A peça ocupa o retalho inteiro, então são só os 4 cortes de refilo.
- **B:** uma medida só, em grade, com sobra no fim das faixas.
- **C:** medidas misturadas, com 2 faixas iguais de 200 mm que são cortadas juntas.
- **D:** faixas no sentido vertical, com 3 faixas iguais de 400 mm que são cortadas juntas.

## Como o sistema conta

A máquina corta em fases:

1. **Chapa:** 1 corte de refilo na borda da frente, 1 corte entre faixas vizinhas e 1 corte no fim. O corte do fim solta a sobra ou, se não sobrar nada, refila o lado oposto.
2. **Faixas:** as faixas são giradas e cortadas. Cada grupo leva 1 refilo, 1 corte entre peças e 1 corte no fim. Faixas iguais vão juntas e contam uma vez só.
3. **Colunas dentro da faixa:** 1 corte entre peças e 1 corte para soltar a sobra, se houver.

Mais duas regras:
- **Peça mais estreita que a coluna:** 1 corte a mais.
- **Plano com faixas verticais:** 1 corte a mais. A máquina mostrou isso, mas ainda está para confirmar com o teste D.

Se algum número divergir, a diferença mostra qual dessas regras ajustar.

## Teste extra com o sistema real

Também dá para testar pelo próprio sistema:

1. No computador da seccionadora, gere um plano para um retalho qualquer.
2. Anote o número de **Cortes** que aparece na tela.
3. Baixe o `.CUT` e compare com a máquina.
