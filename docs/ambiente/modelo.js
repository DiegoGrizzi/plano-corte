// Motor do Ambiente 3D: regras de construção e cálculo das peças. Sem tela e sem 3D (dá para testar no Node).
//
// Um módulo = caixa (laterais, base, tampo/travessas, rodapé, fundo) + um VÃO interno. O vão pode ser dividido
// livremente na altura (prateleira fixa entre os pedaços) ou na largura (divisória), quantas vezes quiser; cada vão
// final recebe prateleiras soltas e uma frente (nenhuma, 1 porta, 2 portas ou gavetas). As regras de construção vêm
// do PADRÃO DA FÁBRICA (vale para todos os módulos); cada módulo pode trocar só o que precisar (m.over).
//
// Coordenadas do módulo em mm: x = largura (0 = esquerda de quem olha o móvel de frente; vale para tudo: 3D, lista e montagem), y = altura (0 = chão do módulo), z = profundidade
// (0 = parede). Cada peça é uma caixa [x0,x1]×[y0,y1]×[z0,z1]; a espessura é o lado igual a `esp`.

// ---------- Padrão da fábrica ----------
// Validado com a fábrica (15/12/2026): rodapé em quadro fechado por dentro das laterais, reforço a cada 600 (mín. 1);
// gaveta com laterais por fora, contra frente e contra fundo por dentro, frente sobreposta (folga 2), telescópica com
// 12,5 por lado, corrediças de 50 em 50. Corrediça oculta pela regra Blum/Salice (abaixo).
import { acharCor } from './cores.js?v=202612301759';
export const PADRAO = {
  base: 'dentro',            // base por dentro das laterais (lateral desce até o chão) | baixo: por baixo das laterais
  topo: 'dentro',            // tampo/travessas por dentro das laterais | cima: por cima das laterais
  fundo: 'encaixado',        // encaixado (rasgo) | rebaixo (rebaixo atrás) | sobreposto (pregado atrás) | sem
  espFundo: 6, fundoDist: 10, fundoProf: 8, folgaFundo: 1,
  frentes: 'sobrepor',       // sobrepor (na frente da caixa) | embutida (por dentro da caixa)
  folgaEmb: 3,               // embutida: folga entre a frente e a caixa
  folgaBase: 1, folgaLatE: 1, folgaLatD: 1, // sobreposta: frentes acima da borda de baixo e para dentro das bordas dos lados (esquerdo e direito)
  recuoDiv: 0, recuoPratFixa: 0,   // divisória e prateleira fixa recuadas da frente
  reguas: 'sem',             // travessas de reforço atrás, por fora (atrás do fundo): sem | cima | baixo | paralelas (cima e baixo) | verticais
  reguaAlt: 85,              // largura da régua
  reguaDiv: 'rasgo',         // só com fundo pregado atrás (a travessa fica por dentro), com divisória: rasgo (régua inteira, divisória com recorte) | porVao (uma régua em cada vão)
  fita: 'padrao',            // padrao (só lados que aparecem) | premium (todos os lados)
  // cor da chapa por grupo de peça (nome da cor, ver cores.js). O móvel começa SEM cor: não existe cor de fábrica.
  // Vazio = segue a da caixa. fc... = cor da fita (vazio = a cor da chapa). veioFrente: v (em pé) | h (deitado)
  corCaixa: '', corFrente: '', corFundo: '', corGaveta: '', corPrat: '', fcCaixa: '', fcFrente: '', fcGaveta: '', fcPrat: '', veioFrente: 'v',
  fitaCaixa: 0.45, fitaFrente: 1,   // espessura da fita de borda (mm)
  fixCaixa: 'minifix',       // minifix (minifix + cavilha) | parafuso | parafusoCav | cavilha | vb | sem
  fixPrat: 'pino',           // suporte da prateleira solta: pino | cantoneira | vb | cadeirinha | parafuso
  travessa: 100, recuoRodape: 50, vaoReforco: 600,
  folgaPorta: 2, recuoPrat: 20, folgaPrat: 1,
  folgaTopo: 3,              // frentes de cima ficam 3 abaixo do topo do móvel (não bate no mármore/tampo na instalação)
  gCorr: 'telescopica', gAbertura: 'total', gFolga: 12.5, gEsp: 15, gTraseira: 'inteira',
  gFundo: 'rasgo', gFundoDist: 10, gFundoEsp: 6, gFolgaAlt: 40,
  gMinCaixa: 45,             // caixa mais baixa que isso não segura a corrediça (telescópica comum tem 45 de altura)
  gMinCaixaOc: 68,
  lateral: 'simples',        // simples | duplada (duas chapas coladas)
  // puxador em duas escolhas (como na Marcenaria Diferente): POSIÇÃO e MODELO
  puxBorda: 'auto',          // posição: auto | sem | lado (em pé) | cima | baixo | passCima | passBaixo (porta passante)
  abertura: 'puxador',       // modelo: puxador (avulso: alça, ponto, concha) | gola (perfil em barra) | cava | travessa (L em MDF)
  toque: 'nao',              // sem puxador: nao (nada) | sim (fecho toque, pulsador)
  puxUn: 'alca',             // puxador avulso: alca | ponto | concha
  puxFuro: 128,              // alça: distância entre os furos
  travVao: 30,               // puxador travessa (L de MDF na caixa): quanto a frente fica mais curta (vão da mão)
  travFundo: 20,             // puxador travessa: espelho do L recuado atrás da frente
  golaAlt: 30,               // perfil gola de alumínio encaixado na borda da porta: altura (por enquanto só 30)
  passante: 25,              // porta passante: quanto a frente passa da caixa para servir de pega
  dobAmort: 'sim',           // dobradiça com amortecedor (com pulsador vai sem)
  // furação da dobradiça (usinagem): caneco Ø35 na porta e base de CALÇO ÚNICO (2 furos em linha) na lateral
  dobBorda: 4.5,             // caneco a 4,5 da borda da porta (centro a 4,5 + 17,5 = 22)
  dobPonta: 100,             // centro da dobradiça a 100 das pontas da porta; as do meio dividem igual
  calcoFrente: 37,           // furos do calço a 37 da frente da lateral
  calcoPasso: 32,            // distância entre os 2 furos do calço (um de cada lado do centro)
  transpasse: 20, correrGap: 8,    // porta de correr: transpasse entre folhas e espaço entre os trilhos
  correrProf: 90,            // móvel de correr: profundidade que o sistema (2 folhas + trilhos) ocupa na frente; dentro recua isso
  // basculante: pistão a gás (manual Renna 270 mm). O ajuste é o ângulo de abertura; com o tipo de dobradiça ele
  // define a furação (H, L, A). A força sai da tabela do fabricante (altura × peso da porta).
  densidade: 0.73,           // kg por m² por mm de espessura (MDF ≈ 730 kg/m³)
  pesoPux: 0.15,             // kg do puxador de metal (avulso ou perfil; sem puxador, cava, travessa: 0)
  pistaoAng: 90,             // ângulo de abertura: 75 | 90 | 110
  pistoes: '40, 60, 80, 100, 120, 150',   // forças disponíveis (N)
  pistaoMargem: 0,           // % a mais na força (0 = exata)
  pistaoLarg2: 900,          // porta mais larga que isso leva 2 pistões (uma só torce); 0 = nunca obriga
  cabDist: 60,               // cabideiro: abaixo do topo do vão
  sapPasso: 180, aramAlt: 150,     // sapateira: uma a cada 180; cesto aramado: altura
  gIntAlt: 150,              // gaveta interna (atrás da porta): altura de cada uma
  afastEsp: 15, afastAlt: 45,      // afastador na lateral para a gaveta interna passar pela dobradiça (0 = sem)           // oculta: menor lateral de madeira prática (fundo a 13 + fundo + gancho de trás); Blum usa 68 na gaveta mais baixa
};
export const NOMES_PADRAO = {
  base: { dentro: 'Por dentro das laterais', baixo: 'Por baixo das laterais' },
  topo: { dentro: 'Por dentro das laterais', cima: 'Por cima das laterais' },
  fundo: { encaixado: 'Encaixado no rasgo', rebaixo: 'No rebaixo', sobreposto: 'Pregado atrás', sem: 'Sem fundo' },
  frentes: { sobrepor: 'Sobrepostas', embutida: 'Embutidas' },
  reguas: { sem: 'Sem travessas', cima: 'Só em cima', baixo: 'Só embaixo', paralelas: 'Em cima e embaixo', verticais: 'Verticais nos lados' },
  reguaDiv: { rasgo: 'Inteira, divisória com rasgo', porVao: 'Uma em cada vão' },
  fita: { padrao: 'Só os lados que aparecem', premium: 'Todos os lados (premium)' },
  fixCaixa: { minifix: 'Minifix + cavilha', parafuso: 'Parafuso', parafusoCav: 'Parafuso + cavilha', cavilha: 'Só cavilha', vb: 'VB', sem: 'Sem furação' },
  lateral: { simples: 'Simples', duplada: 'Duplada (2 chapas)' },
  puxBorda: { auto: 'Automática', sem: 'Sem puxador', lado: 'Em pé', cima: 'Em cima', baixo: 'Embaixo', passCima: 'Passante em cima', passBaixo: 'Passante embaixo' },
  abertura: { puxador: 'Avulso (alça, ponto, concha)', gola: 'Perfil gola 30 mm (barra)', cava: 'Cava usinada', travessa: 'Travessa (L em MDF)' },
  toque: { nao: 'Só a porta', sim: 'Fecho toque (pulsador)' },
  puxUn: { alca: 'Alça', ponto: 'Ponto', concha: 'Concha' },
  puxFuro: { 64: '64 mm', 96: '96 mm', 128: '128 mm', 160: '160 mm', 192: '192 mm', 256: '256 mm' },
  dobAmort: { sim: 'Com amortecedor', nao: 'Sem amortecedor' },
  fixPrat: { pino: 'Pino metálico', cantoneira: 'Cantoneira 2 furos (16 × 16)', vb: 'VB', cadeirinha: 'Suporte em L', parafuso: 'Parafuso' },
};
// Corrediça oculta, pelo manual da Blum TANDEM (563H, confere com Salice Unica): largura interna da gaveta = vão − 42
// (laterais até 16 mm; 16 a 19 mm: linha TANDEM 19, vão − 49); caixa 10 mm mais curta que a corrediça; fundo da
// gaveta 13 mm acima da borda de baixo da lateral (recuo); a gaveta fica 14 acima do apoio da corrediça e precisa de
// 7 livres em cima (altura máx. da caixa = espaço − 21); contra fundo apoiado no fundo (ou rasgo 35 × 13 nos cantos).
export const OCULTA = { menos16: 42, menos19: 49, encurta: 10, fundoMin: 13, folgaBaixo: 14, folgaCima: 7 };
const G = { folgaFundoCaixa: 10, corrMin: 250, corrMax: 650, folgaBaixo: 5 };
export const LIMITES = { vaoMin: 50 };

// "montagem" antiga (laterais | base) vira base + topo
const conv = (o) => o && o.montagem && o.base === undefined
  ? { ...o, base: o.montagem === 'base' ? 'baixo' : 'dentro', topo: o.montagem === 'base' ? 'cima' : 'dentro' } : o;
// pega antiga (um campo só) → posição + modelo: 'nenhum'/'pulsador' viram posição "sem", 'passante' vira posição
export function migPega(o, chao = 0) {
  if (!o) return o;
  const a = o.abertura === 'perfil' ? 'gola' : o.abertura;
  if (!['nenhum', 'pulsador', 'passante'].includes(a)) return a === o.abertura ? o : { ...o, abertura: a };
  const c = { ...o }; delete c.abertura;
  if (a === 'passante') c.puxBorda = o.puxBorda === 'baixo' ? 'passBaixo' : o.puxBorda === 'cima' ? 'passCima' : chao > 0 ? 'passBaixo' : 'passCima';
  else { c.puxBorda = 'sem'; c.toque = a === 'pulsador' ? 'sim' : 'nao'; }
  return c;
}
// folga dos lados antiga (um campo só) vale para os dois lados
export function migLados(o) {
  if (!o || o.folgaLat === undefined) return o;
  const { folgaLat, ...c } = o;
  return { ...c, folgaLatE: o.folgaLatE ?? folgaLat, folgaLatD: o.folgaLatD ?? folgaLat };
}
// espessura das divisórias e das prateleiras (cada uma a sua; vazio = igual à caixa). espInt = campo antigo, valia para as duas
export const espDivDe = (m) => m.espDiv > 0 ? m.espDiv : m.espInt > 0 ? m.espInt : m.esp;
export const espPratDe = (m) => m.espPrat > 0 ? m.espPrat : m.espInt > 0 ? m.espInt : m.esp;
// módulo salvo com os campos antigos (um para os dois) → um campo para cada
export function migModulo(m) {
  if (m.espInt !== undefined) { if (m.espInt > 0) { m.espDiv ??= m.espInt; m.espPrat ??= m.espInt; } delete m.espInt; }
  if (m.over?.folgaLat !== undefined) m.over = migLados(m.over);
  return m;
}
export const cfg = (m, padrao = {}) => {
  const q = { ...PADRAO, ...migLados(migPega(conv(padrao), m.chao)), ...migLados(migPega(conv(m.over || {}), m.chao)) };
  if (q.fixPrat === 'queijinho') q.fixPrat = 'cantoneira';   // nome antigo
  return q;
};
export function migrarMontagem(o) {
  if (!o || !o.montagem) return o;
  const c = conv(o); delete c.montagem; return c;
}
export const folgaLado = (q) => q.gCorr !== 'oculta' ? q.gFolga : ((q.gEsp <= 16 ? OCULTA.menos16 : OCULTA.menos19) - 2 * q.gEsp) / 2;

// ---------- Vãos ----------
let seq = 0;
export const nid = () => 'v' + Date.now().toString(36) + (seq++).toString(36);
export function novoVao(extra = {}) {
  return { id: nid(), div: null, filhos: [], tam: [], prat: 0, frente: 'nenhuma', gav: 3, gAlturas: [], ...extra };
}
// pedaços de um vão dividido: tamanhos digitados ficam fixos, os vazios dividem o resto por igual
export function dividir(total, n, tam, e) {
  const livre = total - (n - 1) * e;
  const fix = Array.from({ length: n }, (_, k) => (tam && tam[k] > 0 ? tam[k] : null));
  const soma = fix.reduce((a, t) => a + (t || 0), 0), autos = fix.filter(t => t === null).length;
  const auto = autos ? (livre - soma) / autos : 0;
  return { lens: fix.map(t => t ?? auto), livre, soma: autos ? livre : soma };
}
export function acharVao(raiz, id, pai = null) {
  if (!raiz) return null;
  if (raiz.id === id) return { no: raiz, pai };
  for (const f of raiz.filhos || []) { const r = acharVao(f, id, raiz); if (r) return r; }
  return null;
}
// renova os ids (ao duplicar um módulo)
export function clonarVao(v) { return { ...v, id: nid(), filhos: (v.filhos || []).map(clonarVao), tam: [...(v.tam || [])], gAlturas: [...(v.gAlturas || [])], pAlturas: [...(v.pAlturas || [])] }; }

// ---------- Modelos de partida ----------
const folha = (x) => novoVao(x);
const div = (d, filhos, tam = []) => novoVao({ div: d, filhos, tam });
// Modelos base: só o que muda a CAIXA (altura do chão, rodapé, tampo, medidas típicas). Portas, gavetas e divisões
// o usuário faz no próprio módulo, do jeito que quiser; variações que ele repete ficam em "Meus modelos".
// A chave fica: é o que o módulo salvo guarda.
export const MODELOS = {
  balcao: { nome: 'Balcão', dica: 'no chão, com rodapé e tampo de travessas', L: 800, A: 720, P: 550, chao: 0, rodape: 100, tampo: 'travessas', vao: () => folha({ prat: 1, frente: '2portas' }) },
  aereo: { nome: 'Aéreo', dica: 'preso na parede, sem rodapé', L: 800, A: 700, P: 350, chao: 1500, rodape: 0, tampo: 'inteiro', vao: () => folha({ prat: 1, frente: '2portas' }) },
  torre: { nome: 'Torre / paneleiro', dica: 'do chão ao teto da cozinha', L: 600, A: 2100, P: 550, chao: 0, rodape: 100, tampo: 'inteiro',
    vao: () => div('h', [folha({ prat: 1, frente: '2portas' }), folha({ prat: 3, frente: '2portas' })], [500]) },
  cantoL: { nome: 'Canto em L', dica: 'balcão, aéreo ou armário de canto', forma: 'L', L: 900, L2: 900, A: 720, P: 550, chao: 0, rodape: 100, tampo: 'travessas',
    vao: () => folha({ prat: 1, frente: '2portas' }) },
  diagonal: { nome: 'Canto em diagonal', dica: 'canto com porta a 45°', forma: 'diagonal', L: 900, L2: 900, A: 720, P: 550, chao: 0, rodape: 100, tampo: 'inteiro', prat: 1, vao: () => folha({}) },
  roupeiro: { nome: 'Guarda-roupa de giro', dica: 'portas de abrir, com maleiro', L: 1200, A: 2400, P: 600, chao: 0, rodape: 100, tampo: 'inteiro',
    vao: () => div('h', [folha({ frente: '2portas' }),
      div('v', [folha({ frente: 'porta', interno: 'cabideiro' }), folha({ prat: 4, frente: 'porta', ladoDob: 'D' })])], [400]) },
  // móveis de correr: as folhas cobrem a frente toda, correndo entre as laterais, dentro da profundidade do móvel
  roupeiroCorrer: { grupo: 'correr', nome: 'Guarda-roupa de correr', dica: 'folhas de correr na frente toda, com maleiro', L: 1800, A: 2400, P: 600, chao: 0, rodape: 100, tampo: 'inteiro',
    correr: true, folhas: 0, vao: () => div('h', [folha({}), div('v', [folha({ interno: 'cabideiro' }), folha({ prat: 4 })])], [400]) },
  armarioCorrer: { grupo: 'correr', nome: 'Armário de correr', dica: 'baixo ou alto, folhas de correr na frente toda', L: 1600, A: 750, P: 450, chao: 0, rodape: 100, tampo: 'inteiro',
    correr: true, folhas: 0, vao: () => folha({ prat: 1 }) },
  comoda: { nome: 'Cômoda / gaveteiro', dica: 'baixo, tampo inteiro aparente', L: 900, A: 900, P: 450, chao: 0, rodape: 100, tampo: 'inteiro', vao: () => folha({ frente: 'gavetas', gav: 4 }) },
  pia: { nome: 'Gabinete de pia', dica: 'cozinha: sem fundo (hidráulica), travessas e pedra em cima', L: 1200, A: 720, P: 550, chao: 0, rodape: 100, tampo: 'travessas', pia: 'sem', vao: () => folha({ frente: '2portas' }) },
  gabBanheiro: { nome: 'Gabinete de banheiro', dica: 'suspenso, sem fundo, travessas embaixo da bancada', L: 800, A: 500, P: 450, chao: 350, rodape: 0, tampo: 'travessas', pia: 'sem', vao: () => folha({ frente: '2portas' }) },
  rack: { nome: 'Rack de TV', dica: 'baixo e comprido, nicho aberto no meio', L: 1800, A: 500, P: 450, chao: 0, rodape: 100, tampo: 'inteiro',
    vao: () => div('v', [folha({ frente: 'porta', ladoDob: 'E', prat: 1 }), folha({ prat: 1 }), folha({ frente: 'porta', ladoDob: 'D', prat: 1 })], [600, 0, 600]) },
  volante: { nome: 'Gaveteiro volante', dica: 'com rodízios, vai embaixo da mesa', L: 400, A: 600, P: 500, chao: 0, rodape: 0, rodizio: 50, tampo: 'inteiro', vao: () => folha({ frente: 'gavetas', gav: 3 }) },
  nicho: { nome: 'Nicho / estante', dica: 'caixa aberta, sem frente (LED: no vão)', L: 600, A: 300, P: 300, chao: 1500, rodape: 0, tampo: 'inteiro', vao: () => folha({}) },
  // partes avulsas e outros móveis (não são caixa com vão)
  painel: { grupo: 'avulso', nome: 'Painel', dica: 'liso ou ripado (TV, cabeceira, parede)', forma: 'painel', L: 1800, A: 1200, P: 15, chao: 500, rodape: 0, tampo: 'inteiro', ripado: 'v', vao: () => folha({}) },
  prateleira: { grupo: 'avulso', nome: 'Prateleira avulsa', dica: 'na parede, com suporte oculto ou mão francesa', forma: 'prateleira', L: 800, A: 15, P: 250, chao: 1500, rodape: 0, tampo: 'inteiro', suporte: 'oculto', engrossa: 30, vao: () => folha({}) },
  escrivaninha: { grupo: 'avulso', nome: 'Escrivaninha / home office', dica: 'tampo com gaveteiro de um lado', forma: 'mesa', L: 1200, A: 750, P: 600, chao: 0, rodape: 0, tampo: 'inteiro', pes: 'painel', gaveteiro: 'D', gavL: 400, gavN: 3, vao: () => folha({}) },
  penteadeira: { grupo: 'avulso', nome: 'Penteadeira', dica: 'tampo com gaveteiro dos dois lados', forma: 'mesa', L: 1200, A: 780, P: 450, chao: 0, rodape: 0, tampo: 'inteiro', pes: 'painel', gaveteiro: 'ambos', gavL: 350, gavN: 2, vao: () => folha({}) },
  mesa: { grupo: 'avulso', nome: 'Mesa', dica: 'tampo com pés em painel ou de metal', forma: 'mesa', L: 1200, A: 750, P: 600, chao: 0, rodape: 0, tampo: 'inteiro', pes: 'painel', vao: () => folha({}) },
  cama: { grupo: 'avulso', nome: 'Cama', dica: 'pela medida do colchão, com cabeceira', forma: 'cama', L: 1640, A: 350, P: 2050, chao: 0, rodape: 0, tampo: 'inteiro', colchao: 'queen', cab: 1000, vao: () => folha({}) },
  bicama: { grupo: 'avulso', nome: 'Bicama', dica: 'cama de solteiro com outra embaixo (sai de lado, com rodízios)', forma: 'cama', tipoCama: 'bicama', L: 960, A: 450, P: 1960, chao: 0, rodape: 0, tampo: 'inteiro', colchao: 'solteiro', cab: 900, vao: () => folha({}) },
  beliche: { grupo: 'avulso', nome: 'Beliche', dica: 'duas camas de solteiro, escada e grade em cima', forma: 'cama', tipoCama: 'beliche', L: 960, A: 300, P: 1960, chao: 0, rodape: 0, tampo: 'inteiro', colchao: 'solteiro', alt2: 1300, vao: () => folha({}) },
};
// colchão (NBR 13579): largura × comprimento
export const COLCHOES = { solteiro: [880, 1880], solteirao: [960, 2030], casal: [1380, 1880], queen: [1580, 1980], king: [1930, 2030] };
export const RIPA_MIN = 30;
export const SIMPLES = ['painel', 'prateleira', 'mesa', 'cama', 'diagonal'];
const FOLGA_CAMA = 20;
// medidas que saem de outras: cama (pelo colchão), painel (fundura = painel + ripa), prateleira (altura = espessura vista)
export function normalizar(m) {
  if (m.forma === 'cama') {
    const c = COLCHOES[m.colchao];
    if (c) { m.cL = c[0]; m.cC = c[1]; }
    if (m.cL > 0 && m.cC > 0) { m.L = m.cL + 2 * (FOLGA_CAMA + m.esp); m.P = m.cC + 2 * (FOLGA_CAMA + m.esp); }
  } else if (m.forma === 'painel') m.P = m.esp + (m.ripado === 'v' || m.ripado === 'h' ? (m.ripaEsp > 0 ? m.ripaEsp : m.esp) : 0);
  else if (m.forma === 'prateleira') m.A = m.engrossa > m.esp ? m.engrossa : m.esp;
  return m;
}
export function novoModulo(chave, esp = 15) {
  const t = MODELOS[chave];
  const { nome, dica, grupo, vao, ...resto } = t;
  const m = { modelo: chave, nome, ...resto, esp, over: {}, vao: vao() };
  if (t.forma === 'L' || t.forma === 'diagonal') m.ladoL = 'D';
  autoDividir(m);
  return normalizar(m);
}
// módulos salvos na versão 1 (prateleiras/portas/gavetas soltos no módulo) viram um vão só
export function migrarV1(m) {
  if (m.vao) return m;
  const nomes = { balcao: 'Balcão', aereo: 'Aéreo', torre: 'Torre', nicho: 'Nicho', gaveteiro: 'Gaveteiro' };
  const g = Math.floor(m.gavetas || 0);
  const frente = g > 0 ? 'gavetas' : Number(m.portas) === 2 ? '2portas' : Number(m.portas) === 1 ? 'porta' : 'nenhuma';
  const over = {};
  if (m.montagem === 'base') Object.assign(over, { base: 'baixo', topo: 'cima' });
  if (m.fundo && m.fundo !== PADRAO.fundo) over.fundo = m.fundo;
  return { modelo: m.tipo, nome: nomes[m.tipo] || 'Módulo', L: m.L, A: m.A, P: m.P, chao: m.chao || 0, esp: m.esp, rodape: m.rodape || 0,
    tampo: m.tampo || 'inteiro', over, vao: novoVao({ prat: g ? 0 : Math.floor(m.prateleiras || 0), frente, gav: g || 3, gAlturas: m.gAlturas || [] }) };
}

