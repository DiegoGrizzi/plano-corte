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

export const DESENHOS = {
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
