# Cortecloud: o que vimos (referência para o Ambiente 3D)

Levantado em 15/12/2026 na conta do Diego. Só observação: nada foi salvo nem alterado lá.

## Biblioteca (Hellomob)
277 módulos prontos, organizados por categoria: Aéreos, Balcões, Balcões com rodapé, Armários, Paneleiros, Torres,
Tamponamentos, Aparadores, Estantes, Mesas, Mesas de cabeceira, Nichos, Camas, Baús, Painéis, Portas de ambientes,
Comerciais e Itens avulsos.
- Os módulos com a etiqueta "VÃOS" são os configuráveis por vão: armário de 1 a 4 colunas, colunas editáveis, canto
  reto, porta de correr apoiada ou suspensa, "caixas separadas", aéreo e balcão de N colunas "sendo X variável", e
  torre quente editável.
- O resto são variações fixas. Ex.: "Balcão com rodapé 2 portas + gaveta superior", "Torre quente 2 basculantes
  inferior com adega e 2 portas superior", e assim por diante. Muita repetição, porque não tem um motor de vãos livre.
- Avulsos: lateral, tampo, base, divisória, frente de gaveta, porta, painel ripado, prateleira com sarrafo, estrutura
  de rodapé, vista em L e engrosso triplo.

## Tela do módulo
Dimensões (largura, altura, profundidade só da caixa, sem as frentes) → Informações → Preferências → Vãos → Frentes →
Chapas e fitas → Quantidade.
- **Informações**, só leitura: dispositivo de montagem, largura interna, profundidade da caixa e profundidade interna.
- **Preferências básicas** dependem do módulo. No armário: com/sem maleiro, altura do maleiro, dividir vão inferior,
  produzir rodapé.
- **Vãos**: escolhe o vão (Inferior 1, Superior 1) e define o "submódulo" dele, a partir de uma lista fixa:
  - nenhum;
  - máscara para eletrodoméstico;
  - cabideiro para vestidos, com cabide, gaveteiro ou prateleiras embaixo, e cabideiro duplo;
  - colmeia, com divisória ou prateleira repartida;
  - prateleiras: altura ajustável, fixas ou com grelha de furos para pino;
  - divisor com prateleiras, ou com prateleiras e cabideiro;
  - gavetas: iguais, linha cava, editáveis, com gaveta interna, embutidas, de 2 colunas;
  - bandeja interna;
  - nicho;
  - sapateira;
  - tubo cabideiro;
  - porta-pano;
  - dispensa de gavetas.
- **Frentes**: nenhuma, inteira, individual por vão, inferior + meio, meio + superior.
- **Chapas e fitas** por grupo: corpo, prateleira e fundo, cada um com chapa e fita.

## Preferências avançadas (valor do exemplo → opções)
- **Aplicação de fitas**, por peça: base, lateral de tamponamento, travessa, vista, divisórias, laterais, prateleiras,
  rodapé e tampo. Opções: só a frente, frente e fundo, frente e topos aparentes, todos os lados aparentes, todos os
  lados, sem fita. No rodapé: só embaixo, embaixo e topos, acima e abaixo.
- **Dispositivos de montagem**:
  - corpo: parafuso, cavilha, minifix, parafuso + cavilha, minifix + cavilha, VB 1 furo, VB 2 furos, cabineo ou sem;
  - prateleira: os mesmos, mais tab 15/20, cantoneira, suporte plástico, suporte trapézio e pino;
  - rodapé;
  - tamanho da cavilha (8×30/40/45) e do parafuso;
  - modelo do minifix (curto ou longo, com ou sem bucha);
  - face do minifix (para dentro ou para fora);
  - "dispositivo extra a partir de 500 mm".
- **Folga das frentes**:
  - entre portas: 0 a 6 (padrão 3);
  - embaixo: 0 a 15 (padrão 3);
  - em cima: 0 a 70 (padrão 3);
  - laterais iguais ou individuais (esquerda e direita).
- **Fundo**:
  - montagem: rebaixado, rasgado, laterais rasgadas, laterais rebaixadas, pregado/parafusado, reforçado (chapa do
    corpo) ou sem;
  - folga do fundo: 0 a 5;
  - profundidade do rasgo: 5 a 11 (padrão 8);
  - recuo do rasgo: 10 a 26 (padrão 15);
  - usinagem do encaixe: sim ou não.