// canto cego: { cego, reg } ou null. Largura cega padrão = profundidade do vizinho (igual a deste) + regulador
export const REG_PADRAO = 50;
export function canto(m) {
  if (m.forma === 'L' || (m.canto !== 'E' && m.canto !== 'D')) return null;
  const reg = m.reg >= 0 && m.reg !== '' && m.reg !== undefined ? m.reg : REG_PADRAO;
  return { reg, cego: m.cego > 0 ? m.cego : m.P + reg };
}
// porta única: dobradiça do lado escolhido; com canto cego, do lado de fora (longe do canto)
export const ladoDobDe = (v, m) => v.ladoDob === 'D' || v.ladoDob === 'E' ? v.ladoDob : m.canto === 'E' ? 'D' : 'E';

// ---------- Montagem das peças ----------
// Devolve { pecas, regioes, avisos }. regioes = área de cada vão (para clicar e destacar no 3D).
// tamponamento: painel de acabamento por fora (lados e/ou em cima). A largura/altura digitada é a TOTAL (com o
// tamponamento), para caber no espaço medido; a caixa fica mais estreita/baixa por dentro dele.
// sapata: pé nivelador embaixo das laterais; roda-teto: faixa na frente, em cima da caixa, até o teto (alinhada com a
// face das frentes), e se quiser nos lados (rtLados: frente | 3 | E | D). A altura digitada é a final: a caixa diminui o que eles ocupam (como o tamponamento na largura)
// cada peça com a cor da chapa e a fita (cor e espessura) do grupo dela; o vão pode trocar a cor das frentes dele
export const GRUPO_COR = { caixa: 'caixa', rodape: 'caixa', fundo: 'fundo', gaveta: 'gaveta', porta: 'frente', tamp: 'frente' };
export function corDe(q, grupo) {
  const c = (k) => String(q[k] ?? '').trim();
  return grupo === 'frente' ? c('corFrente') || c('corCaixa') : grupo === 'fundo' ? c('corFundo') || c('corCaixa') : grupo === 'gaveta' ? c('corGaveta') || c('corCaixa') : grupo === 'prat' ? c('corPrat') || c('corCaixa') : c('corCaixa');
}
// grupo da peça para a cor (as prateleiras têm a cor delas)
export const grupoDe = (p) => (GRUPO_COR[p.cls] === 'caixa' && /^Prateleira/.test(p.nome) ? 'prat' : GRUPO_COR[p.cls]);
const CHAVE_COR = { caixa: 'Caixa', frente: 'Frente', fundo: 'Fundo', gaveta: 'Gaveta', prat: 'Prat' };
// cor da fita do grupo: a escolhida para ele; se a chapa vem da caixa, a fita da caixa; senão a cor da chapa
export function fitaDe(q, grupo) {
  const k = CHAVE_COR[grupo], c = (x) => String(q[x] ?? '').trim();
  return c('fc' + k) || (!c('cor' + k) && c('fcCaixa')) || corDe(q, grupo);
}
const finaDe = (p) => {   // eixo da espessura
  const d = { x: p.x1 - p.x0, y: p.y1 - p.y0, z: p.z1 - p.z0 }, e = Object.keys(d);
  return e.find(k => Math.abs(d[k] - p.esp) < 0.01) || e.sort((a, b) => d[a] - d[b])[0];
};
// os 2 eixos da face da peça (sem o da espessura)
export const eixosFace = (p) => { const t = finaDe(p); return ['x', 'y', 'z'].filter(k => k !== t); };
// sentido do veio da peça (eixo ao longo dele): laterais, divisórias, fundo e portas em pé; bases, tampos e prateleiras na
// largura; frentes pelo "sentido do veio" do móvel; o resto no comprimento
function eixoVeio(p, q) {
  const [a, b] = eixosFace(p), t = finaDe(p), n = (k) => p[k + '1'] - p[k + '0'], maior = n(a) >= n(b) ? a : b;
  if (t === 'y') return p.cls === 'gaveta' || /braço do lado/.test(p.nome) || p.cls === 'tamp' && !/^Tamponamento/.test(p.nome) ? maior : n('z') > CHAPA_UTIL[1] ? 'z' : 'x';   // fundo demais para atravessar a chapa: veio na profundidade
  if ((p.cls === 'porta' && p.nome !== 'Ripa') || (p.cls === 'gaveta' && /frente$/.test(p.nome) && !/contra/.test(p.nome))) return q.veioFrente === 'h' ? (a === 'y' ? b : a) : 'y';
  if (p.cls === 'fundo') { const h = a === 'y' ? b : a; return n(h) > CHAPA_UTIL[1] && n('y') <= CHAPA_UTIL[1] ? h : 'y'; }
  return /^(Lateral|Divisória|Pé lateral|Tamponamento lateral)( |$)/.test(p.nome) && !/cama|de cima/.test(p.nome) ? 'y' : maior;
}
// bordas com fita: lista de faces (x0, x1, y0, y1, z0, z1). "1 comprimento" = a borda da frente (ou a que aparece)
function bordasFita(p, m) {
  const f = String(p.fita || ''), [a, b] = eixosFace(p), t = finaDe(p), n = (k) => p[k + '1'] - p[k + '0'];
  if (!f || p.poli) return [];
  if (f === '4 lados') return [a + '0', a + '1', b + '0', b + '1'];
  if (f === '2 comprimentos') { const k = n(a) >= n(b) ? b : a; return [k + '0', k + '1']; }
  const praDentro = m.ladoL === 'E' ? 'x1' : 'x0';   // braço do canto em L: a frente dele olha para o meio
  const praFora = (p.x0 + p.x1) / 2 > m.L / 2 ? 'x1' : 'x0';
  if (t === 'y') return [/braço do lado|complemento do canto/.test(p.nome) ? praDentro : /^Engrossamento/.test(p.nome) && n('x') < n('z') ? praFora : 'z1'];
  if (/^(Rodapé|Roda-teto|Engrossamento|Travessa)/.test(p.nome)) return ['y0'];
  if (p.cls === 'gaveta' || /cama|Cama|Saia|Peseira|de cima/.test(p.nome)) return ['y1'];
  return [t === 'x' ? 'z1' : praDentro];
}
// texto da fita, contando em cima das medidas da lista (comprimento × largura)
export function textoFita(p) {
  if (!p.fita || !p.fitas?.length) return p.fita || '';
  const { c } = eixosCorte(p), nC = p.fitas.filter(k => k[0] !== c).length, nL = p.fitas.length - nC;
  if (nC === 2 && nL === 2) return '4 lados';
  return [nC && `${nC} comprimento${nC > 1 ? 's' : ''}`, nL && `${nL} largura${nL > 1 ? 's' : ''}`].filter(Boolean).join(' + ');
}
// eixos do comprimento e da largura de corte: com veio, o comprimento é SEMPRE no sentido dele (2750 da chapa)
function eixosCorte(p) {
  const [a, b] = eixosFace(p), n = (k) => p[k + '1'] - p[k + '0'];
  const c = p.veio || (n(a) >= n(b) ? a : b);
  return { c, l: c === a ? b : a };
}
// vidro: prateleira de vidro (espessura) e moldura da porta de perfil de alumínio (só para o 3D)
export const VIDRO_PRAT = 8, VIDRO_PORTA = 4, PERFIL_LARG = 20;
// gabinete de pia: fundo com recorte para a hidráulica (ou sem fundo) e recorte da cuba no tampo de MDF
export const PIA_RECORTE_ALT = 300;
function pia(m, r) {
  const avisar = (t) => { if (!r.avisos.includes(t)) r.avisos.push(t); if (m.vao?.id && !r.erros.includes(m.vao.id)) r.erros.push(m.vao.id); };
  if (m.pia === 'sem') r.pecas = r.pecas.filter(p => !(p.cls === 'fundo' && /^Fundo/.test(p.nome)));
  if (m.pia === 'recorte') for (const f of r.pecas.filter(p => p.cls === 'fundo' && /^Fundo/.test(p.nome))) {
    const w = f.x1 - f.x0, h = f.y1 - f.y0, rl = Math.min(m.piaL > 0 ? m.piaL : w - 100, w - 40), ra = Math.min(m.piaA > 0 ? m.piaA : PIA_RECORTE_ALT, h - 20);
    const x0 = f.x0 + (w - rl) / 2;
    f.vazado = { x0, x1: x0 + rl, y0: f.y0, y1: f.y0 + ra };
    f.nome = 'Fundo com recorte';
    f.obs = `recorte ${fmt(rl)} × ${fmt(ra)} embaixo, centralizado (passagem da hidráulica)`;
  }
  if (m.cubaL > 0 && m.cubaP > 0) {
    const t = r.pecas.find(p => p.nome === 'Tampo' && p.cls === 'caixa');
    if (!t) { avisar('Recorte da cuba: só com tampo inteiro de MDF (com travessas a cuba fica na pedra).'); return; }
    const dF = m.cubaF >= 0 && m.cubaF !== '' && m.cubaF != null ? m.cubaF : 100, w = t.x1 - t.x0;
    const x0 = t.x0 + (m.cubaX > 0 ? m.cubaX : (w - m.cubaL) / 2), z1 = t.z1 - dF, z0 = z1 - m.cubaP;
    if (x0 < t.x0 + 50 || x0 + m.cubaL > t.x1 - 50 || z0 < t.z0 + 50 || dF < 50) avisar(`Recorte da cuba ${fmt(m.cubaL)} × ${fmt(m.cubaP)} não cabe no tampo (deixe pelo menos 50 de cada lado).`);
    t.vazado = { x0, x1: x0 + m.cubaL, z0, z1 };
    t.nome = 'Tampo com recorte';
    t.obs = `recorte da cuba ${fmt(m.cubaL)} × ${fmt(m.cubaP)}, a ${fmt(dF)} da frente, ${m.cubaX > 0 ? `a ${fmt(m.cubaX)} da esquerda` : 'centralizado'} (pelo gabarito da cuba)`;
    // a cuba só para ver no 3D
    r.pecas.push({ nome: 'Cuba', cls: 'metal', x0: x0 + 5, x1: x0 + m.cubaL - 5, y0: t.y0 - 170, y1: t.y0, z0: z0 + 5, z1: z1 - 5, esp: 1, vao: m.vao?.id, so3d: true });
  }
}
// LED no vão (como no Cortecloud: só a usinagem, ou usinagem + perfil): canal embaixo da peça de cima do vão, na frente
export const LED_RECUO = 30;
function led(m, r) {
  const folhas = [];
  (function f(v) { if (!v) return; if (v.div && v.filhos?.length) v.filhos.forEach(f); else folhas.push(v); })(m.vao);
  for (const v of folhas.filter(v => v.led === 'usinagem' || v.led === 'perfil')) {
    const g = r.regioes.find(x => x.id === v.id);
    if (!g) continue;
    const cima = r.pecas.find(p => p.cls === 'caixa' && !p.so3d && Math.abs(p.y0 - g.y1) < 1 && p.x0 <= g.x0 + 1 && p.x1 >= g.x1 - 1);
    if (!cima) { if (!r.avisos.includes('LED: o vão não tem peça em cima para o canal.')) r.avisos.push('LED: o vão não tem peça em cima para o canal.'); continue; }
    const w = g.x1 - g.x0, z = cima.z1 - LED_RECUO;
    cima.obs = [cima.obs, `canal para perfil LED embaixo, ${fmt(w)} de comprimento, a ${fmt(LED_RECUO)} da frente (largura e fundura pelo manual do perfil)`].filter(Boolean).join('; ');
    const fita = { nome: 'LED', cls: 'led', x0: g.x0 + 5, x1: g.x1 - 5, y0: g.y1 - 4, y1: g.y1, z0: z - 6, z1: z + 6, esp: 1, vao: v.id, so3d: true };
    if (v.led === 'perfil') fita.ferr = `perfil LED de embutir ${fmt(w)} mm com fita LED e difusor (fonte à parte)`;
    r.pecas.push(fita);
  }
}
// A profundidade digitada é a TOTAL do móvel, com a frente: quando a frente fica por fora (sobreposta), a caixa diminui
// o que ela avança. Devolve a profundidade da caixa (sem frente por fora = a própria medida digitada).
export function profCaixa(m, padrao = {}) {
  if (!(m.P > 0) || (SIMPLES.includes(m.forma) && m.forma !== 'diagonal')) return m.P;
  const ef = m.espFrente > 0 ? m.espFrente : m.esp;
  if (m.forma === 'diagonal') return m.P - ef;
  if (m.forma === 'L') return m.vao?.frente === '2portas' || m.rodaTeto > 0 ? m.P - ef : m.P;
  try {
    const fora = Math.max(0, ...montarPes(m, padrao).pecas.filter(p => p.cls === 'porta' || !p.so3d).map(p => p.z1 - m.P));
    return m.P - Math.round(fora * 100) / 100;
  } catch { return m.P; }
}
export function montar(m0, padrao = {}) {
  const Pc = profCaixa(m0, padrao), m = Pc === m0.P ? m0 : { ...m0, P: Pc, ...(canto(m0) ? { cego: canto(m0).cego } : {}) };
  const r = montarPes(m, padrao), q = cfg(m, padrao), corVao = {};
  if (!m.forma || m.forma === 'L') { pia(m, r); led(m, r); }
  const corDoVao = (id) => {
    if (!(id in corVao)) { const a = id && m.vao ? acharVao(m.vao, id) : null; corVao[id] = String(a?.no?.corFrente ?? '').trim(); }
    return corVao[id];
  };
  // endereço de cada peça (vão + nome + ordem), para trocar a cor de uma peça só; não muda ao duplicar o móvel
  const caminho = {}, vez = {};
  (function anda(v, t) { if (!v) return; caminho[v.id] = t; (v.filhos || []).forEach((f, i) => anda(f, `${t}.${i}`)); })(m.vao, '0');
  for (const p of r.pecas) {
    const g = grupoDe(p);
    if (!g) continue;
    if (!p.so3d) { const b = `${caminho[p.vao] || '0'}|${p.nome.replace(/ com .*/, '')}`; vez[b] = (vez[b] || 0) + 1; p.chave = `${b}|${vez[b]}`; }
    const sua = m.pecasCor?.[p.chave] || {};
    p.cor = sua.cor || (g === 'frente' && corDoVao(p.vao)) || corDe(q, g) || '—';
    p.fitaCor = sua.fita || sua.cor || (g === 'frente' && corDoVao(p.vao)) || fitaDe(q, g) || '—';
    p.fitas = bordasFita(p, m);
    if (acharCor(p.cor)?.veio) p.veio = eixosFace(p).includes(sua.veio) ? sua.veio : eixoVeio(p, q);
    if (p.fita) p.fitaEsp = g === 'frente' ? q.fitaFrente : q.fitaCaixa;
  }
  // peça que não sai de uma chapa (as 2 maiores medidas passam da área útil)
  if (!r.avisos.some(t => t.includes('não cabe numa chapa'))) for (const p of r.pecas) {
    if (p.so3d || !GRUPO_COR[p.cls]) continue;
    const d = [p.x1 - p.x0, p.y1 - p.y0, p.z1 - p.z0].sort((a, b) => b - a);
    if (p.veio && !p.poli) {
      const { c, l } = medidas(p);
      if (cabeNaChapa(d[0], d[1]) && (c > CHAPA_UTIL[0] || l > CHAPA_UTIL[1])) {
        const t = `${p.nome}: ${fmt(c)} no sentido do veio × ${fmt(l)} não cabe na chapa (${CHAPA_UTIL[0]} no veio × ${CHAPA_UTIL[1]}). Vire o veio da peça ou divida.`;
        if (!r.avisos.includes(t)) r.avisos.push(t);
        continue;
      }
    }
    if (cabeNaChapa(d[0], d[1])) continue;
    const t = `${p.nome} de ${fmt(d[0])} × ${fmt(d[1])} não cabe numa chapa ${NOME_CHAPA}: diminua a medida ou divida o móvel em módulos.`;
    if (!r.avisos.includes(t)) r.avisos.push(t);
  }
  return r;
}
// metros de fita da peça (comprimento c e largura l, em mm)
export function metrosFita(p, c, l) {
  const t = String(p.fita || '');
  if (p.fitas?.length) return p.fitas.reduce((s, f) => s + (eixosCorte(p).c === f[0] ? l : c), 0) / 1000;
  return (t === '4 lados' ? 2 * (c + l) : t === '2 comprimentos' ? 2 * c : t === '1 comprimento' ? c : 0) / 1000;
}
function montarPes(m, padrao = {}) {
  // rodízio (gaveteiro volante) vai no lugar da sapata: embaixo das laterais, dentro da altura digitada
  const rod = m.rodizio > 0, sp = rod ? m.rodizio : m.sapata > 0 ? m.sapata : 0, rt = m.rodaTeto > 0 ? m.rodaTeto : 0;
  if (!sp && !rt) return montarSemPes(m, padrao);
  // a altura digitada é a final: sapata embaixo e roda-teto em cima saem da caixa
  const r = montarSemPes({ ...m, A: m.A - sp - rt }, padrao);
  if (sp) {
    for (const o of [...r.pecas, ...r.regioes, ...r.ferr]) { o.y0 += sp; o.y1 += sp; }
    for (const f of r.furos) if (f.eixo === 'y') f.em += sp; else f.a += sp;
    // 2 sapatas embaixo de cada lateral (frente e trás)
    const lats = r.pecas.filter(p => p.cls === 'caixa' && /^Lateral$|^Lateral com/.test(p.nome));
    for (const l of lats) for (const t of [0, 1]) {
      // ao longo do lado comprido da lateral (no canto em L a lateral da ponta fica de lado)
      const emZ = l.z1 - l.z0 > l.x1 - l.x0, a = emZ ? [l.z0, l.z1] : [l.x0, l.x1], c = a[0] + 40 + t * (a[1] - a[0] - 100);
      const mx = (l.x0 + l.x1) / 2, mz = (l.z0 + l.z1) / 2;
      const p = { nome: rod ? 'Rodízio' : 'Sapata', cls: 'metal', x0: emZ ? mx - 10 : c, x1: emZ ? mx + 10 : c + 20, y0: 0, y1: sp, z0: emZ ? c : mz - 10, z1: emZ ? c + 20 : mz + 10, esp: 1, vao: m.vao?.id, so3d: true };
      p.ferr = rod ? `rodízios de ${fmt(sp)} mm de altura (2 com trava, na frente)` : `sapatas niveladoras de ${fmt(sp)} mm`;
      r.pecas.push(p);
    }
  }
  if (rt) {
    const fr = r.pecas.filter(p => p.cls === 'porta' || p.cls === 'tamp'), zF = fr.length ? Math.max(...fr.map(p => p.z1)) : m.P;
    const ef = m.espFrente > 0 ? m.espFrente : m.esp;
    const rod = (x0, x1, z0, z1) => r.pecas.push({ nome: 'Roda-teto', cls: 'tamp', x0, x1, y0: m.A - rt, y1: m.A, z0, z1, fita: '1 comprimento', esp: ef, vao: m.vao?.id,
      obs: 'preso em cima do módulo com tacos; ajusta no teto na instalação' });
    if (m.forma === 'L') {
      // segue as 2 faces de dentro do L, alinhado com as portas
      const { L, P, L2 } = m;
      if (m.ladoL === 'E') { rod(P + ef, L, P, P + ef); rod(P, P + ef, P, L2); }
      else { rod(0, L - P - ef, P, P + ef); rod(L - P - ef, L - P, P, L2); }
    } else {
      // frente sempre; lados (no alinhamento de fora da lateral, da parede até a frente): 3 lados, L à esquerda ou à direita
      rod(0, m.L, zF - ef, zF);
      const lados = m.rtLados === '3' ? ['E', 'D'] : m.rtLados === 'E' ? ['E'] : m.rtLados === 'D' ? ['D'] : [];
      for (const l of lados) l === 'E' ? rod(0, ef, 0, zF - ef) : rod(m.L - ef, m.L, 0, zF - ef);
    }
  }
  return r;
}
function montarSemPes(m, padrao = {}) {
  if (m.forma === 'L') return montarL(m, padrao);
  if (SIMPLES.includes(m.forma)) return montarSimples(m, padrao);
  const t = m.esp > 0 ? (m.espTamp > 0 ? m.espTamp : m.esp) : 0;
  const te = m.tampE === 'sim' ? t : 0, td = m.tampD === 'sim' ? t : 0, tt = m.tampT === 'sim' ? t : 0;
  if (!te && !td && !tt) return montarCaixa(m, padrao);
  const r = montarCaixa({ ...m, L: m.L - te - td, A: m.A - tt }, padrao);
  for (const p of r.pecas) { p.x0 += te; p.x1 += te; }
  for (const g of r.regioes) { g.x0 += te; g.x1 += te; }
  const ef = m.espFrente > 0 ? m.espFrente : m.esp;
  const fr = r.pecas.filter(p => p.cls === 'porta'), zF = fr.length ? Math.max(...fr.map(p => p.z1)) : m.P;   // até a face das frentes
  const add = (nome, x0, x1, y0, y1, z1) => r.pecas.push({ nome, cls: 'tamp', x0, x1, y0, y1, z0: 0, z1, fita: '4 lados', esp: t, vao: m.vao?.id });
  if (te) add('Tamponamento lateral', 0, te, 0, m.A - tt, zF);
  if (td) add('Tamponamento lateral', m.L - td, m.L, 0, m.A - tt, zF);
  if (tt) add('Tamponamento de cima', 0, m.L, m.A - tt, m.A, zF);
  return r;
}

