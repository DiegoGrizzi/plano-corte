// Desenhos das opções do Ambiente 3D: cada escolha mostra um esquema simples do que ela faz no móvel.
// Chave = "campo:valor". A peça que a opção muda fica em azul.
const MAD = '#e9dcc3', LINHA = '#6b5d45', AZ = '#cfe0fb', AZL = '#1f6feb', CLARO = '#f6f1e7';
const r = (x, y, w, h, dest = false, fill) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill || (dest ? AZ : MAD)}" stroke="${dest ? AZL : LINHA}" stroke-width="1"/>`;
const tr = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${LINHA}" stroke-width="1" stroke-dasharray="2 2"/>`;
const bola = (x, y) => `<circle cx="${x}" cy="${y}" r="1.3" fill="${LINHA}"/>`;
const svg = (dentro, vista) => `<svg viewBox="0 0 60 48" xmlns="http://www.w3.org/2000/svg">${dentro}${vista ? `<text x="30" y="47" font-size="5" text-anchor="middle" fill="#8a7f6c">${vista}</text>` : ''}</svg>`;

// vista de cima: laterais e a borda da frente embaixo
const cimaLat = (yf = 38) => r(8, 4, 4, yf - 4) + r(48, 4, 4, yf - 4);
// vista de lado: lateral clara (frente à direita)
const lado = () => r(8, 4, 44, 36, false, CLARO);

// caixa vista de frente, sem frentes (fundo claro atrás)
const caixaF = () => r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(12, 4, 36, 4) + r(12, 38, 36, 4) + r(12, 8, 36, 30, false, CLARO);
// canto da caixa de frente (lateral + base) para mostrar a fixação
const canto = () => r(10, 6, 8, 34) + r(18, 32, 34, 8);
const cav = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#fff" stroke="${AZL}" stroke-width="1"/>`;
const paraf = (x, y) => `<line x1="${x}" y1="${y}" x2="${x + 16}" y2="${y}" stroke="${AZL}" stroke-width="2"/><line x1="${x}" y1="${y - 3}" x2="${x}" y2="${y + 3}" stroke="${AZL}" stroke-width="2"/>`;
const minifix = (x, y) => `<circle cx="${x}" cy="${y}" r="3.2" fill="#fff" stroke="${AZL}" stroke-width="1.2"/><line x1="${x - 8}" y1="${y}" x2="${x - 3}" y2="${y}" stroke="${AZL}" stroke-width="1.5"/>`;
const prat = () => r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(13, 20, 34, 3);

const porta1 = (x, w) => r(x, 5, w, 34, true);
const caixaCor = (d) => r(8, 4, 4, 38, d === 'corCaixa') + r(48, 4, 4, 38, d === 'corCaixa') + r(12, 4, 36, 4, d === 'corCaixa') + r(12, 38, 36, 4, d === 'corCaixa')
  + r(12, 8, 36, 30, d === 'corFundo', d === 'corFundo' ? null : CLARO);