- **Montagem da caixa**:
  - base e rodapé: por dentro das laterais (lateral no chão), por baixo das laterais (lateral apoia na base), ou base
    por dentro e rodapé por baixo;
  - tampo: por dentro ou por cima das laterais.
- **Perfil LED**: não, só usinagem, ou usinagem + perfil.
- **Prateleiras**: recuo da prateleira inferior e recuo do maleiro, de 0 a 200.
- **Rodapé**: altura de 50 a 200, recuo dianteiro (20) e recuo traseiro (40).
- **Tamponamento**: tipo (envoltório, frentes embutidas na caixa, sem) e largura dos sarrafos (40 a 150).
- **Travessas**: largura da travessa de reforço (50 a 150) e travessa de reforço no fundo (sim ou não).

## Onde já somos melhores
- Vão livre: divide na altura ou na largura quantas vezes quiser. Lá, cada combinação vira um módulo novo (277).
- Medidas digitadas em qualquer parte; as vazias dividem o resto. Aviso em vermelho no 3D.
- Corrediça oculta pela regra do fabricante; raio-x; medidas internas.
- Travessa em pé com recorte automático na divisória; lateral que passa das frentes.

## Ideias para trazer (melhoradas)
1. Fita de borda por tipo de peça, configurável no padrão; hoje temos um texto fixo.
2. Dispositivo de montagem por ligação (corpo, prateleira, rodapé). Isso alimenta a furação/Flexdrill depois.
3. Folgas das frentes separadas: em cima (feito), embaixo, laterais esquerda e direita, e entre portas.
4. Fundo: mais tipos (laterais rasgadas, rebaixado, reforçado com chapa do corpo), folga do fundo e recuo do rasgo.
5. Montagem da caixa em 2 escolhas independentes: base/rodapé (3 jeitos) e tampo (por dentro/por cima).
6. Rodapé com recuo traseiro separado.
7. Tamponamento: envoltório, frentes embutidas e largura dos sarrafos.
8. Conteúdo de vão: cabideiro (tubo), colmeia, sapateira, bandeja interna, prateleira com grelha de furos, máscara
   de eletro, porta-pano e gaveta interna (atrás de porta).
9. Frentes que juntam vãos ("inferior + meio"): uma porta cobrindo mais de um vão.
10. Chapa e fita por grupo (corpo, prateleira, fundo, frentes), puxando do cadastro de chapas do sistema.
11. Informações do módulo: largura interna e profundidade interna, sempre à vista.

---

# Marcenaria Diferente (app.marcenariadiferente.com): o que vimos

Levantado em 15/12/2026 na conta do Diego. Só observação: nada foi escolhido nem alterado; o desfazer seguiu vazio.

## Como é organizado
- **Preferências de Construção** da conta, que valem para todos os módulos, em 7 grupos: Estrutura, Fundos,
  Portas/Frentes, Máquina, Estoque, Furações e "Itens alterados".
- **Modelos padrão:**
  - de móveis: Aéreos, Armários/Roupeiros, Balcões, Camas, Mesas, Painéis/Cabeceiras, Torres, cada grupo com 2 a 8;
  - de partes avulsas: Estrutura (7), Gaveteiro/Gavetas (14), Portas (19);
  - "Modelos adicionais" criados pelo usuário.
- **Cada módulo pode ficar "Customizado – diferente do padrão da conta"**, igual ao nosso Padrão (X).
- **Editor do módulo em 3 abas:**
  1. **Divisões:** clica no vão e escolhe Em pé (divisória), Deitada (prateleira), Ajustar ou Remover. É o mesmo
     modelo de vão que já temos.
  2. **Internos:** gaveta, aramado...
  3. **Portas:** giro, correr, basculante...
- **Ambiente 3D completo:** cômodo com piso, mover, girar e redimensionar, cotas e guias, colisão que dá para
  desligar segurando Ctrl, raio-x, ocultar portas e frentes de gaveta, arestas, peças removidas, distâncias de
  proximidade, explosão 3D e salvamento automático.
- **Saídas:**
  - plano de corte otimizado;
  - lista detalhada com ferragens, parafusos, puxadores, serviços (furação, filetamento, rasgo) e tapa-furo;
  - orçamento em PDF e contrato de venda;
  - planilhas para Corte Cloud e Leo Plan;
  - SketchUp (DAE), DXF e G-code para CNC;
  - etiquetas.