// ---------- Canto em diagonal ----------
// caixa de canto com a frente a 45°: lateral em cada parede (profundidade P), base/tampo/prateleiras chanfrados
// (poli = contorno visto de cima) e a porta na linha que liga a frente das 2 laterais (diag = a linha da porta).
// Monta com o canto na esquerda (x = 0) e espelha para a direita.
function montarDiagonal(m, q, ctx) {
  const { pecas, avisos, erros, add, avisar, regiao } = ctx, { L, L2, A, P } = m, e = m.esp, R = m.rodape > 0 ? m.rodape : 0;
  const ef = m.espFrente > 0 ? m.espFrente : e, fe = q.espFundo, id = m.vao?.id;
  regiao.z1 = L2;
  if (L < P + 150 || L2 < P + 150) { avisar('Canto em diagonal: cada lado precisa ter pelo menos 150 a mais que a profundidade.'); return { pecas, regioes: [regiao], avisos, erros, ferr: [], furos: [] }; }
  const cx = L - P - e, cz = L2 - P - e;   // tamanho do chanfro (o que sai do retângulo no canto da frente)
  const chapa = (nome, y0, y1, recuo = 0) => {
    const p = add(nome, 'caixa', fe, L - e, y0, y1, fe, L2 - e, '1 lado (chanfro)');
    p.poli = [[fe, fe], [L - e, fe], [L - e, P - recuo], [P - recuo, L2 - e], [fe, L2 - e]];
    p.obs = `chanfrada: tira ${fmt(cx + recuo)} × ${fmt(cz + recuo)} no canto da frente (45°)`;
    return p;
  };
  add('Lateral', 'caixa', L - e, L, 0, A, 0, P, '1 comprimento');
  add('Lateral', 'caixa', 0, P, 0, A, L2 - e, L2, '1 comprimento');
  chapa('Base', R, R + e);
  chapa('Tampo', A - e, A);
  add('Fundo', 'fundo', fe, L - e, R, A, 0, fe, '', fe);
  add('Fundo', 'fundo', 0, fe, R, A, 0, L2 - e, '', fe);
  const n = Math.max(0, Math.floor(m.prat || 0)), passo = (A - R - 2 * e - n * e) / (n + 1);
  for (let k = 0; k < n; k++) { const y0 = R + e + passo * (k + 1) + e * k; chapa('Prateleira', y0, y0 + e, 20); }
  // porta: da frente de uma lateral à da outra (por fora das laterais)
  // (montada com o canto na esquerda: a ponta em L é a da direita; espelhada, vira a da esquerda)
  const [fa, fb] = m.ladoL === 'E' ? [q.folgaLatD, q.folgaLatE] : [q.folgaLatE, q.folgaLatD];
  const a = [L - fa, P], b = [P, L2 - fb], larg = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const y0p = R + q.folgaBase, y1p = A - q.folgaTopo;
  const porta = add('Porta', 'porta', 0, larg, y0p, y1p, 0, ef, '4 lados', ef);
  porta.diag = { a, b };
  porta.obs = 'porta em diagonal (45°)';
  if (R > 0) {
    // rodapé recuado 50 na diagonal, entre as laterais
    const r = 50 / Math.SQRT2, ra = [L - e, P - r * 2], rb = [P - r * 2, L2 - e], rl = Math.hypot(rb[0] - ra[0], rb[1] - ra[1]);
    const rp = add('Rodapé · frente', 'rodape', 0, rl, 0, R, 0, e, '1 comprimento');
    rp.diag = { a: ra, b: rb };
  }
  if (larg > 600) avisar(`Canto em diagonal: a porta ficou com ${fmt(larg)} de largura; acima de 600 pesa na dobradiça (diminua os lados).`);
  // espelha para o canto da direita
  if (m.ladoL !== 'E') for (const p of pecas) {
    if (p.diag) { const f = ([x, z]) => [L - x, z]; p.diag = { a: f(p.diag.b), b: f(p.diag.a) }; continue; }
    [p.x0, p.x1] = [L - p.x1, L - p.x0];
    if (p.poli) p.poli = p.poli.map(([x, z]) => [L - x, z]).reverse();
  }
  return { pecas, regioes: [regiao], avisos, erros, ferr: [], furos: [] };
}

// ---------- Canto em L ----------
// Balcão, aéreo ou armário de canto em L: braço do fundo (largura L, na parede do fundo) + braço do lado (L2 na outra
// parede), os dois com a profundidade P. Frente: 2 portas no canto de dentro, uma em cada braço, com a dobradiça do
// lado de fora (na lateral) e a pega junto do canto. Base, tampo, travessas, rodapé e prateleiras em 2 peças por
// braço (retângulos: cabem na chapa e saem na seccionadora). Calculado com o braço à direita; espelha se for à esquerda.
function montarL(m, padrao = {}) {
  const q = cfg(m, padrao), { L, A, P } = m, L2 = m.L2, e = m.esp, R = m.rodape > 0 ? m.rodape : 0, fe = q.espFundo;
  const ef = m.espFrente > 0 ? m.espFrente : e, ei = espPratDe(m);
  const pecas = [], regioes = [], avisos = [], erros = [], ferr = [], furos = [];
  const raiz = m.vao || novoVao(), id = raiz.id;
  const add = (nome, cls, x0, x1, y0, y1, z0, z1, fita, esp = e) => { const p = { nome, cls, x0, x1, y0, y1, z0, z1, fita, esp, vao: id }; pecas.push(p); return p; };
  const avisar = (t) => { if (!avisos.includes(t)) avisos.push(t); if (!erros.includes(id)) erros.push(id); };
  const xc = L - P;                                     // face de dentro do braço do lado
  const baseDentro = q.base !== 'baixo', yl0 = baseDentro ? 0 : R + e;
  add('Lateral', 'caixa', 0, e, yl0, A, 0, P, '1 comprimento');
  add('Lateral', 'caixa', xc, L, yl0, A, L2 - e, L2, '1 comprimento');
  // fundo nas duas paredes (o do lado encosta no do fundo)
  let zf = 0;
  if (q.fundo !== 'sem') {
    const d = q.fundo === 'encaixado' ? q.fundoDist : 0, r = q.fundo === 'sobreposto' ? 0 : q.fundoProf - q.folgaFundo;
    add('Fundo', 'fundo', e - r, L - d - fe, R + e - r, A - e + r, d, d + fe, '', fe);
    add('Fundo', 'fundo', L - d - fe, L - d, R + e - r, A - e + r, d, L2 - e + r, '', fe);
    zf = d + fe;
  }
  // base e tampo: um retângulo em cada braço
  const bx0 = baseDentro ? e : 0, bz1 = baseDentro ? L2 - e : L2;
  add('Base', 'caixa', bx0, L, R, R + e, 0, P, '1 comprimento');
  add('Base · braço do lado', 'caixa', xc, L, R, R + e, P, bz1, '1 comprimento');
  const tw = largTrav(q.travessa, P);
  if (m.tampo === 'travessas') {
    add('Travessa', 'caixa', e, xc + tw, A - e, A, P - tw, P, '1 comprimento');
    add('Travessa · braço do lado', 'caixa', xc, xc + tw, A - e, A, P, L2 - e, '1 comprimento');
    add('Travessa', 'caixa', e, L, A - e, A, 0, tw, '');
    add('Travessa · braço do lado', 'caixa', L - tw, L, A - e, A, tw, L2 - e, '');
  } else {
    add('Tampo', 'caixa', e, L, A - e, A, 0, P, '1 comprimento');
    add('Tampo · braço do lado', 'caixa', xc, L, A - e, A, P, L2 - e, '1 comprimento');
  }
  if (R > 0) {
    // rodapé em quadro fechado seguindo o L, por dentro das laterais
    const rr = q.recuoRodape;
    add('Rodapé · frente', 'rodape', e, xc + rr + e, 0, R, P - rr - e, P - rr, '1 comprimento');
    add('Rodapé · frente', 'rodape', xc + rr, xc + rr + e, 0, R, P - rr, L2 - e, '1 comprimento');
    add('Rodapé · traseira', 'rodape', e, L - e, 0, R, 0, e, '');
    add('Rodapé · traseira', 'rodape', L - e, L, 0, R, 0, L2 - e, '');
    add('Rodapé · lateral', 'rodape', e, 2 * e, 0, R, e, P - rr - e, '');
    add('Rodapé · lateral', 'rodape', xc + rr + e, L - e, 0, R, L2 - 2 * e, L2 - e, '');
  }
  // prateleiras soltas em L (2 peças: braço do fundo inteiro + o complemento do braço do lado)
  const yi0 = R + e, yi1 = A - e, n = Math.max(0, Math.floor(raiz.prat || 0)), passo = (yi1 - yi0 - n * ei) / (n + 1);
  const rp = q.recuoPrat, fp = q.folgaPrat, xi1 = L - zf;
  const alturas = [];
  for (let k = 0; k <= n; k++) alturas.push([yi0 + k * (passo + ei), yi0 + k * (passo + ei) + passo]);
  for (let k = 0; k < n; k++) {
    const y0 = yi0 + passo * (k + 1) + ei * k;
    add('Prateleira', 'caixa', e + fp, xi1 - fp, y0, y0 + ei, zf, P - rp, '1 comprimento', ei);
    add('Prateleira · complemento do canto', 'caixa', xc + rp, xi1 - fp, y0, y0 + ei, P - rp, L2 - e - fp, '1 comprimento', ei);
  }
  // vão em 2 caixas (braço do fundo e braço do lado), as duas com o mesmo id
  regioes.push({ id, x0: e, x1: xi1, y0: yi0, y1: yi1, z0: zf, z1: P, folha: true, cam: [], alturas },
    { id, x0: xc, x1: xi1, y0: yi0, y1: yi1, z0: P, z1: L2 - e, folha: true, cam: [], alturas: [] });
  // bandeja giratória 3/4 no canto (gira em volta do canto de dentro; as portas abrem com ela)
  if (raiz.interno === 'giratoria') {
    const rg = Math.floor(Math.min(xc - e, P - zf, xi1 - xc, L2 - e - P) - 15);
    if (rg < 150) avisar('Canto em L pequeno demais para bandeja giratória.');
    else {
      const nb = raiz.qtd > 0 ? Math.floor(raiz.qtd) : 2, d = 2 * rg;
      for (let k = 0; k < nb; k++) {
        const y = yi0 + 40 + k * (yi1 - yi0 - 80) / Math.max(1, nb - 1) * (nb > 1 ? 1 : 0);
        // 3/4 de disco: a metade de trás + o quarto do braço do lado (o quarto da frente é onde as portas fecham)
        const b = add('Bandeja giratória', 'metal', xc - rg, xc + rg, y, y + 25, P - rg, P - 2, '', 1);
        const b2 = add('Bandeja giratória', 'metal', xc + 2, xc + rg, y, y + 25, P - 2, P + rg, '', 1);
        b.so3d = b2.so3d = true; b.ferr = k === 0 ? `bandeja giratória 3/4 Ø${Math.floor(d / 10) * 10} mm (${nb} níveis) com eixo` : null;
      }
      if (n) avisar('Canto em L: com bandeja giratória, tire as prateleiras (as bandejas ocupam o canto).');
    }
  }
  // frentes: 2 portas sobrepostas no canto de dentro
  // (portas sempre sobrepostas no L, mesmo com o padrão da fábrica em embutidas)
  if (raiz.frente === '2portas' && pegaDe(q, m, raiz, { tipo: '2portas' }).aber === 'travessa') avisar('Canto em L: puxador travessa (L em MDF) não dá no canto; escolha outro modelo de puxador.');
  if (raiz.frente === '2portas') {
    const f = q.folgaPorta, y0 = R + q.folgaBase, y1 = A - q.folgaTopo, h = y1 - y0;
    const { aber, borda } = pegaDe(q, m, raiz, { h, tipo: '2portas' });
    const nDob = h <= 900 ? 2 : h <= 1600 ? 3 : h <= 2100 ? 4 : 5;
    const [fa, fb] = m.ladoL === 'E' ? [q.folgaLatD, q.folgaLatE] : [q.folgaLatE, q.folgaLatD];   // braço à esquerda: espelha no fim
    const pa = add('Porta', 'porta', fa, xc - ef - f, y0, y1, P, P + ef, '4 lados', ef);
    const pb = add('Porta', 'porta', xc - ef, xc, y0, y1, P, L2 - fb, '4 lados', ef);
    for (const [p, lado] of [[pa, 'E'], [pb, 'D']]) {
      Object.assign(p, { dob: 'reta', nDob, lado, obs: 'dobradiça na lateral, abre para fora do canto' });
      marcarPega(p, aber, borda === 'lado' ? 'lado' : borda, q);
    }
    if (pa.x1 - pa.x0 < 150 || pb.z1 - pb.z0 < 150) avisar('Canto em L: as portas ficaram estreitas demais (menos de 150).');
  } else if (raiz.frente && raiz.frente !== 'nenhuma') avisar('Canto em L: a frente é de 2 portas no canto (ou sem frente).');
  for (const c of colisoes(pecas, ferr, furos, regioes, q)) avisar(c.texto);
  // braço à esquerda: espelha na largura
  if (m.ladoL === 'E') {
    for (const o of [...pecas, ...regioes]) { const x0 = L - o.x1; o.x1 = L - o.x0; o.x0 = x0; }
    for (const p of pecas) if (p.lado) p.lado = p.lado === 'E' ? 'D' : 'E';
  }
  return { pecas, regioes, avisos, erros, ferr, furos };
}

