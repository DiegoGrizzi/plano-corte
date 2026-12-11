// Tela de usinagem da Flexdrill: o operador monta a peça, escolhe as usinagens e baixa o XML para o WS_Drill.
// Tudo roda no navegador; o Supabase só fornece os padrões que o ADM definiu (ADM → Usinagem).
const K = window.ArquivoKdt;
let cfg = { ...Banco.PADROES_USINAGEM };
let usinagens = [];
let sel = -1;
let proxId = 1;

const lerNum = (v) => { const s = String(v ?? '').trim().replace(',', '.'); return s === '' ? NaN : Number(s); };
const mm = (n) => Number.isFinite(n) ? numInt(Math.round(n * 10) / 10) : '?';
const peca = () => ({ L: lerNum($('pL').value), W: lerNum($('pW').value), T: lerNum($('pT').value), nome: $('pNome').value.trim() });
const pecaOk = (p) => p.L > 0 && p.W > 0 && p.T > 0 && p.L <= 6000 && p.W <= 6000 && p.T <= 100;

const BORDAS = { baixo: 'Embaixo', cima: 'Em cima', esquerda: 'Esquerda', direita: 'Direita' };
const FORMAS = { inteira: 'De ponta a ponta', canto: 'Do canto (L)', trecho: 'Só um trecho (U)' };
const horiz = (c) => c.borda === 'baixo' || c.borda === 'cima';
const nomeCanto = (c, qual) => horiz(c) ? (qual === 'origem' ? 'Direita' : 'Esquerda') : (qual === 'origem' ? 'Em cima' : 'Embaixo');
const deOnde = (c) => horiz(c) ? 'a partir da direita' : 'a partir de cima';

function descrever(u) {
  if (u.tipo === 'muxarabi') return `Muxarabi ${mm(u.lado)} a cada ${mm(u.passo)}${u.angulo ? ' (losango)' : ''}`;
  const b = BORDAS[u.borda].toLowerCase();
  if (u.forma === 'inteira') return `Cava 45° ${b}, ponta a ponta`;
  if (u.forma === 'canto') return `Cava 45° ${b}, ${mm(u.comp)} do canto ${nomeCanto(u, u.canto).toLowerCase()}`;
  return `Cava 45° ${b}, de ${mm(u.inicio)} a ${mm(u.inicio + u.comp)}`;
}

// ---------- Padrões do ADM ----------
(async () => {
  try { cfg = await Banco.configUsinagem(); } catch { /* sem internet: segue com os valores de fábrica */ }
})();

// ---------- Lista ----------
function compBorda(c, p) { return horiz(c) ? p.L : p.W; }

function novaCava() {
  const p = peca();
  const c = { id: proxId++, tipo: 'cava45', borda: 'baixo', forma: 'inteira', canto: 'origem',
    dist: cfg.usin_cava_dist, prof: cfg.usin_cava_prof, sobra: cfg.usin_cava_sobra };
  const len = pecaOk(p) ? compBorda(c, p) : 600;
  c.comp = Math.round(Math.min(200, len / 2));
  c.inicio = Math.round((len - c.comp) / 2);
  return c;
}
const novoMux = () => ({ id: proxId++, tipo: 'muxarabi', lado: cfg.usin_mux_lado, passo: cfg.usin_mux_passo, margem: cfg.usin_mux_margem, fresa: cfg.usin_mux_fresa, angulo: 0 });

$('addCava').onclick = () => { usinagens.push(novaCava()); selecionar(usinagens.length - 1); };
$('addMux').onclick = () => { usinagens.push(novoMux()); selecionar(usinagens.length - 1); };

function desenharLista() {
  const ul = $('lista');
  ul.innerHTML = '';
  usinagens.forEach((u, i) => {
    const li = document.createElement('li');
    li.className = i === sel ? 'ativo' : '';
    li.innerHTML = `<span>${esc(descrever(u))}</span><button type="button" class="perigo" title="Remover">Remover</button>`;
    li.onclick = () => selecionar(i);
    li.querySelector('button').onclick = (ev) => { ev.stopPropagation(); usinagens.splice(i, 1); selecionar(Math.min(sel, usinagens.length - 1)); };
    ul.appendChild(li);
  });
  $('listaVazia').classList.toggle('oculto', usinagens.length > 0);
}

function selecionar(i) { sel = i; desenharEditor(); atualizar(); }

// ---------- Editor da usinagem escolhida ----------
const campo = (id, rot, valor, dica = '') =>
  `<div class="campo"><label for="${id}">${rot}${dica ? ` <span class="dica">${dica}</span>` : ''}</label><input id="${id}" inputmode="decimal" value="${esc(String(valor).replace('.', ','))}"></div>`;