## Preferências da conta (exemplos de valores)
- **Estrutura:**
  - afastamento da régua da base;
  - largura do afastador de gaveta interna (45);
  - profundidade fixa de gaveta;
  - folga de profundidade do tamponamento (4);
  - largura das travessas de reforço e "mão amiga" (100);
  - régua da base do guarda-roupa com porta de correr (85);
  - largura padrão das réguas (85);
  - recuo do rodapé (20);
  - encaixe do fundo da gaveta telescópica (nos 4 lados);
  - "dente" na contra frente e na traseira da gaveta.
- **Fundos:**
  - profundidade do rasgo (5);
  - folga do fundo no módulo (0,5);
  - vão do rasgo do fundo do móvel (1);
  - vão do rasgo do fundo da gaveta (1);
  - altura do rasgo do fundo na gaveta (12);
  - recuo do início do rasgo.
- **Portas/Frentes:**
  - descontos no topo, na base, nas laterais e entre vãos (todos 3);
  - desconto para frentes embutidas (3);
  - **folga do topo para régua superior em pé**;
  - furo do caneco da dobradiça (4,5 da borda) e marcação (24);
  - veio contínuo nas frentes.
- **Furações:** diâmetro da marcação, tipo de minifix, e manter/remover estes furos: fixação da frente de gaveta,
  marcação da corrediça, marcação da dobradiça, caneco Ø35, cavilha lateral↔frente.
- **Máquina:** cadastro de máquinas, margem em peças engrossadas.
- **Estoque:** rolo de fita (20 m), precificação do corte, unidade das chapas.

## Preferências por módulo (todas com desenho)
- **Posição da base:** por dentro ou por baixo da lateral.
- **Posição do topo:** por dentro ou por cima da lateral.
- **Tipo das laterais:** simples ou duplada (engrossada nos 4 lados).
- **Fundo:** externo (por fora); fundo inteiriço, dividido entre divisórias, ou dividido entre divisórias e
  prateleiras.
- **Réguas de reforço** (atrás):
  - posição: sem, horizontais paralelas, só em cima, só embaixo, verticais paralelas;
  - altura: 50;
  - com divisória: régua inteiriça por trás do fundo, uma régua por vão, ou régua inteiriça que atravessa as
    divisórias com usinagem (rasgo na divisória).
- **Mão amiga / régua facão** (travessa da frente): com ou sem, largura 100.
- **Portas/Frentes:** sobrepor ou embutida; transpasse entre portas de correr (20).
- **Gaveta:**
  - fundo: interno com rasgo, interno sem rasgo, externo (por fora) ou rebaixo em L;
  - afastamento da gaveta até o fundo do móvel (15).
- **Recuo da divisão:** em pé e deitada (prateleira).
- **Fixação**, separada para a caixa, os módulos internos e as prateleiras:
  - método: minifix e cavilha, parafuso, parafuso e cavilha, cavilha, VB, VB duplo ou sem;
  - tipo de parafuso;
  - suporte de prateleira: queijinho (para nós: cantoneira 2 furos 16 × 16), VB Zamac 15/18, pino metal, cadeirinha, VB, VB duplo, parafuso.
- **Filetamento:** padrão (lados visíveis) ou premium (todos os lados).
- **Adicionar tamponamento/acabamento.**
- **Espessuras do MDF:** externas, internas, divisões, cada uma separada.

## O que trazer dos dois (prioridade sugerida)
1. **Montagem da caixa separada:** base por dentro ou por baixo; topo por dentro ou por cima; lateral simples ou
   duplada.
2. **Espessura por grupo:** caixa, divisões, prateleiras, frentes, fundo.
3. **Fundo:** inteiriço ou dividido por divisória, mais tipos (rebaixo, externo, sem), folga e recuo.
4. **Réguas/travessas de reforço atrás:** posição, altura e passagem pela divisória com rasgo. Combina com a
   travessa em pé que já fizemos.
5. **Frentes sobrepostas ou embutidas** e as folgas separadas (topo feito; faltam base, laterais e entre vãos).
6. **Fixação e fita por grupo de peça.** Alimenta a furação/Flexdrill e o orçamento depois.
7. **Gaveta:** fundo em rebaixo em L ou externo, e gaveta interna atrás da porta (com afastador).
8. **Recuo de divisória e prateleira** por vão.