const setas = (deitado) => [0, 1, 2].map(i => deitado ? `<path d="M14 ${13 + i * 9} h30 m-3 -3 l3 3 -3 3" stroke="${AZL}" fill="none"/>` : `<path d="M${19 + i * 11} 35 v-26 m-3 3 l3 -3 3 3" stroke="${AZL}" fill="none"/>`).join('');
export const DESENHOS = {
  // grupos de cor (o que fica azul é o que recebe a cor) e sentido do veio das frentes
  'grupo:corCaixa': svg(caixaCor('corCaixa')),
  'grupo:corFrente': svg(caixaCor('') + r(9, 5, 20.5, 36, true) + r(30.5, 5, 20.5, 36, true)),
  'grupo:corPrat': svg(caixaCor('') + r(12, 17, 36, 3, true) + r(12, 27, 36, 3, true)),
  'grupo:corFundo': svg(caixaCor('corFundo')),
  'grupo:corGaveta': svg(caixaCor('') + r(14, 12, 32, 3, true) + r(14, 10, 3, 12, true) + r(43, 10, 3, 12, true) + r(14, 27, 32, 3, true) + r(14, 25, 3, 12, true) + r(43, 25, 3, 12, true)),
  'veioFrente:v': svg(r(9, 5, 42, 34) + setas(false), 'de frente'),
  'veioFrente:h': svg(r(9, 5, 42, 34) + setas(true), 'de frente'),
  'frente:correr': svg(r(8, 5, 24, 34, true) + r(28, 7, 24, 32, false, AZ) + `<path d="M36 22 h10 m-3 -3 l3 3 -3 3" stroke="${AZL}" fill="none"/>`, 'de frente'),
  'frente:basculante': svg(r(9, 18, 42, 21, false, CLARO) + `<path d="M9 8 L51 8 L51 16 L9 16 Z" fill="${AZ}" stroke="${AZL}" transform="skewX(-12) translate(4 0)"/><path d="M30 26 v-8 m-3 3 l3 -3 3 3" stroke="${AZL}" fill="none"/>`, 'de frente'),
  'ladoDob:E': svg(porta1(9, 42) + r(10, 10, 3, 5, false, '#fff') + r(10, 29, 3, 5, false, '#fff') + bola(46, 22), 'de frente'),
  'ladoDob:D': svg(porta1(9, 42) + r(47, 10, 3, 5, false, '#fff') + r(47, 29, 3, 5, false, '#fff') + bola(14, 22), 'de frente'),
  // dobradiças: de cima, lateral/divisória em bege, porta em azul
  'dob:auto': svg(r(8, 4, 4, 30) + r(8, 34, 30, 4, true) + `<text x="40" y="22" font-size="9" fill="${AZL}">A</text>`, 'de cima'),
  'dob:reta': svg(r(10, 4, 5, 30) + r(10, 34, 34, 4, true), 'de cima'),
  'dob:curva': svg(r(28, 4, 5, 30) + r(30.5, 34, 22, 4, true) + r(8, 34, 21, 4), 'de cima'),
  'dob:supercurva': svg(r(10, 4, 5, 34) + r(16, 34, 30, 4, true), 'de cima'),
  'dob:165': svg(r(10, 4, 5, 30) + `<rect x="10" y="34" width="34" height="4" fill="${AZ}" stroke="${AZL}" transform="rotate(165 12 36)"/>` + `<path d="M24 34 a12 12 0 0 1 -22 -4" stroke="${AZL}" fill="none" stroke-dasharray="2 2"/>`, 'de cima'),
  'abertura:puxador': svg(porta1(9, 42) + r(44, 14, 3, 16, false, LINHA), 'de frente'),
  'dobAmort:sim': svg(r(10, 4, 5, 30) + r(10, 34, 34, 4, true) + `<rect x="16" y="26" width="10" height="5" rx="2" fill="#fff" stroke="${AZL}"/>`, 'de cima'),
  'dobAmort:nao': svg(r(10, 4, 5, 30) + r(10, 34, 34, 4, true), 'de cima'),
  'lateral:simples': svg(r(8, 4, 4, 38, true) + r(48, 4, 4, 38, true) + r(12, 4, 36, 4) + r(12, 38, 36, 4), 'de frente'),
  'lateral:duplada': svg(r(6, 4, 4, 38, true) + r(10, 4, 4, 38, true) + r(46, 4, 4, 38, true) + r(50, 4, 4, 38, true) + r(14, 4, 32, 4) + r(14, 38, 32, 4), 'de frente'),
  'tampE:nao': svg(caixaF(), 'de frente'), 'tampD:nao': svg(caixaF(), 'de frente'), 'tampT:nao': svg(caixaF(), 'de frente'),
  'tampE:sim': svg(caixaF() + r(3, 2, 5, 42, true), 'de frente'),
  'tampD:sim': svg(caixaF() + r(52, 2, 5, 42, true), 'de frente'),
  'tampT:sim': svg(caixaF() + r(6, 0.5, 48, 3.5, true), 'de frente'),
  'interno:nenhum': svg(caixaF(), 'de frente'),
  'interno:cabideiro': svg(caixaF() + `<rect x="12" y="13" width="36" height="2.5" rx="1" fill="${AZL}"/><path d="M22 15 v3 l-5 6 h10 z M34 15 v3 l-5 6 h10 z" fill="none" stroke="${AZL}"/>`, 'de frente'),
  'interno:sapateira': svg(caixaF() + `<path d="M12 22 L48 16 M12 34 L48 28" stroke="${AZL}" stroke-width="2"/>`, 'de lado'),
  'interno:aramado': svg(caixaF() + `<rect x="14" y="26" width="32" height="10" fill="none" stroke="${AZL}"/><path d="M18 26 v10 M22 26 v10 M26 26 v10 M30 26 v10 M34 26 v10 M38 26 v10 M42 26 v10" stroke="${AZL}" stroke-width=".6"/>`, 'de frente'),
  // travessas de reforço (vistas de trás): travessa em azul, por fora do fundo
  'reguas:sem': svg(caixaF(), 'de trás'),
  'reguas:cima': svg(caixaF() + r(12, 8, 36, 6, true), 'de trás'),
  'reguas:baixo': svg(caixaF() + r(12, 32, 36, 6, true), 'de trás'),
  'reguas:paralelas': svg(caixaF() + r(12, 8, 36, 6, true) + r(12, 32, 36, 6, true), 'de trás'),
  'reguas:verticais': svg(caixaF() + r(12, 8, 6, 30, true) + r(42, 8, 6, 30, true), 'de trás'),
  'reguaDiv:rasgo': svg(caixaF() + r(12, 8, 36, 6, true) + r(28.5, 14, 3, 24) + `<rect x="28.5" y="8" width="3" height="6" fill="none" stroke="${LINHA}" stroke-dasharray="1 1"/>`, 'de frente'),
  'reguaDiv:porVao': svg(caixaF() + r(12, 8, 16.5, 6, true) + r(31.5, 8, 16.5, 6, true) + r(28.5, 8, 3, 30), 'de frente'),
  // fita: bordas com fita em azul grosso
  'fita:padrao': svg(r(10, 10, 40, 26) + `<line x1="10" y1="36" x2="50" y2="36" stroke="${AZL}" stroke-width="3"/>`, 'frente embaixo'),
  'fita:premium': svg(r(10, 10, 40, 26) + `<rect x="10" y="10" width="40" height="26" fill="none" stroke="${AZL}" stroke-width="3"/>`, 'frente embaixo'),
  // fixação da caixa (canto lateral + base, de frente)
  'fixCaixa:minifix': svg(canto() + minifix(30, 36) + cav(10, 34.5, 14, 3), 'canto'),
  'fixCaixa:parafuso': svg(canto() + paraf(6, 36), 'canto'),
  'fixCaixa:parafusoCav': svg(canto() + paraf(6, 34) + cav(10, 37, 14, 2.5), 'canto'),
  'fixCaixa:cavilha': svg(canto() + cav(10, 34.5, 14, 3), 'canto'),
  'fixCaixa:vb': svg(canto() + `<rect x="18" y="26" width="8" height="6" rx="1.5" fill="${AZ}" stroke="${AZL}"/><circle cx="22" cy="29" r="1.5" fill="${AZL}"/>`, 'canto'),
  'fixCaixa:sem': svg(canto(), 'canto'),
  // suporte da prateleira solta (de frente)
  'fixPrat:pino': svg(prat() + r(12, 23, 3, 2, true) + r(45, 23, 3, 2, true), 'de frente'),
  'fixPrat:cantoneira': svg(prat() + `<path d="M12 23 h6 v1.5 h-4.5 v5.5 h-1.5 z M48 23 h-6 v1.5 h4.5 v5.5 h1.5 z" fill="${AZ}" stroke="${AZL}" stroke-width=".8"/>`
    + `<circle cx="15.5" cy="23.8" r=".7" fill="${AZL}"/><circle cx="12.8" cy="27" r=".7" fill="${AZL}"/><circle cx="44.5" cy="23.8" r=".7" fill="${AZL}"/><circle cx="47.2" cy="27" r=".7" fill="${AZL}"/>`, 'de frente'),
  'fixPrat:vb': svg(prat() + r(12, 16, 5, 4, true) + r(43, 16, 5, 4, true), 'de frente'),
  'fixPrat:cadeirinha': svg(prat() + `<path d="M12 23 h5 v6 h-2 v-4 h-3 z M48 23 h-5 v6 h2 v-4 h3 z" fill="${AZ}" stroke="${AZL}"/>`, 'de frente'),
  'fixPrat:parafuso': svg(prat() + paraf(2, 21.5).replace(/x2="18"/, 'x2="18"'), 'de frente'),
  // montagem da caixa (de frente)
  'montagem:laterais': svg(r(8, 4, 4, 36, true) + r(48, 4, 4, 36, true) + r(12, 4, 36, 4) + r(12, 36, 36, 4), 'de frente'),
  'montagem:base': svg(r(8, 4, 44, 4, true) + r(8, 36, 44, 4, true) + r(8, 8, 4, 28) + r(48, 8, 4, 28), 'de frente'),
  // base e topo (de frente): peça que muda em azul
  'base:dentro': svg(r(8, 4, 4, 40) + r(48, 4, 4, 40) + r(12, 34, 36, 4, true) + r(12, 4, 36, 4), 'de frente'),
  'base:baixo': svg(r(8, 4, 4, 30) + r(48, 4, 4, 30) + r(8, 34, 44, 4, true) + r(12, 4, 36, 4), 'de frente'),
  'topo:dentro': svg(r(8, 4, 4, 36) + r(48, 4, 4, 36) + r(12, 4, 36, 4, true) + r(12, 36, 36, 4), 'de frente'),
  'topo:cima': svg(r(8, 8, 4, 32) + r(48, 8, 4, 32) + r(8, 4, 44, 4, true) + r(12, 36, 36, 4), 'de frente'),
  // frentes (de lado, frente à direita)
  'frentes:sobrepor': svg(lado().replace('width="44"', 'width="40"') + r(48, 4, 4, 36, true), 'de lado'),
  'frentes:embutida': svg(r(8, 4, 44, 4) + r(8, 36, 44, 4) + r(8, 8, 3, 28) + r(48, 9, 3, 26, true), 'de lado'),
  // fundo do móvel (de cima, parede em cima)
  'fundo:rebaixo': svg(r(8, 4, 4, 34) + r(48, 4, 4, 34) + r(10, 4, 40, 2, true) + `<rect x="8" y="4" width="2" height="2" fill="#fff"/><rect x="50" y="4" width="2" height="2" fill="#fff"/>`, 'de cima'),
  'fundo:encaixado': svg(cimaLat() + r(10, 9, 40, 2, true), 'de cima'),
  'fundo:sobreposto': svg(r(8, 6, 4, 32) + r(48, 6, 4, 32) + r(8, 3, 44, 2.5, true), 'de cima'),
  'fundo:sem': svg(cimaLat() + tr(12, 8, 48, 8), 'de cima'),
  // tampo (de cima)
  'tampo:inteiro': svg(cimaLat() + r(12, 4, 36, 34, true), 'de cima'),
  'tampo:travessas': svg(cimaLat() + r(12, 4, 36, 8, true) + r(12, 30, 36, 8, true), 'de cima'),
  // travessas (de lado, frente à direita)
  'travF:deitada': svg(lado() + r(34, 4, 18, 4, true), 'de lado'),
  'travF:empe': svg(lado() + r(48, 4, 4, 16, true), 'de lado'),
  'travT:deitada': svg(lado() + r(8, 4, 18, 4, true), 'de lado'),
  'travT:empe': svg(lado() + r(11, 4, 4, 16, true), 'de lado'),
  'travT:sem': svg(lado() + tr(8, 6, 26, 6), 'de lado'),
  // laterais e frentes (de cima, frente embaixo)
  'latE:normal': svg(r(8, 4, 4, 30, true) + r(48, 4, 4, 30) + r(8, 34, 44, 3), 'de cima'),
  'latE:frente': svg(r(8, 4, 4, 33, true) + r(48, 4, 4, 30) + r(12.5, 34, 39.5, 3), 'de cima'),
  'latD:normal': svg(r(8, 4, 4, 30) + r(48, 4, 4, 30, true) + r(8, 34, 44, 3), 'de cima'),
  'latD:frente': svg(r(8, 4, 4, 30) + r(48, 4, 4, 33, true) + r(8, 34, 39.5, 3), 'de cima'),
  // frente do vão (de frente)
  'frente:nenhuma': svg(r(8, 4, 44, 36, false, CLARO) + tr(12, 8, 48, 8) + tr(12, 36, 48, 36), 'de frente'),
  'frente:porta': svg(r(9, 5, 42, 34, true) + bola(46, 22), 'de frente'),
  'frente:2portas': svg(r(9, 5, 20.5, 34, true) + r(30.5, 5, 20.5, 34, true) + bola(26, 22) + bola(34, 22), 'de frente'),
  'frente:gavetas': svg(r(9, 5, 42, 10.5, true) + r(9, 16.5, 42, 10.5, true) + r(9, 28, 42, 11, true) + bola(30, 10) + bola(30, 21.7) + bola(30, 33.5), 'de frente'),
  // gaveta: corrediça (corte de frente: vão, caixa e corrediça em azul)
  'gCorr:telescopica': svg(r(4, 4, 4, 38) + r(52, 4, 4, 38) + r(14, 12, 3, 24) + r(43, 12, 3, 24) + r(17, 31, 26, 2) + r(8, 20, 6, 4, true) + r(46, 20, 6, 4, true), 'corte'),
  'gCorr:oculta': svg(r(4, 4, 4, 38) + r(52, 4, 4, 38) + r(10, 12, 3, 22) + r(47, 12, 3, 22) + r(13, 29, 34, 2) + r(9, 34, 7, 3, true) + r(44, 34, 7, 3, true), 'corte'),
  // gaveta: contra fundo (de lado, frente à direita)
  'gTraseira:inteira': svg(r(8, 10, 44, 24, false, CLARO) + r(8, 10, 3, 24, true) + r(11, 30, 40, 2), 'de lado'),
  'gTraseira:sobre': svg(r(8, 10, 44, 24, false, CLARO) + r(8, 10, 3, 20, true) + r(8, 30, 43, 2), 'de lado'),
  // gaveta: fundo (corte de frente)
  'gFundo:rasgo': svg(r(12, 8, 3, 28) + r(45, 8, 3, 28) + r(13.5, 29, 33, 2, true), 'corte'),
  'gFundo:rebaixo': svg(r(12, 8, 3, 28) + r(45, 8, 3, 28) + r(13.5, 34, 33, 2, true), 'corte'),
  'gFundo:pregado': svg(r(12, 8, 3, 28) + r(45, 8, 3, 28) + r(12, 36, 36, 2.5, true), 'corte'),
};