// ---------- Partes avulsas e outros móveis ----------
// chapa de MDF 2750 × 1850; com o refilo (limpeza das bordas) sobra 2735 × 1835 para as peças
export const CHAPA = [2750, 1850], CHAPA_UTIL = [2735, 1835];
const cabeNaChapa = (a, b) => (a <= CHAPA_UTIL[0] && b <= CHAPA_UTIL[1]) || (a <= CHAPA_UTIL[1] && b <= CHAPA_UTIL[0]);
const NOME_CHAPA = `${CHAPA.join(' × ')} (útil ${CHAPA_UTIL.join(' × ')})`;
// gaveteiro da mesa: caixa com gavetas embaixo do tampo, de um lado ou dos dois (a frente recua 20 do tampo)
function gaveteirosMesa(m, padrao = {}) {
  const lados = { E: ['E'], D: ['D'], ambos: ['E', 'D'] }[m.gaveteiro] || [];
  if (!lados.length) return [];
  const e = m.esp, h = m.engrossa > e ? m.engrossa : e, gl = m.gavL > 0 ? m.gavL : 400, n = Math.max(1, Math.floor(m.gavN || 3));
  return lados.map(lado => {
    m.gavVaos = m.gavVaos || {};
    const v = m.gavVaos[lado] = { ...(m.gavVaos[lado] || novoVao()), frente: 'gavetas', gav: n, div: null, filhos: [] };
    const sub = { ...m, forma: undefined, gaveteiro: undefined, L: gl, A: m.A - h, P: m.P - 20, rodape: 0, tampo: 'inteiro', sapata: 0, rodaTeto: 0, tampE: 'nao', tampD: 'nao', tampT: 'nao', canto: null, vao: v };
    return { lado, sub, r: montarCaixa(sub, padrao), dx: lado === 'E' ? 0 : m.L - gl };
  });
}
// bicama: cama auxiliar embaixo, com rodízios, sai pelo lado direito (lá a lateral vira saia alta)
const RODIZIO_CAMA = 50;
function camaDeBaixo(m, { add, met, avisar, pecas, e, ea, fg }) {
  const { L, A, P } = m, livre = A - e - 10;   // até embaixo do estrado de cima
  const lat = pecas.filter(p => p.nome === 'Lateral da cama')[1];
  const yS = Math.min(livre, RODIZIO_CAMA + 120 + e + 160) - 10;   // saia acima da cama de baixo
  if (pecas.some(p => p.nome === 'Travessa central')) avisar('Bicama: a travessa do meio da cama de cima fica no caminho da de baixo (use colchão até 1000 de largura).');
  if (livre < RODIZIO_CAMA + 120 + e + 120) { avisar(`Bicama: altura da cama pequena demais (mínimo ${fmt(RODIZIO_CAMA + 120 + e + 130 + e + 10)}).`); return; }
  Object.assign(lat, { nome: 'Saia lateral', y0: yS });
  const x0 = e + 10, x1 = L - 10, z0 = e + 10, z1 = P - e - 10, y0 = RODIZIO_CAMA, h = 120, yE = y0 + h;
  add('Cama de baixo · frente', 'tamp', x1 - e, x1, y0, yE + 40, z0, z1, '4 lados');
  add('Cama de baixo · lateral', 'caixa', x0, x1 - e, y0, yE, z0, z0 + e, '1 comprimento');
  add('Cama de baixo · lateral', 'caixa', x0, x1 - e, y0, yE, z1 - e, z1, '1 comprimento');
  add('Cama de baixo · fundo', 'caixa', x0, x0 + e, y0, yE, z0 + e, z1 - e, '1 comprimento');
  add('Cama de baixo · estrado', 'caixa', x0 + e, x1 - e, yE - e, yE, z0 + e, z1 - e, '');
  for (const x of [x0 + 40, x1 - 80]) for (const z of [z0 + 40, z1 - 80]) met('Rodízio', x, x + 40, 0, y0, z, z + 40, `rodízios de ${RODIZIO_CAMA} mm (cama de baixo)`);
  const ca = Math.min(160, yS - yE - 10);
  const c = add('Colchão de baixo', 'colchao', x0 + e + 5, x1 - e - 5, yE, yE + ca, z0 + e + 5, z1 - e - 5, '', 1); c.so3d = true;
}
// beliche: cabeceira e peseira sobem até a cama de cima; grade dos 2 lados (deixa a entrada da escada) e escada por fora
function camaDeCima(m, { add, met, avisar, pecas, e, ea, fg, ca }) {
  const { L, A, P } = m, y2 = m.alt2 > 0 ? m.alt2 : 1300, gr = 300, topo = y2 + gr;
  for (const p of pecas.filter(p => p.nome === 'Cabeceira' || p.nome === 'Peseira')) Object.assign(p, { y1: topo, cls: 'tamp', fita: '4 lados' });
  if (y2 - (A + ca) < 750) avisar(`Beliche: ficam ${fmt(y2 - e - (A + ca))} entre o colchão de baixo e a cama de cima (mínimo 750 para sentar).`);
  add('Lateral de cima', 'caixa', 0, e, y2 - 150, y2, e, P - e, '1 comprimento');
  add('Lateral de cima', 'caixa', L - e, L, y2 - 150, y2, e, P - e, '1 comprimento');
  add('Apoio do estrado de cima', 'caixa', e, 2 * e, y2 - e - ea, y2 - e, e, P - e, '');
  add('Apoio do estrado de cima', 'caixa', L - 2 * e, L - e, y2 - e - ea, y2 - e, e, P - e, '');
  add('Estrado de cima', 'caixa', e, L - e, y2 - e, y2, e, P - e, '');
  const c = add('Colchão de cima', 'colchao', e + fg, L - e - fg, y2, y2 + Math.min(ca, gr - 120), e + fg, P - e - fg, '', 1); c.so3d = true;
  // grade: do lado da parede inteira; do lado da escada deixa 500 de entrada no pé da cama
  const esc = 500;
  add('Grade de proteção', 'tamp', 0, e, y2, topo, e, P - e, '4 lados');
  add('Grade de proteção', 'tamp', L - e, L, y2, topo, e, P - e - esc, '4 lados');
  // escada por fora da lateral, no pé da cama: 2 montantes e degraus a cada 250
  const zA = P - e - esc + 50, zB = P - e - 50, xa = L, xb = L + 60;
  add('Escada · montante', 'tamp', xa, xb, 0, topo, zA, zA + e, '4 lados');
  add('Escada · montante', 'tamp', xa, xb, 0, topo, zB - e, zB, '4 lados');
  for (let y = 250; y < y2; y += 250) add('Escada · degrau', 'tamp', xa, xb, y - e, y, zA + e, zB - e, '2 comprimentos');
}
function montarSimples(m, padrao = {}) {
  const q = cfg(m, padrao), { L, A, P } = m, e = m.esp, id = m.vao?.id;
  const pecas = [], avisos = [], erros = [];
  const add = (nome, cls, x0, x1, y0, y1, z0, z1, fita, esp = e) => { const p = { nome, cls, x0, x1, y0, y1, z0, z1, fita, esp, vao: id }; pecas.push(p); return p; };
  const met = (nome, x0, x1, y0, y1, z0, z1, ferr) => { const p = add(nome, 'metal', x0, x1, y0, y1, z0, z1, '', 1); p.so3d = true; p.ferr = ferr; return p; };
  const avisar = (t) => { if (!avisos.includes(t)) avisos.push(t); if (id && !erros.includes(id)) erros.push(id); };
  const regiao = { id, x0: 0, x1: L, y0: 0, y1: A, z0: 0, z1: P, folha: true, cam: [], alturas: [] };
  if (m.forma === 'diagonal') return montarDiagonal(m, q, { pecas, avisos, erros, add, avisar, regiao });
  if (m.forma === 'painel') {
    if (!cabeNaChapa(L, A)) avisar(`Painel de ${fmt(L)} × ${fmt(A)} não cabe numa chapa ${NOME_CHAPA}: divida em partes.`);
    add('Painel', 'tamp', 0, L, 0, A, 0, e, '4 lados');
    if (m.ripado === 'v' || m.ripado === 'h') {
      // ripas por cima do painel (largura mínima 30) e espessura; dois jeitos de distribuir:
      //   vão fixo: o vão digitado entre as ripas, a sobra fica igual nas duas pontas
      //   rente nas pontas: a 1ª e a última ripa encostam nas bordas; o vão é calculado (o digitado é o máximo)
      const rl = Math.max(RIPA_MIN, m.ripaL > 0 ? m.ripaL : RIPA_MIN), rv0 = m.ripaVao >= 0 && m.ripaVao !== undefined && m.ripaVao !== '' ? Number(m.ripaVao) : 15, er = m.ripaEsp > 0 ? m.ripaEsp : e;
      if (m.ripaL > 0 && m.ripaL < RIPA_MIN) avisar(`Ripa de ${fmt(m.ripaL)}: a mínima é ${RIPA_MIN} (ficou ${RIPA_MIN}).`);
      const v = m.ripado === 'v', tot = v ? L : A, ponta = m.ripaModo === 'ponta';
      let n = Math.max(1, Math.floor((tot + rv0) / (rl + rv0))), rv = rv0;
      if (ponta) { if (n < 2) n = 2; rv = (tot - n * rl) / (n - 1); if (rv < 0) { n = Math.max(1, Math.floor(tot / rl)); rv = n > 1 ? (tot - n * rl) / (n - 1) : 0; } }
      const ini = ponta ? 0 : (tot - (n * rl + (n - 1) * rv)) / 2;
      const info = `vão de ${fmt(rv)} entre as ripas${ponta ? ', rentes nas pontas' : `, sobra ${fmt(ini)} em cada ponta`}`;
      for (let k = 0; k < n; k++) {
        const a = ini + k * (rl + rv);
        const r = v ? add('Ripa', 'porta', a, a + rl, 0, A, e, e + er, '2 comprimentos', er) : add('Ripa', 'porta', 0, L, a, a + rl, e, e + er, '2 comprimentos', er);
        r.obs = info;
      }
      regiao.ripas = n; regiao.ripaInfo = { n, larg: rl, vao: rv, sobra: ini, ponta };
    }
  } else if (m.forma === 'prateleira') {
    // prateleira na parede; engrossada: faixa na frente e nos lados embaixo dela (fica com a altura digitada)
    const H = m.engrossa > e ? m.engrossa : e;
    add('Prateleira', 'caixa', 0, L, H - e, H, 0, P, m.engrossa > e ? '' : '1 comprimento');
    if (m.engrossa > e) {
      add('Engrossamento · frente', 'caixa', 0, L, 0, H - e, P - e, P, '1 comprimento');
      add('Engrossamento · lado', 'caixa', 0, e, 0, H - e, 0, P - e, '1 comprimento');
      add('Engrossamento · lado', 'caixa', L - e, L, 0, H - e, 0, P - e, '1 comprimento');
    }
    const n = Math.max(2, Math.ceil(L / 600) + 1), passo = (L - 100) / (n - 1);
    for (let k = 0; k < n; k++) {
      const x = 50 + k * passo;
      if (m.suporte === 'maoFrancesa') met('Mão francesa', x - 10, x + 10, -Math.min(200, P * 0.8), 0, 0, Math.min(P - 20, 200), `mãos francesas ${Math.min(200, Math.floor((P - 20) / 50) * 50)} mm`);
      else if (m.suporte === 'cantoneira') met('Cantoneira', x - 15, x + 15, -40, 0, 0, 40, 'cantoneiras de prateleira');
      else met('Suporte oculto', x - 5, x + 5, H - e / 2 - 5, H - e / 2 + 5, -40, Math.min(P - 50, 200), `suportes ocultos para prateleira (pino ${Math.min(200, Math.floor((P - 50) / 10) * 10)} mm)`);
    }
    if (m.suporte === 'oculto' || !m.suporte) { if (H < 25) avisar('Suporte oculto pede prateleira de pelo menos 25 de altura: engrosse a prateleira ou troque o suporte.'); }
    if (L > 900 && m.suporte !== 'maoFrancesa') avisar(`Prateleira de ${fmt(L)}: acima de 900 pode envergar; engrosse ou use mão francesa.`);
  } else if (m.forma === 'mesa') {
    const h = m.engrossa > e ? m.engrossa : e;   // tampo com borda engrossada
    add('Tampo', 'caixa', 0, L, A - e, A, 0, P, '4 lados');
    if (h > e) {
      add('Engrossamento · frente', 'caixa', 0, L, A - h, A - e, P - e, P, '1 comprimento');
      add('Engrossamento · trás', 'caixa', 0, L, A - h, A - e, 0, e, '1 comprimento');
      add('Engrossamento · lado', 'caixa', 0, e, A - h, A - e, e, P - e, '1 comprimento');
      add('Engrossamento · lado', 'caixa', L - e, L, A - h, A - e, e, P - e, '1 comprimento');
    }
    const xi = h > e ? e : 0;
    // gaveteiro embaixo do tampo (escrivaninha, penteadeira): do lado dele, a lateral do gaveteiro é o pé
    const gs = gaveteirosMesa(m, padrao);
    for (const g of gs) for (const p of g.r.pecas) { p.x0 += g.dx; p.x1 += g.dx; pecas.push(p); }
    for (const g of gs) for (const t of g.r.avisos) avisar(`Gaveteiro: ${t}`);
    const temE = gs.some(g => g.lado === 'E'), temD = gs.some(g => g.lado === 'D'), gl = m.gavL > 0 ? m.gavL : 400;
    if (gs.length && m.pes === 'metal') avisar('Com gaveteiro, os pés são em painel.');
    if (gs.length) {
      const z0 = xi + 30, xs0 = temE ? gl : xi + e, xs1 = temD ? L - gl : L - xi - e;
      if (!temE) add('Pé lateral', 'caixa', xi, xi + e, 0, A - h, z0, P - xi - 30, '1 comprimento');
      if (!temD) add('Pé lateral', 'caixa', L - xi - e, L - xi, 0, A - h, z0, P - xi - 30, '1 comprimento');
      if (xs1 - xs0 < 450) avisar(`Sobram só ${fmt(xs1 - xs0)} entre os gaveteiros/pés para as pernas (mínimo 450).`);
      add('Saia', 'caixa', xs0, xs1, A - h - 100, A - h, z0, z0 + e, '');
    } else if (m.pes === 'metal') {
      for (const x of [xi + 30, L - xi - 80]) for (const z of [xi + 30, P - xi - 80]) met('Pé de mesa', x, x + 50, 0, A - h, z, z + 50, `pés de mesa ${fmt(A - h)} mm`);
    } else {
      // pés em painel (laterais de MDF) recuados 30 e saia atrás unindo os dois
      const z0 = xi + 30, z1 = P - xi - 30;
      add('Pé lateral', 'caixa', xi, xi + e, 0, A - h, z0, z1, '1 comprimento');
      add('Pé lateral', 'caixa', L - xi - e, L - xi, 0, A - h, z0, z1, '1 comprimento');
      add('Saia', 'caixa', xi + e, L - xi - e, A - h - 100, A - h, z0, z0 + e, '');
    }
    if (!cabeNaChapa(L, P)) avisar(`Tampo de ${fmt(L)} × ${fmt(P)} não cabe numa chapa ${NOME_CHAPA}: divida em partes.`);
  } else if (m.forma === 'cama') {
    // cama pela medida do colchão: cabeceira, peseira, 2 laterais, estrado em chapa apoiado em sarrafos, travessa no meio
    const fg = FOLGA_CAMA, cab = m.cab > A ? m.cab : A;
    add('Cabeceira', 'tamp', 0, L, 0, cab, 0, e, '4 lados');
    add('Peseira', 'caixa', 0, L, 0, A, P - e, P, '1 comprimento');
    add('Lateral da cama', 'caixa', 0, e, 0, A, e, P - e, '1 comprimento');
    add('Lateral da cama', 'caixa', L - e, L, 0, A, e, P - e, '1 comprimento');
    const ea = 50;   // sarrafo de apoio do estrado
    add('Apoio do estrado', 'caixa', e, 2 * e, A - e - ea, A - e, e, P - e, '');
    add('Apoio do estrado', 'caixa', L - 2 * e, L - e, A - e - ea, A - e, e, P - e, '');
    const W = L - 2 * e, C = P - 2 * e, dois = !cabeNaChapa(W, C);
    if (dois) { add('Estrado', 'caixa', e, e + W / 2, A - e, A, e, P - e, ''); add('Estrado', 'caixa', e + W / 2, L - e, A - e, A, e, P - e, ''); }
    else add('Estrado', 'caixa', e, L - e, A - e, A, e, P - e, '');
    if (W > 1000 || dois) add('Travessa central', 'caixa', L / 2 - e / 2, L / 2 + e / 2, 0, A - e, e, P - e, '');
    const ca = m.colAlt > 0 ? m.colAlt : m.tipoCama ? 180 : 250;
    const col = add('Colchão', 'colchao', e + fg, L - e - fg, A, A + ca, e + fg, P - e - fg, '', 1);
    col.so3d = true;
    regiao.colchao = `${fmt(m.cL)} × ${fmt(m.cC)}`;
    if (m.tipoCama === 'bicama') camaDeBaixo(m, { add, met, avisar, pecas, e, ea, fg });
    if (m.tipoCama === 'beliche') camaDeCima(m, { add, met, avisar, pecas, e, ea, fg, ca });
  }
  return { pecas, regioes: [regiao], avisos, erros, ferr: [], furos: [] };
}

function montarCaixa(m, padrao = {}) {
  // (peças com so3d: true só aparecem no 3D; quem lista peças deve filtrar)
  const q = cfg(m, padrao);
  const { L, A, P } = m, e = m.esp, R = m.rodape > 0 ? m.rodape : 0, fe = q.espFundo;
  const ef = m.espFrente > 0 ? m.espFrente : e, ei = espPratDe(m), ed = espDivDe(m);   // espessura das frentes, das prateleiras e das divisórias
  const emb = q.frentes === 'embutida', Pf = emb ? P - ef : P;                     // embutida: o que está dentro recua a espessura da frente
  const pecas = [], regioes = [], avisos = [], erros = [];
  const raiz = m.vao || novoVao();
  const add = (nome, cls, x0, x1, y0, y1, z0, z1, fita, vao, esp = e) => { const p = { nome, cls, x0, x1, y0, y1, z0, z1, fita, esp, vao }; pecas.push(p); return p; };
  const zb = q.fundo === 'sobreposto' ? fe : 0;   // fundo pregado atrás: a caixa começa depois dele
  const baseDentro = q.base !== 'baixo', topoDentro = q.topo !== 'cima';
  const dupla = q.lateral === 'duplada', el = dupla ? 2 * e : e;   // espessura da lateral

  // caixa
  // travessas: cada uma deitada (horizontal) ou em pé (vertical, sempre por dentro, entre as laterais); a de trás pode não ter
  const trav = m.tampo === 'travessas', tw = largTrav(q.travessa, P);
  const tF = trav ? (m.travF || 'deitada') : null, tT = trav ? (m.travT || 'deitada') : null;
  const temTopo = !trav || tF === 'deitada' || tT === 'deitada';          // tem peça deitada em cima
  const yl0 = baseDentro ? 0 : R + e, yl1 = topoDentro || !temTopo ? A : A - e;   // base por dentro: a lateral desce até o chão, com o rodapé por dentro
  // lateral que passa das frentes: avança a espessura da porta e as frentes daquele lado ficam por dentro dela
  const cor = !!m.correr;   // móvel de correr: as folhas correm entre as laterais, dentro da profundidade
  const passaE = m.latE === 'frente' && !cor, passaD = m.latD === 'frente' && !cor;
  const zLE = passaE && !emb ? P + ef : P, zLD = passaD && !emb ? P + ef : P;
  add('Lateral', 'caixa', 0, e, yl0, yl1, zb, zLE, '1 comprimento', raiz.id);
  add('Lateral', 'caixa', L - e, L, yl0, yl1, zb, zLD, '1 comprimento', raiz.id);
  if (dupla) {
    add('Lateral · duplagem', 'caixa', e, el, yl0, yl1, zb, zLE, '1 comprimento', raiz.id);
    add('Lateral · duplagem', 'caixa', L - el, L - e, yl0, yl1, zb, zLD, '1 comprimento', raiz.id);
  }
  add('Base', 'caixa', baseDentro ? el : 0, baseDentro ? L - el : L, R, R + e, zb, P, '1 comprimento', raiz.id);
  const xa = topoDentro ? el : 0, xb = topoDentro ? L - el : L;   // tampo e travessas deitadas
  const yTopo = temTopo ? A - e : A;     // até onde vão as divisórias
  const topoV = topoDentro ? A : yl1;    // em cima da travessa em pé
  if (trav) {
    if (tF === 'deitada') add('Travessa', 'caixa', xa, xb, A - e, A, P - tw, P, '1 comprimento', raiz.id);
    else add('Travessa em pé', 'caixa', el, L - el, topoV - tw, topoV, P - e, P, '1 comprimento', raiz.id);
  } else add('Tampo', 'caixa', xa, xb, A - e, A, zb, P, '1 comprimento', raiz.id);
  if (R > 0) {
    // rodapé: quadro fechado nos 4 lados, por dentro das laterais, com reforço(s) no meio
    const z1 = P - q.recuoRodape, q0 = el, q1 = L - el;
    // rodapé corrido: a frente passa na frente das laterais (de ponta a ponta); as laterais ganham recorte embaixo
    const fora = m.rodFrente === 'fora' && baseDentro;
    add('Rodapé · frente', 'rodape', fora ? 0 : q0, fora ? L : q1, 0, R, z1 - e, z1, '1 comprimento', raiz.id);
    if (fora) for (const lt of pecas.filter(p => /^Lateral/.test(p.nome) && p.y0 < R)) {
      lt.recortes = [...(lt.recortes || []), { y0: lt.y0, y1: R, z0: z1 - e, z1: lt.z1 }];
      lt.nome = lt.nome.replace(/^Lateral/, 'Lateral com recorte');
      lt.obs = `recorte ${fmt(lt.z1 - (z1 - e))} × ${fmt(R - lt.y0)} embaixo na frente (rodapé corrido)`;
    }
    add('Rodapé · traseira', 'rodape', q0, q1, 0, R, zb, zb + e, '', raiz.id);
    add('Rodapé · lateral', 'rodape', q0, q0 + e, 0, R, zb + e, z1 - e, '', raiz.id);
    add('Rodapé · lateral', 'rodape', q1 - e, q1, 0, R, zb + e, z1 - e, '', raiz.id);
    // reforço só quando o vão interno passa da medida do padrão (600: até 600 nenhum, até 1200 um, ...)
    const ix0 = q0 + e, ix1 = q1 - e, nr = Math.max(0, Math.ceil((ix1 - ix0) / q.vaoReforco) - 1);
    const vr = (ix1 - ix0 - nr * e) / (nr + 1);
    for (let k = 0; k < nr; k++) { const x0 = ix0 + vr * (k + 1) + e * k; add('Rodapé · reforço', 'rodape', x0, x0 + e, 0, R, zb + e, z1 - e, '', raiz.id); }
  }
  // o vão vai até embaixo da travessa da frente quando ela está em pé (é o que dá para usar na frente)
  const yi0 = R + e, yi1 = tF === 'empe' ? topoV - tw : yTopo, xi0 = el, xi1 = L - el;
  let zf = zb;
  // travessas de reforço ficam por fora, atrás do fundo: o fundo vai em rasgo logo na frente delas
  const temReg = q.reguas !== 'sem', regFora = temReg && q.fundo !== 'sobreposto';
  if (q.fundo === 'encaixado' || regFora) {
    const r = q.fundoProf - q.folgaFundo, d = regFora ? Math.max(q.fundo === 'encaixado' ? q.fundoDist : 0, zb + e) : q.fundoDist;
    add('Fundo', 'fundo', xi0 - r, xi1 + r, yi0 - r, Math.min(yTopo + r, A), d, d + fe, '', raiz.id, fe);
    zf = d + fe;
  } else if (q.fundo === 'rebaixo') {
    // rebaixo na borda de trás das laterais, base e tampo: o fundo fica rente atrás
    const r = q.fundoProf - q.folgaFundo;
    add('Fundo', 'fundo', xi0 - r, xi1 + r, yi0 - r, Math.min(yTopo + r, A), 0, fe, '', raiz.id, fe);
    zf = fe;
  } else if (q.fundo === 'sobreposto') add('Fundo', 'fundo', 0, L, R, A, 0, fe, '', raiz.id, fe);
  if (trav && tT !== 'sem') {
    if (tT === 'deitada') add('Travessa', 'caixa', xa, xb, A - e, A, zb, zb + tw, '', raiz.id);
    else add('Travessa em pé', 'caixa', el, L - el, topoV - tw, topoV, zf, zf + e, '', raiz.id);
  }

  const avisar = (texto, id) => { if (!avisos.includes(texto)) avisos.push(texto); if (id && !erros.includes(id)) erros.push(id); };
  const f = q.folgaPorta;
  // capa = área que as frentes cobrem; a frente é a capa menos meia folga de cada lado
  const ge = q.folgaEmb - f / 2;
  const capaEmb = (r) => ({ x0: r.x0 + ge, x1: r.x1 - ge, y0: r.y0 + ge, y1: r.y1 - ge });
  const zc = temReg && !regFora ? zf + e : zf;      // fundo pregado: a travessa fica por dentro, o conteúdo na frente dela
  const rect0 = { x0: xi0, x1: xi1, y0: yi0, y1: yi1 };
  const capa0 = emb ? capaEmb(rect0) : {
    x0: passaE ? el + f / 2 : q.folgaLatE - f / 2, x1: passaD ? L - el - f / 2 : L - q.folgaLatD + f / 2,
    y0: R + q.folgaBase - f / 2, y1: A - q.folgaTopo + f / 2 };
  // canto cego (canto reto): a parte do lado do canto fica atrás do módulo vizinho, coberta por uma frente cega fixa;
  // o regulador (tira na frente, junto da porta) afasta a porta do vizinho para ela abrir sem bater. Por dentro o vão
  // continua inteiro (dá para usar o canto); as portas cobrem só o resto.
  const cg = canto(m);
  if (cg) {
    const c0 = capa0, ini = m.canto === 'E' ? c0.x0 : c0.x1, s = m.canto === 'E' ? 1 : -1;
    const fim = ini + s * cg.cego, meio = fim - s * cg.reg;
    if (cg.cego > c0.x1 - c0.x0 - 150) avisar(`Canto cego de ${fmt(cg.cego)}: sobra menos de 150 para a porta.`, raiz.id);
    else {
      const y0 = c0.y0 + f / 2, y1 = c0.y1 - f / 2;
      const fc = add('Frente cega', 'porta', Math.min(ini, meio) + (s > 0 ? f / 2 : 0), Math.max(ini, meio) - (s < 0 ? f / 2 : 0), y0, y1, Pf, Pf + ef, '4 lados', raiz.id, ef);
      fc.obs = 'fixa na caixa (fica atrás do módulo vizinho)';
      if (cg.reg > 0) { const rg = add('Regulador', 'porta', Math.min(meio, fim - s * f / 2), Math.max(meio, fim - s * f / 2), y0, y1, Pf, Pf + ef, '4 lados', raiz.id, ef); rg.obs = 'fixo na caixa, junto da porta, para ela abrir sem bater no vizinho'; }
      if (m.canto === 'E') capa0.x0 = fim; else capa0.x1 = fim;
    }
  }
  // ferr = volume ocupado por ferragem (dobradiça, corrediça, pistão, suporte); furos = usinagens (para a colisão)
  const ferr = [], furos = [];
  // móvel de correr: o sistema (2 folhas + trilhos) ocupa a frente; tudo o que fica dentro recua essa profundidade
  const Zc = cor ? Math.max(q.correrProf, 2 * ef + q.correrGap) : 0;
  const ctx = { m, q, e, ei, ed, ef, emb, P, Pf: cor ? P - Zc : Pf, zf, zc, add, pecas, regioes, avisar, capaEmb, capa0, ferr, furos, canais: [],
    ...(cor ? { semFrente: true, zFrente: P - Zc } : {}) };
  vao(raiz, rect0, capa0, ctx, []);
  if (cor) correrModulo(m, { x0: xi0, x1: xi1, y0: yi0, y1: yi1 }, ctx, raiz.id);
  fundoEmPartes(pecas);
  // travessas de reforço atrás (por fora do fundo; com fundo pregado, por dentro)
  const ra = q.reguaAlt, hor = [], ver = [];
  if (q.reguas === 'cima' || q.reguas === 'paralelas') { if (tT !== 'empe') hor.push([yi1 - ra, yi1]); }   // travessa de trás em pé já faz esse papel
  if (q.reguas === 'baixo' || q.reguas === 'paralelas') hor.push([yi0, yi0 + ra]);
  if (q.reguas === 'verticais') ver.push([xi0, xi0 + ra], [xi1 - ra, xi1]);
  if (hor.length === 2 && hor[0][0] < hor[1][1] + 50) avisar('As travessas de reforço de cima e de baixo se encostam: altura pequena para as duas.');
  const divs = pecas.filter(p => p.nome === 'Divisória'), fixas = pecas.filter(p => p.nome === 'Prateleira fixa');
  // corta [a, b] nos intervalos ocupados
  const cortar = (a, b, ocup) => {
    const out = []; let ini = a;
    for (const [o0, o1] of ocup.filter(([o0, o1]) => o1 > a && o0 < b).sort((u, w) => u[0] - w[0])) { if (o0 > ini + 1) out.push([ini, o0]); ini = Math.max(ini, o1); }
    if (b > ini + 1) out.push([ini, b]); return out;
  };
  const regRasgo = [];
  for (const [y0, y1] of hor) {
    const cruza = divs.filter(d => d.y0 < y1 && d.y1 > y0);
    if (regFora) add('Travessa de reforço', 'caixa', xi0, xi1, y0, y1, zb, zb + e, '', raiz.id);   // atrás do fundo: inteira, nada a cortar
    else if (q.reguaDiv === 'porVao') for (const [a, b] of cortar(xi0, xi1, cruza.map(d => [d.x0, d.x1]))) add('Travessa de reforço', 'caixa', a, b, y0, y1, zf, zf + e, '', raiz.id);
    else { add('Travessa de reforço', 'caixa', xi0, xi1, y0, y1, zf, zf + e, '', raiz.id); cruza.forEach(d => regRasgo.push([d, y0, y1])); }
  }
  for (const [x0, x1] of ver) {
    const cruza = fixas.filter(p => p.x0 < x1 && p.x1 > x0);
    if (regFora) { add('Travessa de reforço', 'caixa', x0, x1, yi0, yTopo, zb, zb + e, '', raiz.id); continue; }
    for (const [a, b] of cortar(yi0, yTopo, cruza.map(p => [p.y0, p.y1]))) add('Travessa de reforço', 'caixa', x0, x1, a, b, zf, zf + e, '', raiz.id);
  }
  // divisórias que chegam lá em cima: sobem até o topo e ganham recorte onde passa a travessa em pé
  for (const p of pecas) {
    if (p.nome !== 'Divisória') continue;
    const rec = [];
    if (p.y1 >= yi1 - 0.01) {
      p.y1 = yTopo;
      if (tF === 'empe') rec.push({ y0: topoV - tw, y1: yTopo, z0: P - e, z1: P });
      if (tT === 'empe') rec.push({ y0: topoV - tw, y1: yTopo, z0: zf, z1: zf + e });
    }
    for (const [d, y0, y1] of regRasgo) if (d === p) rec.push({ y0, y1, z0: zf, z1: zf + e });
    if (rec.length) {
      p.recortes = rec;
      p.nome = 'Divisória com recorte';
      p.obs = rec.map(c => `recorte ${fmt(c.z1 - c.z0)} × ${fmt(c.y1 - c.y0)} ${c.z1 === P ? 'na frente' : 'atrás'}, ${c.y1 >= p.y1 - 0.01 ? 'em cima' : c.y0 <= p.y0 + 0.01 ? 'embaixo' : `a ${fmt(c.y0 - p.y0)} de baixo`}`).join('; ');
    }
  }
  const nota = (p, t) => { p.obs = p.obs ? `${p.obs}; ${t}` : t; };
  // porta de correr com trilho embutido: canal (rasgo) na peça logo acima e logo abaixo das folhas
  for (const c of ctx.canais) {
    const perto = (y, cima) => pecas.filter(p => ['caixa', 'tamp'].includes(p.cls) && !p.so3d && p.x0 <= c.x0 + 1 && p.x1 >= c.x1 - 1 && p.z1 >= c.z0 && p.z0 <= c.z1 && (cima ? p.y0 >= y - 30 && p.y0 <= y + 30 : p.y1 >= y - 30 && p.y1 <= y + 30))
      .sort((a, b) => cima ? a.y0 - b.y0 : b.y1 - a.y1)[0];
    const sup = perto(c.y1, true), inf = perto(c.y0, false);
    if (sup) nota(sup, `canal do trilho de correr embaixo, ${fmt(c.x1 - c.x0)} de comprido (medida do canal pelo manual do kit)`);
    if (inf) nota(inf, c.suspensa ? `canal da guia de baixo da porta de correr, ${fmt(c.x1 - c.x0)} de comprido` : `canal do trilho de correr em cima, ${fmt(c.x1 - c.x0)} de comprido (medida do canal pelo manual do kit)`);
  }
  // forno/micro de embutir: o fundo leva recorte atrás do aparelho, para ventilar
  for (const ap of pecas.filter(p => p.aparelho)) {
    const fd = pecas.find(p => p.nome === 'Fundo');
    if (fd) nota(fd, `recorte ${fmt(ap.aparelho.x1 - ap.aparelho.x0)} × ${fmt(ap.aparelho.y1 - ap.aparelho.y0)} atrás do ${ap.nome.toLowerCase()} (ventilação), a ${fmt(ap.aparelho.y0 - fd.y0)} de baixo`);
  }
  // furação das dobradiças: caneco na porta e calço único (2 furos) na lateral/divisória (ou embaixo do tampo/travessa
  // na basculante). Posições a partir da ponta da porta: 100 das pontas e as do meio divididas por igual.
  const usados = new Map();   // peça → centros já furados (divisória com porta dos dois lados)
  for (const pt of pecas.filter(p => p.dob && p.nDob)) {
    // porta baixa: as dobradiças chegam mais perto das pontas (mínimo 40) para ficarem a 80 uma da outra
    const C = pt.lado === 'C', comp = C ? pt.x1 - pt.x0 : pt.y1 - pt.y0, n = pt.nDob, d = Math.min(q.dobPonta, Math.max(40, (comp - 80 * (n - 1)) / 2));
    let pos = Array.from({ length: n }, (_, k) => d + (comp - 2 * d) * k / (n - 1));   // da ponta de baixo (ou da esquerda)
    const r = pt.rectV, zF = P - q.calcoFrente;
    let base;
    if (C) base = pecas.find(p => p.cls === 'caixa' && Math.abs(p.y0 - r.y1) < 0.5 && p.z1 >= P - 1 && p.x0 <= pt.x0 + d && p.x1 >= pt.x1 - d);
    else {
      const xFace = pt.lado === 'E' ? r.x0 : r.x1;
      base = pecas.find(p => p.cls === 'caixa' && /^(Lateral|Divisória)/.test(p.nome) && Math.abs((pt.lado === 'E' ? p.x1 : p.x0) - xFace) < 0.5 && p.y0 <= pt.y0 + d && p.y1 >= pt.y1 - d);
    }
    const meio = q.calcoPasso / 2;
    const absol = (ps) => ps.map(c => (C ? pt.x0 : pt.y0) + c);
    // furo de um lado da divisória não pode cair na mesma altura do outro lado (a chapa fura de lado a lado):
    // as dobradiças desta porta vão 50 mais para dentro
    let desloc = false;
    if (base && usados.has(base) && absol(pos).some(c => usados.get(base).some(u => Math.abs(u - c) < q.calcoPasso + 10))) {
      pos = pos.map((c, k) => k === n - 1 ? c - 50 : c + 50); desloc = true;
    }
    const cc = q.dobBorda + 17.5;
    const borda = C ? 'de cima' : pt.lado === 'E' ? 'esquerda' : 'direita';
    // volume da dobradiça (calço + braço), do catálogo técnico Blum CLIP top 107° (a da loja, cód. 25579/25578):
    // calço cruzado 37/32 com 44 de altura e 68 de profundidade; o braço avança DOB.esp[tipo] para dentro do vão
    const zD = pt.z0, hD = DOB.calcoAlt / 2, eD = DOB.esp[pt.dob] ?? Math.max(...Object.values(DOB.esp)), pD = DOB.prof;
    const vol = (c) => C ? { x0: c - hD, x1: c + hD, y0: r.y1 - eD, y1: r.y1, z0: zD - pD, z1: zD }
      : pt.lado === 'E' ? { x0: r.x0, x1: r.x0 + eD, y0: c - hD, y1: c + hD, z0: zD - pD, z1: zD } : { x0: r.x1 - eD, x1: r.x1, y0: c - hD, y1: c + hD, z0: zD - pD, z1: zD };
    // o que já está naquele lado do vão: peças (menos a própria porta e a chapa onde ela é presa) e outras ferragens
    const bate = (c) => { const b = vol(c); return [...pecas.filter(o => o !== pt && o !== base && (o.cls === 'metal' || !o.so3d)), ...ferr].find(o => sobrepoe(b, o)); };
    // desvio automático: dobradiça que bate em prateleira, gaveta, afastador... anda até achar lugar livre na porta
    const ini = C ? pt.x0 : pt.y0, desviadas = [];
    pos.forEach((c, k) => {
      if (!bate(ini + c)) return;
      for (let dd = 4; dd <= comp / 2; dd += 4) for (const t of [c - dd, c + dd]) {
        if (t < 40 || t > comp - 40 || pos.some((o, j) => j !== k && Math.abs(o - t) < 80)) continue;
        if (!bate(ini + t)) { desviadas.push(`${fmt(c)} → ${fmt(t)}`); pos[k] = t; return; }
      }
    });
    nota(pt, `caneco Ø35 a ${fmt(cc)} da borda ${borda}, centros a ${pos.map(fmt).join(' / ')} ${C ? 'da esquerda' : 'de baixo'}${desloc ? ' (deslocadas para não encontrar os furos do outro lado da divisória)' : ''}${desviadas.length ? ` (desviada para não bater: ${desviadas.join(', ')})` : ''}`);
    for (const c of absol(pos)) {
      ferr.push({ nome: 'Dobradiça', ...vol(c), vao: pt.vao, dono: pt });
      furos.push(C ? { nome: 'caneco da dobradiça', eixo: 'z', em: zD, s: 1, a: c, b: pt.y1 - cc, d: 35, prof: 12.5, vao: pt.vao }
        : { nome: 'caneco da dobradiça', eixo: 'z', em: zD, s: 1, a: pt.lado === 'E' ? pt.x0 + cc : pt.x1 - cc, b: c, d: 35, prof: 12.5, vao: pt.vao });
      if (base) for (const u of [c - meio, c + meio]) furos.push(C ? { nome: 'furo do calço da dobradiça', eixo: 'y', em: r.y1, s: 1, a: u, b: zF, d: 5, prof: 12, vao: pt.vao }
        : { nome: 'furo do calço da dobradiça', eixo: 'x', em: pt.lado === 'E' ? r.x0 : r.x1, s: pt.lado === 'E' ? -1 : 1, a: u, b: zF, d: 5, prof: 12, vao: pt.vao });
    }
    if (!base) continue;
    usados.set(base, [...(usados.get(base) || []), ...absol(pos)]);
    const centros = pos.map(c => C ? (pt.x0 + c) - base.x0 : (pt.y0 + c) - base.y0);
    const furosT = centros.flatMap(c => [c - meio, c + meio]).map(fmt).join(' / ');
    const face = C ? 'de baixo' : pt.lado === 'E' ? 'direita' : 'esquerda';
    nota(base, `calço único de dobradiça (face ${face}): furos a ${fmt(base.z1 - zF)} da frente, em ${furosT} ${C ? 'da esquerda' : 'de baixo'}`);
  }
  // furação do pistão: suporte na lateral/divisória do lado do vão e suporte na porta
  for (const pt of pecas.filter(p => p.pistao?.lados?.length)) {
    const ps = pt.pistao, yS = pt.y1 - ps.H, zS = P - ps.A;
    for (const lado of ps.lados) {
      const xFace = lado === 'E' ? ps.rect.x0 : ps.rect.x1;
      const lat = pecas.find(p => p.cls === 'caixa' && /^(Lateral|Divisória)/.test(p.nome) && Math.abs((lado === 'E' ? p.x1 : p.x0) - xFace) < 0.5 && p.y0 <= yS && p.y1 >= yS);
      if (lat) nota(lat, `furo do pistão (face ${lado === 'E' ? 'direita' : 'esquerda'}): ${fmt(yS - lat.y0)} de baixo, ${fmt(lat.z1 - zS)} da frente`);
      const xP = lado === 'E' ? xFace + PISTAO.lado - pt.x0 : pt.x1 - (xFace - PISTAO.lado);
      ferr.push({ nome: 'Pistão', x0: lado === 'E' ? xFace : xFace - 30, x1: lado === 'E' ? xFace + 30 : xFace, y0: yS - 20, y1: Math.min(pt.y1, pt.rectV?.y1 ?? pt.y1), z0: zS - 20, z1: pt.z0, vao: pt.vao, dono: pt });
      furos.push({ nome: 'furo do pistão', eixo: 'x', em: xFace, s: lado === 'E' ? -1 : 1, a: yS, b: zS, d: 5, prof: 12, vao: pt.vao });
      furos.push({ nome: 'furo do suporte do pistão', eixo: 'z', em: pt.z0, s: 1, a: pt.x0 + xP, b: pt.y1 - ps.L, d: 5, prof: 10, vao: pt.vao });
      nota(pt, `suporte do pistão: ${fmt(ps.L)} da borda de cima, ${fmt(xP)} da borda ${lado === 'E' ? 'esquerda' : 'direita'}`);
    }
    nota(pt, ps.texto);
  }
  // fita premium: todas as bordas das peças da caixa
  if (q.fita === 'premium') for (const p of pecas) if (p.cls === 'caixa' || p.cls === 'rodape') p.fita = '4 lados';
  for (const c of colisoes(pecas, ferr, furos, regioes, q)) avisar(c.texto, c.vao);
  return { pecas, regioes, avisos, erros, ferr, furos };
}

