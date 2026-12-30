// Vista 2D do ambiente para imprimir ou salvar em PDF: planta (de cima), cada parede de frente com cotas,
// e cada módulo de frente com as medidas. Desenho em SVG, com 1 unidade = 1 mm.
import { frentesDe } from './modelo.js?v=202612301544';
import * as S from './sala.js?v=202612301544';

const COR = { porta: ['#e8d2b4', '#6b4a2b'], gaveta: ['#efe3cf', '#6b4a2b'], tamp: ['#efe6d6', '#6b4a2b'], colchao: ['#fafaf7', '#888'] };
const mm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const NOME_PAREDE = { fundo: 'Parede do fundo', E: 'Parede da esquerda', D: 'Parede da direita', F: 'Parede da frente' };

// cota com tracinhos; horizontal (y fixo) ou vertical (x fixo). fs = tamanho do texto em mm
function cotaH(x0, x1, y, fs, cor = '#1f3b5c') {
  if (x1 - x0 < 1) return '';
  const t = fs * 0.4;
  return `<g stroke="${cor}" stroke-width="${fs * 0.06}"><line x1="${x0}" y1="${y}" x2="${x1}" y2="${y}"/><line x1="${x0}" y1="${y - t}" x2="${x0}" y2="${y + t}"/><line x1="${x1}" y1="${y - t}" x2="${x1}" y2="${y + t}"/></g>`
    + `<text x="${(x0 + x1) / 2}" y="${y - fs * 0.35}" font-size="${fs}" text-anchor="middle" fill="${cor}">${mm(x1 - x0)}</text>`;
}
function cotaV(x, y0, y1, fs, cor = '#1f3b5c') {
  if (y1 - y0 < 1) return '';
  const t = fs * 0.4, ym = (y0 + y1) / 2;
  return `<g stroke="${cor}" stroke-width="${fs * 0.06}"><line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}"/><line x1="${x - t}" y1="${y0}" x2="${x + t}" y2="${y0}"/><line x1="${x - t}" y1="${y1}" x2="${x + t}" y2="${y1}"/></g>`
    + `<text x="${x - fs * 0.35}" y="${ym}" font-size="${fs}" text-anchor="middle" fill="${cor}" transform="rotate(-90 ${x - fs * 0.35} ${ym})">${mm(y1 - y0)}</text>`;
}

// peças de frente (de trás para a frente: a da frente cobre a de trás); u0 = onde o módulo começa no papel, yb = chão no papel
function frente(m, pecas, u0, yb) {
  return [...pecas].filter(p => p.cls !== 'metal').sort((a, b) => a.z1 - b.z1).map(p => {
    const [f, s] = COR[p.cls] || ['#fbf7ef', '#6b4a2b'];
    const y1 = yb - ((m.chao || 0) + p.y1), h = p.y1 - p.y0;
    return `<rect x="${u0 + p.x0}" y="${y1}" width="${Math.max(0.5, p.x1 - p.x0)}" height="${Math.max(0.5, h)}" fill="${f}" stroke="${s}" stroke-width="1.2"/>`;
  }).join('');
}

// uma parede de frente: módulos dela, cotas das larguras embaixo e das alturas na esquerda
function parede(itens, comp, H, nome) {
  const larg = Math.max(comp, ...itens.map(i => i.u + i.m.L)), alt = Math.max(H, ...itens.map(i => (i.m.chao || 0) + i.m.A));
  const fs = Math.max(40, Math.min(90, larg * 0.016)), padE = fs * 4, padB = fs * 5, padT = fs * 1.5;
  const yb = alt;   // chão
  let svg = '';
  if (comp > 0) svg += `<rect x="0" y="${yb - H}" width="${comp}" height="${H}" fill="none" stroke="#b8ad98" stroke-width="3" stroke-dasharray="20 12"/>`;
  svg += `<line x1="${-fs}" y1="${yb}" x2="${larg + fs}" y2="${yb}" stroke="#555" stroke-width="3"/>`;
  for (const i of itens) {
    svg += frente(i.m, i.pecas, i.u, yb);
    svg += `<text x="${i.u + i.m.L / 2}" y="${yb - (i.m.chao || 0) - i.m.A / 2}" font-size="${fs * 1.1}" text-anchor="middle" fill="#1f3b5c" font-weight="700" opacity=".75">${i.n}</text>`;
  }
  // larguras: uma linha com cada módulo (e os espaços entre eles) e outra com o total
  const marcas = [...new Set([0, ...itens.flatMap(i => [i.u, i.u + i.m.L]), ...(comp > 0 ? [comp] : [])])].sort((a, b) => a - b);
  for (let k = 0; k < marcas.length - 1; k++) svg += cotaH(marcas[k], marcas[k + 1], yb + fs * 1.8, fs);
  svg += cotaH(marcas[0], marcas.at(-1), yb + fs * 3.8, fs);
  // alturas: corrente na esquerda com os níveis (chão, começo e fim de cada módulo, teto)
  const niveis = [...new Set([0, ...itens.flatMap(i => [i.m.chao || 0, (i.m.chao || 0) + i.m.A]), ...(H > 0 ? [H] : [])])].sort((a, b) => a - b);
  for (let k = 0; k < niveis.length - 1; k++) svg += cotaV(-fs * 1.6, yb - niveis[k + 1], yb - niveis[k], fs);
  const vb = `${-padE} ${yb - alt - padT} ${larg + padE + fs} ${alt + padT + padB}`;
  return `<section class="v2-folha"><h2>${nome}</h2><svg viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">${svg}</svg></section>`;
}

