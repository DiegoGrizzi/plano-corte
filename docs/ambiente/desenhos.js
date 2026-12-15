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
export const DESENHOS = {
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
  'abertura:pulsador': svg(porta1(9, 42) + `<circle cx="46" cy="22" r="3" fill="#fff" stroke="${AZL}"/><path d="M52 22 h5" stroke="${AZL}"/>`, 'de frente'),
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
  // réguas de reforço (de frente, sem frentes): régua em azul na frente do fundo
  'reguas:sem': svg(caixaF(), 'de frente'),
  'reguas:cima': svg(caixaF() + r(12, 8, 36, 6, true), 'de frente'),
  'reguas:baixo': svg(caixaF() + r(12, 32, 36, 6, true), 'de frente'),
  'reguas:paralelas': svg(caixaF() + r(12, 8, 36, 6, true) + r(12, 32, 36, 6, true), 'de frente'),
  'reguas:verticais': svg(caixaF() + r(12, 8, 6, 30, true) + r(42, 8, 6, 30, true), 'de frente'),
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
  'fixPrat:queijinho': svg(prat() + r(12, 23, 4, 4, true) + r(44, 23, 4, 4, true), 'de frente'),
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
