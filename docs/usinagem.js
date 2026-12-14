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
const FORMAS = { inteira: 'A borda inteira', canto: 'Do canto (L)', trecho: 'Só um trecho (U)' };
const OPOSTA = { baixo: 'cima', cima: 'baixo', direita: 'esquerda', esquerda: 'direita' };
const horiz = (c) => c.borda === 'baixo' || c.borda === 'cima';
const nomeCanto = (c, qual) => horiz(c) ? (qual === 'origem' ? 'Direita' : 'Esquerda') : (qual === 'origem' ? 'Em cima' : 'Embaixo');
const deOnde = (c) => horiz(c) ? 'a partir da direita' : 'a partir de cima';

const FACES = { frente: 'Face de cima', inferior: 'Face de baixo', ambas: 'As duas faces' };
const segFace = (u) => `<div class="campo"><label>Em qual face</label>${segmentos('face', FACES, u.face || 'frente')}</div>`;
function descrever(u) {
  if (u.tipo === 'minifix') return descrever0(u);
  if ((u.tipo === 'led' || u.tipo === 'fundo') && u.face && u.face !== 'frente') return descrever1(u) + (u.face === 'ambas' ? ' (nas 2 faces)' : ' (face de baixo)');
  return descrever1(u);
}
function descrever1(u) {
  const op = [u.opostoH && 'oposto H', u.opostoV && 'oposto V'].filter(Boolean);
  return descrever0(u) + (op.length ? ` + ${op.join(' e ')}` : '');
}
function descrever0(u) {
  if (u.tipo === 'minifix') {
    const pontas = u.opostoH || u.opostoV ? `bordas ${BORDAS[u.borda].toLowerCase()} e ${BORDAS[OPOSTA[u.borda]].toLowerCase()}` : `borda ${BORDAS[u.borda].toLowerCase()}`;
    return u.lado === 'parafuso' ? `Minifix (peça do parafuso, outra peça de ${mm(u.espOutra)}), ${pontas}` : `Minifix (peça do tambor), ${pontas}`;
  }
  if (u.tipo === 'fundo') {
    const b = { baixo: 'de baixo', cima: 'de cima', direita: 'direita', esquerda: 'esquerda' }[u.borda];
    return u.modo === 'rebaixo' ? `Fundo de gaveta: rebaixo ${mm(u.larg)} mm na borda ${b}${u.passaDireto ? ', passa direto' : ''}`
      : `Fundo de gaveta: rasgo ${mm(u.larg)} mm a ${mm(u.dist)} mm da borda ${b}${u.passaDireto ? ', passa direto' : ''}`;
  }
  if (u.tipo === 'led') return `Rasgo de LED ${mm(u.larg)} × ${mm(u.prof)}, a ${mm(u.dist)} mm da borda ${{ baixo: 'de baixo', cima: 'de cima', direita: 'direita', esquerda: 'esquerda' }[u.borda]}${u.passaDireto ? ', passa direto' : u.furo ? ', com furo do fio' : ''}`;
  if (u.tipo === 'recorte') return `Recorte ${mm(u.comp)} × ${mm(u.larg)} ${u.vazado ? 'vazado' : 'rebaixo'}, centro em ${mm(u.x)} × ${mm(u.y)}`;
  if (u.tipo === 'dobradica') return `${u.qtd} dobradiça${u.qtd === 1 ? '' : 's'} ${BORDAS[u.borda].toLowerCase()}${u.fixacao ? ', com fixação' : ''}`;
  if (u.tipo === 'puxador') return `Puxador ${u.entre > 0 ? mm(u.entre) + ' mm' : '1 furo'}${u.entre > 0 ? (u.direcao === 'y' ? ' na vertical' : ' na horizontal') : ''}, centro em ${mm(u.x)} × ${mm(u.y)}`;
  if (u.tipo === 'muxarabi') return `Muxarabi ${u.colunas} × ${u.linhas} quadrados${u.modo === 'bloco' ? ' juntos' : ' espalhados'}${u.angulo ? ' (losango)' : ''}`;
  if (u.tipo === 'topo') return `${u.qtd > 1 ? `${u.qtd} furos` : 'Furo'} de topo ${BORDAS[u.borda].toLowerCase()}, em ${mm(u.pos)}`;
  if (u.tipo === 'furos') return `${u.qtd > 1 ? `${u.qtd} furos` : 'Furo'} em ${mm(u.x)} × ${mm(u.y)}`;
  const b = BORDAS[u.borda].toLowerCase();
  if (u.forma === 'inteira') return `Cava 45° ${b}, borda inteira`;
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
    dist: cfg.usin_cava_dist, prof: cfg.usin_cava_prof, sobra: cfg.usin_cava_sobra, acab: cfg.usin_acabamento };
  const len = pecaOk(p) ? compBorda(c, p) : 600;
  c.comp = Math.round(Math.min(200, len / 2));
  c.inicio = Math.round((len - c.comp) / 2);
  return c;
}
// Muxarabi: começa como bloco junto e centralizado (5 × 5, ou menos se a peça for pequena); o operador digita quantos quer.
function novoMux() {
  const p = peca();
  const m = { id: proxId++, tipo: 'muxarabi', modo: 'bloco', lado: cfg.usin_mux_lado, espaco: cfg.usin_mux_espaco,
    margem: cfg.usin_mux_margem, fresa: cfg.usin_mux_fresa, angulo: 0, dx: 0, dy: 0 };
  const cabe = (tam) => Math.max(1, Math.min(5, Math.floor((tam - 2 * m.margem + m.espaco) / (m.lado + m.espaco))));
  m.colunas = pecaOk(p) ? cabe(p.L) : 5;
  m.linhas = pecaOk(p) ? cabe(p.W) : 5;
  return m;
}
function novoFuro() {
  const p = peca();
  return { id: proxId++, tipo: 'furos', diam: cfg.usin_furo_diam, prof: cfg.usin_furo_prof, qtd: 1, espaco: 32, direcao: 'x',
    x: pecaOk(p) ? Math.round(p.L / 2) : 100, y: pecaOk(p) ? Math.round(p.W / 2) : 100 };
}

$('addCava').onclick = () => { usinagens.push(novaCava()); selecionar(usinagens.length - 1); };
function novoTopo() {
  const p = peca();
  const u = { id: proxId++, tipo: 'topo', borda: 'direita', diam: cfg.usin_topo_diam, prof: cfg.usin_topo_prof, qtd: 1, espaco: 32 };
  u.pos = pecaOk(p) ? Math.round(p.W / 2) : 50;
  return u;
}
$('addTopo').onclick = () => { usinagens.push(novoTopo()); selecionar(usinagens.length - 1); };
$('addFuro').onclick = () => { usinagens.push(novoFuro()); selecionar(usinagens.length - 1); };
$('addMux').onclick = () => { usinagens.push(novoMux()); selecionar(usinagens.length - 1); };
// Dobradiça de caneco: quantidade sugerida pela altura da porta (o tamanho da borda escolhida)
function novaDobradica() {
  const p = peca();
  const u = { id: proxId++, tipo: 'dobradica', borda: 'direita', diam: cfg.usin_dob_diam, prof: cfg.usin_dob_prof, recuo: cfg.usin_dob_recuo, canto: cfg.usin_dob_canto,
    fixacao: true, fixDiam: cfg.usin_dob_fix_diam, fixProf: cfg.usin_dob_fix_prof, fixEntre: cfg.usin_dob_fix_entre, fixRecuo: cfg.usin_dob_fix_recuo };
  u.qtd = pecaOk(p) ? K.qtdDobradicas(compBorda(u, p)) : 2;
  return u;
}
function novoPuxador() {
  const p = peca();
  return { id: proxId++, tipo: 'puxador', diam: cfg.usin_pux_diam, prof: cfg.usin_pux_prof, passante: !(cfg.usin_pux_prof > 0), entre: cfg.usin_pux_entre, direcao: 'x',
    x: pecaOk(p) ? Math.round(p.L / 2) : 100, y: pecaOk(p) ? Math.round(p.W / 2) : 100 };
}
$('addDob').onclick = () => { usinagens.push(novaDobradica()); selecionar(usinagens.length - 1); };
$('addPux').onclick = () => { usinagens.push(novoPuxador()); selecionar(usinagens.length - 1); };
const MEDIDAS_PUX = [96, 128, 160, 192, 256, 320];
// Recorte retangular: puxador de embutir (rebaixo), cooktop, tomada, passa-fio (vazado)
function novoRecorte() {
  const p = peca();
  const comp = pecaOk(p) ? Math.min(100, Math.round(p.L / 2)) : 100, larg = pecaOk(p) ? Math.min(50, Math.round(p.W / 2)) : 50;
  return { id: proxId++, tipo: 'recorte', vazado: true, comp, larg, fresa: cfg.usin_rec_fresa, prof: cfg.usin_rec_prof,
    x: pecaOk(p) ? Math.round(p.L / 2) : 100, y: pecaOk(p) ? Math.round(p.W / 2) : 100 };
}
// Rasgo para fundo de gaveta: automático. O operador só escolhe a borda, a distância (10/15) e a largura (7/6,7).
const DIST_FUNDO = { 10: '10 mm', 15: '15 mm' };
// largura do rasgo = espessura do fundo + folga (6,7 com a fresa 6; o resto com a fresa 7, em quantas passadas precisar)
// (lista de pares para manter a ordem: em objeto, o JS poria o "7" antes do "6.7")
const LARG_FUNDO = [['6.7', '6,7'], ['7', '7'], ['12.7', '12,7'], ['15.7', '15,7'], ['18.7', '18,7']];
function novoFundo() {
  return { id: proxId++, tipo: 'fundo', modo: 'rasgo', borda: 'baixo', dist: 10, larg: 7, prof: cfg.usin_fundo_prof, folga: cfg.usin_fundo_folga, acab: cfg.usin_acabamento, face: 'frente' };
}
// Minifix: 2 em cada ponta da peça (nas duas pontas). Na peça do tambor: tambor na face + furo de topo; na outra: o furo do parafuso.
let espLista = [];
function novoMinifix() {
  const u = { id: proxId++, tipo: 'minifix', lado: 'tambor', borda: 'direita', opostoH: true, opostoV: false, canto: cfg.usin_mfx_canto,
    tamDiam: cfg.usin_mfx_tam_diam, tamProf: cfg.usin_mfx_tam_prof, tamRecuo: cfg.usin_mfx_tam_recuo, pinoDiam: cfg.usin_mfx_pino_diam, pinoProf: cfg.usin_mfx_pino_prof,
    parDiam: cfg.usin_mfx_par_diam, parProf: cfg.usin_mfx_par_prof, espOutra: espLista.includes(15) ? 15 : (espLista[0] || 15) };
  return u;
}
// "nas duas pontas" = lado oposto no eixo da ponta escolhida
function duasPontas(u, sim) { const h = !horiz(u); u.opostoH = h && sim; u.opostoV = !h && sim; }
// rasgo <-> rebaixo: o rebaixo encosta na borda e tem a profundidade própria (ADM)
function trocarModoFundo(u, modo) {
  if (u.modo === modo) return;
  u.modo = modo;
  if (modo === 'rebaixo') { u.dist = 0; u.prof = cfg.usin_rebaixo_prof; }
  else { u.dist = 10; u.prof = cfg.usin_fundo_prof; if (!LARG_FUNDO.some(([v]) => v === String(u.larg))) u.larg = 7; }
}
$('addFundo').onclick = () => { usinagens.push(novoFundo()); selecionar(usinagens.length - 1); };
// Rasgo para LED: perfis (largura × profundidade) cadastrados no ADM; o operador escolhe o perfil, a borda e a distância.
function perfisLed() {
  return [1, 2, 3].map(n => ({ larg: cfg[`usin_led${n}_larg`], prof: cfg[`usin_led${n}_prof`] })).filter(q => q.larg > 0 && q.prof > 0);
}
function novoLed() {
  const pf = perfisLed()[0] || { larg: 11.2, prof: 11 };
  const u0 = { id: proxId++, tipo: 'led', borda: 'baixo', dist: 30, larg: pf.larg, prof: pf.prof, folga: cfg.usin_fundo_folga, acab: cfg.usin_acabamento,
    furo: true, furoDiam: cfg.usin_led_furo_diam, face: 'frente',
    // como a peça é montada: por cima da lateral (para antes da borda, furo depois da lateral) ou entre as laterais (passa direto)
    passaDireto: false, espLateral: espLista.includes(15) ? 15 : (espLista[0] || 15) };
  u0.folga = cfg.usin_led_folga;
  return u0;
}
$('addLed').onclick = () => { usinagens.push(novoLed()); selecionar(usinagens.length - 1); };
$('addMfx').onclick = () => { usinagens.push(novoMinifix()); selecionar(usinagens.length - 1); };
$('addRec').onclick = () => { usinagens.push(novoRecorte()); selecionar(usinagens.length - 1); };