const nomeVao = (cam) => cam.length ? `vão ${cam.join('.')}` : 'vão';

// ---------- Colisões ----------
// duas caixas se sobrepõem de verdade (mais que a tolerância em cada direção; encostar não conta)
const sobrepoe = (a, b, tol = 2) => Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > tol && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > tol && Math.min(a.z1, b.z1) - Math.max(a.z0, b.z0) > tol;
const inter = (a, b) => ({ x0: Math.max(a.x0, b.x0), x1: Math.min(a.x1, b.x1), y0: Math.max(a.y0, b.y0), y1: Math.min(a.y1, b.y1), z0: Math.max(a.z0, b.z0), z1: Math.min(a.z1, b.z1) });
const nomeP = (p) => p.nome.replace(/ · .*/, '').toLowerCase();
// encaixes feitos de propósito: fundo em rasgo, fundo da gaveta em rasgo, recorte da divisória, partes do mesmo perfil/cesto
function encaixe(a, b) {
  for (const [u, w] of [[a, b], [b, a]]) {
    if (u.nome === 'Fundo' && (w.cls === 'caixa' || w.cls === 'rodape')) return true;
    if (u.nome === 'Gaveta · fundo' && w.vao === u.vao && /^Gaveta/.test(w.nome)) return true;
    if (u.recortes) { const i = inter(u, w); if (u.recortes.some(c => i.y0 >= c.y0 - 0.5 && i.y1 <= c.y1 + 0.5 && i.z0 >= c.z0 - 0.5 && i.z1 <= c.z1 + 0.5)) return true; }
  }
  if (a.cls === 'metal' && b.cls === 'metal' && a.vao === b.vao && a.nome.split(' · ')[0] === b.nome.split(' · ')[0]) return true;
  return false;
}
// confere tudo: chapa com chapa, ferragem com chapa e com ferragem, furo com furo. Devolve [{ texto, vao }].
export function colisoes(pecas, ferr, furos, regioes, q) {
  const out = [], visto = new Set();
  const onde = (id) => { const r = regioes.find(g => g.id === id); return r?.cam.length ? ` (${nomeVao(r.cam)})` : ''; };
  const diz = (t, vao) => { if (!visto.has(t)) { visto.add(t); out.push({ texto: t, vao }); } };
  const fis = pecas.filter(p => p.cls === 'metal' || !p.so3d);
  for (let i = 0; i < fis.length; i++) for (let j = i + 1; j < fis.length; j++) {
    const a = fis[i], b = fis[j];
    if (sobrepoe(a, b) && !encaixe(a, b)) diz(`Colisão: ${nomeP(a)} bate em ${nomeP(b)}${onde(a.vao) || onde(b.vao)}.`, a.vao || b.vao);
  }
  for (let i = 0; i < ferr.length; i++) {
    const f = ferr[i];
    for (const p of fis) {
      if (p === f.dono || !sobrepoe(f, p)) continue;
      // a ferragem é presa na chapa: encostar na face não é colisão (sobrepoe já ignora), mas entrar nela é
      diz(`Colisão: ${f.nome.toLowerCase()} bate em ${nomeP(p)}${onde(f.vao)}.`, f.vao);
    }
    for (let j = i + 1; j < ferr.length; j++) {
      const g = ferr[j];
      if (f.dono && f.dono === g.dono) continue;
      if (f.nome === g.nome && f.nome === 'Corrediça' && f.vao === g.vao && Math.abs(f.y0 - g.y0) < 0.5) continue;
      if (sobrepoe(f, g)) diz(`Colisão: ${f.nome.toLowerCase()} bate em ${g.nome.toLowerCase()}${onde(f.vao)}.`, f.vao);
    }
  }
  // furos: mesmo eixo, profundidades que se cruzam e centros perto demais (o mesmo furo dos dois lados não conta)
  const faixa = (h) => [Math.min(h.em, h.em + h.s * h.prof), Math.max(h.em, h.em + h.s * h.prof)];
  for (let i = 0; i < furos.length; i++) for (let j = i + 1; j < furos.length; j++) {
    const a = furos[i], b = furos[j];
    if (a.eixo !== b.eixo) continue;
    const [a0, a1] = faixa(a), [b0, b1] = faixa(b);
    if (Math.min(a1, b1) - Math.max(a0, b0) <= 0.1) continue;
    const d = Math.hypot(a.a - b.a, a.b - b.b);
    if (d < 0.5 && Math.abs(a.d - b.d) < 0.1) continue;          // furo passante compartilhado
    if (d < (a.d + b.d) / 2 + 1) diz(`Colisão de furos: ${a.nome} encontra ${b.nome}${onde(a.vao) || onde(b.vao)}.`, a.vao || b.vao);
  }
  return out;
}