---

# Levantamento 2 (15/12/2026): editor de módulo e preferências completas do Cortecloud

Só leitura, nada salvo. Na Marcenaria Diferente o assistente de porta (tipo → quantidade → …) só avança marcando
opções, e lá salva sozinho; parei antes de marcar. Os puxadores da MD ficam nesse assistente (falta ver).

## Puxadores (Cortecloud)
- Na gaveta, o submódulo tem "Puxador da gaveta": **Alça, Ponto, Perfil, Puxador travessa, Sem puxador**; nas gavetas
  internas: **Espaçamento**.
- "Fazer travessa puxador? Sim/Não" no módulo de gavetas: o L de MDF entre as gavetas.
- "Espaçamento entre frentes quando puxador igual a espaçamento": 30 mm (0 a 140): a folga maior entre frentes vira a pega.
- "Modelo puxador perfil": Perfil gola 19, 24, 27, 30, 32, 35, 38, 40, 47 mm.
- "Aplicação de fita nas portas": sem fita do lado do puxador | todos os lados | sem fita.

## Vão: submódulos (lista completa)
Nenhum, Máscara para eletro de embutir, Cabideiro p/ vestidos (com cabide inferior / com gaveteiro / com prateleiras),
Cabideiro duplo com prateleira entre cabides, Colmeia (divisória repartida / prateleira repartida), Prateleiras (altura
ajustável / fixas / grelha de furos), Divisor com prateleiras D e E, Divisor com prateleiras e cabideiros, Gavetas
iguais, 3 gavetas linha cava, Gavetas editáveis, Gavetas editáveis com gaveta interna, Bandeja interna, Gavetas iguais
e sapateira embutidas, Gavetas editáveis embutidas, Gavetas iguais embutidas, Gavetas iguais embutidas vão livre,
Gavetas embutidas 2 colunas (iguais/editáveis/com prateleiras/com sapateira), Gavetas iguais 2 colunas, Nicho,
Sapateira e prateleiras embutidas 2 colunas, Sapateiras embutidas, Tubo cabideiro, Ferragem porta-pano, Dispensa de gavetas.
Submódulo de gaveta: fazer tampo?, lado dos sarrafos, número de gavetas, puxador.

## Frentes do módulo
Nenhuma | Frente inteira | Individual por vão | Inferior + meio | Meio + superior.

## Preferências que ainda não temos
- Dobradiça: Reta, Curva, Super alta, Robô 165° reta, Robô 165° curva; canto reto: reta ou canto cego (90°); amortecedor sim/não.
- Basculante: abertura 75/90/110 (temos). Espaçamento entre portas basculantes.
- Correr: sistema suspenso (Rometal Dominus, SS 200 Top/Standard/Basic); desconto do vão no apoiado (30–35); trilho sobrepor/embutir.
- Folgas: frentes base/topo/lateral E e D; topo para travessa vertical (50); entre frentes de gaveta (0–30).
- Gaveta: corrediça telescópica/oculta/telescópica light; profundidade do corpo (229–700); espaço do tampo até a gaveta (6);
  desconto na contra frente (5); fundo da gaveta rasgado/rebaixado/laterais rasgadas/reforçado/pregado; rasgo 5–11, recuo 10–18;
  usinagem de união contra frente × frente.
- Divisória: recuo (5), recuo da estrutural; fundo da divisória interno ou igual à lateral; divisória por dentro ou acompanha a lateral.
- Prateleira: recuo (70), recuo da inferior, recuo do maleiro; fundo da prateleira interno ou até o fim.
- Tampo ou travessas; travessa dianteira deitada/em pé, largura 50–200, engrossar; travessa traseira atrás/na frente do fundo.
- Furos de marcação: corrediça, dobradiça (caixa e porta), pistão, suporte de cabideiro, prateleira variável (1 ou 2 pra cima/baixo).
- Fixação por tipo de móvel (armário, aéreo, balcão, gavetas, internas, rodapé, travessa L, máscara, fechamento) e dispositivo extra a partir de 500.
- Sapata (10–25 ou sem), roda-teto (110–200), sentido do veio das frentes, ripado (sentido, friso), vista (todas/frontal/...).
- Fita por peça (17 tipos de peça).