const segmentos = (nome, opcoes, atual) =>
  `<div class="segmentos" data-nome="${nome}">${Object.entries(opcoes).map(([v, r]) => `<button type="button" data-v="${v}" class="${v === atual ? 'ativo' : ''}">${r}</button>`).join('')}</div>`;

function desenharEditor() {
  const ed = $('editor');
  const u = usinagens[sel];
  ed.classList.toggle('oculto', !u);
  if (!u) return;
  if (u.tipo === 'muxarabi') {
    ed.innerHTML = `<h2 class="secao">Muxarabi</h2>
      <div class="duas">${campo('eLado', 'Lado do quadrado', u.lado)}${campo('ePasso', 'Passo (centro a centro)', u.passo)}</div>
      <div class="duas">${campo('eMargem', 'Margem mínima', u.margem)}${campo('eFresa', 'Fresa (Ø)', u.fresa)}</div>
      <label class="check"><input type="checkbox" id="eLosango" ${u.angulo ? 'checked' : ''}> Quadrados girados 45° (losango)</label>
      <p class="dica" style="margin:0">A grade fica centralizada na peça. Os quadrados são vazados (espessura + 0,1 mm).</p>`;
  } else {
    const p = peca();
    ed.innerHTML = `<h2 class="secao">Cava 45° <span class="dica">FRESA SUPERIOR 45</span></h2>
      <div class="campo"><label>Borda</label>${segmentos('borda', BORDAS, u.borda)}</div>
      <div class="campo"><label>Tamanho</label>${segmentos('forma', FORMAS, u.forma)}</div>
      ${u.forma === 'canto' ? `<div class="campo"><label>Começa no canto</label>${segmentos('canto', { origem: nomeCanto(u, 'origem'), oposto: nomeCanto(u, 'oposto') }, u.canto)}</div>
        ${campo('eComp', 'Comprimento da cava', u.comp, '(até o centro da fresa)')}` : ''}
      ${u.forma === 'trecho' ? `<div class="duas">${campo('eInicio', 'Início', u.inicio, deOnde(u))}${campo('eComp', 'Comprimento', u.comp)}</div>
        <button type="button" class="pequeno" id="eCentro" style="margin:-4px 0 12px">Centralizar na borda${pecaOk(p) ? ` (${mm(compBorda(u, p))} mm)` : ''}</button>` : ''}
      <div class="tres">${campo('eDist', 'Da borda', u.dist)}${campo('eProf', 'Profund.', u.prof)}${campo('eSobra', 'Fora da peça', u.sobra)}</div>
      <p class="dica" style="margin:0">"Da borda" é até o centro da fresa. A fresa sempre entra e sai fora da peça, senão fura a peça. Valores iniciais definidos pelo ADM.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      const antes = { ...u };
      u[g.dataset.nome] = b.dataset.v;
      // trocando entre borda horizontal e vertical, o trecho tem que caber na nova borda
      if (g.dataset.nome === 'borda' && horiz(antes) !== horiz(u) && pecaOk(p)) {
        const len = compBorda(u, p);
        u.comp = Math.round(Math.min(u.comp, len / 2)); u.inicio = Math.round((len - u.comp) / 2);
      }
      desenharEditor(); atualizar();
    }));
    if ($('eCentro')) $('eCentro').onclick = () => { if (pecaOk(peca())) { u.inicio = Math.round((compBorda(u, peca()) - u.comp) / 2 * 10) / 10; $('eInicio').value = String(u.inicio).replace('.', ','); atualizar(); } };
  }
}

// Lê os campos do editor para a usinagem escolhida (sem redesenhar o editor, para não perder o foco)
$('editor').addEventListener('input', () => {
  const u = usinagens[sel];
  if (!u) return;
  const ler = (id, chave) => { if ($(id)) u[chave] = lerNum($(id).value); };
  if (u.tipo === 'muxarabi') {
    ler('eLado', 'lado'); ler('ePasso', 'passo'); ler('eMargem', 'margem'); ler('eFresa', 'fresa');
    u.angulo = $('eLosango').checked ? 45 : 0;
  } else {
    ler('eComp', 'comp'); ler('eInicio', 'inicio'); ler('eDist', 'dist'); ler('eProf', 'prof'); ler('eSobra', 'sobra');
  }
  atualizar();
});
$('editor').addEventListener('submit', (ev) => ev.preventDefault());
$('formPeca').addEventListener('input', () => { desenharEditor(); atualizar(); });
$('formPeca').addEventListener('submit', (ev) => ev.preventDefault());

// ---------- Desenho (igual ao WS_Drill: origem em cima à direita, X para a esquerda, Y para baixo) ----------
const NS = 'http://www.w3.org/2000/svg';
let svgAtual = null;

function problemas(p) {
  const e = [];
  if (!pecaOk(p)) return ['Informe comprimento, largura e espessura da peça (em mm).'];
  usinagens.forEach((u, i) => {
    const lista = u.tipo === 'muxarabi' ? K.validarMuxarabi(u, p) : K.validarCava45(u, p);
    lista.forEach(m => e.push(`${i + 1}. ${descrever(u)}: ${m}`));
  });
  if (!usinagens.length) e.push('Adicione pelo menos uma usinagem.');
  return e;
}

function atualizar() {
  desenharLista();
  const p = peca();
  const ok = pecaOk(p);
  $('vazio').classList.toggle('oculto', ok);
  $('area').classList.toggle('oculto', !ok);
  const erros = problemas(p);
  $('erros').innerHTML = ok && usinagens.length ? erros.map(esc).join('<br>') : '';
  $('btnBaixar').disabled = erros.length > 0;
  if (!ok) return;
  $('resumo').textContent = `Peça ${mm(p.L)} × ${mm(p.W)} × ${mm(p.T)} mm · ${usinagens.length} usinage${usinagens.length === 1 ? 'm' : 'ns'}`;
  desenhar(p);
}

function desenhar(p) {
  const { L, W } = p;
  const sobraMax = Math.max(30, ...usinagens.filter(u => u.tipo === 'cava45' && u.sobra > 0).map(u => u.sobra));
  const m = sobraMax + K.FRESA_CAVA45.diametro / 2 + Math.max(L, W) * 0.06;
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `${-m} ${-m} ${L + 2 * m} ${W + 2 * m}`);
  const el = (tag, attrs, pai = svg, texto) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (texto !== undefined) e.textContent = texto;
    pai.appendChild(e); return e;
  };
  const tr = Math.max(L, W) / 500; // espessura de traço
  const fs = Math.max(L, W) / 32;   // tamanho de texto
  const sx = (X) => L - X;          // máquina -> tela
  el('defs', {}).innerHTML = `<clipPath id="clipPeca"><rect x="0" y="0" width="${L}" height="${W}"/></clipPath>`;
  el('rect', { x: 0, y: 0, width: L, height: W, fill: 'var(--chapa)', stroke: 'var(--chapa-borda)', 'stroke-width': tr * 2 });
  // cotas e origem
  el('text', { x: L / 2, y: -tr * 6, 'font-size': fs, 'text-anchor': 'middle', fill: 'var(--texto2)' }, svg, mm(L));
  el('text', { x: -tr * 6, y: W / 2, 'font-size': fs, 'text-anchor': 'middle', fill: 'var(--texto2)', transform: `rotate(-90 ${-tr * 6} ${W / 2})` }, svg, mm(W));
  const a = fs * 2.2;
  el('path', { d: `M${L} 0 h${-a} m${a * 0.2} ${-a * 0.12} l${-a * 0.2} ${a * 0.12} l${a * 0.2} ${a * 0.12}`, stroke: '#c0392b', 'stroke-width': tr * 1.5, fill: 'none' });
  el('path', { d: `M${L} 0 v${a} m${-a * 0.12} ${-a * 0.2} l${a * 0.12} ${a * 0.2} l${a * 0.12} ${-a * 0.2}`, stroke: '#2a4fbf', 'stroke-width': tr * 1.5, fill: 'none' });
  el('text', { x: L - a - fs * 0.2, y: -fs * 0.2, 'font-size': fs * 0.7, 'text-anchor': 'end', fill: '#c0392b' }, svg, 'X+');
  el('text', { x: L + fs * 0.2, y: a + fs * 0.7, 'font-size': fs * 0.7, fill: '#2a4fbf' }, svg, 'Y+');

  usinagens.forEach((u, i) => {
    const ativo = i === sel;
    const g = el('g', { 'data-i': i });
    if (u.tipo === 'muxarabi') {
      if (K.validarMuxarabi(u, p).length) return;
      for (const q of K.gradeMuxarabi(u, p).quadrados) {
        const x = sx(q.x1 + u.lado), y = q.y1;
        el('rect', { x, y, width: u.lado, height: u.lado, rx: u.fresa / 2, fill: ativo ? '#3d6fa3' : '#55606b', stroke: 'none',
          transform: u.angulo ? `rotate(${-u.angulo} ${x + u.lado / 2} ${y + u.lado / 2})` : '' }, g);
      }
      g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); });
      return;
    }
    if (K.validarCava45(u, p).length) return;
    const pts = K.pontosCava45(u, p).map(([X, Y]) => `${sx(X)},${Y}`).join(' ');
    const banda = { points: pts, fill: 'none', 'stroke-width': K.FRESA_CAVA45.diametro, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    el('polyline', { ...banda, stroke: ativo ? 'rgba(46,160,67,.25)' : 'rgba(80,80,80,.18)' }, g);
    el('polyline', { ...banda, stroke: ativo ? '#2ea043' : '#7d8590', 'clip-path': 'url(#clipPeca)' }, g);
    el('polyline', { points: pts, fill: 'none', stroke: '#1d1d1b', 'stroke-width': tr, 'stroke-dasharray': `${tr * 5} ${tr * 3}` }, g);
    if (ativo && u.forma !== 'inteira') cotaCava(u, p, el, fs, tr, sx);
    const alvo = el('polyline', { ...banda, stroke: 'transparent', 'pointer-events': 'stroke' }, g);
    alvo.style.cursor = u.forma === 'inteira' ? 'pointer' : 'grab';
    alvo.addEventListener('pointerdown', (ev) => iniciarArraste(ev, i));
  });
  $('desenho').innerHTML = '';
  $('desenho').appendChild(svg);
  svgAtual = svg;
}

// Cota da cava escolhida: posição de início/fim ao longo da borda, medida a partir da origem
function cotaCava(u, p, el, fs, tr, sx) {
  const len = compBorda(u, p);
  let a, b;
  if (u.forma === 'trecho') { a = u.inicio; b = u.inicio + u.comp; }
  else if (u.canto === 'oposto') { a = len - u.comp; b = len; }
  else { a = 0; b = u.comp; }
  const txt = `${mm(a)} → ${mm(b)}`;
  const off = u.dist + K.FRESA_CAVA45.diametro / 2 + fs * 1.1;
  const meio = (a + b) / 2;
  let x, y, rot = 0;
  if (u.borda === 'baixo') { x = sx(meio); y = p.W - off; }
  else if (u.borda === 'cima') { x = sx(meio); y = off + fs * 0.4; }
  else if (u.borda === 'direita') { x = sx(off); y = meio; rot = -90; }
  else { x = sx(p.L - off); y = meio; rot = -90; }
  el('text', { x, y, 'font-size': fs * 0.9, 'font-weight': 600, 'text-anchor': 'middle', fill: '#1a5e2a', 'paint-order': 'stroke', stroke: 'var(--chapa)', 'stroke-width': tr * 4,
    transform: rot ? `rotate(${rot} ${x} ${y})` : '' }, undefined, txt);
}

// ---------- Arrastar a cava com o mouse ----------
function pontoMm(ev) {
  const pt = svgAtual.createSVGPoint();
  pt.x = ev.clientX; pt.y = ev.clientY;
  const s = pt.matrixTransform(svgAtual.getScreenCTM().inverse());
  const p = peca();
  return { X: p.L - s.x, Y: s.y };
}

function iniciarArraste(ev, i) {
  ev.preventDefault();
  if (sel !== i) selecionar(i);
  const u = usinagens[i];
  if (u.forma === 'inteira') return;
  const ao = (pm) => horiz(u) ? pm.X : pm.Y; // posição ao longo da borda
  const t0 = ao(pontoMm(ev));
  const orig = { inicio: u.inicio, comp: u.comp };
  const mover = (e) => {
    const p = peca();
    const len = compBorda(u, p);
    const dt = Math.round(ao(pontoMm(e)) - t0);
    if (u.forma === 'trecho') u.inicio = Math.min(Math.max(0, orig.inicio + dt), len - u.comp);
    else u.comp = Math.min(Math.max(10, orig.comp + (u.canto === 'oposto' ? -dt : dt)), len - 10);
    if ($('eInicio')) $('eInicio').value = String(u.inicio).replace('.', ',');
    if ($('eComp')) $('eComp').value = String(u.comp).replace('.', ',');
    atualizar();
  };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
}

// ---------- Baixar ----------
$('btnBaixar').onclick = () => {
  const p = peca();
  const erros = problemas(p);
  if (erros.length) { $('erros').innerHTML = erros.map(esc).join('<br>'); return; }
  const nomeArq = `${(p.nome || 'PECA').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^\w\-]+/g, '_').replace(/^_+|_+$/g, '') || 'PECA'}_${p.L}x${p.W}x${p.T}.xml`;
  baixarArquivo(K.gerarKdt(p, usinagens), nomeArq, 'application/xml');
};

atualizar();