// rect = espaço interno do vão; capa = área que a frente cobre (vai até o meio das prateleiras fixas/divisórias
// vizinhas e até a borda de fora do móvel)
function vao(v, rect, capa, ctx, cam) {
  const { ei: e, P, Pf, zf, zc, add, regioes, avisar, q, emb, capaEmb } = ctx;
  const reg = { id: v.id, ...rect, z0: zf, z1: P, folha: !v.div, cam, alturas: [[rect.y0, rect.y1]] };
  if (!ctx.soFrente) regioes.push(reg);
  const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0;
  if (w < LIMITES.vaoMin || h < LIMITES.vaoMin) { avisar(`O ${nomeVao(cam)} ficou pequeno demais (${Math.round(w)} × ${Math.round(h)}).`, v.id); return; }

  if (v.div === 'h' || v.div === 'v') {
    const n = v.filhos.length, alt = v.div === 'h', e = alt ? ctx.ei : ctx.ed;   // prateleira fixa ou divisória
    const { lens, livre, soma } = dividir(alt ? h : w, n, v.tam, e);
    if (Math.abs(soma - livre) > 0.5) avisar(`As medidas do ${nomeVao(cam)} somam ${fmt(soma)}; precisam somar ${fmt(livre)} (deixe algum em branco para o sistema calcular).`, v.id);
    if (lens.some(l => l <= 0)) return;
    // na altura: de cima para baixo; na largura: da esquerda para a direita
    let pos = alt ? rect.y1 : rect.x0, capaIni = alt ? capa.y1 : capa.x0;
    // frente inteira: uma frente só cobre todas as partes (de cima a baixo ou de um lado ao outro); as partes ficam sem frente
    const inteira = !ctx.semFrente && ['porta', '2portas', 'correr'].includes(v.inteira);
    // porta de correr embutida cobrindo o vão inteiro: tudo o que fica dentro (divisórias, prateleiras) recua os 2 trilhos
    const recC = inteira && v.inteira === 'correr' && emb ? ctx.ef + q.correrGap : 0;
    // porta de abrir embutida cobrindo as partes: prateleira fixa e divisória recuam a espessura da porta (senão batem nela)
    const recP = inteira && emb && v.inteira !== 'correr' ? ctx.ef : 0;
    const ctxF = inteira ? { ...ctx, semFrente: true, Pf: ctx.Pf - recC, zFrente: (ctx.zFrente ?? P) - recC - (recC ? ctx.ef : 0) - recP } : ctx;
    const iIni = ctx.pecas?.length ?? 0;
    v.filhos.forEach((f, k) => {
      const l = lens[k];
      const r = alt ? { ...rect, y1: pos, y0: pos - l } : { ...rect, x0: pos, x1: pos + l };
      const ult = k === n - 1;
      let capaFim;
      if (alt) {
        const d1 = r.y0, d0 = d1 - e;            // prateleira fixa logo abaixo
        capaFim = ult ? capa.y0 : (d0 + d1) / 2;
        vao(f, r, emb ? capaEmb(r) : { ...capa, y1: capaIni, y0: capaFim }, ctxF, [...cam, k + 1]);
        if (!ult) add('Prateleira fixa', 'caixa', rect.x0, rect.x1, d0, d1, zf, (ctxF.zFrente ?? P) - q.recuoPratFixa, '1 comprimento', v.id, e);
        pos = d0;
      } else {
        const d0 = r.x1, d1 = d0 + e;            // divisória logo à direita
        capaFim = ult ? capa.x1 : (d0 + d1) / 2;
        vao(f, r, emb ? capaEmb(r) : { ...capa, x0: capaIni, x1: capaFim }, ctxF, [...cam, k + 1]);
        if (!ult) add('Divisória', 'caixa', d0, d1, rect.y0, rect.y1, zf, (ctxF.zFrente ?? P) - q.recuoDiv, '1 comprimento', v.id, e);
        pos = d1;
      }
      capaIni = capaFim;
    });
    if (inteira) {
      const iFr = ctx.pecas?.length ?? 0;
      vao({ ...v, div: null, filhos: [], frente: v.inteira, prat: 0, gInt: 0, interno: 'nenhum' }, rect, capa, { ...ctx, soFrente: true }, cam);
      // travessa puxador da frente inteira passa por cima das divisórias de dentro: vira uma travessa entre cada divisória
      if (ctx.pecas) {
        const divs = ctx.pecas.slice(iIni, iFr).filter(p => p.nome === 'Divisória');
        for (const t of ctx.pecas.slice(iFr).filter(p => p.nome.startsWith('Travessa puxador'))) {
          const corta = divs.filter(d => d.x0 > t.x0 && d.x1 < t.x1 && d.y1 > t.y0 && d.y0 < t.y1).sort((a, b) => a.x0 - b.x0);
          if (!corta.length) continue;
          const fim = t.x1; t.x1 = corta[0].x0;
          corta.forEach((d, k) => ctx.pecas.push({ ...t, x0: d.x1, x1: k + 1 < corta.length ? corta[k + 1].x0 : fim }));
        }
      }
    }
    return;
  }

  // vão final: prateleiras soltas + frente
  // altura das gavetas internas só deste vão (bandeja interna = gaveta interna baixa)
  if (v.gIntAlt > 0) { ctx = { ...ctx, q: { ...q, gIntAlt: v.gIntAlt } }; }
  const f = q.folgaPorta;
  // gaveta embutida: fica atrás da porta, sem frente própria (sob frente inteira é sempre embutida)
  if (v.frente === 'gavetas' && (v.gEmb === 'sim' || ctx.semFrente)) { gavetasInternas(v, rect, Math.max(1, Math.floor(v.gav || 1)), ctx, cam); return; }
  if (v.frente === 'gavetas') { gavetas(v, rect, capa, ctx, cam); return; }
  const correr = v.frente === 'correr', nf = Math.min(4, Math.max(2, Math.floor(v.folhas || 2)));
  // porta de correr embutida corre por dentro: o conteúdo recua os dois trilhos
  const recCorrer = correr && emb ? ctx.ef + q.correrGap : 0;
  const PfV = Pf - recCorrer;
  const np0 = v.frente === '2portas' || v.frente === 'porta' || correr || v.frente === 'basculante';
  const ni0 = np0 ? Math.max(0, Math.floor(v.gInt || 0)) : 0;
  const yb = rect.y0 + ni0 * ctx.q.gIntAlt;      // prateleiras soltas ficam acima das gavetas internas
  // colmeia, adega e eletro ocupam o vão: sem prateleiras soltas
  const n = ['colmeia', 'adega', 'eletro'].includes(v.interno) || ['tempero', 'lixeira'].includes(v.frente) ? 0 : Math.max(0, Math.floor(v.prat || 0));
  // espaços entre as prateleiras: iguais (automático) ou com a medida de cada um (pAlturas, o 1º é o de cima;
  // os em branco repartem o que sobra)
  const esp = espacosPrat(v, rect.y1 - yb, n, e);
  if (n && Math.abs(esp.soma - esp.livre) > 0.5) avisar(`Prateleiras do ${nomeVao(cam)}: os espaços somam ${fmt(esp.soma)}; precisam somar ${fmt(esp.livre)} (deixe algum em branco).`, v.id);
  if (n && esp.hs.some(h => h < 50)) avisar(`Prateleiras do ${nomeVao(cam)}: sobrou espaço com menos de 50 mm entre prateleiras.`, v.id);
  const ys = [];   // y de baixo de cada prateleira, de baixo para cima
  { let y = yb; const hs = [...esp.hs].reverse(); for (let k = 0; k < n; k++) { y += hs[k]; ys.push(y); y += e; } }
  reg.alturas = [];   // espaços livres entre as prateleiras (para as medidas internas)
  { let y = yb; const hs = [...esp.hs].reverse(); for (let k = 0; k <= n; k++) { reg.alturas.push([y, y + hs[k]]); y += hs[k] + e; } }
  for (let k = 0; k < n; k++) {
    const y0 = ys[k];
    if (v.pratVidro === 'sim') {
      // prateleira de vidro (não sai da chapa): vai na lista de vidros, apoiada em suporte de vidro nos mesmos furos
      const pv = add('Prateleira de vidro', 'vidro', rect.x0 + q.folgaPrat, rect.x1 - q.folgaPrat, y0, y0 + VIDRO_PRAT, zc, PfV - q.recuoPrat, '', v.id, VIDRO_PRAT);
      pv.so3d = true; pv.vidro = 'prat';
    } else add('Prateleira', 'caixa', rect.x0 + q.folgaPrat, rect.x1 - q.folgaPrat, y0, y0 + e, zc, PfV - q.recuoPrat, '1 comprimento', v.id, e);
    for (const [em, sx] of [[rect.x0, -1], [rect.x1, 1]]) for (const z of [PfV - q.recuoPrat - 37, zc + 37])
      ctx.furos.push({ nome: 'furo do suporte da prateleira', eixo: 'x', em, s: sx, a: y0 - 5, b: z, d: 5, prof: 10, vao: v.id });
  }
  if (ni0) gavetasInternas(v, rect, ni0, { ...ctx, Pf: PfV }, cam);
  internos(v, rect, yb, { ...ctx, Pf: PfV }, reg);
  if (ctx.semFrente) return;   // a frente é a inteira do vão de fora
  const ef = ctx.ef, x0c = capa.x0 + f / 2, x1c = capa.x1 - f / 2;
  let y0c = capa.y0 + f / 2, y1c = capa.y1 - f / 2;
  const c0 = ctx.capa0, dentro = (a, b) => Math.abs(a - b) > 0.01;   // borda que não é a de fora do móvel = meia divisória
  const { aber, borda } = pegaDe(q, ctx.m, v, { h: capa.y1 - capa.y0, tipo: v.frente });
  // porta passante: a frente que encosta na borda de fora do móvel passa dela (aéreo embaixo, balcão em cima)
  // porta embutida fica dentro da caixa: não tem como passar da borda (vale o puxador sem passar)
  if (aber === 'passante' && !emb && ['porta', '2portas', 'basculante', 'correr'].includes(v.frente)) {
    if (borda === 'baixo' && !dentro(capa.y0, c0.y0)) y0c -= q.passante;
    else if (borda === 'cima' && !dentro(capa.y1, c0.y1)) y1c += q.passante;
    else avisar(`Porta passante do ${nomeVao(cam)}: a frente não encosta na borda ${borda === 'cima' ? 'de cima' : borda === 'baixo' ? 'de baixo' : 'do lado'} do móvel.`, v.id);
  }
  let comL = true;   // um L só por vão (duas portas dividem o mesmo)
  const qp = { ...q, puxUn: v.puxUn || q.puxUn, puxFuro: v.puxFuro || q.puxFuro };   // avulso escolhido só neste vão
  const pega = (p) => { marcarPega(p, aber, borda, qp); canalPega(p, aber, borda, rect, ctx, v.id, comL); comL = false; return p; };
  const dob = (p, lado) => {
    // tipo da dobradiça: embutida = super curva; borda em cima de divisória/prateleira fixa = curva; senão reta
    const borda = { E: [capa.x0, c0.x0], D: [capa.x1, c0.x1], C: [capa.y1, c0.y1] }[lado];
    // lateral que passa das frentes: a porta fica por dentro dela, como embutida → super curva
    const porDentro = !dentro(...borda) && ((lado === 'E' && ctx.m.latE === 'frente') || (lado === 'D' && ctx.m.latD === 'frente'));
    const auto = emb || porDentro ? 'supercurva' : dentro(...borda) ? 'curva' : 'reta';
    p.dob = !v.dob || v.dob === 'auto' ? auto : v.dob;
    const comp = lado === 'C' ? p.x1 - p.x0 : p.y1 - p.y0;
    p.nDob = comp <= 900 ? 2 : comp <= 1600 ? 3 : comp <= 2100 ? 4 : 5;
    p.lado = lado;
    p.rectV = { ...rect };
  };
  if (v.frente === 'porta' || v.frente === '2portas') {
    const np = v.frente === '2portas' ? 2 : 1, pw = (capa.x1 - capa.x0 - f * np) / np;
    for (let k = 0; k < np; k++) {
      const x0 = capa.x0 + f / 2 + k * (pw + f);
      const p = add('Porta', 'porta', x0, x0 + pw, y0c, y1c, Pf, Pf + ef, '4 lados', v.id, ef);
      const lado = np === 2 ? (k === 0 ? 'E' : 'D') : ladoDobDe(v, ctx.m);
      dob(p, lado);
      if (v.vidro === 'perfil') {
        // porta de perfil de alumínio com vidro: vem pronta do fornecedor do perfil (não sai da chapa); o perfil é a pega
        Object.assign(p, { nome: 'Porta de perfil com vidro', vidro: 'perfil', so3d: true, fita: '' });
      } else pega(p);
      // canto cego: do lado do canto não há lateral para prender a dobradiça (fica a frente cega)
      if (canto(ctx.m) && lado === ctx.m.canto && !dentro(lado === 'E' ? capa.x0 : capa.x1, lado === 'E' ? c0.x0 : c0.x1))
        avisar(`Canto cego: a porta do ${nomeVao(cam)} não pode ter a dobradiça do lado do canto (ali fica a frente cega). Use 1 porta com a dobradiça do outro lado, ou divida o vão.`, v.id);
    }
  } else if (v.frente === 'tempero' || v.frente === 'lixeira') {
    // frente que corre para fora com a ferragem presa nela (porta-tempero aramado ou lixeira de embutir)
    const tp = v.frente === 'tempero', p = add(tp ? 'Frente do porta-tempero' : 'Frente da lixeira', 'porta', x0c, x1c, y0c, y1c, Pf, Pf + ef, '4 lados', v.id, ef);
    pega(p);
    const w = rect.x1 - rect.x0, h = rect.y1 - rect.y0, pr = Pf - zc;
    if (tp && (w < 150 || w > 300)) avisar(`Porta-tempero do ${nomeVao(cam)}: o vão tem ${fmt(w)} de largura; o aramado é para vão de 150 a 300.`, v.id);
    if (!tp && (w < 300 || pr < 450 || h < 400)) avisar(`Lixeira do ${nomeVao(cam)}: precisa de vão com pelo menos 300 de largura, 400 de altura e 450 de fundo.`, v.id);
    const met = (nome, x0, x1, y0, y1, z0, z1, ferr) => { const m2 = add(nome, 'metal', x0, x1, y0, y1, z0, z1, '', v.id, 1); m2.so3d = true; m2.ferr = ferr; return m2; };
    const zf0 = Math.max(zc + 10, Pf - Math.min(500, Math.floor((pr - 10) / 50) * 50)), xm0 = rect.x0 + 13, xm1 = rect.x1 - 13;
    if (tp) {
      const nb = Math.max(2, Math.min(5, Math.floor(h / 250)));
      for (let k = 0; k < nb; k++) { const y = rect.y0 + 20 + k * (h - 90) / (nb - 1); met('Porta-tempero', xm0, xm1, y, y + 50, zf0, Pf - 5, k ? null : `porta-tempero aramado deslizante ${nb} cestos (vão ${fmt(w)} × ${fmt(h)} × ${fmt(pr)})`); }
    } else {
      const hb = Math.min(h - 60, 380), nb = w >= 450 ? 2 : 1, wb = (xm1 - xm0 - (nb - 1) * 10) / nb;
      for (let k = 0; k < nb; k++) met('Lixeira', xm0 + k * (wb + 10), xm0 + k * (wb + 10) + wb, rect.y0 + 20, rect.y0 + 20 + hb, zf0, Pf - 5, k ? null : `lixeira deslizante de embutir ${nb} cesto${nb > 1 ? 's' : ''} com corrediça (vão ${fmt(w)} × ${fmt(h)} × ${fmt(pr)})`);
    }
  } else if (v.frente === 'basculante') {
    const p = add('Porta basculante', 'porta', x0c, x1c, y0c, y1c, Pf, Pf + ef, '4 lados', v.id, ef);
    dob(p, 'C');
    pega(p);
    if (v.semPistao === 'sim') { p.obs = 'sem pistão (resolvido por fora)'; return; }
    const ps = pistao(p.x1 - p.x0, p.y1 - p.y0, ef, { ...q, abertura: aber }, CALCO[p.dob] ?? 0, Number(v.pistaoAng) || q.pistaoAng);
    // de que lado(s) vai o pistão: 2 = os dois; 1 = o escolhido (esquerdo por padrão)
    ps.lados = ps.n === 2 ? ['E', 'D'] : ps.n === 1 ? [v.ladoPistao === 'D' ? 'D' : 'E'] : [];
    ps.rect = { x0: rect.x0, x1: rect.x1 };
    p.pistao = ps;
    if (ps.erro) avisar(`Basculante do ${nomeVao(cam)}: ${ps.erro}`, v.id);
  } else if (correr) {
    // folhas em 2 trilhos, alternadas; cada folha cobre (largura + transpasses) ÷ folhas
    // descontos em cima e embaixo: o kit (trilho/roldana) come altura da folha; a medida é a do manual do kit, o usuário digita
    const W = x1c - x0c, fw = (W + (nf - 1) * q.transpasse) / nf, dC = v.dCima > 0 ? v.dCima : 0, dB = v.dBaixo > 0 ? v.dBaixo : 0;
    if (y1c - y0c - dC - dB < 200) avisar(`Porta de correr do ${nomeVao(cam)}: os descontos do kit não deixam altura para a folha.`, v.id);
    for (let k = 0; k < nf; k++) {
      const x0 = x0c + k * (fw - q.transpasse), tras = k % 2 === 0;
      const z0 = emb ? (tras ? Pf - ef - q.correrGap : Pf) : (tras ? Pf : Pf + ef + q.correrGap);
      const p = add('Porta de correr', 'porta', x0, x0 + fw, y0c + dB, y1c - dC, z0, z0 + ef, '4 lados', v.id, ef);
      p.folhas = nf; p.abre = k === 0 ? 'E' : 'D'; p.sistema = v.sistema || 'inferior'; p.trilho = v.trilho || 'sobreposto'; pega(p);   // pega na borda de fora de cada folha
    }
    // trilho embutido: canal na peça de cima e na de baixo (usinagem), anotado na hora de juntar as peças
    if (v.trilho === 'embutido' && !emb) avisar(`Porta de correr do ${nomeVao(cam)}: trilho embutido (canal na chapa) é para frentes embutidas; sobreposta usa trilho sobreposto.`, v.id);
    else if (v.trilho === 'embutido') ctx.canais.push({ vao: v.id, x0: x0c, x1: x1c, y0: y0c, y1: y1c, z0: emb ? Pf - 2 * ef - q.correrGap : Pf, z1: emb ? Pf : Pf + 2 * ef + q.correrGap, suspensa: v.sistema === 'suspensa' });
  }
}

// fundo maior que a chapa: sai em partes, emendadas atrás das divisórias (pregadas nelas) mais perto da divisão por igual
function fundoEmPartes(pecas) {
  const fd = pecas.find(p => p.nome === 'Fundo');
  if (!fd) return;
  const w = fd.x1 - fd.x0, h = fd.y1 - fd.y0;
  if (cabeNaChapa(w, h)) return;
  const lim = h <= CHAPA_UTIL[1] ? CHAPA_UTIL[0] : CHAPA_UTIL[1];
  if (h > CHAPA_UTIL[0]) return;   // alto demais: nem em partes (o aviso da chapa fica)
  const divs = pecas.filter(p => p.nome === 'Divisória' && p.y1 - p.y0 > h / 2).map(p => (p.x0 + p.x1) / 2).sort((a, b) => a - b);
  const cortes = []; let ini = fd.x0;
  while (fd.x1 - ini > lim) {
    // a divisória mais à direita que ainda deixa a parte caber; sem divisória, corta no limite (emenda numa régua)
    const c = [...divs].reverse().find(x => x > ini + 50 && x - ini <= lim);
    const x = c ?? ini + Math.min(lim, (fd.x1 - ini) / 2);
    cortes.push({ x, div: c !== undefined }); ini = x;
  }
  const xs = [fd.x0, ...cortes.map(c => c.x), fd.x1], n = xs.length - 1;
  const semDiv = cortes.some(c => !c.div);
  for (let k = 0; k < n; k++) {
    const p = k ? { ...fd } : fd;
    p.x0 = xs[k]; p.x1 = xs[k + 1];
    p.obs = `fundo em ${n} partes (não cabe numa chapa): emenda ${semDiv ? 'atrás de divisória ou numa régua' : 'atrás da divisória, pregada nela'}`;
    if (k) pecas.push(p);
  }
}

// folhas de correr: escolhidas (2, 3 ou 4) ou automáticas, para cada folha ficar com até FOLHA_MAX de largura
export const FOLHA_MAX = 900;
export function folhasCorrer(m, W, t = 20) {
  const n = Number(m.folhas);
  if ([2, 3, 4].includes(n)) return n;
  return Math.min(4, Math.max(2, Math.ceil((W - t) / (FOLHA_MAX - t))));
}
// móvel de correr: folhas entre as laterais, de cima da base até embaixo do tampo (menos os descontos do kit);
// a da frente rente à frente das laterais, a de trás atrás dela, com o espaço entre os trilhos
function correrModulo(m, r, ctx, id) {
  const { q, ef, P, add, avisar } = ctx, f = q.folgaPorta, t = q.transpasse;
  const W = r.x1 - r.x0 - f, nf = folhasCorrer(m, W, t), fw = (W + (nf - 1) * t) / nf;
  const dC = m.dCima > 0 ? m.dCima : 0, dB = m.dBaixo > 0 ? m.dBaixo : 0, y0 = r.y0 + dB, y1 = r.y1 - dC;
  if (y1 - y0 < 200) { avisar('Portas de correr: os descontos do kit não deixam altura para as folhas.', id); return; }
  if (fw > FOLHA_MAX + 150) avisar(`Portas de correr: folhas de ${fmt(fw)} de largura ficam pesadas e empenam; use mais folhas.`, id);
  for (let k = 0; k < nf; k++) {
    const x0 = r.x0 + f / 2 + k * (fw - t), tras = k % 2 === 0, z0 = tras ? P - 2 * ef - q.correrGap : P - ef;
    const p = add('Porta de correr', 'porta', x0, x0 + fw, y0, y1, z0, z0 + ef, '4 lados', id, ef);
    p.folhas = nf; p.abre = k === 0 ? 'E' : 'D'; p.sistema = m.sistema || 'inferior'; p.trilho = m.trilho || 'sobreposto';
    marcarPega(p, 'puxador', 'lado', { ...q, puxUn: 'concha' });
  }
  if (m.trilho === 'embutido') ctx.canais.push({ vao: id, x0: r.x0, x1: r.x1, y0: r.y0, y1: r.y1, z0: P - 2 * ef - q.correrGap, z1: P, suspensa: m.sistema === 'suspensa' });
}

// ---------- Móvel largo: divisórias e portas automáticas ----------
// vão com mais de VAO_MAX de largura ganha divisórias (o tampo e as prateleiras não aguentam vão livre maior: embarrigam);
// as partes criadas ficam marcadas (auto) e acompanham a largura; o usuário pode tirar ou pôr partes, e aí elas são dele
export const VAO_MAX = 1000, PORTA_LARG_MAX = 700, PORTAS2_MIN = 400;
const larguras = (m, padrao) => Object.fromEntries(montar(m, padrao).regioes.map(r => [r.id, r.x1 - r.x0]));
const copiaFolha = (v) => { const { id, div, filhos, tam, auto, inteira, ...resto } = JSON.parse(JSON.stringify(v)); return novoVao(resto); };
export function autoDividir(m, padrao = {}) {
  // gabinete de pia/banheiro: sem divisória automática (a hidráulica e a cuba precisam do vão livre; o fundo fica inteiro)
  if (!m.vao || m.forma || (m.pia && m.pia !== 'nao')) return;
  const e = espDivDe(m), w = larguras(m, padrao);
  const partes = (W) => Math.max(1, Math.ceil((W + e) / (VAO_MAX + e)));
  // portas das partes criadas: 1 porta se couber (dobradiça para o lado de fora), senão 2
  const portasPartes = (fs, W, n) => {
    const lp = (W - (n - 1) * e) / n;
    fs.forEach((c, k) => {
      if (!['porta', '2portas'].includes(c.frente)) return;
      c.frente = lp <= PORTA_LARG_MAX ? 'porta' : '2portas';
      if (c.frente === 'porta') { c.ladoDob = k < n / 2 ? 'E' : 'D'; delete c.autoPortas; } else c.autoPortas = true;
    });
  };
  const passo = (v) => {
    const W = w[v.id];
    if (W === undefined) return;
    if (v.div === 'v' && v.auto) {
      const n = partes(W);
      if (n === 1) { const t = v.filhos[0], id = v.id; for (const k of Object.keys(v)) delete v[k]; Object.assign(v, t, { id }); return; }
      if (v.filhos.length !== n) {
        while (v.filhos.length < n) v.filhos.push(clonarVao(v.filhos[v.filhos.length - 1]));
        v.filhos.length = n; v.tam = [];
        portasPartes(v.filhos, W, n);
      }
      return;
    }
    if (!v.div) {
      const n = partes(W);
      if (n < 2) return;
      const filhos = Array.from({ length: n }, () => copiaFolha(v)), id = v.id;
      portasPartes(filhos, W, n);
      for (const k of Object.keys(v)) delete v[k];
      Object.assign(v, novoVao({ id, div: 'v', filhos, tam: [], auto: true }));
      return;
    }
    v.filhos.forEach(passo);
  };
  passo(m.vao);
  ajustarPortas(m, padrao);
}
// porta larga demais vira 2 portas; 2 portas estreitas demais viram 1 (frente do vão ou frente inteira das partes)
export function ajustarPortas(m, padrao = {}) {
  if (!m.vao || m.forma || m.correr) return;
  const w = larguras(m, padrao);
  const passo = (v) => {
    const W = w[v.id], k = v.div ? 'inteira' : 'frente';
    // a que o sistema passou para 2 portas volta a 1 quando cabe de novo; a que o usuário escolheu só se ficar estreita demais
    if (W !== undefined && v[k] === 'porta' && W > PORTA_LARG_MAX) { v[k] = '2portas'; v.autoPortas = true; }
    else if (W !== undefined && v[k] === '2portas' && (W < PORTAS2_MIN || (v.autoPortas && W <= PORTA_LARG_MAX))) { v[k] = 'porta'; delete v.autoPortas; }
    (v.filhos || []).forEach(passo);
  };
  passo(m.vao);
}