## Marcenaria Diferente: puxadores (visto em 15/12/2026, projeto "Teste puxadores")
- No assistente da porta (tipo → quantidade → **posição do puxador**): Sem puxador | Em pé | Em cima | Embaixo |
  Passante em cima | Passante embaixo. Passante é uma posição, não um modelo.
- O **modelo** fica depois, em Aparência → Ferragens → "Puxador das PORTAS", em duas abas:
  - **Barra** (vendida por metro, opção "Barra inteira"): Collegato inox, Perfil Arezzo (Linz) anodizado/bronze,
    Perfil Facetato champagne/natural/preto, Perfil G c/ tampa anodizado/bronze (pesado), Perfil G s/ tampa leve,
    Perfil L anodizado (anti-empeno).
  - **Unidade**: Alça IL950 64/96/128/160/192/256 mm, Concha colonial 96 mm (7 cores), Haste redondo 192 mm inox,
    Ponto redondo 31 mm (6 cores), Slim 8015 146 mm (4 cores).
- Com o perfil em pé nas 2 portas, ele fica no encontro das portas (lado de abrir).

## Biblioteca: tela de adicionar módulo (16/12/2026)
Campo de busca, chips de categoria ("Todos" + 18 categorias), contagem ("277 módulos disponíveis") e cartão com imagem
3D de cada módulo, etiqueta "VÃOS" nos configuráveis e botão "+". Nós copiamos o formato (busca, Todos, categorias,
contagem, imagem gerada do próprio modelo com as medidas) e ficamos com 45 modelos de partida que o motor de vãos já
monta. Faltam (precisam de recurso novo): canto (L, canto reto, canto alemão), adega, lixeira/porta-tempero/porta-pano,
camas e baús, mesas, painéis ripados, portas de passagem, aéreo/balcão com colunas para porta de correr, itens avulsos.

## Marcenaria Diferente: adicionar módulo (16/12/2026, projeto "Teste puxadores", só leitura)
"Selecione para Personalizar": busca, filtros Categoria / Característica, "Salvos" (modelos do próprio usuário) e uma
fileira de categorias com ícone e contagem: Armários de Giro 30, Aéreos 29, Balcões sem rodapé 24, Balcões com rodapé
23, Armários de Correr 18, Nichos 18, Torres 13, Camas 6, Painéis/Cabeceiras 4, Mesas 2, Partes Avulsas 40.
Dentro de cada categoria, agrupa por ESTRUTURA BASE (Aéreo, Aéreo Canto em L, Aéreo Canto RETO; Balcão, Balcão Canto
RETO, Balcão Canto em L; Armário de Giro / Canto Reto / Canto em L; Armário de Correr / Canto Reto / Suspenso Dominus;
Nicho, Nicho de 3 lados, Nicho para micro-ondas; Torre, Torre para geladeira...). O 1º cartão de cada grupo é
"Personalizar Modelo" (a base vazia) e depois vêm variações prontas (1 vão, 2 vãos, 1 porta + 1 prateleira...): também
repete, só que menos que o Cortecloud. Partes avulsas: Estrutura (prateleira, divisória em pé/deitada, base,
tamburato, armação simples/caixa, fundo), Gaveteiro/Gavetas (gaveteiro, sapateira, porta-tempero, frentes de gaveta
em vários estilos) e Portas (giro, báscula e deslizante, em MDF, alumínio, ripa, palha, provençal, veneziana).

## Medidas de ferragens: SEMPRE do manual do fabricante (regra do Diego, 16/12/2026)
Não usar foto/trena: pegar do catálogo técnico do fabricante da ferragem que a loja vende (fornecedor/referência no Uniplus).
- Dobradiça: Blum CLIP top 107° com calço (Uniplus 25579 reta ref 3570966, 25578 curva ref 7416086). Catálogo técnico Blum
  2024/2025 (publications.blum.com/2024/catalogue/en/): pág. 81 = braço avança na lateral 21 (sobreposta), 31 (meio), 40
  (embutida); profundidade 66 (67,5 embutida); pág. 153 = calço cruzado 37/32, 44 de altura, 68 de profundidade, espessura
  8,5 (MD 0), 11,5 (MD 3), 17,5 (MD 9). No código: DOB em modelo.js.
