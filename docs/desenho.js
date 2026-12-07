// Desenho do plano em SVG (compartilhado entre operador e ADM).
// Origem no canto inferior esquerdo, como na máquina.
const CORES = ['#9FC5E8', '#B6D7A8', '#F9CB9C', '#D5A6BD', '#FFE599', '#A2C4C9', '#B4A7D6', '#EA9999', '#C9DAF8', '#D9EAD3', '#FCE5CD', '#CFE2F3'];

function corDaMedida(resumo, ref) {
  const i = resumo.findIndex(m => m.id === ref);
  return CORES[(i < 0 ? 0 : i) % CORES.length];
}

function fmtMm(n) { return Number(n).toLocaleString('pt-BR', { maximumFractionDigits: 1 }); }

function desenharPlano({ retalho, refilo, pecas, resumo }) {
  const W = retalho.w, H = retalho.h;
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', `${-20} ${-20} ${W + 40} ${H + 40}`);
  svg.setAttribute('class', 'desenho');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Plano de corte do retalho ${W} por ${H}`);
  const el = (tag, attrs, texto) => {
    const e = document.createElementNS(ns, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (texto !== undefined) e.textContent = texto;
    svg.appendChild(e);
    return e;
  };
  const traco = Math.max(W, H) / 600;
  el('rect', { x: 0, y: 0, width: W, height: H, fill: 'var(--chapa)', stroke: 'var(--chapa-borda)', 'stroke-width': traco * 2 });
  if (refilo > 0) el('rect', { x: refilo, y: refilo, width: W - 2 * refilo, height: H - 2 * refilo, fill: 'none', stroke: 'var(--chapa-borda)', 'stroke-width': traco, 'stroke-dasharray': `${traco * 6} ${traco * 4}` });
  for (const p of pecas) {
    const y = H - p.y - p.h;
    el('rect', { x: p.x, y, width: p.w, height: p.h, fill: corDaMedida(resumo, p.ref), stroke: '#2c2c2a', 'stroke-width': traco });
    const fs = Math.min(p.w / 6.5, p.h / 2.2, Math.max(W, H) / 38);
    if (fs >= Math.max(W, H) / 140) {
      el('text', { x: p.x + p.w / 2, y: y + p.h / 2, 'font-size': fs, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#1d1d1b', 'font-family': 'Segoe UI, Arial, sans-serif' },
        `${fmtMm(p.w)}×${fmtMm(p.h)}`);
    }
  }
  return svg;
}