// planta: cada módulo visto de cima, com o número dele; paredes em cinza
function planta(ambiente, s, ps) {
  const caixas = ambiente.map((m, i) => S.volumes(m).map(v => ps[i].caixa(v)));
  const x0 = 0, x1 = s.W, z1 = s.D;
  const fs = Math.max(40, Math.min(90, (x1 - x0) * 0.016));
  let svg = `<path d="M-100 -100 H${s.W + 100} V${s.D + 100} H-100 Z M0 0 V${s.D} H${s.W} V0 Z" fill="#cfc8ba" fill-rule="evenodd"/>`;
  svg += cotaH(0, s.W, -100 - fs * 0.8, fs) + cotaV(-100 - fs * 0.8, 0, s.D, fs);
  caixas.forEach((cs, i) => {
    for (const c of cs) svg += `<rect x="${c.x0}" y="${c.z0}" width="${c.x1 - c.x0}" height="${c.z1 - c.z0}" fill="#efe3cf" stroke="#6b4a2b" stroke-width="3"/>`;
    const c = cs[0];
    svg += `<text x="${(c.x0 + c.x1) / 2}" y="${(c.z0 + c.z1) / 2 + fs * 0.4}" font-size="${fs * 1.1}" text-anchor="middle" fill="#1f3b5c" font-weight="700">${i + 1}</text>`;
  });
  const pad = fs * 3;
  return `<section class="v2-folha"><h2>Planta (vista de cima)</h2><svg viewBox="${x0 - 100 - pad} ${-100 - pad} ${x1 - x0 + 200 + 2 * pad} ${z1 + 100 + 2 * pad}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">${svg}</svg></section>`;
}

// cada módulo de frente, com largura, altura e profundidade
function modulo(m, pecas, n) {
  const fs = Math.max(30, Math.min(70, Math.max(m.L, m.A) * 0.04)), yb = m.A + (m.chao || 0);
  const mc = { ...m, chao: 0 };
  let svg = frente(mc, pecas, 0, m.A);
  svg += cotaH(0, m.L, m.A + fs * 1.8, fs) + cotaV(-fs * 1.4, 0, m.A, fs);
  // largura × altura de cada frente (no meio dela) e altura do rodapé (na direita)
  for (const f of frentesDe(m, pecas)) {
    if (f.lado || f.p.diag) continue;   // virada de lado: não dá para ler de frente
    const t = `${mm(f.larg)} × ${mm(f.alt)}`, ft = Math.min(fs * 1.4, f.larg * 0.9 / (t.length * 0.6), f.alt * 0.6), yt = m.A - f.y + ft * 0.35;
    svg += `<text x="${f.x}" y="${yt}" font-size="${ft}" text-anchor="middle" fill="#7a4a12" stroke="#fff" stroke-width="${ft * 0.12}" paint-order="stroke">${t}</text>`;
  }
  const rod = pecas.find(p => p.nome === 'Rodapé · frente');
  if (rod) svg += cotaV(m.L + fs * 1.6, m.A - rod.y1, m.A - rod.y0, fs, '#1f6b3b');
  return `<div class="v2-mod"><svg viewBox="${-fs * 3.4} ${-fs} ${m.L + fs * 5.8} ${m.A + fs * 3.4}" xmlns="http://www.w3.org/2000/svg" font-family="system-ui, sans-serif">${svg}</svg>
    <p><b>${n} · ${m.nome}</b><br>${mm(m.L)} × ${mm(m.A)} × ${mm(S.fundura(m))} mm${m.chao ? ` · ${mm(yb - m.A)} do chão` : ''}</p></div>`;
}

export function folha2d(ambiente, sala, montar, explodir = null) {
  const s = S.salaDe(ambiente, sala), ps = S.posicoes(ambiente, sala), pecas = ambiente.map(m => { try { return montar(m).pecas; } catch { return []; } });
  let html = planta(ambiente, s, ps);
  for (const par of ['fundo', 'E', 'D', 'F']) {
    const comp = S.comprimento(s, par);
    const itens = ambiente.map((m, i) => ({ m, i, n: i + 1, pecas: pecas[i], o: ps[i].o, par: ps[i].parede })).filter(it => it.par === par);
    if (!itens.length) continue;
    // no papel, da esquerda para a direita como quem olha para a parede (esquerda e frente contam ao contrário)
    for (const it of itens) it.u = par === 'E' || par === 'F' ? comp - (it.o + it.m.L) : it.o;
    html += parede(itens, comp, s.H, NOME_PAREDE[par]);
  }
  html += `<section class="v2-folha"><h2>Módulos</h2><div class="v2-mods">${ambiente.map((m, i) => modulo(m, pecas[i], i + 1)).join('')}</div></section>`;
  // vista explodida: cada módulo com as peças afastadas, para ver como monta
  if (explodir) {
    const exps = ambiente.map((m, i) => ({ m, n: i + 1, img: explodir(m) })).filter(e => e.img);
    if (exps.length) html += `<section class="v2-folha"><h2>Vista explodida</h2><div class="v2-exps">${exps.map(e =>
      `<div class="v2-exp"><img src="${e.img}" alt="Vista explodida do módulo ${e.n}"><p><b>${e.n} · ${e.m.nome}</b></p></div>`).join('')}</div></section>`;
  }
  return html;
}