- Pistão: guia de instalação Renna 270 mm (já no código, PISTAO): suporte na lateral a 80–100 da frente conforme ângulo.
- Outras dobradiças da loja (FGV, Renna, RPRO, Häfele, Hardt) e a de 165° ainda sem manual levantado.

## Cortecloud: ambiente / paredes (16/12/2026, só leitura)
- Menu do ambiente: Ambiente | Projeto | Decoração | Render | Salvar.
- **Ambiente** = o cômodo é uma caixa: Largura, Profundidade, Altura (pé-direito), mais texturas de Paredes, Teto e Chão.
  Não se desenha parede: são as 4 do cômodo, e as que ficam entre a câmera e o cômodo não aparecem.
- Portas e janelas entram em **Decoração** (junto com cubas, eletrodomésticos, cadeiras...), como objetos no cômodo.
- Cada móvel tem posição X / Y / Z (mm) e giro R (graus) numa barra embaixo, além de arrastar.
- MD (das notas de 15/12): cômodo com piso, mover/girar/redimensionar, cotas e guias, colisão (desliga com Ctrl),
  distâncias de proximidade. A tela de paredes da MD não deu para ver (janela de orçamento em rascunho travando).
- Nós: cômodo Largura × Profundidade × Pé-direito, que cresce sozinho se ninguém digitar; móvel encosta sozinho na
  parede mais perto ao arrastar (gira de frente para o cômodo) e encaixa nos vizinhos; mostra a distância até o
  vizinho/parede de cada lado.

## Cores e texturas de MDF e fita (visto em 30/12/2026)
- **Cortecloud** (módulo → Chapas e fitas): por grupo (Corpo, Prateleira, Fundo), 1 chapa + 1 fita, com foto. A lista abre com
  espessura + busca por cor ou fabricante, "Recentes", foto, nome, "2F / marca". Trocar a chapa NÃO troca a fita (ficou branca).
  A lista de fitas só mostra as que servem na espessura da chapa (chapa 25 → largura mínima 29). No 3D o veio segue o
  comprimento da peça (lateral em pé, base deitada) e a fita aparece na borda. O ícone de ampliar na lista aplica a chapa.
- **MD** (módulo → Cores e Ferragens): por grupo, com desenho que destaca as peças: Portas/Frentes, Caixa, Fundo, Base,
  Acabamento Base, Acabamento Trilho (armário de correr). Lista com busca, cor atual, recentes, "Cadastrar Nova Chapa" e
  categorias (Lacca, Madeirados...). Escolher a chapa JÁ troca a fita para a da mesma cor; dá para trocar depois.
- **Imagens oficiais:** Arauco tem foto da chapa inteira (1850 × 2750, 1722 × 2560 px) na página de cada padrão e zips em
  arauco.com.br/downloads. Guararapes: texturas com cadastro. Duratex: site bloqueou a leitura. Eucatex: não confirmado.
- **Atenção no nosso modelo:** `medidas()` põe sempre o maior lado como comprimento. Com madeirado, a lista precisa levar o
  sentido do veio (frente de gaveta com veio em pé), senão a peça sai girada no corte; e o lado atravessado ao veio não passa de 1850.

## Projetos salvos (visto em 30/12/2026, só leitura)
- MD, tela "Meus Projetos": cartões com imagem do 3D, cliente ("Sem cliente" se vazio), nome, quantos ambientes e data/hora. Ordenar (mais recentes, mais antigos, A a Z), filtrar por período, buscar, "Criar Novo Projeto". Um projeto tem vários ambientes. Salva sozinho; ao voltar, avisa do rascunho aberto (continuar, salvar e sair, excluir). Excluir é definitivo e pede confirmação.
- Cortecloud: cada serviço tem um número único (aparece no endereço) e nome editável no topo; a lista fica em "Serviços" (a lista não foi aberta desta vez).

## Decisões do Ambiente 3D sobre cor (30/12/2026)
- Busca só pelo nome da cor. Sem cor de fábrica. Módulo novo herda o material do anterior. Peça sozinha: clicar nela no 3D.
- Fita acompanha o MDF; borda sem fita aparece como MDF cru. Madeirado: 1ª medida no sentido do veio (2750), 2ª em 1850.