// ---------- desenhos das medidas: a cota em azul mostra o que o número mede ----------
const seta = (x1, y1, x2, y2) => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${AZL}" stroke-width="1.2" marker-start="url(#s)" marker-end="url(#s)"/>`;
const MK = `<defs><marker id="s" viewBox="0 0 6 6" refX="3" refY="3" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 0 L6 3 L0 6 z" fill="${AZL}"/></marker></defs>`;
const med = (dentro, vista) => svg(MK + dentro, vista);
const txt = (t, x = 30, y = 26, s = 11) => `<text x="${x}" y="${y}" font-size="${s}" font-weight="700" text-anchor="middle" fill="${AZL}">${t}</text>`;
const portaF = (x, y, w, h) => r(x, y, w, h, false, '#c7a06a');
Object.assign(DESENHOS, {
  // módulo
  'med:L': med(caixaF() + seta(8, 45, 52, 45).replace('stroke-width="1.2"', 'stroke-width="1"'), ''),
  'med:A': med(r(14, 4, 4, 38) + r(42, 4, 4, 38) + r(18, 4, 24, 4) + r(18, 38, 24, 4) + seta(52, 4, 52, 42), 'de frente'),
  'med:P': med(r(8, 6, 38, 32, false, CLARO) + r(46, 6, 5, 32, false, '#c7a06a') + seta(8, 44, 51, 44), 'de lado'),
  'med:chao': med(r(14, 4, 32, 18, false, CLARO) + `<line x1="4" y1="42" x2="56" y2="42" stroke="${LINHA}"/>` + seta(30, 22, 30, 42), 'de frente'),
  'med:rodape': med(r(10, 4, 40, 28, false, CLARO) + r(14, 32, 32, 10, true) + seta(54, 32, 54, 42), 'de frente'),
  'med:esp': med(r(10, 4, 8, 38, true) + seta(10, 44, 18, 44) + r(18, 4, 32, 4) + r(18, 38, 32, 4), 'caixa'),
  'med:espDiv': med(caixaF() + r(28, 8, 4, 30, true) + r(12, 22, 16, 3), 'divisória'),
  'med:espPrat': med(caixaF() + r(28, 8, 4, 30) + r(12, 15, 16, 3, true) + r(12, 27, 16, 3, true), 'prateleiras'),
  'med:espFrente': med(r(8, 4, 34, 38, false, CLARO) + r(42, 4, 6, 38, true) + seta(42, 45, 48, 45), 'de lado'),
  'med:espTamp': med(caixaF() + r(2, 2, 5, 42, true), 'de frente'),
  // caixa
  'med:travessa': med(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(12, 28, 36, 10, true) + seta(54, 28, 54, 38), 'de cima'),
  'med:espFundo': med(r(8, 4, 4, 34) + r(48, 4, 4, 34) + r(10, 9, 40, 3, true), 'de cima'),
  'med:fundoDist': med(r(8, 4, 4, 34) + r(48, 4, 4, 34) + r(10, 14, 40, 3, true) + seta(30, 4, 30, 14), 'de cima'),
  'med:fundoProf': med(r(20, 4, 10, 38) + r(26, 14, 26, 3, true) + seta(26, 22, 30, 22), 'corte'),
  'med:folgaFundo': med(r(20, 4, 10, 38) + `<rect x="26" y="10" width="4" height="11" fill="#fff" stroke="${LINHA}"/>` + r(27, 14, 26, 3, true) + seta(29, 24, 30, 24), 'corte'),
  'med:recuoRodape': med(r(6, 4, 48, 26, false, CLARO) + r(10, 30, 30, 12, true) + seta(40, 36, 54, 36), 'de lado'),
  'med:vaoReforco': med(`<rect x="6" y="10" width="48" height="26" fill="none" stroke="${LINHA}" stroke-width="2"/>` + r(29, 10, 3, 26, true) + seta(8, 23, 29, 23), 'rodapé de cima'),
  'med:reguaAlt': med(caixaF() + r(12, 8, 36, 8, true) + seta(54, 8, 54, 16), 'de frente'),
  'med:recuoDiv': med(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(28, 4, 4, 28, true) + seta(30, 32, 30, 42), 'de cima'),
  'med:recuoPratFixa': med(r(8, 4, 44, 4) + r(8, 38, 44, 4) + r(8, 20, 34, 4, true) + seta(42, 26, 52, 26), 'de lado'),
  'med:recuoPrat': med(r(8, 4, 44, 4) + r(8, 38, 44, 4) + r(8, 20, 34, 3, true) + bola(12, 25) + seta(42, 26, 52, 26), 'de lado'),
  'med:folgaPrat': med(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(14, 20, 32, 3, true) + seta(12, 28, 14, 28), 'de frente'),
  // frentes
  'med:folgaPorta': med(portaF(8, 6, 21, 36) + portaF(31, 6, 21, 36) + seta(27, 46, 33, 46), 'de frente'),
  'med:folgaTopo': med(r(6, 2, 48, 4) + portaF(8, 12, 44, 32) + seta(30, 6, 30, 12), 'de frente'),
  'med:folgaBase': med(r(6, 40, 48, 4) + portaF(8, 4, 44, 30) + seta(30, 34, 30, 40), 'de frente'),
  'med:folgaLatE': med(r(4, 4, 4, 40) + portaF(14, 6, 40, 36) + seta(4, 24, 14, 24), 'de frente'),
  'med:folgaLatD': med(r(52, 4, 4, 40) + portaF(6, 6, 40, 36) + seta(46, 24, 56, 24), 'de frente'),
  'med:folgaEmb': med(r(6, 4, 4, 38) + r(50, 4, 4, 38) + r(10, 4, 40, 4) + r(10, 38, 40, 4) + portaF(15, 13, 30, 20) + seta(10, 23, 15, 23), 'de frente'),
  'med:transpasse': med(r(6, 8, 26, 30, false, '#c7a06a') + r(24, 12, 30, 30, true) + seta(24, 6, 32, 6), 'de frente'),
  'med:correrGap': med(r(6, 14, 48, 5, false, '#c7a06a') + r(6, 26, 48, 5, true) + seta(30, 19, 30, 26), 'de cima'),
  // basculante

  'med:pistaoLarg2': med(portaF(4, 14, 52, 18) + `<line x1="10" y1="32" x2="14" y2="42" stroke="${AZL}" stroke-width="2"/><line x1="50" y1="32" x2="46" y2="42" stroke="${AZL}" stroke-width="2"/>` + seta(4, 8, 56, 8), 'de frente'),
  'med:pistoes': med(`<line x1="12" y1="36" x2="48" y2="12" stroke="${LINHA}" stroke-width="4"/><line x1="12" y1="36" x2="30" y2="24" stroke="${AZL}" stroke-width="6"/>` + txt('N', 46, 34), 'pistão'),
  'med:pistaoMargem': med(txt('+%', 30, 30, 16), ''),
  'med:densidade': med(r(10, 14, 40, 16, false, MAD) + txt('kg', 30, 26), 'chapa'),
  'med:pesoPux': med(portaF(8, 6, 44, 34) + r(40, 14, 4, 16, true) + txt('kg', 24, 28, 10), 'de frente'),
  // internos
  'med:cabDist': med(caixaF() + `<rect x="12" y="20" width="36" height="2.5" rx="1" fill="${LINHA}"/>` + seta(30, 8, 30, 20), 'de frente'),
  'med:sapPasso': med(caixaF() + `<path d="M12 16 L48 12 M12 32 L48 28" stroke="${LINHA}" stroke-width="2"/>` + seta(52, 14, 52, 30).replace('x1="52"', 'x1="52"'), 'de lado'),
  'med:aramAlt': med(caixaF() + `<rect x="14" y="22" width="30" height="14" fill="none" stroke="${LINHA}"/>` + seta(50, 22, 50, 36), 'de frente'),
  // gaveta
  'med:gFolga': med(r(6, 4, 4, 38) + r(18, 12, 4, 24, true) + r(22, 32, 30, 3) + seta(10, 20, 18, 20), 'corte'),
  'med:gEsp': med(r(14, 8, 6, 30, true) + r(40, 8, 6, 30, true) + r(20, 33, 20, 3) + seta(14, 42, 20, 42), 'corte'),
  'med:gFundoEsp': med(r(12, 8, 4, 28) + r(44, 8, 4, 28) + r(16, 28, 28, 4, true), 'corte'),
  'med:gFundoDist': med(r(12, 8, 4, 30) + r(44, 8, 4, 30) + r(14, 28, 32, 3, true) + seta(30, 31, 30, 38), 'corte'),
  'med:gFolgaAlt': med(portaF(40, 4, 6, 38) + r(10, 14, 30, 24, false, CLARO) + seta(26, 4, 26, 14), 'de lado'),
  'med:gMinCaixa': med(r(10, 14, 40, 22, true) + seta(54, 14, 54, 36), 'caixa da gaveta'),
  'med:gMinCaixaOc': med(r(10, 14, 40, 22, true) + seta(54, 14, 54, 36), 'caixa da gaveta'),
  'med:gIntAlt': med(caixaF() + r(16, 24, 28, 14, true) + seta(52, 24, 52, 38), 'de frente'),
  'med:afastEsp': med(r(6, 4, 4, 38) + r(10, 18, 5, 12, true) + r(17, 14, 3, 22) + seta(10, 40, 15, 40), 'de frente'),
  'med:afastAlt': med(r(6, 4, 4, 38) + r(10, 18, 5, 12, true) + r(17, 14, 3, 22) + seta(24, 18, 24, 30), 'de frente'),
  'gAbertura:total': svg(r(6, 10, 48, 26, false, CLARO) + r(30, 22, 26, 10, true) + r(54, 18, 3, 18, false, '#c7a06a'), 'de lado'),
  'gAbertura:parcial': svg(r(6, 10, 48, 26, false, CLARO) + r(24, 22, 26, 10, true) + r(50, 18, 3, 18, false, '#c7a06a'), 'de lado'),
  // vão
  'med:prat': med(caixaF() + r(12, 18, 36, 3, true) + r(12, 28, 36, 3, true), 'de frente'),
  'med:gav': med(portaF(8, 4, 44, 11) + portaF(8, 17, 44, 11) + portaF(8, 30, 44, 12), 'de frente'),
  'med:gInt': med(caixaF() + r(16, 24, 28, 6, true) + r(16, 32, 28, 6, true), 'de frente'),
  'med:folhas': med(r(6, 6, 18, 36, false, '#c7a06a') + r(21, 8, 18, 34, true) + r(36, 6, 18, 36, false, '#c7a06a'), 'de frente'),
  'med:qtd': med(caixaF() + `<path d="M12 22 L48 16 M12 34 L48 28" stroke="${AZL}" stroke-width="2"/>`, 'de frente'),
});

// partes de um vão dividido: a parte k (0, 1, 2+) de n em azul
for (const n of [2, 3]) for (let k = 0; k < n; k++) {
  const w = 44 / n, h = 38 / n;
  DESENHOS[`parte:v:${k}:${n}`] = svg(Array.from({ length: n }, (_, j) => r(8 + j * w, 4, w, 38, j === k, j === k ? undefined : CLARO)).join(''), 'de frente');
  DESENHOS[`parte:h:${k}:${n}`] = svg(Array.from({ length: n }, (_, j) => r(8, 4 + j * h, 44, h, j === k, j === k ? undefined : CLARO)).join(''), 'de frente');
}
// prateleiras: espaços iguais (automático) ou a medida de cada espaço; med:pal = o espaço que o número mede
DESENHOS['pModo:auto'] = med(caixaF() + r(12, 17, 36, 3, true) + r(12, 27, 36, 3, true) + seta(54, 8, 54, 17) + seta(54, 20, 54, 27) + seta(54, 30, 54, 38), 'de frente');
DESENHOS['pModo:medida'] = med(caixaF() + r(12, 13, 36, 3, true) + r(12, 30, 36, 3, true) + seta(54, 16, 54, 30), 'de frente');
DESENHOS['med:pal'] = med(caixaF() + r(12, 17, 36, 3) + r(12, 27, 36, 3) + r(12, 20, 36, 7, false, '#cfe0ff') + seta(54, 20, 54, 27), 'de frente');
// porta-pano: de frente, vão com o porta-pano (azul) na lateral escolhida
DESENHOS['ladoPano:E'] = svg(caixaF() + r(13, 10, 5, 26, true), 'de frente');
DESENHOS['ladoPano:D'] = svg(caixaF() + r(42, 10, 5, 26, true), 'de frente');
// esta frente cobre: só a parte (2 portas pequenas) ou junto com as de cima e de baixo / do lado (uma frente grande)
DESENHOS['cobre:so'] = svg(r(8, 4, 44, 18, false, CLARO) + r(8, 23, 44, 19, true), 'de frente');
for (let k = 0; k < 6; k++) {
  DESENHOS[`cobre:h${k}`] = svg(r(8, 4, 44, 38, true) + `<line x1="8" y1="22.5" x2="52" y2="22.5" stroke="${LINHA}" stroke-dasharray="2 2"/>`, 'de frente');
  DESENHOS[`cobre:v${k}`] = svg(r(8, 4, 44, 38, true) + `<line x1="30" y1="4" x2="30" y2="42" stroke="${LINHA}" stroke-dasharray="2 2"/>`, 'de frente');
}
DESENHOS['med:gal'] = svg(r(8, 4, 44, 11, false, '#c7a06a') + r(8, 17, 44, 11, true) + r(8, 30, 44, 12, false, '#c7a06a'), 'de frente');

// basculante: porta aberta no ângulo (de lado: caixa à esquerda, frente à direita, dobradiça em cima; pistão em azul)
for (const a of [75, 90, 110]) {
  const rad = (a * Math.PI) / 180, hx = 34, hy = 9, len = 22;
  const px = hx + len * Math.sin(rad), py = hy + len * Math.cos(rad);
  const sx = hx + 9 * Math.sin(rad), sy = hy + 9 * Math.cos(rad);
  DESENHOS[`pistaoAng:${a}`] = svg(r(4, 8, 30, 34, false, CLARO) + r(4, 6, 30, 3)
    + `<line x1="${hx}" y1="${hy}" x2="${px.toFixed(1)}" y2="${py.toFixed(1)}" stroke="#c7a06a" stroke-width="3"/>`
    + `<line x1="28" y1="30" x2="${sx.toFixed(1)}" y2="${sy.toFixed(1)}" stroke="${AZL}" stroke-width="2"/>`
    + `<text x="16" y="26" font-size="9" font-weight="700" fill="${AZL}" text-anchor="middle">${a}°</text>`, 'de lado');
}
DESENHOS['ladoPistao:E'] = svg(caixaF() + `<line x1="14" y1="36" x2="14" y2="10" stroke="${AZL}" stroke-width="3"/>`, 'de frente');
DESENHOS['ladoPistao:D'] = svg(caixaF() + `<line x1="46" y1="36" x2="46" y2="10" stroke="${AZL}" stroke-width="3"/>`, 'de frente');
DESENHOS['semPistao:nao'] = svg(r(4, 8, 30, 34, false, CLARO) + r(4, 6, 30, 3) + `<line x1="34" y1="9" x2="56" y2="9" stroke="#c7a06a" stroke-width="3"/><line x1="28" y1="30" x2="43" y2="9" stroke="${AZL}" stroke-width="2"/>`, 'de lado');
DESENHOS['semPistao:sim'] = svg(r(4, 8, 30, 34, false, CLARO) + r(4, 6, 30, 3) + `<line x1="34" y1="9" x2="56" y2="9" stroke="#c7a06a" stroke-width="3"/><path d="M20 18 l14 14 M34 18 l-14 14" stroke="#c0392b" stroke-width="2"/>`, 'de lado');
DESENHOS['pistaoConta:tabela'] = svg(`<rect x="10" y="8" width="40" height="30" fill="#fff" stroke="${LINHA}"/><path d="M10 16 h40 M10 24 h40 M10 31 h40 M22 8 v30 M36 8 v30" stroke="${LINHA}" stroke-width=".7"/><rect x="36" y="24" width="14" height="7" fill="${AZ}" stroke="${AZL}"/>`, 'altura × peso');
DESENHOS['pistaoConta:fisica'] = svg(`<line x1="8" y1="14" x2="52" y2="14" stroke="#c7a06a" stroke-width="4"/><path d="M30 18 v14 m-3 -3 l3 3 3 -3" stroke="${AZL}" fill="none"/><text x="30" y="42" font-size="8" fill="${AZL}" text-anchor="middle">kg × g</text>`, 'peso');

// furação da dobradiça: caneco na porta e calço único (2 furos em linha) na lateral
const caneco = (x, y) => `<circle cx="${x}" cy="${y}" r="6" fill="#fff" stroke="${AZL}" stroke-width="1.2"/>`;
const furo = (x, y) => `<circle cx="${x}" cy="${y}" r="1.8" fill="${AZL}"/>`;
Object.assign(DESENHOS, {
  'med:dobBorda': med(portaF(8, 4, 44, 38) + caneco(20, 14) + seta(8, 26, 14, 26), 'porta por trás'),
  'med:dobPonta': med(portaF(8, 4, 44, 38) + caneco(20, 14) + caneco(20, 32) + seta(40, 4, 40, 14), 'porta por trás'),
  'med:calcoFrente': med(r(8, 4, 44, 38, false, CLARO) + furo(40, 18) + furo(40, 28) + seta(40, 44, 52, 44), 'lateral por dentro'),
  'med:calcoPasso': med(r(8, 4, 44, 38, false, CLARO) + furo(40, 14) + furo(40, 32) + seta(30, 14, 30, 32), 'lateral por dentro'),
});

// pega das frentes (de frente; a pega em azul)
const frente1 = () => portaF(9, 5, 42, 34);
Object.assign(DESENHOS, {
  'abertura:cava': svg(frente1() + `<path d="M15 5 h30 v4 a3 3 0 0 1 -3 3 h-24 a3 3 0 0 1 -3 -3 z" fill="#fff" stroke="${AZL}"/>`, 'de frente'),
  'abertura:travessa': svg(frente1() + r(9, 7, 42, 3, true) + r(9, 5, 2, 5, true) + r(49, 5, 2, 5, true), 'de frente'),
  'puxBorda:auto': svg(portaF(6, 4, 22, 16) + r(6, 4, 22, 2.5, true) + portaF(32, 24, 22, 16) + r(32, 37.5, 22, 2.5, true) + `<text x="17" y="30" font-size="6" fill="${AZL}" text-anchor="middle">balcão</text><text x="43" y="20" font-size="6" fill="${AZL}" text-anchor="middle">aéreo</text>`, ''),
  'puxBorda:cima': svg(frente1() + r(9, 5, 42, 4, true), 'de frente'),
  'puxBorda:baixo': svg(frente1() + r(9, 35, 42, 4, true), 'de frente'),
  'puxBorda:lado': svg(frente1() + r(47, 5, 4, 34, true) + r(10, 10, 3, 5, false, '#fff') + r(10, 29, 3, 5, false, '#fff'), 'de frente'),
  'med:passante': med(r(9, 5, 42, 26, false, CLARO) + portaF(9, 5, 42, 34) + seta(54, 31, 54, 39), 'aéreo de frente'),
});

// puxador travessa (L em MDF) e perfil gola: corte de lado (frente à direita): tampo, L e a porta mais curta
const ladoL = (cor, e) => r(8, 4, 34, 3, false, CLARO) + r(8, 7, 3, 33, false, CLARO)
  + r(30, 7, e, 10, true, cor) + r(30, 17 - e, 12, e, true, cor) + portaF(42, 17, 4, 23)
  + `<path d="M50 9 q-6 2 -7 6" fill="none" stroke="${AZL}" stroke-width="1" marker-end="url(#s)"/>`;
Object.assign(DESENHOS, {
  'abertura:travessa': med(ladoL(AZ, 3), 'corte de lado'),
  // perfil gola encaixado na porta (frente à esquerda): base sobre a chapa, parede atrás, aba da frente
  'abertura:gola': med(portaF(22, 20, 7, 22)
    + `<path d="M22 20 h7 v6 h1.6 v-20 h-11 v4 h1.6 v-2.4 h7.8 v16.8 h-7 z" fill="#c9ced6" stroke="${AZL}" stroke-width=".7"/>`
    + `<path d="M10 14 q6 -1 10 1" fill="none" stroke="${AZL}" stroke-width="1" marker-end="url(#s)"/>`, 'corte de lado'),
  'med:travVao': med(ladoL(AZ, 3) + seta(50, 7, 50, 17), 'corte de lado'),
  'med:travFundo': med(ladoL(AZ, 3) + seta(30, 22, 42, 22), 'corte de lado'),
});

// vão dividido na altura: frentes separadas por parte ou uma frente inteira
const altoP = (x, y0, y1, w) => r(x, y0, w, y1 - y0, true);
Object.assign(DESENHOS, {
  'inteira:sep': svg(altoP(16, 3, 13, 13.5) + altoP(30.5, 3, 13, 13.5) + altoP(16, 14, 41, 13.5) + altoP(30.5, 14, 41, 13.5), 'de frente'),
  'inteira:porta': svg(altoP(16, 3, 41, 28) + `<circle cx="40" cy="24" r="1.3" fill="${AZL}"/>`, 'de frente'),
  'inteira:2portas': svg(altoP(16, 3, 41, 13.5) + altoP(30.5, 3, 41, 13.5), 'de frente'),
  'inteira:correr': svg(altoP(14, 3, 41, 17) + altoP(29, 3, 41, 17) + `<line x1="12" y1="2" x2="48" y2="2" stroke="${AZL}"/>`, 'de frente'),
});

// gaveta externa (frente própria) ou embutida (atrás da porta)
const gavs = (x, w) => [8, 18, 28].map(y => r(x, y, w, 8, true)).join('');
Object.assign(DESENHOS, {
  'gEmb:nao': svg(r(8, 4, 44, 36, false, CLARO) + gavs(9, 42), 'de frente'),
  'gEmb:sim': svg(r(8, 4, 44, 36, false, CLARO) + gavs(14, 32) + `<rect x="9" y="5" width="42" height="34" fill="#c7a06a" fill-opacity=".35" stroke="${LINHA}" stroke-dasharray="2 1.5"/>`, 'porta transparente'),
  'dentroInt:nenhuma': svg(r(8, 4, 44, 36, false, CLARO) + r(10, 16, 40, 2) + r(10, 28, 40, 2), 'de frente'),
  'dentroInt:gavetas': svg(r(8, 4, 44, 36, false, CLARO) + gavs(14, 32), 'de frente'),
});

// puxador: posição (sem, em pé, passante) e o avulso (alça, ponto, concha; alça pela distância entre furos)
const alca = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="1" fill="#9aa3ad" stroke="${AZL}" stroke-width=".8"/>`;
Object.assign(DESENHOS, {
  'puxBorda:sem': svg(frente1(), 'de frente'),
  'puxBorda:passCima': med(r(9, 9, 42, 30, false, CLARO) + portaF(9, 3, 42, 36) + `<line x1="4" y1="9" x2="56" y2="9" stroke="${AZL}" stroke-dasharray="2 2"/>` + seta(54, 9, 54, 3), 'balcão de frente'),
  'puxBorda:passBaixo': med(r(9, 5, 42, 28, false, CLARO) + portaF(9, 5, 42, 38) + `<line x1="4" y1="33" x2="56" y2="33" stroke="${AZL}" stroke-dasharray="2 2"/>` + seta(54, 33, 54, 43), 'aéreo de frente'),
  'toque:nao': svg(frente1(), 'de frente'),
  'toque:sim': svg(frente1() + `<circle cx="46" cy="22" r="3" fill="#fff" stroke="${AZL}"/><path d="M52 22 h5" stroke="${AZL}"/>`, 'de frente'),
  'abertura:puxador': svg(frente1() + alca(44, 12, 3, 20), 'de frente'),
  'puxUn:alca': svg(frente1() + alca(44, 12, 3, 20), 'de frente'),
  'puxUn:ponto': svg(frente1() + `<circle cx="45" cy="22" r="2.5" fill="#9aa3ad" stroke="${AZL}" stroke-width=".8"/>`, 'de frente'),
  'puxUn:concha': svg(frente1() + `<path d="M42 16 h6 v12 h-6 z" fill="#9aa3ad" stroke="${AZL}" stroke-width=".8"/><path d="M43 18 q2 4 0 8" fill="none" stroke="#fff"/>`, 'de frente'),
});
for (const f of [64, 96, 128, 160, 192, 256]) {
  const h = 6 + f / 10, y = 22 - h / 2;
  DESENHOS['puxFuro:' + f] = med(frente1() + alca(44, y - 2, 3, h + 4) + `<circle cx="45.5" cy="${y}" r=".8" fill="${AZL}"/><circle cx="45.5" cy="${y + h}" r=".8" fill="${AZL}"/>` + seta(40, y, 40, y + h), 'de frente');
}

// canto (de cima: parede em cima, frente embaixo). Canto cego: a parte cega em azul, atrás do vizinho (tracejado)
const vizE = `<rect x="2" y="4" width="14" height="40" fill="none" stroke="${LINHA}" stroke-dasharray="2 2"/>`;
const vizD = `<rect x="44" y="4" width="14" height="40" fill="none" stroke="${LINHA}" stroke-dasharray="2 2"/>`;
const caixaC = () => r(6, 4, 48, 3) + r(6, 7, 3, 25) + r(51, 7, 3, 25);
// L de cima: braço do fundo e braço do lado (portas em azul no canto de dentro)
const emL = (dir) => {
  const g = r(6, 4, 48, 18) + r(36, 22, 18, 20) + r(6, 22, 30, 2.5, true) + r(33.5, 24.5, 2.5, 17.5, true);
  return dir ? g : `<g transform="translate(60 0) scale(-1 1)">${g}</g>`;
};
Object.assign(DESENHOS, {
  'canto:nao': svg(caixaC() + r(6, 32, 48, 3, true), 'de cima'),
  'canto:E': svg(vizE + caixaC() + r(6, 32, 18, 3, true) + r(24, 32, 4, 3, false, '#c7a06a') + r(29, 32, 25, 3, false, '#c7a06a'), 'de cima'),
  'canto:D': svg(vizD + caixaC() + r(36, 32, 18, 3, true) + r(32, 32, 4, 3, false, '#c7a06a') + r(6, 32, 25, 3, false, '#c7a06a'), 'de cima'),
  'ladoL:D': svg(emL(true), 'de cima'),
  'ladoL:E': svg(emL(false), 'de cima'),
  'frenteL:nenhuma': svg(r(6, 4, 48, 18) + r(36, 22, 18, 20), 'de cima'),
  'frenteL:2portas': svg(emL(true), 'de cima'),
  'interno:giratoria': svg(r(6, 4, 48, 18) + r(36, 22, 18, 20) + `<path d="M36 22 m-14 0 a14 14 0 1 1 14 14 L36 22 Z" fill="${AZ}" stroke="${AZL}"/>`, 'de cima'),
  'med:cego': med(vizE + caixaC() + r(6, 32, 22, 3, true) + r(29, 32, 25, 3, false, '#c7a06a') + seta(6, 40, 28, 40), 'de cima'),
  'med:reg': med(vizE + caixaC() + r(6, 32, 18, 3, false, '#c7a06a') + r(24, 32, 5, 3, true) + r(30, 32, 24, 3, false, '#c7a06a') + seta(24, 40, 29, 40), 'de cima'),
  'med:L2': med(r(6, 4, 48, 14) + r(40, 18, 14, 24) + seta(57, 4, 57, 42), 'de cima'),
});
// roda-teto visto de cima: caixa (bege) com a faixa (azul) na frente e nos lados escolhidos; parede em cima
{
  const parede = `<line x1="4" y1="8" x2="56" y2="8" stroke="${LINHA}" stroke-width="2"/>`, cx = r(12, 9, 36, 26, false, CLARO);
  const fr = r(12, 32, 36, 4, true), e = r(12, 9, 4, 23, true), d = r(44, 9, 4, 23, true);
  DESENHOS['rtLados:frente'] = svg(parede + cx + fr, 'de cima');
  DESENHOS['rtLados:3'] = svg(parede + cx + fr + e + d, 'de cima');
  DESENHOS['rtLados:E'] = svg(parede + cx + fr + e, 'de cima');
  DESENHOS['rtLados:D'] = svg(parede + cx + fr + d, 'de cima');
}
// rodapé, sapata e roda-teto (de frente)
Object.assign(DESENHOS, {
  'rodFrente:dentro': svg(r(8, 4, 4, 40) + r(48, 4, 4, 40) + r(12, 4, 36, 30, false, CLARO) + r(12, 34, 36, 3) + r(12, 37, 36, 7, true), 'de frente'),
  'rodFrente:fora': svg(r(8, 4, 4, 33) + r(48, 4, 4, 33) + r(12, 4, 36, 30, false, CLARO) + r(12, 34, 36, 3) + r(8, 37, 44, 7, true), 'de frente'),
  'med:sapata': med(r(8, 4, 44, 30, false, CLARO) + r(12, 34, 4, 6, true) + r(44, 34, 4, 6, true) + `<line x1="4" y1="40" x2="56" y2="40" stroke="${LINHA}"/>` + seta(54, 34, 54, 40), 'de frente'),
  'med:rodaTeto': med(`<line x1="4" y1="4" x2="56" y2="4" stroke="${LINHA}"/>` + r(8, 4, 44, 8, true) + r(8, 12, 44, 32, false, '#c7a06a') + seta(54, 4, 54, 12), 'de frente'),
});
// dentro do vão: colmeia, adega, porta-pano, eletro; frentes que correm (porta-tempero, lixeira)
const grade = (nx, ny, dest) => { let g = ''; const w = 36 / nx, h = 30 / ny;
  for (let c = 1; c < nx; c++) g += r(12 + c * w - 1, 8, 2, 30, dest === 'v');
  for (let l = 1; l < ny; l++) g += r(12, 8 + l * h - 1, 36, 2, dest === 'h');
  return g; };
Object.assign(DESENHOS, {
  'interno:colmeia': svg(caixaF() + grade(3, 3, 'h'), 'de frente'),
  'interno:adega': svg(caixaF() + grade(5, 4, 'h') + [14.5, 21.7, 28.9, 36.1, 43.3].map(x => [12, 19.5, 27, 34.5].map(y => `<circle cx="${x}" cy="${y}" r="2" fill="${AZL}"/>`).join('')).join(''), 'de frente'),
  'interno:pano': svg(caixaF() + `<path d="M40 12 v6 M43 12 v6 M46 12 v6" stroke="${AZL}" stroke-width="1.5"/>` + r(39, 11, 8, 2, true), 'de frente'),
  'interno:eletro': svg(caixaF() + `<rect x="15" y="12" width="30" height="24" rx="1" fill="#3a3a3a" stroke="${AZL}"/><rect x="18" y="16" width="20" height="14" fill="#666"/><circle cx="41" cy="18" r="1.5" fill="#ccc"/>`, 'de frente'),
  'colTipo:div': svg(caixaF() + grade(3, 3, 'h'), 'prateleiras inteiras'),
  'colTipo:prat': svg(caixaF() + grade(3, 3, 'v'), 'divisórias inteiras'),
  'eletro:forno': svg(caixaF() + `<rect x="15" y="12" width="30" height="24" rx="1" fill="#3a3a3a"/><rect x="18" y="18" width="24" height="14" fill="#666"/><rect x="18" y="13.5" width="24" height="2" fill="${AZL}"/>`, 'de frente'),
  'eletro:micro': svg(caixaF() + `<rect x="15" y="16" width="30" height="16" rx="1" fill="#3a3a3a"/><rect x="17" y="18" width="18" height="12" fill="#666"/><rect x="37" y="18" width="6" height="12" fill="${AZL}"/>`, 'de frente'),
  'frente:tempero': svg(r(8, 4, 44, 38, false, CLARO) + r(22, 5, 16, 36, true) + `<path d="M24 14 h12 M24 24 h12 M24 34 h12" stroke="${AZL}"/>`, 'de frente'),
  'frente:lixeira': svg(r(8, 4, 44, 38, false, CLARO) + r(9, 5, 42, 34, true) + `<path d="M22 14 h16 l-2 18 h-12 z" fill="#fff" stroke="${AZL}"/>`, 'de frente'),
  'med:colX': med(caixaF() + grade(3, 1) + seta(12, 44, 48, 44), 'de frente'),
  'med:colY': med(caixaF() + grade(1, 3) + seta(54, 8, 54, 38), 'de frente'),
  'med:cel': med(caixaF() + grade(3, 3) + r(12, 8, 11, 9, true) + seta(12, 4, 23, 4), 'de frente'),
  'med:eL': med(caixaF() + `<rect x="15" y="12" width="30" height="24" fill="#3a3a3a"/>` + seta(15, 44, 45, 44), 'de frente'),
  'med:eA': med(caixaF() + `<rect x="15" y="12" width="30" height="24" fill="#3a3a3a"/>` + seta(54, 12, 54, 36), 'de frente'),
  'med:eP': med(r(8, 8, 36, 30, false, CLARO) + `<rect x="12" y="14" width="30" height="20" fill="#3a3a3a"/>` + seta(12, 44, 42, 44), 'de lado'),
  'med:gIntAlt': med(caixaF() + r(16, 28, 28, 8, true) + seta(52, 28, 52, 36), 'de frente'),
});
// partes avulsas: painel, prateleira, mesa, cama
Object.assign(DESENHOS, {
  'ripado:liso': svg(r(8, 4, 44, 38, false, CLARO), 'de frente'),
  'ripado:v': svg(r(8, 4, 44, 38, false, CLARO) + [10, 16, 22, 28, 34, 40, 46].map(x => r(x, 4, 4, 38, true)).join(''), 'de frente'),
  'ripado:h': svg(r(8, 4, 44, 38, false, CLARO) + [6, 13, 20, 27, 34].map(y => r(8, y, 44, 4, true)).join(''), 'de frente'),
  'suporte:oculto': svg(`<line x1="8" y1="4" x2="8" y2="44" stroke="${LINHA}" stroke-width="2"/>` + r(8, 20, 44, 6, false, CLARO) + `<path d="M8 23 h30" stroke="${AZL}" stroke-width="2" stroke-dasharray="3 2"/>`, 'de lado'),
  'suporte:maoFrancesa': svg(`<line x1="8" y1="4" x2="8" y2="44" stroke="${LINHA}" stroke-width="2"/>` + r(8, 16, 44, 4, false, CLARO) + `<path d="M8 20 h30 L8 40" fill="none" stroke="${AZL}" stroke-width="2"/>`, 'de lado'),
  'suporte:cantoneira': svg(`<line x1="8" y1="4" x2="8" y2="44" stroke="${LINHA}" stroke-width="2"/>` + r(8, 16, 44, 4, false, CLARO) + `<path d="M8 20 h10 M8 20 v10" stroke="${AZL}" stroke-width="3"/>`, 'de lado'),
  'pes:painel': svg(r(6, 10, 48, 4, false, CLARO) + r(10, 14, 3, 28) + r(47, 14, 3, 28) + r(13, 14, 34, 5), 'de frente'),
  'pes:metal': svg(r(6, 10, 48, 4, false, CLARO) + `<path d="M12 14 v28 M48 14 v28" stroke="#555" stroke-width="3"/>`, 'de frente'),
  'colchao:solteiro': svg(r(20, 6, 20, 38, false, CLARO) + r(22, 8, 16, 34, false, '#fff'), 'de cima'),
  'colchao:solteirao': svg(r(19, 4, 22, 41, false, CLARO) + r(21, 6, 18, 37, false, '#fff'), 'de cima'),
  'colchao:casal': svg(r(13, 6, 34, 38, false, CLARO) + r(15, 8, 30, 34, false, '#fff'), 'de cima'),
  'colchao:queen': svg(r(11, 5, 38, 40, false, CLARO) + r(13, 7, 34, 36, false, '#fff'), 'de cima'),
  'colchao:king': svg(r(7, 4, 46, 41, false, CLARO) + r(9, 6, 42, 37, false, '#fff'), 'de cima'),
  'colchao:outro': svg(r(11, 5, 38, 40, false, CLARO) + r(13, 7, 34, 36, false, '#fff') + `<text x="30" y="29" font-size="12" text-anchor="middle" fill="${AZL}">?</text>`, 'de cima'),
  'med:ripaL': med(r(8, 4, 44, 38, false, CLARO) + [12, 24, 36].map(x => r(x, 4, 6, 38, true)).join('') + seta(12, 46, 18, 46), 'de frente'),
  'med:ripaVao': med(r(8, 4, 44, 38, false, CLARO) + [12, 24, 36].map(x => r(x, 4, 6, 38, true)).join('') + seta(18, 46, 24, 46), 'de frente'),
  'med:ripaEsp': med(r(20, 4, 4, 40, false, CLARO) + r(24, 4, 5, 40, true) + seta(24, 46, 29, 46), 'de lado'),
  'med:engrossa': med(r(6, 16, 48, 4, false, CLARO) + r(48, 20, 6, 10, true) + seta(57, 16, 57, 30), 'de lado'),
  'med:cab': med(r(6, 4, 6, 40, true) + r(12, 28, 42, 12, false, CLARO) + seta(3, 4, 3, 44), 'de lado'),
  'med:cL': med(r(11, 5, 38, 40, false, CLARO) + r(13, 7, 34, 36, false, '#fff') + seta(13, 47, 47, 47), 'de cima'),
  'med:cC': med(r(11, 5, 38, 40, false, CLARO) + r(13, 7, 34, 36, false, '#fff') + seta(53, 7, 53, 43), 'de cima'),
});
// porta de correr: sistema, trilho e descontos (de lado)
Object.assign(DESENHOS, {
  'sistema:inferior': svg(`<path d="M6 4 h48 M6 44 h48" stroke="${LINHA}" stroke-width="2"/>` + r(24, 8, 6, 32, true) + `<circle cx="27" cy="41" r="2.5" fill="${AZL}"/>` + r(22, 43, 10, 2, false, '#888'), 'de lado'),
  'sistema:suspensa': svg(`<path d="M6 4 h48 M6 44 h48" stroke="${LINHA}" stroke-width="2"/>` + r(22, 5, 10, 3, false, '#888') + `<circle cx="27" cy="9" r="2.5" fill="${AZL}"/>` + r(24, 11, 6, 30, true), 'de lado'),
  'trilho:sobreposto': svg(r(6, 4, 48, 5, false, CLARO) + r(20, 9, 16, 3, false, '#888') + r(22, 12, 5, 30, true) + r(30, 12, 5, 30, true), 'de lado'),
  'trilho:embutido': svg(r(6, 4, 48, 8, false, CLARO) + `<path d="M20 12 v-4 h16 v4" fill="#fff" stroke="#888"/>` + r(22, 10, 5, 32, true) + r(30, 10, 5, 32, true), 'de lado'),
  // painel ripado: vão fixo (sobra igual nas pontas, em azul) ou ripas rentes nas pontas (vão calculado, em azul)
  'ripaModo:vao': svg(r(6, 6, 48, 34, false, CLARO) + [12, 20, 28, 36, 44].map(x => r(x, 6, 4, 34)).join('')
    + `<path d="M6 43 h6 M48 43 h6" stroke="${AZL}" stroke-width="2"/>`, 'de frente'),
  'ripaModo:ponta': svg(r(6, 6, 48, 34, false, CLARO) + [6, 17, 28, 39, 50].map(x => r(x, 6, 4, 34)).join('')
    + `<path d="M10 43 h7 M21 43 h7 M32 43 h7 M43 43 h7" stroke="${AZL}" stroke-width="2"/>`, 'de frente'),
  // folhas de correr vistas de frente, entre as laterais (as de trás um pouco mais escuras); automático = seta da largura
  'folhas:0': svg(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(12, 6, 13, 34, false, CLARO) + r(23, 6, 14, 34, true) + r(35, 6, 13, 34, false, CLARO)
    + `<path d="M14 23 h32 m-3 -3 l3 3 -3 3 m-26 -6 l-3 3 3 3" stroke="${AZL}" fill="none"/>`, 'automático'),
  'folhas:2': svg(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(12, 6, 19, 34, false, CLARO) + r(29, 6, 19, 34, true), 'de frente'),
  'folhas:3': svg(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(12, 6, 13, 34, false, CLARO) + r(23, 6, 14, 34, true) + r(35, 6, 13, 34, false, CLARO), 'de frente'),
  'folhas:4': svg(r(8, 4, 4, 38) + r(48, 4, 4, 38) + r(12, 6, 10, 34, false, CLARO) + r(21, 6, 10, 34, true) + r(29, 6, 10, 34, false, CLARO) + r(38, 6, 10, 34, true), 'de frente'),
  'med:dCima': med(`<path d="M6 6 h48" stroke="${LINHA}" stroke-width="2"/>` + r(24, 6, 8, 4, false, '#888') + r(24, 14, 8, 30, true) + seta(40, 6, 40, 14), 'de lado'),
  'med:dBaixo': med(`<path d="M6 44 h48" stroke="${LINHA}" stroke-width="2"/>` + r(24, 6, 8, 30, true) + `<circle cx="28" cy="40" r="3" fill="${AZL}"/>` + seta(40, 36, 40, 44), 'de lado'),
});
// sala: paredes e posição do módulo (vista de cima: parede do fundo em cima)
const planta = (e, d) => `<path d="M${e ? 6 : 10} ${e ? 44 : 6} ${e ? 'V6' : ''} M6 6 H54 ${d ? 'M54 6 V44' : ''}" fill="none" stroke="${LINHA}" stroke-width="3"/>`;
Object.assign(DESENHOS, {
  'parede:fundo': svg(planta(true, true) + r(20, 7, 20, 10, true), 'de cima'),
  'parede:E': svg(planta(true, true) + r(7, 20, 10, 20, true), 'de cima'),
  'parede:D': svg(planta(true, true) + r(43, 20, 10, 20, true), 'de cima'),
  'salaE:nao': svg(planta(false, true), 'de cima'),
  'salaE:sim': svg(planta(true, true), 'de cima'),
  'salaD:nao': svg(planta(true, false), 'de cima'),
  'salaD:sim': svg(planta(true, true), 'de cima'),
  'med:W': med(planta(true, true) + seta(6, 14, 54, 14), 'de cima'),
  'med:prof': med(planta(true, true) + seta(14, 6, 14, 44), 'de cima'),
  'med:H': med(`<path d="M6 44 H54 M6 4 H54" stroke="${LINHA}" stroke-width="3"/>` + seta(30, 4, 30, 44), 'de frente'),
  'med:pos': med(planta(true, true) + r(28, 7, 16, 10, true) + seta(6, 22, 28, 22), 'de cima'),
});
// cômodo (de cima): largura e profundidade
const comodo = `<rect x="8" y="6" width="44" height="38" fill="none" stroke="${LINHA}" stroke-width="3"/>`;
Object.assign(DESENHOS, {
  'med:salaW': med(comodo + seta(8, 14, 52, 14), 'de cima'),
  'med:salaD': med(comodo + seta(16, 6, 16, 44), 'de cima'),
});
// pia: fundo com recorte / sem fundo; recorte da cuba (de frente e de cima)
Object.assign(DESENHOS, {
  'pia:nao': svg(r(8, 4, 44, 40, false, CLARO), 'de frente, sem portas'),
  'pia:recorte': svg(r(8, 4, 44, 40, false, CLARO) + r(16, 30, 28, 14, false, '#fff') + `<path d="M30 44 V36 h6" fill="none" stroke="${AZL}" stroke-width="2"/>`, 'de frente, sem portas'),
  'pia:sem': svg(`<rect x="8" y="4" width="44" height="40" fill="#fff" stroke="${LINHA}" stroke-dasharray="3 2"/>` + `<path d="M30 44 V30 h8" fill="none" stroke="${AZL}" stroke-width="2"/>`, 'de frente, sem portas'),
  'med:piaL': med(r(8, 4, 44, 40, false, CLARO) + r(16, 30, 28, 14, false, '#fff') + seta(16, 26, 44, 26), 'de frente'),
  'med:piaA': med(r(8, 4, 44, 40, false, CLARO) + r(16, 30, 28, 14, false, '#fff') + seta(48, 30, 48, 44), 'de frente'),
  'med:cubaL': med(r(6, 6, 48, 36, false, CLARO) + `<rect x="18" y="12" width="24" height="18" rx="4" fill="#fff" stroke="${AZL}"/>` + seta(18, 8, 42, 8), 'de cima'),
  'med:cubaP': med(r(6, 6, 48, 36, false, CLARO) + `<rect x="18" y="12" width="24" height="18" rx="4" fill="#fff" stroke="${AZL}"/>` + seta(46, 12, 46, 30), 'de cima'),
  'med:cubaF': med(r(6, 6, 48, 36, false, CLARO) + `<rect x="18" y="12" width="24" height="18" rx="4" fill="#fff" stroke="${AZL}"/>` + seta(30, 30, 30, 42), 'de cima (frente embaixo)'),
  'med:cubaX': med(r(6, 6, 48, 36, false, CLARO) + `<rect x="18" y="12" width="24" height="18" rx="4" fill="#fff" stroke="${AZL}"/>` + seta(6, 21, 18, 21), 'de cima'),
});
// vidro: porta de perfil de alumínio com vidro e prateleira de vidro
const vidroPorta = `<rect x="16" y="4" width="28" height="40" fill="#cfd4d8" stroke="${LINHA}"/><rect x="19" y="7" width="22" height="34" fill="#dcecf0" stroke="#9aa0a6"/><path d="M23 12 l8 -4 M23 20 l14 -8" stroke="#fff" stroke-width="2"/>`;
Object.assign(DESENHOS, {
  'vidro:nao': svg(portaF(16, 4, 28, 40), 'de frente'),
  'vidro:perfil': svg(vidroPorta, 'de frente'),
  'pratVidro:nao': svg(r(8, 4, 44, 40, false, CLARO) + r(10, 22, 40, 3, false, MAD), 'de frente, sem portas'),
  'pratVidro:sim': svg(r(8, 4, 44, 40, false, CLARO) + `<rect x="10" y="22" width="40" height="2" fill="#bcd8de" stroke="#7fa7b0"/>`, 'de frente, sem portas'),
});
// canto em diagonal (de cima): canto na esquerda ou na direita, porta a 45°
const emDiag = (dir) => {
  const pts = dir ? '54,4 6,4 6,18 40,18 54,32' : '6,4 54,4 54,18 20,18 6,32';
  const porta = dir ? `<path d="M41 19 L53 31" stroke="#c7a06a" stroke-width="4"/>` : `<path d="M19 19 L7 31" stroke="#c7a06a" stroke-width="4"/>`;
  return `<path d="M4 2 H56" stroke="${LINHA}" stroke-width="3"/><path d="M${dir ? 56 : 4} 2 V44" stroke="${LINHA}" stroke-width="3"/>`
    + `<polygon points="${dir ? '54,4 30,4 30,16 40,16 54,30' : '6,4 30,4 30,16 20,16 6,30'}" fill="${MAD}" stroke="${LINHA}"/>` + porta;
};
Object.assign(DESENHOS, {
  'diagLado:E': svg(emDiag(false), 'de cima'),
  'diagLado:D': svg(emDiag(true), 'de cima'),
});
// mesa com gaveteiro (de frente), rodízio, cama de cima do beliche
const gavM = (x) => r(x, 14, 14, 28, false, CLARO) + r(x + 1, 16, 12, 7, false, '#c7a06a') + r(x + 1, 24, 12, 8, false, '#c7a06a') + r(x + 1, 33, 12, 8, false, '#c7a06a');
const tampoM = r(4, 10, 52, 4, false, CLARO);
Object.assign(DESENHOS, {
  'gaveteiro:nao': svg(tampoM + r(6, 14, 3, 28) + r(51, 14, 3, 28), 'de frente'),
  'gaveteiro:E': svg(tampoM + gavM(5) + r(51, 14, 3, 28), 'de frente'),
  'gaveteiro:D': svg(tampoM + r(6, 14, 3, 28) + gavM(41), 'de frente'),
  'gaveteiro:ambos': svg(tampoM + gavM(5) + gavM(41), 'de frente'),
  'med:gavL': med(tampoM + gavM(41) + seta(41, 6, 55, 6), 'de frente'),
  'med:gavN': med(tampoM + gavM(41) + r(6, 14, 3, 28), 'de frente'),
  'med:rodizio': med(r(10, 4, 40, 30, false, CLARO) + `<circle cx="16" cy="38" r="4" fill="${AZ}" stroke="${AZL}"/><circle cx="44" cy="38" r="4" fill="${AZ}" stroke="${AZL}"/><line x1="4" y1="42" x2="56" y2="42" stroke="${LINHA}"/>` + seta(54, 34, 54, 42), 'de frente'),
  'med:alt2': med(r(6, 4, 4, 40, false, CLARO) + r(50, 4, 4, 40, false, CLARO) + r(10, 34, 40, 4, false, MAD) + r(10, 14, 40, 4, true) + seta(30, 18, 30, 44), 'de lado'),
});
// LED embaixo da peça de cima do vão (de lado: canal na frente)
const vaoLado = r(8, 6, 44, 34, false, CLARO) + r(8, 6, 44, 4, false, MAD);
Object.assign(DESENHOS, {
  'led:nao': svg(vaoLado, 'de lado'),
  'led:usinagem': svg(vaoLado + `<rect x="44" y="10" width="4" height="2" fill="#fff" stroke="${AZL}"/>`, 'de lado'),
  'led:perfil': svg(vaoLado + `<rect x="44" y="10" width="4" height="2" fill="#ffe680" stroke="${AZL}"/><path d="M46 12 L38 30 M46 12 L54 30" stroke="#ffe680" stroke-width="1.5"/>`, 'de lado'),
});