// Pistão a gás Renna 270 mm (40 a 150 N), do guia de instalação do fabricante.
// Furação por tipo de dobradiça (C = calço: baixa 0, alta 9, super alta 15) e ângulo de abertura:
//   H = do topo da porta fechada até o centro do suporte na lateral; A = da borda da frente da lateral até o centro
//   do suporte; L = da borda de cima da porta (a das dobradiças) até o suporte na porta; o pistão fica a 15 da
//   face da lateral. Força: tabela altura da porta × peso.
// Dobradiça Blum CLIP top 107° com calço cruzado 37/32 (catálogo técnico Blum 2024/2025, págs. 81 e 153):
//   esp = quanto o braço avança para dentro do vão a partir da face da lateral (aplicação sobreposta 21,
//   meio-sobreposta 31, embutida 40); prof = do canto da frente da lateral até o fim do calço (68; braço 66/67,5);
//   calcoAlt = altura do calço (44). A de 165° ainda sem manual: usa a maior.
export const DOB = { esp: { reta: 21, curva: 31, supercurva: 40 }, prof: 68, calcoAlt: 44 };
export const PISTAO = {
  nome: 'pistão a gás 270 mm',
  lado: 15,
  pos: {
    0: { 75: [246, 100, 25], 90: [241, 90, 25], 110: [236, 80, 25] },
    9: { 75: [253, 100, 25], 90: [248, 90, 25], 110: [243, 80, 25] },
    15: { 75: [260, 100, 45], 90: [255, 90, 45], 110: [250, 80, 45] },
  },
  alturas: [300, 400, 500, 600], pesos: [2, 3, 4, 5, 6],
  forca: [[40, 40, 60, 60, 80], [60, 60, 80, 100, 120], [80, 100, 100, 120, 150], [100, 120, 150, 150, 150]],
};
// calço da dobradiça pelo tipo: reta = baixa (C0), curva = alta (C9), super curva = super alta (C15)
export const CALCO = { reta: 0, '165': 0, curva: 9, supercurva: 15 };
// força pela tabela do fabricante, interpolando entre as linhas/colunas; null fora da tabela
function forcaTabela(alt, peso) {
  const T = PISTAO, a = Math.max(alt, T.alturas[0]), p = Math.max(peso, T.pesos[0]);
  if (a > T.alturas.at(-1) || p > T.pesos.at(-1)) return null;
  const ix = (lista, v) => { let i = 0; while (i < lista.length - 2 && v > lista[i + 1]) i++; return [i, (v - lista[i]) / (lista[i + 1] - lista[i])]; };
  const [i, ti] = ix(T.alturas, a), [j, tj] = ix(T.pesos, p), F = T.forca;
  const lin = (r) => F[r][j] + (F[r][j + 1] - F[r][j]) * tj;
  return lin(i) + (lin(i + 1) - lin(i)) * ti;
}
// puxador da frente: o que o vão escolheu vale por cima do módulo/padrão. Devolve a pega interna
// (aber = puxador | gola | cava | travessa | nenhum | pulsador | passante) e a borda (cima | baixo | lado).
export function pegaDe(q, m, v = {}, { gaveta = false, h = 0, tipo = '' } = {}) {
  const o = migPega({ abertura: v.abertura, puxBorda: v.puxBorda, toque: v.toque }, m.chao);
  const pos = o.puxBorda || q.puxBorda, aber = o.abertura || q.abertura, toque = o.toque || q.toque;
  const vert = (m.chao || 0) > 0 ? 'baixo' : 'cima';
  if (pos === 'sem') return { aber: toque === 'sim' ? 'pulsador' : 'nenhum', borda: gaveta ? 'cima' : vert };
  if (pos === 'passCima' || pos === 'passBaixo') return { aber: gaveta ? 'nenhum' : 'passante', borda: pos === 'passCima' ? 'cima' : 'baixo' };
  return { aber, borda: bordaPega({ ...q, puxBorda: pos }, m, { gaveta, h, tipo, aber }) };
}
// borda onde fica a pega: automática = balcão/gaveta em cima, aéreo (fora do chão) embaixo
// automática: gaveta em cima; porta alta (armário, torre) no lado de abrir; aéreo embaixo; balcão em cima.
// basculante abre para cima: pega embaixo. Travessa e passante não vão no lado.
export function bordaPega(q, m, { gaveta = false, h = 0, tipo = '', aber = q.abertura } = {}) {
  const vert = (m.chao || 0) > 0 ? 'baixo' : 'cima';
  let b = q.puxBorda;
  if (b === 'auto') b = gaveta ? 'cima' : tipo === 'basculante' ? 'baixo' : h > 1000 ? 'lado' : vert;
  if (b === 'lado' && (gaveta || tipo === 'basculante' || aber === 'travessa' || aber === 'passante')) b = gaveta ? 'cima' : tipo === 'basculante' ? 'baixo' : vert;
  return b;
}
const NOME_BORDA = { cima: 'de cima', baixo: 'de baixo', lado: 'do lado de abrir' };
// marca a pega na frente (para a lista, a usinagem e as ferragens)
const nomePux = (p) => p.puxUn === 'alca' ? `alça ${fmt(p.puxFuro)} mm` : p.puxUn;
function marcarPega(p, aber, borda, q) {
  p.aber = aber; p.borda = borda;
  if (aber === 'passante' && p.nome === 'Frente de gaveta') { p.aber = 'nenhum'; return p; }   // gaveta não passa
  const comp = Math.round(borda === 'lado' ? p.y1 - p.y0 : p.x1 - p.x0);
  p.compPega = comp;
  if (aber === 'puxador') { p.puxUn = q.puxUn; p.puxFuro = Number(q.puxFuro) || 128; }
  const un = nomePux(p);
  const t = { cava: `cava usinada na borda ${NOME_BORDA[borda]}`,
    puxador: p.nome === 'Porta de correr' ? 'puxador concha embutido' : `puxador ${un} ${borda === 'lado' ? 'em pé, no lado de abrir' : `na borda ${NOME_BORDA[borda]}`}`,
    travessa: `puxador travessa (L em MDF) na borda ${NOME_BORDA[borda]}: frente ${fmt(q.travVao)} mais curta`,
    gola: `perfil gola ${fmt(q.golaAlt)} mm encaixado na borda ${NOME_BORDA[borda]}: chapa ${fmt(q.golaAlt)} mais curta`, passante: `porta passante: passa ${fmt(q.passante)} da caixa ${borda === 'cima' ? 'em cima' : 'embaixo'}` }[aber];
  if (t) p.obs = p.obs ? `${p.obs}; ${t}` : t;
  return p;
}

// puxador travessa: L de MDF na caixa; a frente fica mais curta e o L forma o vão da mão.
// perfil gola: perfil de alumínio encaixado na borda da própria porta; a chapa da porta fica mais curta
function canalPega(p, aber, borda, rect, ctx, vid, comL) {
  if (aber === 'puxador') return puxAvulso(p, borda, ctx, vid);
  if (aber !== 'travessa' && aber !== 'gola') return;
  const { q, add, avisar } = ctx, gola = aber === 'gola';
  const cima = borda === 'cima', zF = p.z0;
  if (gola && borda === 'lado') {
    // perfil em pé no lado de abrir da porta (armário): a chapa fica mais estreita
    const g = q.golaAlt, t = 1.5, zf1 = p.z1, abre = p.abre || (p.lado === 'E' ? 'D' : 'E');
    if (abre === 'D') p.x1 -= g; else p.x0 += g;
    const b = abre === 'D' ? p.x1 : p.x0, s = abre === 'D' ? 1 : -1, x = (a, c) => [Math.min(b + s * a, b + s * c), Math.max(b + s * a, b + s * c)];
    const pc = [['', x(0, t), zF, zf1], [' · parede', x(-10, g), zF - t, zF], [' · aba', x(g - t, g), zF - t, zf1]];
    pc.forEach(([n, [x0, x1], z0, z1], k) => { const o = add(`Perfil gola${n}`, 'metal', x0, x1, p.y0, p.y1, z0, z1, '', vid, t); o.so3d = true; if (!k) o.gola = Math.round(p.y1 - p.y0); });
    return;
  }
  if (gola) {
    const g = q.golaAlt, t = 1.5, zf1 = p.z1;
    if (cima) p.y1 -= g; else p.y0 += g;
    const b = cima ? p.y1 : p.y0, s = cima ? 1 : -1, y = (a, c) => [Math.min(b + s * a, b + s * c), Math.max(b + s * a, b + s * c)];
    // perfil em C visto de lado: base sobre a chapa, parede atrás, aba da frente (o vão da mão fica entre elas)
    const pc = [['', y(0, t), zF, zf1], [' · parede', y(-10, g), zF - t, zF], [' · aba', y(g - t, g), zF - t, zf1]];
    pc.forEach(([n, [y0, y1], z0, z1], k) => { const x = add(`Perfil gola${n}`, 'metal', p.x0, p.x1, y0, y1, z0, z1, '', vid, t); x.so3d = true; if (!k) x.gola = Math.round(p.x1 - p.x0); });
    return;
  }
  const g = q.travVao, e = ctx.ei, f = q.folgaPorta, rec = q.travFundo;
  const ext = cima ? Math.min(rect.y1, p.y1 + f / 2) : Math.max(rect.y0, p.y0 - f / 2);   // até onde vai o espelho
  if (cima) p.y1 -= g; else p.y0 += g;
  if (!comL) return;
  const dt = cima ? p.y1 : p.y0, nome = 'Travessa puxador', cls = 'caixa';
  const [h0, h1] = cima ? [dt - e, dt] : [dt, dt + e], [v0, v1] = cima ? [dt, ext] : [ext, dt];
  const a = add(nome, cls, rect.x0, rect.x1, h0, h1, zF - rec - e, zF, '1 comprimento', vid, e);
  const b = v1 - v0 > 1 ? add(`${nome} · espelho`, cls, rect.x0, rect.x1, v0, v1, zF - rec - e, zF - rec, '1 comprimento', vid, e) : null;
}

// puxador avulso no 3D (só para ver): alça, ponto ou concha a 40 da borda. Em pé: perto do lado de abrir,
// a 1000 do chão nas portas altas; deitado: no meio (gaveta, basculante) ou perto do lado de abrir (porta).
function puxAvulso(p, borda, ctx, vid) {
  if (p.nome === 'Porta de correr') return;   // correr leva concha embutida (só na lista de ferragens)
  const { add, m } = ctx, un = p.puxUn, furo = p.puxFuro;
  const comp = un === 'ponto' ? 20 : un === 'concha' ? 100 : furo + 24, larg = un === 'concha' ? 35 : un === 'ponto' ? 20 : 12;
  const proj = un === 'concha' ? 6 : 28, d = 40, z0 = p.z1, z1 = p.z1 + proj;
  const abre = p.abre || (p.lado === 'E' ? 'D' : p.lado === 'D' ? 'E' : null);
  const lim = (a, lo, hi) => Math.max(lo, Math.min(hi, a));
  let x0, x1, y0, y1;
  if (borda === 'lado') {
    const xc = abre === 'E' ? p.x0 + d : p.x1 - d, alto = p.y1 - p.y0 > 1000;
    const yc = alto ? lim(1000 - (m.chao || 0), p.y0 + comp / 2 + 50, p.y1 - comp / 2 - 50)
      : (m.chao || 0) > 0 ? p.y0 + 60 + comp / 2 : p.y1 - 60 - comp / 2;
    [x0, x1, y0, y1] = [xc - larg / 2, xc + larg / 2, yc - comp / 2, yc + comp / 2];
  } else {
    const yc = borda === 'cima' ? p.y1 - d : p.y0 + d;
    const xc = !abre ? (p.x0 + p.x1) / 2 : abre === 'E' ? p.x0 + d + comp / 2 : p.x1 - d - comp / 2;
    [x0, x1, y0, y1] = [xc - comp / 2, xc + comp / 2, yc - larg / 2, yc + larg / 2];
  }
  const o = add('Puxador', 'metal', x0, x1, y0, y1, z0, z1, '', vid, 1); o.so3d = true;
  if (x0 < p.x0 - 0.5 || x1 > p.x1 + 0.5 || y0 < p.y0 - 0.5 || y1 > p.y1 + 0.5)
    ctx.avisar(`O puxador ${nomePux(p)} não cabe na ${p.nome.toLowerCase()} de ${fmt(p.x1 - p.x0)} × ${fmt(p.y1 - p.y0)}: escolha um menor.`, vid);
  // furos passantes na frente (alça: 2 na distância escolhida; concha: 2 a 96; ponto: 1 no meio)
  const xc = (x0 + x1) / 2, yc = (y0 + y1) / 2, emPe = y1 - y0 > x1 - x0, dist = un === 'alca' ? furo : un === 'concha' ? 96 : 0;
  for (const t of dist ? [-dist / 2, dist / 2] : [0])
    ctx.furos.push({ nome: `furo do puxador ${nomePux(p)}`, eixo: 'z', em: p.z1, s: -1, a: emPe ? xc : xc + t, b: emPe ? yc + t : yc, d: 5, prof: p.z1 - p.z0, vao: vid });
}

// pistão da basculante: força SÓ pela tabela do fabricante. Porta fora da tabela (mais alta ou mais pesada) é erro:
// o usuário tira o pistão do vão e resolve por fora. Usa o MENOR número de pistões (1 sempre que der) e a menor
// força que segura. Devolve também a furação.
export function pistao(larg, alt, esp, q, calco = 0, ang = q.pistaoAng) {
  const peso = (larg / 1000) * (alt / 1000) * esp * q.densidade + (['puxador', 'gola'].includes(q.abertura) ? q.pesoPux : 0);
  const [H, L, A] = (PISTAO.pos[calco] || PISTAO.pos[0])[ang] || PISTAO.pos[0][90];
  const tab = forcaTabela(alt, peso);
  const furo0 = { H, L, A, ang, calco };
  if (tab === null) return { n: 0, F: 0, precisa: 0, peso, ...furo0, fora: true,
    erro: `porta de ${fmt(alt)} de altura e ${fmt(peso)} kg está fora da tabela do pistão (até ${PISTAO.alturas.at(-1)} de altura e ${PISTAO.pesos.at(-1)} kg). Escolha "Sem pistão" e resolva o pistão por fora.`,
    texto: `fora da tabela do pistão (${fmt(alt)} de altura, ${fmt(peso)} kg)` };
  const fonte = 'tabela do fabricante';
  const precisa = tab * (1 + (q.pistaoMargem || 0) / 100);
  const forcas = String(q.pistoes).split(/[^\d.]+/).map(Number).filter(n => n > 0).sort((a, b) => a - b);
  const min = q.pistaoLarg2 > 0 && larg > q.pistaoLarg2 ? 2 : 1;
  const base = `porta ${fmt(alt)} de altura e ${fmt(peso)} kg: precisa de ${Math.ceil(precisa)} N, ${fonte}`;
  const furo = { H, L, A, ang, calco };
  for (let n = min; n <= 2; n++) {
    const F = forcas.find(x => x * n >= precisa - 0.01);
    if (F) return { n, F, precisa, peso, ...furo, texto: `${n} ${n > 1 ? 'pistões' : 'pistão'} de ${F} N, abre ${ang}° (${base}${n === 2 && min === 2 ? `; 2 porque passa de ${q.pistaoLarg2} de largura` : ''})` };
  }
  return { n: 0, F: 0, precisa, peso, ...furo, erro: `porta pesada demais (${base}; o maior pistão é ${forcas.at(-1) || 0} N).`, texto: base };
}

// internos do vão: cabideiro, sapateira e cesto aramado (ferragem: aparece no 3D, fora da lista de chapas)
function internos(v, rect, yb, ctx, reg) {
  const { q, Pf, zc, add } = ctx, w = rect.x1 - rect.x0, prof = Pf - zc;
  const met = (nome, x0, x1, y0, y1, z0, z1, ferr) => { const p = add(nome, 'metal', x0, x1, y0, y1, z0, z1, '', v.id, 1); p.so3d = true; p.ferr = ferr; return p; };
  if (v.interno === 'cabideiro') {
    const y = rect.y1 - q.cabDist, zm = zc + prof / 2;
    const tubo = met('Cabideiro', rect.x0, rect.x1, y - 15, y, zm - 7.5, zm + 7.5, `cabideiro tubo oblongo ${Math.round(w - 2)} mm + 2 suportes`);
    for (const [em, sx] of [[rect.x0, -1], [rect.x1, 1]]) {
      ctx.ferr.push({ nome: 'Suporte do cabideiro', x0: sx < 0 ? em : em - 10, x1: sx < 0 ? em + 10 : em, y0: y - 30, y1: y + 10, z0: zm - 20, z1: zm + 20, vao: v.id, dono: tubo });
      for (const t of [-12, 12]) ctx.furos.push({ nome: 'furo do suporte do cabideiro', eixo: 'x', em, s: sx, a: y - 10, b: zm + t, d: 4, prof: 10, vao: v.id });
    }
  } else if (v.interno === 'sapateira') {
    const n = v.qtd > 0 ? Math.floor(v.qtd) : Math.max(1, Math.floor((rect.y1 - yb) / q.sapPasso));
    for (let k = 0; k < n; k++) {
      const y = yb + 40 + k * q.sapPasso;
      // inclinada: barra da frente baixa e a de trás alta
      met('Sapateira', rect.x0 + 5, rect.x1 - 5, y, y + 10, Pf - 60, Pf - 50, null);
      met('Sapateira', rect.x0 + 5, rect.x1 - 5, y + 90, y + 100, zc + 30, zc + 40, `sapateira aramada ${Math.round(w)} mm (prof. ${Math.round(Math.min(prof, 400))})`);
    }
  } else if (v.interno === 'colmeia' || v.interno === 'adega') {
    // colmeia: grade de nichos. Divisória repartida = prateleiras inteiras e divisórias cortadas entre elas;
    // prateleira repartida = divisórias inteiras e prateleiras cortadas. Adega: grade de nichos de garrafa (cela quadrada).
    const e = ctx.ei, ed = ctx.ed, H = rect.y1 - yb, adega = v.interno === 'adega', cel = v.cel > 0 ? v.cel : 100;
    const nx = adega ? Math.max(1, Math.floor((w + ed) / (cel + ed))) : Math.max(1, Math.floor(v.colX || 3));
    const ny = adega ? Math.max(1, Math.floor((H + e) / (cel + e))) : Math.max(1, Math.floor(v.colY || 3));
    const cw = (w - (nx - 1) * ed) / nx, ch = (H - (ny - 1) * e) / ny;
    if (cw < 60 || ch < 60) { ctx.avisar(`${adega ? 'Adega' : 'Colmeia'}: nichos pequenos demais (${fmt(cw)} × ${fmt(ch)}).`, v.id); return; }
    const z1 = (ctx.zFrente ?? Pf) - q.recuoDiv, nome = adega ? 'Adega' : 'Colmeia', tipo = adega ? 'prat' : (v.colTipo || 'div');
    const xs = (c) => rect.x0 + c * (cw + ed), ys = (l) => yb + l * (ch + e);
    if (tipo === 'div') {
      for (let l = 1; l < ny; l++) add(`${nome} · prateleira`, 'caixa', rect.x0, rect.x1, ys(l) - e, ys(l), zc, z1, '1 comprimento', v.id, e);
      for (let l = 0; l < ny; l++) for (let c = 1; c < nx; c++) add(`${nome} · divisória`, 'caixa', xs(c) - ed, xs(c), ys(l), ys(l) + ch, zc, z1, '1 comprimento', v.id, ed);
    } else {
      for (let c = 1; c < nx; c++) add(`${nome} · divisória`, 'caixa', xs(c) - ed, xs(c), yb, rect.y1, zc, z1, '1 comprimento', v.id, ed);
      for (let c = 0; c < nx; c++) for (let l = 1; l < ny; l++) add(`${nome} · prateleira`, 'caixa', xs(c), xs(c) + cw, ys(l) - e, ys(l), zc, z1, '1 comprimento', v.id, e);
    }
    reg.alturas = Array.from({ length: ny }, (_, l) => [ys(l), ys(l) + ch]);
    if (adega) reg.garrafas = nx * ny;
  } else if (v.interno === 'pano') {
    // porta-pano: varões deslizantes presos na lateral, atrás da porta
    const y = rect.y1 - 60;
    // lado (olhando o móvel de frente): direito por padrão ou esquerdo
    const esq = v.ladoPano === 'E', xp = esq ? rect.x0 + 10 : rect.x1 - 70;
    met('Porta-pano', xp, xp + 60, y - 30, y, zc + 20, Pf - 20, `porta-pano deslizante (${fmt(Math.min(500, Math.floor((prof - 30) / 50) * 50))} mm), na lateral ${esq ? 'esquerda' : 'direita'} do vão (olhando de frente)`);
  } else if (v.interno === 'eletro') {
    // nicho de forno ou micro-ondas de embutir: medidas do nicho do manual do aparelho (as digitadas) ou as comuns
    const T = ELETRO[v.eletro] || ELETRO.forno, nl = v.eL > 0 ? v.eL : T.L, na = v.eA > 0 ? v.eA : T.A, np = v.eP > 0 ? v.eP : T.P;
    // o fundo leva recorte atrás do aparelho (ventilação): a profundidade conta até a parede
    const H = rect.y1 - yb, pp = Pf;
    if (w < nl || H < na || pp < np) ctx.avisar(`${T.nome} do vão: o nicho pede ${fmt(nl)} × ${fmt(na)} × ${fmt(np)} e o vão tem ${fmt(w)} × ${fmt(H)} × ${fmt(pp)} (até a parede).`, v.id);
    if (v.frente && v.frente !== 'nenhuma') ctx.avisar(`${T.nome}: deixe o vão sem frente (o aparelho fica à mostra).`, v.id);
    // desenhado no máximo do tamanho do vão (o aviso acima já diz quando não cabe)
    const dl = Math.min(nl, w), da = Math.min(na, H);
    const ap = met(T.nome, rect.x0 + (w - dl) / 2 + 2, rect.x0 + (w + dl) / 2 - 2, yb + 2, yb + da - 2, Math.max(zc + 1, Pf - np + 2), Pf + (T.sai || 0), null);
    ap.aparelho = { x0: rect.x0, x1: rect.x1, y0: yb, y1: yb + na };
    reg.eletro = `${T.nome} (nicho ${fmt(nl)} × ${fmt(na)} × ${fmt(np)})`;
  } else if (v.interno === 'aramado') {
    const n = v.qtd > 0 ? Math.floor(v.qtd) : 1, h = q.aramAlt;
    for (let k = 0; k < n; k++) {
      const y0 = yb + 10 + k * (h + 30);
      const z0 = Pf - Math.min(500, Math.floor((prof - 10) / 50) * 50), z1 = Pf - 5;
      met('Cesto aramado', rect.x0 + 13, rect.x1 - 13, y0, y0 + 4, z0, z1, null);
      met('Cesto aramado', rect.x0 + 13, rect.x1 - 13, y0, y0 + h, z1 - 4, z1, `cesto aramado ${Math.round(w)} × ${Math.round(z1 - z0)} × ${h} com corrediça`);
      met('Cesto aramado', rect.x0 + 13, rect.x1 - 13, y0, y0 + h, z0, z0 + 4, null);
    }
  }
}

const fmt = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
// nicho comum de eletro de embutir (L × A × P livres); o certo é a medida do manual do aparelho, que o usuário digita
export const ELETRO = {
  forno: { nome: 'Forno de embutir', L: 560, A: 590, P: 550, sai: 20 },
  micro: { nome: 'Micro-ondas de embutir', L: 560, A: 380, P: 400, sai: 20 },
};

// alturas das frentes de gaveta (de cima para baixo): digitadas ficam fixas, as vazias dividem o resto
// espaços livres de um vão com n prateleiras soltas (o 1º é o de cima); h = altura útil, e = espessura
export function espacosPrat(v, h, n, e) {
  const { lens, livre, soma } = dividir(h, n + 1, (v.pAlturas || []).slice(0, n + 1), e);
  return { hs: lens, livre, soma };
}
export function alturasFrentes(v, capaH, f) {
  const n = Math.max(1, Math.floor(v.gav || 1));
  const { lens, livre, soma } = dividir(capaH - f * n + f * (n - 1), n, v.gAlturas, f);
  return { hs: lens, total: livre, soma };
}
// comprimento da corrediça: o maior múltiplo de 50 que cabe entre o fundo e a frente
export function corredica(P, zf) { return Math.min(G.corrMax, Math.floor((P - zf - G.folgaFundoCaixa) / 50) * 50); }