// usinagens que ficam uma em cima da outra: índice -> lista de índices
let batendo = new Map();
function calcularBatendo(p) {
  batendo = new Map();
  if (!pecaOk(p) || p.T < K.ESPESSURA_MIN) return;
  for (const [i, j] of K.colisoes(usinagens, p)) {
    batendo.set(i, [...(batendo.get(i) || []), j]);
    if (j !== i) batendo.set(j, [...(batendo.get(j) || []), i]);
  }
}
function desenharLista() {
  const ul = $('lista');
  ul.innerHTML = '';
  usinagens.forEach((u, i) => {
    const li = document.createElement('li');
    const bate = batendo.get(i);
    li.className = (i === sel ? 'ativo' : '') + (bate ? ' batendo' : '');
    const outras = bate ? bate.filter(j => j !== i) : [];
    const txtBate = !bate ? '' : [bate.includes(i) && 'A cópia do lado oposto fica em cima dela mesma', outras.length && `Fica em cima da usinagem ${outras.map(j => j + 1).join(' e ')}`].filter(Boolean).join('. ');
    li.innerHTML = `<span>${esc(descrever(u))}${bate ? `<small class="bate">${txtBate}</small>` : ''}</span><button type="button" class="perigo" title="Remover">Remover</button>`;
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
  `<div class="segmentos" data-nome="${nome}">${(Array.isArray(opcoes) ? opcoes : Object.entries(opcoes)).map(([v, r]) => `<button type="button" data-v="${v}" class="${v === atual ? 'ativo' : ''}">${r}</button>`).join('')}</div>`;

function desenharEditor() {
  const ed = $('editor');
  const u = usinagens[sel];
  ed.classList.toggle('oculto', !u);
  if (!u) return;
  if (u.tipo === 'muxarabi') {
    const bloco = u.modo === 'bloco';
    ed.innerHTML = `<h2 class="secao">Muxarabi</h2>
      <div class="campo"><label>Como distribuir</label>${segmentos('modo', { bloco: 'Juntos (bloco)', espalhar: 'Espalhados na peça' }, u.modo)}</div>
      <div class="duas">${campo('eCol', 'Quadrados no comprimento', u.colunas)}${campo('eLin', 'Quadrados na largura', u.linhas)}</div>
      ${bloco ? `<div class="duas">${campo('eMuxDir', 'Da borda direita', '', '(até o bloco)')}${campo('eMuxCima', 'Da borda de cima', '', '(até o bloco)')}</div>
        <button type="button" class="pequeno" id="eCentroMux" style="margin:-4px 0 12px">Centralizar na peça</button>` : ''}
      <label class="check"><input type="checkbox" id="eLosango" ${u.angulo ? 'checked' : ''}> Quadrados girados 45° (losango)</label>
      <p class="dica" style="margin:0" id="eInfoMux"></p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { u[g.dataset.nome] = b.dataset.v; desenharEditor(); atualizar(); }));
    if ($('eCentroMux')) $('eCentroMux').onclick = () => { u.dx = 0; u.dy = 0; atualizar(); };
  } else if (u.tipo === 'dobradica') {
    const p = peca();
    ed.innerHTML = `<h2 class="secao">Dobradiça de caneco <span class="dica">furo do caneco na face</span></h2>
      <div class="campo"><label>Borda das dobradiças</label>${segmentos('borda', BORDAS, u.borda)}</div>
      ${campo('eQtd', 'Quantidade', u.qtd)}
      <label class="check"><input type="checkbox" id="eFix" ${u.fixacao ? 'checked' : ''}> Com os 2 furos ao lado do caneco</label>
      ${Array.isArray(u.posicoes) ? '<button type="button" class="pequeno" id="eAutoDob" style="margin:0 0 10px">Voltar à distribuição automática</button>' : ''}
      <p class="dica" style="margin:0" id="eInfoDob"></p>`;
    if ($('eAutoDob')) $('eAutoDob').onclick = () => { u.posicoes = null; desenharEditor(); atualizar(); };
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      u.borda = b.dataset.v; u.posicoes = null;
      if (pecaOk(p)) u.qtd = K.qtdDobradicas(compBorda(u, p)); // nova borda: sugere de novo pela altura
      desenharEditor(); atualizar();
    }));
  } else if (u.tipo === 'minifix') {
    const par = u.lado === 'parafuso', duas = !!(u.opostoH || u.opostoV);
    ed.innerHTML = `<h2 class="secao">Minifix</h2>
      <div class="campo"><label>Esta peça é a</label>${segmentos('lado', { tambor: 'Peça do tambor', parafuso: 'Peça do parafuso' }, u.lado)}</div>
      <div class="campo"><label>Borda do minifix</label>${segmentos('borda', BORDAS, u.borda)}</div>
      <label class="check"><input type="checkbox" id="eDuas" ${duas ? 'checked' : ''}> Nas duas bordas (${BORDAS[u.borda].toLowerCase()} e ${BORDAS[OPOSTA[u.borda]].toLowerCase()})</label>
      ${par ? `<div class="campo"><label>Espessura da peça do tambor</label>${segmentos('espOutra', (espLista.length ? espLista : [15, 18]).map(n => [String(n), `${String(n).replace('.', ',')} mm`]), String(u.espOutra))}</div>` : ''}
      <p class="dica" style="margin:0" id="eInfoMfx"></p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      const n = g.dataset.nome;
      if (n === 'borda') { const d = !!(u.opostoH || u.opostoV); u.borda = b.dataset.v; duasPontas(u, d); }
      else if (n === 'espOutra') u.espOutra = Number(b.dataset.v);
      else u[n] = b.dataset.v;
      desenharEditor(); atualizar();
    }));
    return; // o minifix tem o próprio "nas duas pontas"
  } else if (u.tipo === 'led') {
    const pfs = perfisLed();
    const nomeB = { baixo: 'de baixo', cima: 'de cima', direita: 'direita', esquerda: 'esquerda' }[u.borda];
    ed.innerHTML = `<h2 class="secao">Rasgo para LED</h2>
      <div class="campo"><label>Perfil (largura × profundidade)</label>${segmentos('perfil', pfs.map((q, k) => [String(k), `${mm(q.larg)} × ${mm(q.prof)}`]), String(pfs.findIndex(q => q.larg === u.larg && q.prof === u.prof)))}</div>
      <div class="campo"><label>Medir a partir da borda</label>${segmentos('borda', BORDAS, u.borda)}</div>
      ${campo('eDistLed', `Da borda ${nomeB} até o rasgo (mm)`, u.dist, '(até a beira do rasgo)')}
      ${segFace(u)}
      <div class="campo"><label>Como a peça é montada</label>${segmentos('montagem', { cima: 'Por cima da lateral (tampo, base)', entre: 'Entre as laterais (prateleira, tampo encostado)' }, u.passaDireto ? 'entre' : 'cima')}</div>
      ${u.passaDireto ? '' : `<div class="campo"><label>Espessura da lateral</label>${segmentos('espLateral', (espLista.length ? espLista : [15, 18]).map(n => [String(n), `${String(n).replace('.', ',')} mm`]), String(u.espLateral))}</div>
      <label class="check"><input type="checkbox" id="eFuroLed" ${u.furo ? 'checked' : ''}> Furo de ${mm(u.furoDiam)} no começo e no fim do rasgo, para o fio (passante)</label>`}
      <p class="dica" style="margin:0">${u.passaDireto ? 'Peça entre as laterais: o rasgo passa direto, de uma borda à outra.'
        : `Peça por cima da lateral: o rasgo começa e termina a ${mm(u.folga)} mm das bordas, escondido em cima da lateral${u.furo ? `, e o furo do fio fica logo depois da lateral (centro a ${mm(u.espLateral + u.furoDiam / 2)} mm da borda)` : ''}.`} Arraste o rasgo com o mouse ou clique 2 vezes nele para digitar a distância.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      const n = g.dataset.nome;
      if (n === 'perfil') { const q = pfs[Number(b.dataset.v)]; u.larg = q.larg; u.prof = q.prof; }
      else if (n === 'montagem') u.passaDireto = b.dataset.v === 'entre';
      else if (n === 'espLateral') u.espLateral = Number(b.dataset.v);
      else u[n] = b.dataset.v;
      desenharEditor(); atualizar();
    }));
  } else if (u.tipo === 'fundo') {
    const reb = u.modo === 'rebaixo';
    ed.innerHTML = `<h2 class="secao">Fundo de gaveta</h2>
      <div class="campo"><label>Tipo</label>${segmentos('modo', { rasgo: 'Rasgo', rebaixo: 'Rebaixo (na borda)' }, u.modo)}</div>
      <div class="campo"><label>Borda</label>${segmentos('borda', BORDAS, u.borda)}</div>
      ${reb ? campo('eLargReb', 'Largura do rebaixo (mm)', u.larg, '(encostado na borda)')
        : `<div class="campo"><label>Da borda até o rasgo</label>${segmentos('dist', DIST_FUNDO, String(u.dist))}</div>
      <div class="campo"><label>Largura do rasgo (mm)</label>${segmentos('larg', LARG_FUNDO, String(u.larg))}</div>`}
      ${segFace(u)}
      <div class="campo"><label>Como a peça é montada</label>${segmentos('montagem', { cima: `Por cima da lateral (${reb ? 'o rebaixo' : 'o rasgo'} para antes da borda)`, entre: `Entre as laterais (${reb ? 'o rebaixo' : 'o rasgo'} passa direto)` }, u.passaDireto ? 'entre' : 'cima')}</div>
      <p class="dica" style="margin:0">${u.passaDireto ? `${reb ? 'O rebaixo' : 'O rasgo'} passa direto, de uma borda à outra.`
        : `${reb ? 'O rebaixo' : 'O rasgo'} começa e termina a ${mm(u.folga)} mm das bordas, para não aparecer do lado de fora (padrão do ADM).`} A profundidade segue o padrão do ADM.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      const n = g.dataset.nome;
      if (n === 'modo') trocarModoFundo(u, b.dataset.v);
      else if (n === 'montagem') u.passaDireto = b.dataset.v === 'entre';
      else u[n] = n === 'borda' || n === 'face' ? b.dataset.v : Number(b.dataset.v);
      desenharEditor(); atualizar();
    }));
  } else if (u.tipo === 'recorte') {
    ed.innerHTML = `<h2 class="secao">Recorte retangular <span class="dica">embutir, cooktop, tomada</span></h2>
      <div class="campo"><label>Tipo</label>${segmentos('modoRec', { vazado: 'Vazado (atravessa)', rebaixo: 'Rebaixo (não atravessa)' }, u.vazado ? 'vazado' : 'rebaixo')}</div>
      <div class="duas">${campo('eComp', 'Comprimento', u.comp, '(na horizontal)')}${campo('eLarg', 'Largura', u.larg, '(na vertical)')}</div>
      <div class="duas">${campo('eX', 'Centro X', u.x, 'da direita')}${campo('eY', 'Centro Y', u.y, 'de cima')}</div>
      <div style="display:flex; gap:8px; margin:-4px 0 12px; flex-wrap:wrap">
        <button type="button" class="pequeno" id="eCentroL">Centralizar no comprimento</button>
        <button type="button" class="pequeno" id="eCentroW">Centralizar na largura</button>
      </div>
      <p class="dica" style="margin:0">A posição é do centro do recorte. Arraste o recorte com o mouse ou clique 2 vezes nele para digitar a distância até as bordas.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { u.vazado = b.dataset.v === 'vazado'; desenharEditor(); atualizar(); }));
    $('eCentroL').onclick = () => { if (pecaOk(peca())) { u.x = Math.round(peca().L / 2 * 10) / 10; $('eX').value = String(u.x).replace('.', ','); atualizar(); } };
    $('eCentroW').onclick = () => { if (pecaOk(peca())) { u.y = Math.round(peca().W / 2 * 10) / 10; $('eY').value = String(u.y).replace('.', ','); atualizar(); } };
  } else if (u.tipo === 'puxador') {
    const p = peca();
    ed.innerHTML = `<h2 class="secao">Puxador <span class="dica">furos do parafuso</span></h2>
      <div class="campo"><label>Distância entre furos (mm)</label>${segmentos('entre', Object.fromEntries(MEDIDAS_PUX.map(n => [n, n])), String(u.entre))}</div>
      <div class="duas">${campo('eEntre', 'Outra medida', u.entre, '(0 = 1 furo)')}<div class="campo"><label>Direção</label>${segmentos('direcao', { x: 'Horizontal', y: 'Vertical' }, u.direcao)}</div></div>
      <div class="duas">${campo('eX', 'Centro X', u.x, 'da direita')}${campo('eY', 'Centro Y', u.y, 'de cima')}</div>
      <div style="display:flex; gap:8px; margin:-4px 0 12px; flex-wrap:wrap">
        <button type="button" class="pequeno" id="eCentroL">Centralizar no comprimento</button>
        <button type="button" class="pequeno" id="eCentroW">Centralizar na largura</button>
      </div>
      <p class="dica" style="margin:0">A posição é do centro do puxador (meio entre os 2 furos). Arraste o puxador com o mouse.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      if (g.dataset.nome === 'entre') u.entre = Number(b.dataset.v); else u[g.dataset.nome] = b.dataset.v;
      desenharEditor(); atualizar();
    }));
    $('eCentroL').onclick = () => { if (pecaOk(peca())) { u.x = Math.round(peca().L / 2 * 10) / 10; $('eX').value = String(u.x).replace('.', ','); atualizar(); } };
    $('eCentroW').onclick = () => { if (pecaOk(peca())) { u.y = Math.round(peca().W / 2 * 10) / 10; $('eY').value = String(u.y).replace('.', ','); atualizar(); } };
  } else if (u.tipo === 'topo') {
    const p = peca();
    ed.innerHTML = `<h2 class="secao">Furo de topo <span class="dica">furo horizontal na borda</span></h2>
      <div class="campo"><label>Borda</label>${segmentos('borda', BORDAS, u.borda)}</div>
      ${campo('ePos', 'Posição na borda', u.pos, deOnde(u))}
      <div class="duas">${campo('eQtd', 'Quantidade', u.qtd)}${campo('eEspaco', 'Distância entre furos', u.espaco)}</div>
      <p class="dica" style="margin:0">A posição é do centro do primeiro furo. Com mais de um furo, os outros seguem pela mesma borda; a distância é do centro de um furo ao centro do próximo (ex.: 32 mm). O furo fica sempre no meio da espessura. Arraste o furo com o mouse.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => {
      const antes = horiz(u); u.borda = b.dataset.v;
      if (antes !== horiz(u) && pecaOk(p)) u.pos = Math.round(compBorda(u, p) / 2);
      desenharEditor(); atualizar();
    }));
  } else if (u.tipo === 'furos') {
    ed.innerHTML = `<h2 class="secao">Furos <span class="dica">furo vertical na face</span></h2>
      <div class="duas">${campo('eX', 'Posição X', u.x, 'da direita')}${campo('eY', 'Posição Y', u.y, 'de cima')}</div>
      <div class="duas">${campo('eQtd', 'Quantidade', u.qtd)}${campo('eEspaco', 'Distância entre furos', u.espaco)}</div>
      ${u.qtd > 1 ? `<div class="campo"><label>Fila de furos</label>${segmentos('direcao', { x: 'Na horizontal', y: 'Na vertical' }, u.direcao)}</div>` : ''}
      <p class="dica" style="margin:0">A posição é do centro do primeiro furo, medida a partir da origem (canto de cima à direita). Com mais de um furo, a distância é do centro de um furo ao centro do próximo (ex.: 32 mm). Arraste o furo com o mouse.</p>`;
    ed.querySelectorAll('.segmentos').forEach(g => g.querySelectorAll('button').forEach(b => b.onclick = () => { u[g.dataset.nome] = b.dataset.v; desenharEditor(); atualizar(); }));
  } else {
    const p = peca();
    ed.innerHTML = `<h2 class="secao">Cava 45° <span class="dica">FRESA SUPERIOR 45</span></h2>
      <div class="campo"><label>Borda</label>${segmentos('borda', BORDAS, u.borda)}</div>
      <div class="campo"><label>Tamanho</label>${segmentos('forma', FORMAS, u.forma)}</div>
      ${u.forma === 'canto' ? `<div class="campo"><label>Começa no canto</label>${segmentos('canto', { origem: nomeCanto(u, 'origem'), oposto: nomeCanto(u, 'oposto') }, u.canto)}</div>
        ${campo('eComp', 'Comprimento da cava', u.comp, '(até o centro da fresa)')}` : ''}
      ${u.forma === 'trecho' ? `<div class="duas">${campo('eInicio', 'Início', u.inicio, deOnde(u))}${campo('eComp', 'Comprimento', u.comp)}</div>
        <button type="button" class="pequeno" id="eCentro" style="margin:-4px 0 12px">Centralizar na borda${pecaOk(p) ? ` (${mm(compBorda(u, p))} mm)` : ''}</button>` : ''}
      <p class="dica" style="margin:0">Profundidade e distância da borda seguem o padrão definido pelo ADM.</p>`;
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
  // Lado oposto, como no WS_Drill: repete a mesma usinagem do outro lado da peça, com os mesmos parâmetros
  // Só aparece quando a cópia cai num lugar diferente (ver atualizarOposto)
  ed.insertAdjacentHTML('beforeend', `<div class="oposto" id="eOposto">
      <label>Repetir do lado oposto</label>
      <label class="check" id="eOpHBox"><input type="checkbox" id="eOpH" ${u.opostoH ? 'checked' : ''}> Lado oposto horizontal <span class="dica">(X vira comprimento − X)</span></label>
      <label class="check" id="eOpVBox"><input type="checkbox" id="eOpV" ${u.opostoV ? 'checked' : ''}> Lado oposto vertical <span class="dica">(Y vira largura − Y)</span></label>
    </div>`);
}

// "Lado oposto" só serve quando a cópia vai para outro lugar da peça. Não serve quando:
// - a cópia cai exatamente em cima da original (usinagem centralizada naquele eixo);
// - é um recorte que passa pelo meio da peça (a cópia ficaria encavalada na original).
function servePosicaoOposta(u, p, eixo) {
  const chave = eixo === 'H' ? 'opostoH' : 'opostoV';
  const qtd = (v) => {
    try { return (K.gerarKdt(p, [{ ...u, opostoH: false, opostoV: false, [chave]: v }]).match(/<CAD>/g) || []).length; }
    catch { return null; }
  };
  const sem = qtd(false), com = qtd(true);
  if (sem === null || com === null) return true;   // usinagem ainda com erro: não esconde nada
  if (com === sem) return false;
  if (u.tipo === 'recorte') {
    const { x1, y1 } = K.retRecorte(u);
    if (eixo === 'H' && x1 < p.L / 2 && x1 + u.comp > p.L / 2) return false;
    if (eixo === 'V' && y1 < p.W / 2 && y1 + u.larg > p.W / 2) return false;
  }
  return true;
}
function atualizarOposto(p) {
  const u = usinagens[sel];
  if (!u || !$('eOposto') || !pecaOk(p)) return;
  const h = servePosicaoOposta(u, p, 'H'), v = servePosicaoOposta(u, p, 'V');
  if (!h && u.opostoH) { u.opostoH = false; $('eOpH').checked = false; }
  if (!v && u.opostoV) { u.opostoV = false; $('eOpV').checked = false; }
  $('eOpHBox').classList.toggle('oculto', !h);
  $('eOpVBox').classList.toggle('oculto', !v);
  $('eOposto').classList.toggle('oculto', !h && !v);
}

// Lê os campos do editor para a usinagem escolhida (sem redesenhar o editor, para não perder o foco)
$('editor').addEventListener('input', (ev) => {
  const u = usinagens[sel];
  if (!u) return;
  if ($('eOpH')) { u.opostoH = $('eOpH').checked; u.opostoV = $('eOpV').checked; }
  const ler = (id, chave) => { if ($(id)) u[chave] = lerNum($(id).value); };
  if (u.tipo === 'muxarabi') {
    ler('eCol', 'colunas'); ler('eLin', 'linhas');
    // o operador digitou quanto quer da borda até o bloco: vira o deslocamento a partir do centro
    const p = peca();
    if (u.modo === 'bloco' && pecaOk(p) && (ev.target.id === 'eMuxDir' || ev.target.id === 'eMuxCima')) {
      const g0 = K.gradeMuxarabi({ ...u, dx: 0, dy: 0 }, p);
      const v = lerNum(ev.target.value);
      if (Number.isFinite(v)) {
        if (ev.target.id === 'eMuxDir') u.dx = v - g0.sobraX[0]; else u.dy = v - g0.sobraY[0];
      }
    }
    u.angulo = $('eLosango').checked ? 45 : 0;
  } else if (u.tipo === 'dobradica') {
    if (ev.target.id === 'eQtd' && Array.isArray(u.posicoes)) { u.posicoes = null; if ($('eAutoDob')) $('eAutoDob').remove(); }
    ler('eQtd', 'qtd');
    if (ev.target.id === 'eFix') { u.fixacao = ev.target.checked; desenharEditor(); }
  } else if (u.tipo === 'minifix') {
    if ($('eDuas')) duasPontas(u, $('eDuas').checked);
  } else if (u.tipo === 'led') {
    ler('eDistLed', 'dist');
    if (ev.target.id === 'eFuroLed') u.furo = ev.target.checked;
  } else if (u.tipo === 'fundo') {
    ler('eLargReb', 'larg');
  } else if (u.tipo === 'recorte') {
    ler('eComp', 'comp'); ler('eLarg', 'larg'); ler('eX', 'x'); ler('eY', 'y');
  } else if (u.tipo === 'puxador') {
    ler('eEntre', 'entre'); ler('eX', 'x'); ler('eY', 'y');
    document.querySelectorAll('#editor [data-nome="entre"] button').forEach(b => b.classList.toggle('ativo', Number(b.dataset.v) === u.entre));
  } else if (u.tipo === 'topo') {
    ler('ePos', 'pos'); ler('eQtd', 'qtd'); ler('eEspaco', 'espaco');
  } else if (u.tipo === 'furos') {
    const qtdAntes = u.qtd;
    ler('eX', 'x'); ler('eY', 'y'); ler('eQtd', 'qtd'); ler('eEspaco', 'espaco');
    if ((qtdAntes > 1) !== (u.qtd > 1)) { // mostra/esconde a direção da fila, mantendo o cursor no campo
      const foco = document.activeElement && document.activeElement.id;
      desenharEditor(); if (foco && $(foco)) { const el = $(foco); el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
    }
  } else {
    ler('eComp', 'comp'); ler('eInicio', 'inicio');
  }
  atualizar();
});
$('editor').addEventListener('submit', (ev) => ev.preventDefault());
$('formPeca').addEventListener('input', () => { desenharEditor(); atualizar(); });

// Espessura: o operador escolhe entre as que o ADM cadastrou (não digita)
async function carregarEspessuras() {
  let lista = [];
  try { lista = (await Banco.espessurasUsinagem()).map(e => e.espessura).filter(n => n >= K.ESPESSURA_MIN); espLista = lista; }
  catch { $('pEsp').innerHTML = '<span class="erro" style="display:block;margin:0">Não foi possível carregar as espessuras. Confira a internet e recarregue a página.</span>'; return; }
  if (!lista.length) { $('pEsp').innerHTML = '<span class="erro" style="display:block;margin:0">O ADM ainda não cadastrou as espessuras da furadeira (ADM → Usinagem).</span>'; return; }
  const desenharBotoes = () => {
    $('pEsp').className = '';
    $('pEsp').innerHTML = segmentos('esp', Object.fromEntries(lista.map(n => [n, `${String(n).replace('.', ',')} mm`])), $('pT').value);
    $('pEsp').querySelectorAll('button').forEach(b => b.onclick = () => {
      $('pT').value = b.dataset.v; desenharBotoes();
      $('formPeca').dispatchEvent(new Event('input'));
    });
  };
  if (lista.length === 1) $('pT').value = String(lista[0]);
  desenharBotoes();
  if (lista.length === 1) $('formPeca').dispatchEvent(new Event('input'));
}
carregarEspessuras();
$('formPeca').addEventListener('submit', (ev) => ev.preventDefault());

// ---------- Desenho (igual ao WS_Drill: origem em cima à direita, X para a esquerda, Y para baixo) ----------
const NS = 'http://www.w3.org/2000/svg';
let svgAtual = null;

function problemas(p) {
  const e = [];
  if (!pecaOk(p)) return ['Informe comprimento e largura da peça (em mm) e escolha a espessura.'];
  if (p.T < K.ESPESSURA_MIN) return ['espessura']; // o aviso aparece no card da peça, junto do campo
  usinagens.forEach((u, i) => {
    const lista = u.tipo === 'muxarabi' ? K.validarMuxarabi(u, p) : u.tipo === 'furos' ? K.validarFuros(u, p)
      : u.tipo === 'recorte' ? K.validarRecorte(u, p)
      : u.tipo === 'fundo' ? K.validarFundo(u, p)
      : u.tipo === 'minifix' ? K.validarMinifix(u, p)
      : u.tipo === 'led' ? K.validarLed(u, p)
      : u.tipo === 'dobradica' ? K.validarDobradica(u, p) : u.tipo === 'puxador' ? K.validarPuxador(u, p)
      : u.tipo === 'topo' ? K.validarTopo(u, p) : K.validarCava45(u, p);
    lista.forEach(m => e.push(`${i + 1}. ${descrever(u)}: ${m}`));
  });
  // rasgo na face de baixo onde as garras pegam
  if (!e.length) { const g = K.problemaGarras(usinagens, p); if (g) e.push(g); }
  // uma usinagem em cima da outra (ex.: puxador dentro do recorte vazado)
  if (!e.length) for (const [i, j] of K.colisoes(usinagens, p).slice(0, 1))
    e.push(i === j ? `${i + 1}. ${descrever(usinagens[i])}: a cópia do lado oposto fica em cima da original. Mude a posição ou desmarque o lado oposto.` : `${i + 1}. ${descrever(usinagens[i])} e ${j + 1}. ${descrever(usinagens[j])} ficam uma em cima da outra. Mude a posição ou o tamanho de uma delas.`);
  if (!usinagens.length) e.push('Adicione pelo menos uma usinagem.');
  return e;
}

function atualizar() {
  const p = peca();
  // o minifix se afasta dos rasgos/rebaixos de fundo da mesma peça
  const fundos = usinagens.filter(u => u.tipo === 'fundo');
  usinagens.forEach(u => { if (u.tipo === 'minifix') u._fundos = fundos; });
  const ok = pecaOk(p);
  if (ok) atualizarOposto(p);
  calcularBatendo(p);
  desenharLista();
  $('vazio').classList.toggle('oculto', ok);
  $('area').classList.toggle('oculto', !ok);
  const erros = problemas(p);
  // espessura abaixo do que a máquina usina: aviso no próprio card da peça, e nada segue
  const fina = ok && p.T < K.ESPESSURA_MIN;
  $('pT').classList.toggle('invalido', fina);
  $('pErro').classList.toggle('oculto', !fina);
  $('pErro').textContent = fina ? `A máquina não usina peça com menos de ${K.ESPESSURA_MIN} mm de espessura.` : '';
  document.querySelectorAll('.adicionar button').forEach(b => { b.disabled = fina; });
  $('erros').innerHTML = ok && usinagens.length && !fina ? erros.map(esc).join('<br>') : '';
  $('btnBaixar').disabled = erros.length > 0;
  if (!ok) return;
  $('resumo').textContent = `Peça ${mm(p.L)} × ${mm(p.W)} × ${mm(p.T)} mm · ${usinagens.length} usinage${usinagens.length === 1 ? 'm' : 'ns'}`;
  desenhar(p);
  infoMuxarabi(p);
  infoDobradica(p);
  infoMinifix(p);
}

// Onde ficaram os minifix (iguais nas 2 peças, para casar)
function infoMinifix(p) {
  const u = usinagens[sel];
  if (!u || u.tipo !== 'minifix' || !$('eInfoMfx')) return;
  const par = u.lado === 'parafuso', ok = !K.validarMinifix(u, p).length;
  const medidas = par ? `furo do parafuso Ø ${mm(u.parDiam)} × ${mm(u.parProf)} a ${mm(u.espOutra / 2)} mm da borda (metade da peça de ${mm(u.espOutra)})`
    : `tambor Ø ${mm(u.tamDiam)} × ${mm(u.tamProf)} a ${mm(u.tamRecuo)} mm da borda e furo de topo Ø ${mm(u.pinoDiam)} × ${mm(u.pinoProf)} no meio da espessura`;
  const pos = ok ? ` Centro em ${K.posicoesMinifix(u, p).map(mm).join(' e ')} mm, ${deOnde(u)}.` : '';
  const desviou = ok && K.posicoesMinifix({ ...u, _fundos: [] }, p).join() !== K.posicoesMinifix(u, p).join()
    ? ' Um deles foi afastado para não bater no rasgo/rebaixo do fundo: a outra peça precisa das mesmas posições.' : '';
  $('eInfoMfx').textContent = `${par ? 'Peça do parafuso' : 'Peça do tambor'}: ${medidas}.${pos}${desviou} As medidas seguem o padrão do ADM.`;
}

// Onde ficaram as dobradiças (ao longo da borda) e a quantidade sugerida pela altura
function infoDobradica(p) {
  const u = usinagens[sel];
  if (!u || u.tipo !== 'dobradica' || !$('eInfoDob')) return;
  const len = compBorda(u, p), sug = K.qtdDobradicas(len);
  const proprias = Array.isArray(u.posicoes) && u.posicoes.length === u.qtd;
  const ondeTxt = K.validarDobradica(u, p).length ? '' : `Centro das dobradiças em ${K.posicoesDobradica(u, p).map(mm).join(' · ')} mm, ${deOnde(u)}${proprias ? ' (posições escolhidas pelo operador)' : ''}. Clique 2 vezes numa dobradiça para mudar a posição dela. `;
  $('eInfoDob').textContent = `${ondeTxt}Borda de ${mm(len)} mm: o comum é ${sug} dobradiça${sug === 1 ? '' : 's'}${u.qtd !== sug ? ` (você pôs ${u.qtd})` : ''}.`;
}

// Mostra ao operador o espaço que o sistema calculou entre os quadrados
function infoMuxarabi(p) {
  const u = usinagens[sel];
  if (!u || u.tipo !== 'muxarabi' || !$('eInfoMux')) return;
  // mostra a distância atual da borda até o bloco (sem mexer no campo que o operador está digitando)
  if (u.modo === 'bloco' && $('eMuxDir') && [u.colunas, u.linhas].every(n => Number.isInteger(n) && n >= 1) && u.lado > 0 && u.espaco >= 0) {
    const g = K.gradeMuxarabi(u, p);
    if (document.activeElement !== $('eMuxDir')) $('eMuxDir').value = mm(g.sobraX[0]).replace(/\./g, '');
    if (document.activeElement !== $('eMuxCima')) $('eMuxCima').value = mm(g.sobraY[0]).replace(/\./g, '');
  }
  if (u.modo === 'bloco') {
    if (K.validarMuxarabi(u, p).length) { $('eInfoMux').textContent = 'Os quadrados ficam juntos, num bloco centralizado. Arraste o bloco com o mouse para mudar o lugar.'; return; }
    const g = K.gradeMuxarabi(u, p);
    const centro = !u.dx && !u.dy;
    $('eInfoMux').textContent = `${u.colunas * u.linhas} quadrados num bloco de ${mm(g.larguraX)} × ${mm(g.larguraY)} mm, ${centro ? 'centralizado' : 'fora do centro'}. `
      + `Sobra até as bordas: ${mm(g.sobraX[0])} à direita, ${mm(g.sobraX[1])} à esquerda, ${mm(g.sobraY[0])} em cima, ${mm(g.sobraY[1])} embaixo. Arraste o bloco com o mouse para mudar o lugar.`;
    return;
  }
  if (K.validarMuxarabi(u, p).length) { $('eInfoMux').textContent = 'A grade fica centralizada na peça, com os quadrados espalhados por igual.'; return; }
  const g = K.gradeMuxarabi(u, p);
  const partes = [];
  if (g.espacoX != null) partes.push(`${mm(g.espacoX)} mm entre quadrados no comprimento`);
  if (g.espacoY != null) partes.push(`${mm(g.espacoY)} mm na largura`);
  $('eInfoMux').textContent = `${u.colunas * u.linhas} quadrados, espalhados por igual${partes.length ? ': ' + partes.join(', ') : ''}. Vazados (espessura + 0,1 mm).`;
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

  let depois = null;
  const C = fazCotas(el, fs, tr, L, W);
  usinagens.forEach((u, i) => {
    const ativo = i === sel;
    const g = el('g', { 'data-i': i });
    g.style.cursor = 'pointer'; // clicar escolhe e 2 cliques abrem as medidas (as partes que arrastam têm o cursor próprio)
    if (u.tipo === 'muxarabi') {
      // o bloco continua aparecendo (em vermelho) quando sai da margem, para o operador ver ao arrastar
      const invalido = K.validarMuxarabi(u, p).length > 0;
      const so = u.modo === 'bloco' && [u.colunas, u.linhas].every(n => Number.isInteger(n) && n >= 1 && n <= 200) && u.lado > 0 && u.espaco >= 0;
      if (invalido && !so) return;
      for (const q of K.quadradosTodos(u, p)) {
        const x = sx(q.x1 + u.lado), y = q.y1;
        el('rect', { x, y, width: u.lado, height: u.lado, rx: (u.fresa > 0 ? u.fresa : 0) / 2, fill: invalido ? '#c0392b' : ativo ? '#3d6fa3' : '#55606b', 'fill-opacity': invalido ? 0.6 : 1, stroke: 'none',
          transform: u.angulo ? `rotate(${-u.angulo} ${x + u.lado / 2} ${y + u.lado / 2})` : '' }, g);
      }
      if (u.modo === 'bloco') {
        g.style.cursor = 'grab'; g.addEventListener('pointerdown', (ev) => arrastarBloco(ev, i));
      }
      if (ativo) depois = () => cotasBloco(K.gradeMuxarabi(u, p), p, C);
      else g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); });
      return;
    }
    if (u.tipo === 'topo') {
      if (K.validarTopo(u, p).length) return;
      const cor = ativo ? '#c0392b' : '#6b4f3a';
      const originais = new Set(K.pontosTopo(u, p).map(([X, Y]) => `${X}|${Y}`));
      for (const t of K.topoTodos(u, p)) {
        const X = t.x, Y = t.y, copia = !originais.has(`${X}|${Y}`);
        // furo visto de cima: um canal do tamanho do diâmetro entrando pela borda, com a profundidade do furo
        const r = u.diam / 2, d = u.prof;
        const ret = { baixo: [sx(X) - r, Y - d, 2 * r, d], cima: [sx(X) - r, 0, 2 * r, d], direita: [L - d, Y - r, d, 2 * r], esquerda: [0, Y - r, d, 2 * r] }[t.borda];
        el('rect', { x: ret[0], y: ret[1], width: ret[2], height: ret[3], fill: cor, 'fill-opacity': copia ? 0.45 : 0.75, stroke: '#1d1d1b', 'stroke-width': tr * 0.6 }, g);
        if (copia) { g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); }); continue; }
        const alvo = el('rect', { x: ret[0] - fs * 0.4, y: ret[1] - fs * 0.4, width: ret[2] + fs * 0.8, height: ret[3] + fs * 0.8, fill: 'transparent' }, g);
        alvo.style.cursor = 'grab';
        alvo.addEventListener('pointerdown', (ev) => arrastarTopo(ev, i));
      }
      if (ativo) depois = () => cotasTopo(u, p, C);
      return;
    }
    if (u.tipo === 'minifix') {
      if (K.validarMinifix(u, p).length) return;
      const cor = ativo ? '#c0392b' : '#6b4f3a', m = K.minifixTodos(u, p);
      for (const t of m.topo) {
        const r = t.diam / 2, d = t.prof, X = t.x, Y = t.y;
        const ret = { baixo: [sx(X) - r, Y - d, 2 * r, d], cima: [sx(X) - r, 0, 2 * r, d], direita: [L - d, Y - r, d, 2 * r], esquerda: [0, Y - r, d, 2 * r] }[t.borda];
        el('rect', { x: ret[0], y: ret[1], width: ret[2], height: ret[3], fill: cor, 'fill-opacity': t.copia ? 0.3 : 0.5, stroke: '#1d1d1b', 'stroke-width': tr * 0.6 }, g);
      }
      for (const h of m.face) el('circle', { cx: sx(h.x), cy: h.y, r: h.diam / 2, fill: cor, 'fill-opacity': h.copia ? 0.45 : 1, stroke: '#1d1d1b', 'stroke-width': tr * 0.6 }, g);
      if (ativo) depois = () => cotasMinifix(u, p, C);
      else g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); });
      return;
    }
    if (u.tipo === 'led') {
      if (K.validarLed(u, p).length) return;
      for (const l of K.fundosTodos(u, p)) {
        const ln = el('line', { x1: sx(l.a[0]), y1: l.a[1], x2: sx(l.b[0]), y2: l.b[1], 'stroke-width': l.largura, 'stroke-linecap': 'round',
          stroke: ativo ? '#b7791f' : '#8a7a5c', 'stroke-opacity': (l.copia ? 0.45 : 0.9) * (u.face === 'inferior' ? 0.55 : 1), ...(u.face === 'inferior' ? { 'stroke-dasharray': `${tr * 6} ${tr * 3}`, 'stroke-linecap': 'butt' } : {}) }, g);
        if (!l.copia) { ln.style.cursor = horiz(u) ? 'ns-resize' : 'ew-resize'; ln.addEventListener('pointerdown', (ev) => arrastarLed(ev, i)); }
      }
      for (const h of K.ledFurosTodos(u, p)) el('circle', { cx: sx(h.x), cy: h.y, r: h.diam / 2, fill: '#1d1d1b', 'fill-opacity': h.copia ? 0.4 : 0.75, stroke: '#fff', 'stroke-width': tr * 0.6, 'pointer-events': 'none' }, g);
      if (ativo) depois = () => cotasFundo(u, p, C);
      return;
    }
    if (u.tipo === 'fundo') {
      if (K.validarFundo(u, p).length) return;
      for (const l of K.fundosTodos(u, p)) {
        const ln = el('line', { x1: sx(l.a[0]), y1: l.a[1], x2: sx(l.b[0]), y2: l.b[1], 'stroke-width': l.largura, 'stroke-linecap': 'round',
          stroke: ativo ? '#2b6cb0' : '#6b7480', 'stroke-opacity': (l.copia ? 0.45 : 0.9) * (u.face === 'inferior' ? 0.55 : 1), ...(u.face === 'inferior' ? { 'stroke-dasharray': `${tr * 6} ${tr * 3}`, 'stroke-linecap': 'butt' } : {}) }, g);
        if (!ativo) ln.addEventListener('pointerdown', () => selecionar(i));
      }
      if (ativo) depois = () => cotasFundo(u, p, C);
      return;
    }
    if (u.tipo === 'recorte') {
      const invalido = K.validarRecorte(u, p).length > 0;
      if (invalido && !(u.comp > 0 && u.larg > 0 && Number.isFinite(u.x) && Number.isFinite(u.y))) return;
      for (const q of K.recortesTodos(u, p)) {
        const r = el('rect', { x: sx(q.x1 + u.comp), y: q.y1, width: u.comp, height: u.larg, rx: Math.min(u.fresa > 0 ? u.fresa / 2 : 0, u.comp / 2, u.larg / 2),
          fill: invalido ? '#c0392b' : u.vazado ? (ativo ? '#2b4a6b' : '#4a4f55') : (ativo ? '#b07a3a' : '#9a8466'),
          'fill-opacity': invalido ? 0.55 : q.copia ? 0.4 : 0.85, stroke: '#1d1d1b', 'stroke-width': tr * 0.6 }, g);
        if (!q.copia) { r.style.cursor = 'grab'; r.addEventListener('pointerdown', (ev) => arrastarFuro(ev, i)); }
      }
      if (ativo) depois = () => cotasRecorte(u, p, C);
      else g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); });
      return;
    }
    if (u.tipo === 'dobradica' || u.tipo === 'puxador') {
      const validar = u.tipo === 'dobradica' ? K.validarDobradica : K.validarPuxador;
      if (validar(u, p).length) return;
      const cor = ativo ? '#c0392b' : '#6b4f3a';
      const furosF = K.ferragemTodos(u, p);
      if (u.tipo === 'puxador' && u.entre > 0) { // o puxador desenhado por cima dos furos (como a peça vai ficar)
        const orig = furosF.filter(h => !h.copia);
        const grupos = [orig, ...[[1, 0], [0, 1], [1, 1]].map(([mx, my]) => furosF.filter(h => h.copia && orig.some(o => (mx ? p.L - o.x : o.x) === h.x && (my ? p.W - o.y : o.y) === h.y)))];
        for (const gr of grupos) if (gr.length === 2) el('line', { x1: sx(gr[0].x), y1: gr[0].y, x2: sx(gr[1].x), y2: gr[1].y, stroke: cor, 'stroke-opacity': gr[0].copia ? 0.3 : 0.45,
          'stroke-width': Math.max(u.diam * 2.4, tr * 6), 'stroke-linecap': 'round' }, g);
      }
      for (const h of furosF) {
        el('circle', { cx: sx(h.x), cy: h.y, r: h.diam / 2, fill: cor, 'fill-opacity': h.copia ? 0.45 : 1, stroke: '#1d1d1b', 'stroke-width': tr * 0.6 }, g);
        if (h.diam >= 20) el('circle', { cx: sx(h.x), cy: h.y, r: tr * 2, fill: '#1d1d1b' }, g); // centro do caneco
      }
      if (u.tipo === 'dobradica') { // área de clique de cada dobradiça (duplo clique abre a medida dela)
        K.posicoesDobradica(u, p).forEach((t, j) => {
          const [X, Y] = K.naBorda(u.borda, t, u.recuo, p);
          const alvo = el('circle', { cx: sx(X), cy: Y, r: Math.max(u.diam / 2, fs * 0.6), fill: 'transparent', 'data-dob': j }, g);
          alvo.style.cursor = horiz(u) ? 'ew-resize' : 'ns-resize';
          alvo.addEventListener('pointerdown', (ev) => arrastarDobradica(ev, i, j));
        });
      }
      if (u.tipo === 'puxador') {
        for (const h of furosF.filter(h => !h.copia)) {
          const alvo = el('circle', { cx: sx(h.x), cy: h.y, r: Math.max(h.diam, fs * 0.6), fill: 'transparent' }, g);
          alvo.style.cursor = 'grab'; alvo.addEventListener('pointerdown', (ev) => arrastarFuro(ev, i));
        }
      }
      if (!ativo) g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); });
      if (ativo) depois = () => (u.tipo === 'dobradica' ? cotasDobradica : cotasPuxador)(u, p, C);
      return;
    }
    if (u.tipo === 'furos') {
      if (K.validarFuros(u, p).length) return;
      const r = u.diam / 2, mira = Math.max(r * 1.6, tr * 8);
      const originais = new Set(K.pontosFuros(u).map(([X, Y]) => `${X}|${Y}`));
      for (const [X, Y] of K.furosTodos(u, p)) {
        const copia = !originais.has(`${X}|${Y}`);
        el('circle', { cx: sx(X), cy: Y, r, fill: ativo ? '#c0392b' : '#6b4f3a', 'fill-opacity': copia ? 0.5 : 1, stroke: '#1d1d1b', 'stroke-width': tr * 0.6 }, g);
        el('path', { d: `M${sx(X) - mira} ${Y}h${mira * 2}M${sx(X)} ${Y - mira}v${mira * 2}`, stroke: ativo ? '#c0392b' : '#6b4f3a', 'stroke-opacity': copia ? 0.5 : 1, 'stroke-width': tr * 0.7 }, g);
        if (copia) { g.addEventListener('pointerdown', () => { if (sel !== i) selecionar(i); }); continue; }
        const alvo = el('circle', { cx: sx(X), cy: Y, r: Math.max(r, fs * 0.6), fill: 'transparent' }, g);
        alvo.style.cursor = 'grab';
        alvo.addEventListener('pointerdown', (ev) => arrastarFuro(ev, i));
      }
      if (ativo) depois = () => cotasFuro(u, p, C);
      return;
    }
    if (K.validarCava45(u, p).length) return;
    // cópias do lado oposto: só desenho (arrasta-se a original)
    for (const outra of K.cavasTodas(u, p).slice(1)) {
      const po = outra.map(([X, Y]) => `${sx(X)},${Y}`).join(' ');
      const b2 = { points: po, fill: 'none', 'stroke-width': K.FRESA_CAVA45.diametro, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
      el('polyline', { ...b2, stroke: 'rgba(80,80,80,.14)' }, g);
      el('polyline', { ...b2, stroke: ativo ? '#7cc48a' : '#a3a9b0', 'clip-path': 'url(#clipPeca)' }, g);
    }
    const pts = K.pontosCava45(u, p).map(([X, Y]) => `${sx(X)},${Y}`).join(' ');
    const banda = { points: pts, fill: 'none', 'stroke-width': K.FRESA_CAVA45.diametro, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    el('polyline', { ...banda, stroke: ativo ? 'rgba(46,160,67,.25)' : 'rgba(80,80,80,.18)' }, g);
    el('polyline', { ...banda, stroke: ativo ? '#2ea043' : '#7d8590', 'clip-path': 'url(#clipPeca)' }, g);
    el('polyline', { points: pts, fill: 'none', stroke: '#1d1d1b', 'stroke-width': tr, 'stroke-dasharray': `${tr * 5} ${tr * 3}` }, g);
    if (ativo) depois = () => cotasCava(u, p, C);
    const alvo = el('polyline', { ...banda, stroke: 'transparent', 'pointer-events': 'stroke' }, g);
    alvo.style.cursor = u.forma === 'inteira' ? 'pointer' : 'grab';
    alvo.addEventListener('pointerdown', (ev) => iniciarArraste(ev, i));
  });
  // usinagens encavaladas: contorno vermelho por cima, para o operador ver onde bate
  for (const i of batendo.keys()) {
    const g = el('g', { 'pointer-events': 'none' });
    for (const f of K.formas(usinagens[i], p)) {
      const at = { fill: '#c0392b', 'fill-opacity': 0.25, stroke: '#c0392b', 'stroke-width': tr * 1.2 };
      if (f.t === 'ret') el('rect', { ...at, x: sx(f.x2), y: f.y1, width: f.x2 - f.x1, height: f.y2 - f.y1 }, g);
      else if (f.t === 'circ') el('circle', { ...at, cx: sx(f.x), cy: f.y, r: f.r }, g);
      else if (f.t === 'los') el('path', { ...at, d: `M${sx(f.x) + f.r} ${f.y} L${sx(f.x)} ${f.y + f.r} L${sx(f.x) - f.r} ${f.y} L${sx(f.x)} ${f.y - f.r}Z` }, g);
      else el('line', { x1: sx(f.a[0]), y1: f.a[1], x2: sx(f.b[0]), y2: f.b[1], stroke: '#c0392b', 'stroke-opacity': 0.35, 'stroke-width': f.r * 2, 'stroke-linecap': 'round' }, g);
    }
  }
  if (depois) depois(); // cotas da usinagem escolhida, por cima de tudo
  $('desenho').innerHTML = '';
  $('desenho').appendChild(svg);
  svgAtual = svg;
}

// ---------- Cotas (medidas no desenho) ----------
// Tudo em coordenadas da tela (x = L − X). h = cota horizontal, v = cota vertical; o texto é a medida em mm.
function fazCotas(el, fs, tr, L, W) {
  const cor = '#1f4e79', t = fs * 0.72, k = fs * 0.22;
  const ln = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: cor, 'stroke-width': tr * 0.8, 'pointer-events': 'none' });
  const txt = (x, y, s, rot) => el('text', { x, y, 'font-size': t, 'font-weight': 600, 'text-anchor': 'middle', fill: cor, 'paint-order': 'stroke', stroke: 'var(--chapa)',
    'stroke-width': tr * 4, 'pointer-events': 'none', transform: rot ? `rotate(-90 ${x} ${y})` : '' }, undefined, s);
  return {
    L, W, t,
    h(xa, xb, y, valor, embaixo = false) {
      if (Math.abs(xb - xa) < 0.5) return;
      ln(xa, y, xb, y); ln(xa, y - k, xa, y + k); ln(xb, y - k, xb, y + k);
      txt((xa + xb) / 2, embaixo ? y + t * 1.05 : y - t * 0.35, mm(valor));
    },
    v(ya, yb, x, valor, direita = false) {
      if (Math.abs(yb - ya) < 0.5) return;
      ln(x, ya, x, yb); ln(x - k, ya, x + k, ya); ln(x - k, yb, x + k, yb);
      txt(direita ? x + t * 1.05 : x - t * 0.35, (ya + yb) / 2, mm(valor), true);
    },
    texto: txt,
  };
}

// Muxarabi: distância do bloco (ou da grade) até as 4 bordas e o tamanho
function cotasBloco(g, p, C) {
  const { L, W } = p;
  const esq = g.sobraX[1], dir = L - g.sobraX[0], cima = g.sobraY[0], baixo = W - g.sobraY[1]; // bloco na tela
  const meioX = (esq + dir) / 2, meioY = (cima + baixo) / 2;
  C.h(dir, L, meioY, g.sobraX[0]); C.h(0, esq, meioY, g.sobraX[1]);
  C.v(0, cima, meioX, g.sobraY[0]); C.v(baixo, W, meioX, g.sobraY[1]);
  const xTam = g.sobraX[1] >= g.sobraX[0] ? esq / 2 : (dir + L) / 2;
  C.texto(xTam, meioY + C.t * 1.25, `bloco ${mm(g.larguraX)} × ${mm(g.larguraY)}`);
}

// Furo na face: do centro do primeiro furo até as 4 bordas, e a distância entre os furos
function cotasFuro(u, p, C) {
  const { L, W } = p;
  const x = L - u.x, y = u.y, r = u.diam / 2;
  C.h(x + r, L, y, u.x); C.h(0, x - r, y, L - u.x);
  C.v(0, y - r, x, u.y); C.v(y + r, W, x, W - u.y);
  if (u.qtd > 1) {
    if (u.direcao === 'y') C.v(y, y + u.espaco, x, u.espaco, true);
    else C.h(x - u.espaco, x, y, u.espaco, true);
  }
}

// Furo de topo: posição ao longo da borda (dos dois cantos), por fora da peça
function cotasTopo(u, p, C) {
  const { L, W } = p;
  const fora = C.t * 1.6, t = u.pos, d = u.espaco;
  if (u.borda === 'direita' || u.borda === 'esquerda') {
    const x = u.borda === 'direita' ? L + fora : -fora;
    C.v(0, t, x, t, u.borda === 'direita'); C.v(t, W, x, W - t, u.borda === 'direita');
  } else {
    const y = u.borda === 'cima' ? -fora : W + fora;
    C.h(L - t, L, y, t, u.borda === 'baixo'); C.h(0, L - t, y, L - t, u.borda === 'baixo');
  }
  if (u.qtd > 1) C.texto(...(u.borda === 'direita' || u.borda === 'esquerda' ? [u.borda === 'direita' ? L - u.prof - C.t : u.prof + C.t, t + d / 2] : [L - t - d / 2, u.borda === 'cima' ? u.prof + C.t : W - u.prof - C.t * 0.5]), `a cada ${mm(d)}`);
}

// Cava 45°: onde começa e termina ao longo da borda, e a distância da borda até o centro da fresa
function cotasCava(u, p, C) {
  const { L, W } = p;
  const len = compBorda(u, p);
  let marcas;
  if (u.forma === 'trecho') marcas = [0, u.inicio, u.inicio + u.comp, len];
  else if (u.forma === 'canto') marcas = u.canto === 'oposto' ? [0, len - u.comp, len] : [0, u.comp, len];
  else marcas = [];
  const dentro = u.dist + K.FRESA_CAVA45.diametro / 2 + C.t * 1.4; // linha das cotas: logo depois da cava, dentro da peça
  cotasAoLongo(u.borda, marcas, dentro, p, C);
  // distância da borda até o centro da fresa
  const faixa = u.forma === 'trecho' ? [u.inicio, u.inicio + u.comp] : u.forma === 'canto' ? (u.canto === 'oposto' ? [len - u.comp, len] : [0, u.comp]) : [0, len];
}

// Cotas ao longo de uma borda: entre marcas consecutivas (posições a partir do lado da origem), numa linha a `dentro` mm da borda
function cotasAoLongo(borda, marcas, dentro, { L, W }, C) {
  for (let j = 0; j + 1 < marcas.length; j++) {
    const a = marcas[j], b = marcas[j + 1];
    if (borda === 'baixo') C.h(L - b, L - a, W - dentro, b - a);
    else if (borda === 'cima') C.h(L - b, L - a, dentro, b - a, true);
    else if (borda === 'direita') C.v(a, b, L - dentro, b - a);
    else C.v(a, b, dentro, b - a, true);
  }
}
// Cota da borda até um ponto (dist mm para dentro), na posição `ao` ao longo da borda
function cotaDaBorda(borda, ao, dist, { L, W }, C) {
  if (borda === 'baixo') C.v(W - dist, W, L - ao, dist, true);
  else if (borda === 'cima') C.v(0, dist, L - ao, dist, true);
  else if (borda === 'direita') C.h(L - dist, L, ao, dist, true);
  else C.h(0, dist, ao, dist, true);
}

// Dobradiça: do canto até cada dobradiça e entre elas, e a distância da borda até o centro do caneco
function cotasDobradica(u, p, C) {
  const pos = K.posicoesDobradica(u, p), len = compBorda(u, p);
  const dentro = u.recuo + u.diam / 2 + (u.fixacao ? u.fixRecuo + u.fixDiam : 0) + C.t * 1.4;
  cotasAoLongo(u.borda, [0, ...pos, len], dentro, p, C);
}

// Minifix: da quina até cada minifix (ao longo da ponta) e da ponta até o centro do furo
function cotasMinifix(u, p, C) {
  const pos = K.posicoesMinifix(u, p), len = compBorda(u, p);
  const recuo = u.lado === 'parafuso' ? u.espOutra / 2 : u.tamRecuo, r = (u.lado === 'parafuso' ? u.parDiam : u.tamDiam) / 2;
  cotasAoLongo(u.borda, [0, ...pos, len], recuo + r + C.t * 1.4, p, C);
  cotaDaBorda(u.borda, (pos[0] + (pos[1] ?? pos[0])) / 2, recuo, p, C);
}

// Fundo de gaveta: das pontas até onde o rasgo começa/termina, e da borda até o rasgo
function cotasFundo(u, p, C) {
  const len = compBorda(u, p), fol = u.passaDireto ? 0 : u.folga;
  cotasAoLongo(u.borda, [0, fol, len - fol, len], u.dist + u.larg + C.t * 1.4, p, C);
  if (u.modo === 'rebaixo') cotaDaBorda(u.borda, len / 2, u.larg, p, C);   // rebaixo: a largura, a partir da borda
  else cotaDaBorda(u.borda, len / 2, u.dist, p, C);
}

// Recorte: da borda do recorte até as 4 bordas da peça, e o tamanho no meio
function cotasRecorte(u, p, C) {
  const { L, W } = p, { x1, y1 } = K.retRecorte(u);
  const esq = L - x1 - u.comp, dir = L - x1, cima = y1, baixo = y1 + u.larg;
  const mx = (esq + dir) / 2, my = (cima + baixo) / 2;
  C.h(dir, L, my, x1); C.h(0, esq, my, L - x1 - u.comp);
  C.v(0, cima, mx, y1); C.v(baixo, W, mx, W - y1 - u.larg);
  C.texto(mx, my + C.t * 0.35, `${mm(u.comp)} × ${mm(u.larg)}`);
}

// Puxador: do centro até as 4 bordas e a distância entre os furos
function cotasPuxador(u, p, C) {
  const { L, W } = p;
  const x = L - u.x, y = u.y, m = (u.entre || 0) / 2, r = u.diam / 2;
  const fx = u.direcao === 'y' ? r : m + r, fy = u.direcao === 'y' ? m + r : r; // até onde vão os furos, a partir do centro
  C.h(x + fx, L, y, u.x); C.h(0, x - fx, y, L - u.x);
  C.v(0, y - fy, x, u.y); C.v(y + fy, W, x, W - u.y);
  if (u.entre > 0) {
    if (u.direcao === 'y') C.v(y - m, y + m, x + C.t * 1.8, u.entre, true);
    else C.h(x - m, x + m, y + C.t * 1.8, u.entre, true);
  }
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

// Arrastar o rasgo de LED: só para dentro/fora (a distância da borda), ele continua de ponta a ponta
function arrastarLed(ev, i) {
  ev.preventDefault();
  if (sel !== i) selecionar(i);
  const u = usinagens[i];
  const eixo = horiz(u) ? 'Y' : 'X', sinal = u.borda === 'cima' || u.borda === 'direita' ? 1 : -1;
  const p0 = pontoMm(ev), orig = u.dist;
  const mover = (e) => {
    u.dist = Math.max(0, Math.round(orig + sinal * (pontoMm(e)[eixo] - p0[eixo])));
    if ($('eDistLed')) $('eDistLed').value = String(u.dist);
    atualizar();
  };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
}

// Arrastar o bloco de muxarabi
function arrastarBloco(ev, i) {
  ev.preventDefault();
  if (sel !== i) selecionar(i);
  const u = usinagens[i];
  const p0 = pontoMm(ev), orig = { dx: u.dx || 0, dy: u.dy || 0 };
  const mover = (e) => {
    const pm = pontoMm(e);
    u.dx = Math.round(orig.dx + pm.X - p0.X); u.dy = Math.round(orig.dy + pm.Y - p0.Y);
    atualizar();
  };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
}

// Arrastar o furo de topo ao longo da borda
function arrastarTopo(ev, i) {
  ev.preventDefault();
  if (sel !== i) selecionar(i);
  const u = usinagens[i];
  const ao = (pm) => horiz(u) ? pm.X : pm.Y;
  const t0 = ao(pontoMm(ev)), orig = u.pos;
  const mover = (e) => {
    u.pos = Math.round(orig + ao(pontoMm(e)) - t0);
    if ($('ePos')) $('ePos').value = String(u.pos);
    atualizar();
  };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
}

// Arrastar o furo (ou a fila de furos) para qualquer lugar da peça
function arrastarFuro(ev, i) {
  ev.preventDefault();
  if (sel !== i) selecionar(i);
  const u = usinagens[i];
  const p0 = pontoMm(ev), orig = { x: u.x, y: u.y };
  const mover = (e) => {
    const pm = pontoMm(e);
    u.x = Math.round(orig.x + pm.X - p0.X); u.y = Math.round(orig.y + pm.Y - p0.Y);
    if ($('eX')) $('eX').value = String(u.x); if ($('eY')) $('eY').value = String(u.y);
    atualizar();
  };
  const soltar = () => { window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar); };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
}

// Arrastar uma dobradiça: só ao longo da borda (a distância da borda até o caneco não muda)
function arrastarDobradica(ev, i, j) {
  ev.preventDefault();
  if (sel !== i) selecionar(i);
  const u = usinagens[i], p = peca();
  if (!pecaOk(p)) return;
  const pos0 = K.posicoesDobradica(u, p), p0 = pontoMm(ev);
  const eixo = horiz(u) ? 'X' : 'Y';
  const len = compBorda(u, p), r = u.diam / 2;
  let mexeu = false;
  const mover = (e) => {
    const d = pontoMm(e)[eixo] - p0[eixo];
    if (!mexeu && Math.abs(d) < 1) return; // clique parado (ex.: duplo clique) não muda nada
    mexeu = true;
    const nova = [...pos0];
    nova[j] = Math.min(len - r, Math.max(r, Math.round(pos0[j] + d)));
    u.posicoes = nova;
    if (!$('eAutoDob')) desenharEditor();
    atualizar();
  };
  const soltar = () => {
    window.removeEventListener('pointermove', mover); window.removeEventListener('pointerup', soltar);
    if (mexeu) { u.posicoes = [...u.posicoes].sort((a, b) => a - b); atualizar(); }
  };
  window.addEventListener('pointermove', mover);
  window.addEventListener('pointerup', soltar);
}

// ---------- Duplo clique: digitar a medida até as bordas ----------
$('desenho').addEventListener('dblclick', (ev) => {
  const alvo = document.elementFromPoint(ev.clientX, ev.clientY);
  const g = alvo && alvo.closest('g[data-i]');
  if (!g) return;
  ev.preventDefault();
  const dob = alvo.closest('[data-dob]');
  editarMedidas(Number(g.dataset.i), dob ? Number(dob.dataset.dob) : null);
});

// Medidas de cada usinagem (só leitura): diâmetro, profundidade, tamanho... As posições que dá para mudar viram campos.
function infoUsinagem(u, p) {
  const v = (n) => `${mm(n)} mm`, T = p.T;
  const passadas = (prof) => Number(u.acab) > 0 && prof - u.acab > 0.01 ? `${v(prof)} (desbaste a ${mm(prof - u.acab)} + acabamento)` : v(prof);
  const op = [u.opostoH && 'lado oposto horizontal', u.opostoV && 'lado oposto vertical'].filter(Boolean);
  const repete = op.length && u.tipo !== 'minifix' ? [['Repete no', op.join(' e ')]] : [];
  if (u.tipo === 'furos') return [['Diâmetro', v(u.diam)], ['Profundidade', v(u.prof)], ['Quantidade', String(u.qtd)], ...(u.qtd > 1 ? [['Entre furos', `${v(u.espaco)} (centro a centro)`]] : []), ...repete];
  if (u.tipo === 'topo') return [['Diâmetro', v(u.diam)], ['Profundidade', v(u.prof)], ['Altura', `${v(T / 2)} (meio da espessura)`], ['Quantidade', String(u.qtd)], ...(u.qtd > 1 ? [['Entre furos', v(u.espaco)]] : []), ...repete];
  if (u.tipo === 'dobradica') return [['Caneco', `Ø ${v(u.diam)}`], ['Profundidade do caneco', v(u.prof)], ['Da borda ao centro do caneco', v(u.recuo)],
    ...(u.fixacao ? [['2 furos ao lado', `Ø ${v(u.fixDiam)}, ${v(u.fixProf)} de fundo`], ['Entre os 2 furos', v(u.fixEntre)], ['Da borda aos 2 furos', v(u.recuo + u.fixRecuo)]] : []), ...repete];
  if (u.tipo === 'puxador') return [['Furo', `Ø ${v(u.diam)}`], ['Profundidade', u.passante ? `passante (${v(T + 0.1)})` : v(u.prof)], ['Entre furos', u.entre > 0 ? v(u.entre) : '1 furo só'], ...repete];
  if (u.tipo === 'recorte') return [['Tamanho', `${mm(u.comp)} × ${v(u.larg)}`], ['Tipo', u.vazado ? 'vazado (atravessa)' : 'rebaixo'], ['Profundidade', u.vazado ? v(T + 0.1) : v(u.prof)], ['Fresa', `Ø ${v(u.fresa)}`], ...repete];
  if (u.tipo === 'muxarabi') return [['Quadrados', `${u.colunas} × ${u.linhas} de ${v(u.lado)}${u.angulo ? ' (losango)' : ''}`], ...(u.modo === 'bloco' ? [['Entre quadrados', v(u.espaco)]] : []), ['Profundidade', `vazado (${v(T + 0.1)})`], ['Fresa', `Ø ${v(u.fresa)}`], ...repete];
  if (u.tipo === 'fundo') {
    const n = K.passadasFundo(u, p).length, fr = K.fresaFundo(u.larg);
    return [['Face', FACES[u.face || 'frente']], ['Tipo', u.modo === 'rebaixo' ? 'rebaixo (encostado na borda)' : 'rasgo'], ['Largura', v(u.larg)], ...(u.modo === 'rebaixo' ? [] : [['Da borda até o rasgo', v(u.dist)]]),
      ['Profundidade', n > 1 || u.modo === 'rebaixo' ? passadas(u.prof) : v(u.prof)], ['Fresa', `${fr} (${n} passada${n === 1 ? '' : 's'})`], ['Da borda até o início do rasgo', u.passaDireto ? 'passa direto (entre as laterais)' : v(u.folga)], ...repete];
  }
  if (u.tipo === 'led') {
    const n = K.passadasFundo(u, p).length;
    return [['Face', FACES[u.face || 'frente']], ['Perfil', `${mm(u.larg)} de largura × ${mm(u.prof)} de fundo`], ['Profundidade', n > 1 ? passadas(u.prof) : v(u.prof)],
      ['Fresa', `${K.fresaFundo(u.larg)} (${n} passada${n === 1 ? '' : 's'})`], ['Da borda até o início do rasgo', u.passaDireto ? 'passa direto' : v(u.folga)],
      ['Montagem', u.passaDireto ? 'entre as laterais: passa direto' : `por cima da lateral de ${v(u.espLateral)}`],
      ...(u.passaDireto ? [] : [['Furo do fio', u.furo ? `Ø ${v(u.furoDiam)} passante, centro a ${v(K.furoLedDist(u))} das bordas` : 'sem furo']]), ...repete];
  }
  if (u.tipo === 'minifix') {
    const pos = K.validarMinifix(u, p).length ? [] : [['Centro dos minifix', `${K.posicoesMinifix(u, p).map(mm).join(' e ')} mm, ${deOnde(u)}`]];
    return u.lado === 'parafuso'
      ? [['Furo do parafuso', `Ø ${v(u.parDiam)}`], ['Profundidade', v(u.parProf)], ['Da borda ao centro', `${v(u.espOutra / 2)} (metade de ${mm(u.espOutra)})`], ...pos]
      : [['Tambor', `Ø ${v(u.tamDiam)}`], ['Profundidade do tambor', v(u.tamProf)], ['Da borda ao centro do tambor', v(u.tamRecuo)],
        ['Furo de topo', `Ø ${v(u.pinoDiam)}, ${v(u.pinoProf)} de fundo, no meio da espessura (${v(T / 2)})`], ...pos];
  }
  // cava 45°
  return [['Fresa', `${K.FRESA_CAVA45.nome} (Ø ${mm(K.FRESA_CAVA45.diametro)})`], ['Profundidade', passadas(u.prof)], ['Da borda ao centro da fresa', v(u.dist)],
    ['Entra e sai fora da peça', v(u.sobra)], ...(u.forma === 'inteira' ? [['Comprimento', `a borda inteira (${v(compBorda(u, p))})`]] : [['Comprimento', v(u.comp)]]), ...repete];
}

function editarMedidas(i, j) {
  const u = usinagens[i], p = peca();
  if (!u || !pecaOk(p)) return;
  if (sel !== i) selecionar(i);
  const { L, W } = p;
  const bordasXY = (x, y, tx = L, ty = W) => [{ a: 'Da borda direita', b: 'Da borda esquerda', valor: x, total: tx }, { a: 'Da borda de cima', b: 'Da borda de baixo', valor: y, total: ty }];
  let c = null;
  if (u.tipo === 'dobradica') {
    if (K.validarDobradica(u, p).length && !Array.isArray(u.posicoes)) return;
    const pos = K.posicoesDobradica(u, p), len = compBorda(u, p);
    const k = j == null ? 0 : j;
    const [nA, nB] = horiz(u) ? ['direita', 'esquerda'] : ['de cima', 'de baixo'];
    c = { titulo: `Dobradiça ${k + 1} de ${pos.length} · borda ${BORDAS[u.borda].toLowerCase()}`,
      pares: [{ a: `Da borda ${nA} até o centro`, b: `Da borda ${nB} até o centro`, valor: pos[k], total: len }],
      extra: Array.isArray(u.posicoes) ? 'Voltar ao automático' : '', onExtra: () => { u.posicoes = null; },
      aplicar: ([t]) => { const nova = [...pos]; nova[k] = t; u.posicoes = nova.sort((a, b) => a - b); } };
  } else if (u.tipo === 'furos') {
    c = { titulo: u.qtd > 1 ? 'Primeiro furo da fila' : 'Furo', pares: bordasXY(u.x, u.y), aplicar: ([x, y]) => { u.x = x; u.y = y; } };
  } else if (u.tipo === 'recorte') {
    const { x1, y1 } = K.retRecorte(u);
    c = { titulo: `Recorte ${mm(u.comp)} × ${mm(u.larg)} · da borda da peça até a borda do recorte`,
      pares: bordasXY(x1, y1, L - u.comp, W - u.larg),
      aplicar: ([dir, cima]) => { u.x = dir + u.comp / 2; u.y = cima + u.larg / 2; } };
  } else if (u.tipo === 'puxador') {
    c = { titulo: 'Centro do puxador', pares: bordasXY(u.x, u.y), aplicar: ([x, y]) => { u.x = x; u.y = y; } };
  } else if (u.tipo === 'topo') {
    const [nA, nB] = horiz(u) ? ['direito', 'esquerdo'] : ['de cima', 'de baixo'];
    c = { titulo: `Furo de topo · borda ${BORDAS[u.borda].toLowerCase()}`, pares: [{ a: `Do canto ${nA}`, b: `Do canto ${nB}`, valor: u.pos, total: compBorda(u, p) }],
      aplicar: ([t]) => { u.pos = t; } };
  } else if (u.tipo === 'muxarabi' && u.modo === 'bloco') {
    const g = K.gradeMuxarabi(u, p);
    c = { titulo: 'Bloco de muxarabi', pares: bordasXY(g.sobraX[0], g.sobraY[0], g.sobraX[0] + g.sobraX[1], g.sobraY[0] + g.sobraY[1]),
      aplicar: ([dir, cima]) => { u.dx += dir - g.sobraX[0]; u.dy += cima - g.sobraY[0]; } };
  } else if (u.tipo === 'led') {
    const nomes = { baixo: 'de baixo', cima: 'de cima', direita: 'direita', esquerda: 'esquerda' };
    c = { titulo: 'Rasgo de LED · da borda da peça até a beira do rasgo',
      pares: [{ a: `Da borda ${nomes[u.borda]}`, b: `Da borda ${nomes[OPOSTA[u.borda]]}`, valor: u.dist, total: (horiz(u) ? W : L) - u.larg }],
      aplicar: ([d]) => { u.dist = d; } };
  } else if (u.tipo === 'cava45' && u.forma === 'trecho') {
    const len = compBorda(u, p), [nA, nB] = horiz(u) ? ['direito', 'esquerdo'] : ['de cima', 'de baixo'];
    c = { titulo: `Cava 45° · borda ${BORDAS[u.borda].toLowerCase()}`, pares: [{ a: `Do canto ${nA} até a cava`, b: `Do canto ${nB} até a cava`, valor: u.inicio, total: len - u.comp }],
      aplicar: ([t]) => { u.inicio = t; } };
  } else if (u.tipo === 'cava45' && u.forma === 'canto') {
    const len = compBorda(u, p), nome = nomeCanto(u, u.canto).toLowerCase();
    c = { titulo: `Cava 45° · borda ${BORDAS[u.borda].toLowerCase()}, do canto ${nome}`, pares: [{ a: 'Comprimento da cava', b: 'Sobra até o outro canto', valor: u.comp, total: len }],
      aplicar: ([t]) => { u.comp = t; } };
  } else {
    // sem posição para digitar: só as informações
    c = { titulo: descrever(u) };
  }
  c.info = infoUsinagem(u, p);
  abrirModal(c, () => { desenharEditor(); atualizar(); });
}

function abrirModal(c, depois) {
  const d = $('modal');
  const fm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
  const pares = c.pares || [], simples = c.simples || [];
  $('modalTitulo').textContent = c.titulo;
  const info = c.info || [], soVer = !pares.length && !simples.length;
  $('modalInfo').innerHTML = info.length ? `<table class="modal-info">${info.map(([r, t]) => `<tr><th>${esc(r)}</th><td>${esc(t)}</td></tr>`).join('')}</table>` : '';
  $('modalDica').classList.toggle('oculto', !pares.length);
  $('modalAplicar').classList.toggle('oculto', soVer);
  $('modalCancelar').textContent = soVer ? 'Fechar' : 'Cancelar';
  $('modalCampos').innerHTML = pares.map((q, k) => `<div class="duas">${campo('mA' + k, q.a, fm(q.valor))}${campo('mB' + k, q.b, fm(q.total - q.valor))}</div>`).join('')
    + simples.map((q, k) => campo('mS' + k, q.rot, fm(q.valor), q.dica || '')).join('');
  pares.forEach((q, k) => { // digitou um lado: o outro lado se ajusta
    const A = $('mA' + k), B = $('mB' + k);
    A.oninput = () => { const v = lerNum(A.value); if (Number.isFinite(v)) B.value = fm(q.total - v); };
    B.oninput = () => { const v = lerNum(B.value); if (Number.isFinite(v)) A.value = fm(q.total - v); };
  });
  $('modalExtra').innerHTML = c.extra ? `<button type="button" class="pequeno" id="modalExtraBtn">${esc(c.extra)}</button>` : '';
  if (c.extra) $('modalExtraBtn').onclick = () => { c.onExtra(); d.close(); depois(); };
  $('modalErro').textContent = '';
  $('modalForm').onsubmit = (ev) => {
    ev.preventDefault();
    const a = pares.map((_, k) => lerNum($('mA' + k).value)), s = simples.map((_, k) => lerNum($('mS' + k).value));
    if ([...a, ...s].some(v => !Number.isFinite(v) || v < 0)) { $('modalErro').textContent = 'Digite as medidas em mm (números a partir de 0).'; return; }
    c.aplicar(a, s); d.close(); depois();
  };
  $('modalCancelar').onclick = () => d.close();
  d.showModal();
  const pri = $('mA0'); if (pri) { pri.focus(); pri.select(); }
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

// ---------- Computador da furadeira (mesmo vínculo por código da seccionadora, ADM → Máquinas) ----------
const CHAVE_MAQUINA = 'plano-corte:seccionadora';
let maquina = null;
try { maquina = JSON.parse(localStorage.getItem(CHAVE_MAQUINA) || 'null'); } catch { maquina = null; }

function mostrarUsinagem() {
  $('conferindo').classList.add('oculto');
  $('vinculo').classList.add('oculto');
  $('layout').classList.remove('oculto');
  $('maquina').classList.remove('oculto');
  $('maquinaNome').textContent = maquina.nome;
  $('trocarBox').classList.toggle('oculto', !!maquina.adm);
  $('linkOperador').classList.toggle('oculto', !maquina.adm);
}
function mostrarVinculoUsin(msg = '') {
  $('conferindo').classList.add('oculto');
  $('layout').classList.add('oculto');
  $('maquina').classList.add('oculto');
  $('vinculo').classList.remove('oculto');
  $('vCancelarBox').classList.toggle('oculto', !(maquina && maquina.marca === 'flexdrill'));
  $('vErro').textContent = msg; $('vCodigo').value = ''; $('vCodigo').focus();
}
// computador de seccionadora não usa esta tela: volta para o plano de corte
const irParaPlano = () => location.replace('./');

(async function conferirMaquina() {
  // por enquanto o ADM logado também abre a tela (link "Tela de usinagem" na área do ADM)
  try {
    if (await Banco.sessao()) { maquina = { nome: 'ADM', marca: 'flexdrill', adm: true }; return mostrarUsinagem(); }
  } catch { /* segue para o código da máquina */ }
  if (!maquina || !maquina.codigo) return mostrarVinculoUsin();
  try {
    const s = await Banco.seccionadoraPorCodigo(maquina.codigo);
    if (!s) { localStorage.removeItem(CHAVE_MAQUINA); maquina = null; return mostrarVinculoUsin('O código deste computador não vale mais (o ADM trocou o código ou desativou a máquina). Digite o código atual.'); }
    maquina = { codigo: maquina.codigo, nome: s.nome, marca: s.marca };
    localStorage.setItem(CHAVE_MAQUINA, JSON.stringify(maquina));
  } catch { /* sem internet: segue com o que está guardado */ }
  if (maquina.marca !== 'flexdrill') return irParaPlano();
  mostrarUsinagem();
})();

$('vinculo').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('vErro').textContent = '';
  const codigo = $('vCodigo').value.replace(/\D/g, '');
  if (codigo.length !== 6) { $('vErro').textContent = 'O código tem 6 números.'; return; }
  const btn = ev.target.querySelector('button'); btn.disabled = true;
  try {
    const s = await Banco.seccionadoraPorCodigo(codigo);
    if (!s) { $('vErro').textContent = 'Código não encontrado ou máquina desativada. Confira com o ADM.'; return; }
    maquina = { codigo, nome: s.nome, marca: s.marca };
    localStorage.setItem(CHAVE_MAQUINA, JSON.stringify(maquina));
    if (s.marca !== 'flexdrill') return irParaPlano();
    mostrarUsinagem();
  } catch (e) { $('vErro').textContent = e.message; }
  finally { btn.disabled = false; }
});
$('trocarMaquina').addEventListener('click', (ev) => { ev.preventDefault(); mostrarVinculoUsin(); });
$('vCancelar').addEventListener('click', (ev) => { ev.preventDefault(); if (maquina && maquina.marca === 'flexdrill') mostrarUsinagem(); });

