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