function gavetas(v, rect, capa, ctx, cam) {
  const { q, Pf: P, zc: zf, add, avisar, ef } = ctx, f = q.folgaPorta, g = q.gEsp, fe = q.gFundoEsp;
  const n = Math.max(1, Math.floor(v.gav || 1));
  const { hs, total, soma } = alturasFrentes(v, capa.y1 - capa.y0, f);
  const nome = nomeVao(cam);
  const corr = corredica(P, zf);
  const fl = folgaLado(q), largCx = rect.x1 - rect.x0 - 2 * fl;
  const erro = (t) => { avisar(t, v.id); return true; };
  if (Math.abs(soma - total) > 0.5) { erro(`Gavetas do ${nome}: as frentes somam ${fmt(soma)}; precisam somar ${fmt(total)} (deixe alguma em branco).`); return; }
  // altura real de cada caixa: frente − folga, limitada ao espaço (oculta: 14 embaixo e 7 em cima, manual Blum)
  const oc = q.gCorr === 'oculta';
  const fb = oc ? OCULTA.folgaBaixo : G.folgaBaixo, fc = oc ? OCULTA.folgaCima : G.folgaBaixo, minCx = oc ? q.gMinCaixaOc : q.gMinCaixa;
  const caixas = [];
  const { aber: gAber, borda: gBorda } = pegaDe(q, ctx.m, v, { gaveta: true });
  const canal = gAber === 'travessa' ? q.travVao + ctx.ei : 0;   // a gola fica na própria frente
  const cCima = gBorda === 'cima' ? canal : 0, cBaixo = gBorda === 'baixo' ? canal : 0;
  for (let k = 0, topo = capa.y1 - f / 2; k < n; k++) {
    const fy1 = topo, fy0 = topo - hs[k]; topo = fy0 - f;
    const cy0 = Math.max(fy0, rect.y0) + fb + cBaixo, cy1 = Math.min(Math.min(fy1, rect.y1) - fc - cCima, cy0 + hs[k] - q.gFolgaAlt - cCima - cBaixo);
    caixas.push({ fy0, fy1, cy0, cy1 });
  }
  let semCaixa = false;
  const menor = Math.min(...caixas.map(c => c.cy1 - c.cy0));
  if (corr < G.corrMin) semCaixa = erro(`Gavetas do ${nome}: profundidade pequena demais para corrediça (mínimo ${G.corrMin}).`);
  else if (menor < minCx) semCaixa = erro(`Gavetas do ${nome}: a caixa mais baixa fica com ${fmt(menor)}; o mínimo do padrão para corrediça ${oc ? 'oculta' : 'telescópica'} é ${fmt(minCx)}.`);
  else if (largCx < 2 * g + 50) semCaixa = erro(`Gavetas do ${nome}: vão estreito demais.`);
  else if (oc && g > 19) semCaixa = erro('Corrediça oculta aceita lateral de gaveta de até 19 mm (padrão da fábrica).');
  else if (oc && (q.gFundo !== 'rasgo' || q.gFundoDist < OCULTA.fundoMin)) semCaixa = erro(`Corrediça oculta: o fundo da gaveta vai em rasgo a pelo menos ${OCULTA.fundoMin} mm da borda de baixo (padrão da fábrica).`);
  else if (q.gFundo !== 'pregado' && fe > 18) semCaixa = erro('Fundo de gaveta grosso em rasgo/rebaixo: use fundo pregado (padrão da fábrica).');

  // com erro a caixa ainda aparece no 3D (só para visualizar: so3d = fora da lista de peças)
  const addC = (...a) => { const p = add(...a); if (semCaixa) p.so3d = true; return p; };
  const profCx = Math.max(100, corr - (q.gCorr === 'oculta' ? OCULTA.encurta : 0));
  const x0 = rect.x0 + fl, x1 = x0 + largCx, z1 = P - 1, z0 = z1 - profCx;
  const r = q.fundoProf - 1;
  for (let k = 0; k < n; k++) {
    const { fy0, fy1 } = caixas[k], cy0 = caixas[k].cy0, cy1 = Math.max(cy0 + 30, caixas[k].cy1);
    const fr = marcarPega(add('Frente de gaveta', 'porta', capa.x0 + f / 2, capa.x1 - f / 2, fy0, fy1, P, P + ef, '4 lados', v.id, ef), gAber, gBorda, { ...q, puxUn: v.puxUn || q.puxUn, puxFuro: v.puxFuro || q.puxFuro });
    canalPega(fr, gAber, gBorda, rect, ctx, v.id, true);
    let py0 = cy0, fy = null, fz0 = z0 + g - r;
    if (q.gFundo === 'pregado') { addC('Gaveta · fundo', 'fundo', x0, x1, cy0, cy0 + fe, z0, z1, '', v.id, fe); py0 = cy0 + fe; }
    else {
      fy = q.gFundo === 'rebaixo' ? cy0 : cy0 + q.gFundoDist;
      if (q.gTraseira === 'sobre') fz0 = z0;
      addC('Gaveta · fundo', 'fundo', x0 + g - r, x1 - g + r, fy, fy + fe, fz0, z1 - g + r, '', v.id, fe);
    }
    const ty0 = q.gTraseira === 'sobre' && fy !== null ? fy + fe : py0;
    addC('Gaveta · lateral', 'gaveta', x0, x0 + g, py0, cy1, z0, z1, '1 comprimento', v.id, g);
    addC('Gaveta · lateral', 'gaveta', x1 - g, x1, py0, cy1, z0, z1, '1 comprimento', v.id, g);
    addC('Gaveta · contra frente', 'gaveta', x0 + g, x1 - g, py0, cy1, z1 - g, z1, '', v.id, g);
    if (!semCaixa) corrFerr(ctx, rect.x0, rect.x1, x0, x1, cy0, z0, P, oc, v.id);
    addC('Gaveta · contra fundo', 'gaveta', x0 + g, x1 - g, ty0, cy1, z0, z0 + g, '', v.id, g);
  }
}

// volume e furos de um par de corrediças: telescópica do lado da gaveta (45 de altura), oculta embaixo dela
function corrFerr(ctx, f0, f1, x0, x1, cy0, z0, z1, oc, vid) {
  for (const [a, b, em, sx] of [[f0, x0, f0, -1], [x1, f1, f1, 1]]) {
    const vol = oc ? { x0: Math.min(a, b), x1: Math.max(a, b) + (sx < 0 ? 30 : 0) - (sx > 0 ? 30 : 0), y0: cy0 - OCULTA.folgaBaixo, y1: cy0 }
      : { x0: Math.min(a, b), x1: Math.max(a, b), y0: cy0, y1: cy0 + 45 };
    if (oc) { vol.x0 = sx < 0 ? f0 : x1 - 30; vol.x1 = sx < 0 ? x0 + 30 : f1; }
    ctx.ferr.push({ nome: 'Corrediça', ...vol, z0, z1, vao: vid });
    const yf = oc ? cy0 - 7 : cy0 + 22.5;
    for (const z of [z1 - 37, z0 + 37]) ctx.furos.push({ nome: 'furo da corrediça', eixo: 'x', em, s: sx, a: yf, b: z, d: 4, prof: 10, vao: vid });
  }
}

// gavetas internas (atrás da porta): sem frente de fora; a contra frente é a frente; afastadores nas laterais do vão
// para a gaveta passar pela dobradiça. Ficam embaixo, uma em cima da outra.
function gavetasInternas(v, rect, ni, ctx, cam) {
  const { q, Pf, zc, add, avisar } = ctx, g = q.gEsp, fe = q.gFundoEsp;
  const nome = nomeVao(cam), af = q.afastEsp > 0 ? q.afastEsp : 0;
  const zFrente = Pf - 5;                                   // 5 atrás da porta
  const corr = corredica(zFrente, zc);
  const fl = folgaLado(q), largCx = rect.x1 - rect.x0 - 2 * af - 2 * fl;
  const hCx = q.gIntAlt - 30;                               // 30 livres para tirar a gaveta
  let so = false;
  const erro = (t) => { avisar(t, v.id); so = true; };
  if (ni * q.gIntAlt > rect.y1 - rect.y0) erro(`Gavetas internas do ${nome}: não cabem ${ni} de ${fmt(q.gIntAlt)} no vão.`);
  else if (corr < G.corrMin) erro(`Gavetas internas do ${nome}: profundidade pequena demais para corrediça.`);
  else if (hCx < (q.gCorr === 'oculta' ? q.gMinCaixaOc : q.gMinCaixa)) erro(`Gavetas internas do ${nome}: altura pequena demais para a caixa.`);
  else if (largCx < 2 * g + 50) erro(`Gavetas internas do ${nome}: vão estreito demais.`);
  const addC = (...a) => { const p = add(...a); if (so) p.so3d = true; return p; };
  const z1 = zFrente, z0 = z1 - Math.max(100, corr - (q.gCorr === 'oculta' ? OCULTA.encurta : 0));
  const x0 = rect.x0 + af + fl, x1 = x0 + largCx, r = q.fundoProf - 1;
  for (let k = 0; k < ni; k++) {
    const cy0 = rect.y0 + k * q.gIntAlt + G.folgaBaixo, cy1 = cy0 + hCx;
    if (af && q.afastAlt > 0) {
      const ay = cy0 + Math.max(0, (hCx - q.afastAlt) / 2);
      addC('Afastador', 'caixa', rect.x0, rect.x0 + af, ay, ay + q.afastAlt, z0, z1, '', v.id, af);
      addC('Afastador', 'caixa', rect.x1 - af, rect.x1, ay, ay + q.afastAlt, z0, z1, '', v.id, af);
    }
    const fy = q.gFundo === 'pregado' ? cy0 : q.gFundo === 'rebaixo' ? cy0 : cy0 + q.gFundoDist;
    const py0 = q.gFundo === 'pregado' ? cy0 + fe : cy0;
    if (q.gFundo === 'pregado') addC('Gaveta · fundo', 'fundo', x0, x1, cy0, cy0 + fe, z0, z1, '', v.id, fe);
    else addC('Gaveta · fundo', 'fundo', x0 + g - r, x1 - g + r, fy, fy + fe, z0 + g - r, z1 - g + r, '', v.id, fe);
    addC('Gaveta · lateral', 'gaveta', x0, x0 + g, py0, cy1, z0, z1, '1 comprimento', v.id, g);
    addC('Gaveta · lateral', 'gaveta', x1 - g, x1, py0, cy1, z0, z1, '1 comprimento', v.id, g);
    addC('Gaveta interna · frente', 'gaveta', x0 + g, x1 - g, py0, cy1, z1 - g, z1, '1 comprimento', v.id, g);
    if (!so) corrFerr(ctx, rect.x0 + af, rect.x1 - af, x0, x1, cy0, z0, z1, q.gCorr === 'oculta', v.id);
    addC('Gaveta · contra fundo', 'gaveta', x0 + g, x1 - g, py0, cy1, z0, z0 + g, '', v.id, g);
  }
  return rect.y0 + ni * q.gIntAlt;
}

// largura das travessas do tampo: o usuário digita; vai de 50 até a metade da profundidade − 50
export const TRAV_MIN = 50;
export const limTrav = (P) => ({ min: TRAV_MIN, max: Math.floor(P / 2 - 50) });
export function largTrav(v, P) {
  const { min, max } = limTrav(P);
  if (!(v > 0)) v = PADRAO.travessa;
  return max < min ? min : Math.min(max, Math.max(min, v));
}

// avisos do módulo inteiro (medidas básicas + o que a montagem encontrou)
export function problemas(m, padrao = {}) {
  const e = [], ok = (v) => Number.isFinite(v) && v > 0, q = cfg(m, padrao);
  if (!ok(m.L) || !ok(m.A) || !ok(m.P)) return ['Preencha largura, altura e profundidade.'];
  if (SIMPLES.includes(m.forma)) {
    if (m.forma === 'mesa' && m.A < 300) e.push('Mesa baixa demais.');
    if (m.forma === 'cama' && !(m.cL > 0 && m.cC > 0)) e.push('Escolha o colchão ou digite a medida dele.');
    if (m.forma === 'diagonal' && !ok(m.L2)) e.push('Preencha a medida na outra parede.');
    return e.length ? e : montar(m, padrao).avisos;
  }
  if (m.L < 2 * m.esp + 50) e.push('Largura pequena demais para as laterais.');
  if (m.A < (m.rodape || 0) + 2 * m.esp + 50) e.push('Altura pequena demais (rodapé + base + tampo).');
  const Pc = profCaixa(m, padrao);   // caixa, sem a frente
  if (Pc < q.travessa + 50) e.push('Profundidade pequena demais.');
  if (m.tampo === 'travessas' && limTrav(Pc).max < TRAV_MIN) e.push(`Profundidade pequena demais para tampo com travessas (mínimo ${fmt(4 * TRAV_MIN + m.P - Pc)} mm).`);
  if (m.tampo === 'travessas' && m.travF === 'empe' && m.A < (m.rodape || 0) + m.esp + largTrav(q.travessa, Pc) + 50) e.push('Altura pequena demais para a travessa em pé.');
  if (m.forma === 'L') {
    if (!ok(m.L2)) e.push('Preencha a medida na outra parede.');
    else if (m.L < m.P + 150 || m.L2 < m.P + 150) e.push('Canto em L: cada lado precisa ter pelo menos 150 a mais que a profundidade.');
  }
  if (e.length) return e;
  return montar(m, padrao).avisos;
}

// medidas de corte: comprimento × largura. Madeirado: comprimento = no sentido do veio (2750 da chapa); cor lisa: o maior lado
export function medidas(p) {
  const n = (k) => Math.round((p[k + '1'] - p[k + '0']) * 10) / 10, e = eixosCorte(p);
  return { c: n(e.c), l: n(e.l) };
}

// frentes à vista (portas, frentes de gaveta, frente cega): largura, altura e o meio da face, para mostrar as medidas
export function frentesDe(m, pecas) {
  return pecas.filter(p => p.cls === 'porta' && p.nome !== 'Ripa').map(p => {
    const alt = p.y1 - p.y0, y = (p.y0 + p.y1) / 2;
    if (p.diag) { const { a, b } = p.diag; return { p, larg: p.x1 - p.x0, alt, y, x: (a[0] + b[0]) / 2, z: (a[1] + b[1]) / 2 + p.esp }; }
    const lado = p.x1 - p.x0 <= p.esp + 0.01 && p.z1 - p.z0 > p.esp;   // porta virada para o lado (canto em L)
    return lado ? { p, lado, larg: p.z1 - p.z0, alt, y, x: m.ladoL === 'E' ? p.x1 + 2 : p.x0 - 2, z: (p.z0 + p.z1) / 2 }
      : { p, larg: p.x1 - p.x0, alt, y, x: (p.x0 + p.x1) / 2, z: p.z1 + 2 };
  });
}

// ferragens do módulo: um par de corrediça por gaveta
export function ferragens(m, padrao = {}) {
  const q = cfg(m, padrao), { pecas } = montar(m, padrao), out = [];
  if (SIMPLES.includes(m.forma)) {
    const fr = {};
    for (const p of pecas) if (p.ferr) fr[p.ferr] = (fr[p.ferr] || 0) + 1;
    for (const [t, n] of Object.entries(fr)) out.push(`${n} ${t}`);
    // fixação: mesa (2 pés + saia) e cama (laterais na cabeceira e na peseira, travessa central)
    const pontos = m.forma === 'mesa' && m.pes !== 'metal' ? 8 : m.forma === 'cama' ? 8 + (pecas.some(p => p.nome === 'Travessa central') ? 4 : 0) : 0;
    if (pontos && q.fixCaixa !== 'sem') out.push(`${pontos} ${q.fixCaixa === 'minifix' ? 'minifix' : 'parafusos 4,0 × 40'}`);
    if (m.forma === 'painel') out.push('fixação do painel na parede (parafuso e bucha 8 ou cantoneira oculta)');
    if (m.forma === 'mesa') for (const g of gaveteirosMesa(m, padrao)) for (const t of ferragens(g.sub, padrao)) out.push(`gaveteiro ${g.lado === 'E' ? 'esquerdo' : 'direito'}: ${t}`);
    if (m.forma === 'diagonal' && pecas.some(p => p.nome === 'Porta')) {
      const h = pecas.find(p => p.nome === 'Porta'), nd = h.y1 - h.y0 <= 900 ? 2 : 3;
      out.push(`${nd} dobradiças para porta em ângulo de 45° (modelo e calço pelo manual do fabricante)`);
      const soltas = pecas.filter(p => p.nome === 'Prateleira').length;
      if (soltas) out.push(`${soltas * 4} suportes de prateleira`);
      // base e tampo presos nas 2 laterais
      if (q.fixCaixa !== 'sem') out.push(`${2 * 2 * (m.P > 400 ? 3 : 2)} ${q.fixCaixa === 'minifix' ? 'minifix' : 'parafusos 4,0 × 40'}`);
    }
    return out;
  }
  const so = pecas.filter(p => !p.so3d), conta = (re) => so.filter(p => re.test(p.nome)).length;
  const frentes = conta(/^Frente de gaveta/), internas = conta(/^Gaveta interna · frente/);
  const lat = so.find(p => p.nome === 'Gaveta · lateral');
  if (internas && lat) out.push(`${internas} par${internas > 1 ? 'es' : ''} de corrediça ${q.gCorr === 'oculta' ? 'oculta' : 'telescópica'} para gaveta interna`);
  if (frentes && lat) out.push(`${frentes} par${frentes > 1 ? 'es' : ''} de corrediça ${q.gCorr === 'oculta' ? 'oculta' : 'telescópica'} ${Math.round((lat.z1 - lat.z0 + (q.gCorr === 'oculta' ? OCULTA.encurta : 0)) / 50) * 50} mm, abertura ${q.gAbertura}`);
  const gavPush = so.filter(p => p.nome === 'Frente de gaveta' && p.aber === 'pulsador').length;
  if (gavPush) out.push(`(${gavPush === frentes ? 'corrediças' : `${gavPush} pares de corrediça`} com abertura por toque, push)`);
  // dobradiças por tipo (2 até 900 de altura, 3 até 1600, 4 até 2100)
  const NOME_DOB = { reta: ['reta', 'retas'], curva: ['curva', 'curvas'], supercurva: ['super curva', 'super curvas'], '165': ['de 165°', 'de 165°'] };
  const porTipo = {};
  for (const p of so) if (p.dob) {
    const k = `${p.dob}|${p.aber === 'pulsador' || q.dobAmort === 'nao' ? 'sem amortecedor' : 'com amortecedor'}`;
    porTipo[k] = (porTipo[k] || 0) + p.nDob;
  }
  for (const [k, n] of Object.entries(porTipo)) { const [t, amort] = k.split('|'); out.push(`${n} dobradiça${n > 1 ? 's' : ''} ${NOME_DOB[t][n > 1 ? 1 : 0]} ${amort}, calço único (caneco 35)`); }
  // pistões: cada basculante com a conta exata
  for (const p of so) if (p.pistao?.n) out.push(`${p.pistao.n} ${p.pistao.n > 1 ? 'pistões' : 'pistão'} a gás ${p.pistao.F} N (basculante ${fmt(p.x1 - p.x0)} × ${fmt(p.y1 - p.y0)}, ${fmt(p.pistao.peso)} kg)`);
  // portas de correr: um kit por vão
  const folhas = so.filter(p => p.nome === 'Porta de correr');
  for (const vid of [...new Set(folhas.map(p => p.vao))]) {
    const fs = folhas.filter(p => p.vao === vid), w = Math.max(...fs.map(p => p.x1)) - Math.min(...fs.map(p => p.x0));
    const susp = fs[0].sistema === 'suspensa', emb = fs[0].trilho === 'embutido' ? ' embutido' : ' sobreposto';
    out.push(susp
      ? `1 kit porta de correr suspensa ${fs.length} folhas: trilho superior${emb} ${Math.round(w)} mm, ${fs.length * 2} carrinhos e guia inferior`
      : `1 kit porta de correr ${fs.length} folhas: trilho superior e inferior${emb} ${Math.round(w)} mm, ${fs.length * 2} roldanas`);
  }
  // vidro: portas de perfil (com as dobradiças próprias) e prateleiras
  const perfis = pecas.filter(p => p.vidro === 'perfil'), med = (p) => `${fmt(p.x1 - p.x0)} × ${fmt(p.y1 - p.y0)}`;
  const agrupa = (lista, f) => { const g = {}; for (const p of lista) g[f(p)] = (g[f(p)] || 0) + 1; return Object.entries(g); };
  for (const [t, n] of agrupa(perfis, med)) out.push(`${n} porta${n > 1 ? 's' : ''} de perfil de alumínio com vidro ${VIDRO_PORTA} mm, ${t} (perfil e vidro pelo fornecedor)`);
  const dobP = perfis.reduce((s, p) => s + (p.nDob || 0), 0);
  if (dobP) out.push(`${dobP} dobradiça${dobP > 1 ? 's' : ''} para porta de perfil de alumínio (do fornecedor do perfil)`);
  const pvs = pecas.filter(p => p.vidro === 'prat');
  for (const [t, n] of agrupa(pvs, p => `${fmt(p.x1 - p.x0)} × ${fmt(p.z1 - p.z0)}`)) out.push(`${n} prateleira${n > 1 ? 's' : ''} de vidro ${VIDRO_PRAT} mm, ${t}, bordas lapidadas`);
  if (pvs.length) out.push(`${pvs.length * 4} suportes para prateleira de vidro`);
  // pega das frentes
  const abrir = so.filter(p => /^Porta( basculante)?$|^Frente de gaveta/.test(p.nome));
  const pul = abrir.filter(p => p.aber === 'pulsador' && !/gaveta/.test(p.nome)).reduce((s, p) => s + (p.y1 - p.y0 > 1400 ? 2 : 1), 0);
  if (pul) out.push(`${pul} pulsador${pul > 1 ? 'es' : ''} (fecho toque) para porta`);
  const pux = {};
  for (const p of abrir.filter(p => p.aber === 'puxador')) pux[nomePux(p)] = (pux[nomePux(p)] || 0) + 1;
  for (const [n, c] of Object.entries(pux)) out.push(`${c} puxador${c > 1 ? 'es' : ''} ${n}`);
  const concha = folhas.filter(p => p.aber === 'puxador').length;
  if (concha) out.push(`${concha} puxador${concha > 1 ? 'es' : ''} concha (porta de correr)`);
  const golas = pecas.filter(p => p.gola);
  if (golas.length) out.push(`perfil gola ${fmt(q.golaAlt)} mm: ${golas.length} peça${golas.length > 1 ? 's' : ''}, ${fmt(golas.reduce((s, p) => s + p.gola, 0) / 1000)} m (${golas.map(p => p.gola).join(' + ')} mm)`);
  // internos (cabideiro, sapateira, aramado)
  const ferr = {};
  for (const p of pecas) if (p.ferr) ferr[p.ferr] = (ferr[p.ferr] || 0) + 1;
  for (const [t, n] of Object.entries(ferr)) out.push(`${n} ${t}`);
  // fixação da caixa: cada encontro de peça com a lateral/divisória leva 2 pontos (3 se tiver mais de 400 de fundo)
  if (q.fixCaixa !== 'sem') {
    let pontos = 0;
    for (const p of so) {
      if (!/^(Base|Tampo|Travessa|Divisória|Prateleira fixa|Travessa de reforço)/.test(p.nome)) continue;
      const prof = /Travessa/.test(p.nome) ? Math.min(p.z1 - p.z0, p.y1 - p.y0) : p.z1 - p.z0;
      pontos += 2 * (prof > 400 ? 3 : prof > 150 ? 2 : 1);
    }
    const tipos = { minifix: ['minifix', 'cavilhas 8 × 30'], parafuso: ['parafusos 4,0 × 40'], parafusoCav: ['parafusos 4,0 × 40', 'cavilhas 8 × 30'], cavilha: ['cavilhas 8 × 30'], vb: ['VB'] }[q.fixCaixa];
    for (const t of tipos) out.push(`${pontos} ${t}`);
  }
  const soltas = conta(/^Prateleira$/);
  if (soltas) out.push(`${soltas * 4} suportes de prateleira: ${NOMES_PADRAO.fixPrat[q.fixPrat].toLowerCase()}`);
  return out;
}
