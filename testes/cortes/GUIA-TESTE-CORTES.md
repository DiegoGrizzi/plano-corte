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
| B | TESTE-CORTES-B-1000x615.CUT | 1000 × 615 | 7× 300×200 | **7** | **13** | ____ | ____ |
| C | TESTE-CORTES-C-1200x800.CUT | 1200 × 800 | 11× 300×200, 2× 200×200 | **13** | **20** | ____ | ____ |
| D | TESTE-CORTES-D-1830x700.CUT | 1830 × 700 | 4× 600×400, 1× 300×200, 1× 200×200 | **6** | **15** | ____ | ____ |

## O que cada teste confere

- **A:** só o refilo. A peça ocupa o retalho inteiro, então o sistema conta apenas os 4 cortes de refilo, um em cada borda. Se a máquina mostrar outro número, ela conta o refilo de outro jeito.
- **B:** uma medida só, em grade, com sobra no fim das faixas.
- **C:** medidas misturadas, com faixas e colunas.
- **D:** faixas no sentido vertical. No fim do retalho sobra uma tira de só 1,8 mm, mais fina que a serra. O sistema conta 1 corte para soltar essa tira. Se a máquina não fizer esse corte, o sistema deve contar 14, e eu ajusto a regra.

## Como o sistema conta

- **Refilo:** 4 cortes, um em cada borda.
- **Entre peças ou faixas vizinhas:** 1 corte.
- **Sobra no fim de uma faixa ou coluna:** 1 corte para soltá-la.
- **Peça mais estreita que a faixa onde está:** 1 corte para soltar a sobra ao lado.

Se algum número divergir, a diferença mostra qual dessas regras ajustar.

## Teste extra com o sistema real

Também dá para testar pelo próprio sistema:

1. No computador da seccionadora, gere um plano para um retalho qualquer.
2. Anote o número de **Cortes** que aparece na tela.
3. Baixe o `.CUT` e compare com a máquina.
