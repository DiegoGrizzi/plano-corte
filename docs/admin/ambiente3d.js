// Aba "Ambiente 3D" do ADM (experimental, 15/12/2026): monta móveis por módulos com medidas (como a modulação do
// Cortecloud) e mostra em 3D, com a lista de peças. Tudo desta aba fica neste arquivo, na <section id="aba-ambiente">,
// no botão do menu e em docs/vendor/three. Para tirar a aba, apague esses quatro e a linha 'ambiente' do abrirAba.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';

const $ = (id) => document.getElementById(id);
const CHAVE = 'ambiente3d.v1';
const mm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');

// Pontos de partida de cada tipo (o operador muda tudo depois)
const TIPOS = {
  balcao: { nome: 'Balcão', L: 800, A: 720, P: 550, chao: 0, rodape: 100, tampo: 'travessas', portas: 2, prateleiras: 1 },
  aereo: { nome: 'Aéreo', L: 800, A: 700, P: 350, chao: 1500, rodape: 0, tampo: 'inteiro', portas: 2, prateleiras: 1 },
  torre: { nome: 'Torre', L: 600, A: 2100, P: 550, chao: 0, rodape: 100, tampo: 'inteiro', portas: 2, prateleiras: 4 },
  nicho: { nome: 'Nicho', L: 600, A: 300, P: 300, chao: 1500, rodape: 0, tampo: 'inteiro', portas: 0, prateleiras: 0 },
  gaveteiro: { nome: 'Gaveteiro', L: 500, A: 720, P: 550, chao: 0, rodape: 100, tampo: 'travessas', portas: 0, prateleiras: 0, gavetas: 3 },
};
// Construção padrão (por enquanto fixa aqui; depois pode ir para o ADM → Usinagem)
const C = { espFundo: 6, fundoDist: 10, fundoProf: 8, folgaPorta: 2, travessa: 100, recuoRodape: 50, recuoPrat: 20, folgaPrat: 1,
  vaoReforco: 600 };   // rodapé: um reforço a cada 600 mm de largura (mínimo 1)
// Gaveta (padrão provisório, a confirmar com a fábrica): corrediça telescópica com 12,5 de folga por lado,
// laterais da gaveta por fora, fundo de 6 encaixado em rasgo a 10 da borda de baixo, caixa 40 mais baixa que a frente
// e no comprimento de corrediça (múltiplo de 50) que cabe na profundidade.
const G = { folgaCorr: 12.5, esp: 15, fundoDist: 10, fundoProf: 8, folgaAlt: 40, folgaFundoCaixa: 10, corrMin: 250, corrMax: 650 };

let espLista = [15, 18, 25];
let ambiente = carregar();
let sel = 0;
let mostrarPortas = true;
let mostrarMedidas = true;

function carregar() {
  try { const a = JSON.parse(localStorage.getItem(CHAVE)); if (Array.isArray(a)) return a; } catch { /* nada salvo */ }
  return [novoModulo('balcao'), novoModulo('balcao'), novoModulo('aereo'), novoModulo('aereo')];
}
const salvar = () => localStorage.setItem(CHAVE, JSON.stringify(ambiente));

function novoModulo(tipo) {
  const t = TIPOS[tipo];
  return { tipo, L: t.L, A: t.A, P: t.P, chao: t.chao, esp: espLista.includes(15) ? 15 : espLista[0], montagem: 'laterais',
    fundo: 'encaixado', tampo: t.tampo, rodape: t.rodape, prateleiras: t.prateleiras, portas: t.portas, gavetas: t.gavetas || 0 };
}

// ---------- Peças de um módulo ----------
// Coordenadas do módulo em mm: x = largura (0 = esquerda), y = altura (0 = chão do módulo), z = profundidade (0 = parede).
// Cada peça é uma caixa [x0,x1]×[y0,y1]×[z0,z1]; a espessura é o lado igual a `esp`.
function pecasModulo(m) {
  const { L, A, P } = m, e = m.esp, R = m.rodape > 0 ? m.rodape : 0, fe = C.espFundo;
  const ps = [];
  const add = (nome, cls, x0, x1, y0, y1, z0, z1, fita, esp = e) => ps.push({ nome, cls, x0, x1, y0, y1, z0, z1, fita, esp });
  const zb = m.fundo === 'sobreposto' ? fe : 0;   // fundo pregado atrás: a caixa começa depois dele
  const lat = m.montagem === 'laterais';           // laterais por fora (base e tampo entre elas) ou base e tampo por fora

  // laterais
  const yl0 = lat ? 0 : R + e, yl1 = lat ? A : A - e;
  add('Lateral', 'caixa', 0, e, yl0, yl1, zb, P, '1 comprimento');
  add('Lateral', 'caixa', L - e, L, yl0, yl1, zb, P, '1 comprimento');
  const xa = lat ? e : 0, xb = lat ? L - e : L;     // base e tampo
  add('Base', 'caixa', xa, xb, R, R + e, zb, P, '1 comprimento');
  if (m.tampo === 'travessas') {
    add('Travessa', 'caixa', xa, xb, A - e, A, P - C.travessa, P, '1 comprimento');
    add('Travessa', 'caixa', xa, xb, A - e, A, zb, zb + C.travessa, '');
  } else add('Tampo', 'caixa', xa, xb, A - e, A, zb, P, '1 comprimento');
  if (R > 0) {
    // Rodapé é sempre um quadro: frente (recuada), traseira e os 2 lados, com reforço(s) no meio.
    // Laterais por fora: as laterais do móvel descem até o chão e fazem os lados do quadro.
    // Base por fora: o quadro tem as suas próprias laterais.
    const z1 = P - C.recuoRodape, rx0 = lat ? e : 0, rx1 = lat ? L - e : L;
    add('Rodapé · frente', 'rodape', rx0, rx1, 0, R, z1 - e, z1, '1 comprimento');
    add('Rodapé · traseira', 'rodape', rx0, rx1, 0, R, zb, zb + e, '');
    if (!lat) {
      add('Rodapé · lateral', 'rodape', 0, e, 0, R, zb + e, z1 - e, '1 comprimento');
      add('Rodapé · lateral', 'rodape', L - e, L, 0, R, zb + e, z1 - e, '1 comprimento');
    }
    // reforços: pelo menos 1, e mais um a cada C.vaoReforco de largura, divididos por igual
    const ix0 = e, ix1 = L - e, nr = Math.max(1, Math.ceil((ix1 - ix0) / C.vaoReforco) - 1);
    const vr = (ix1 - ix0 - nr * e) / (nr + 1);
    for (let k = 0; k < nr; k++) {
      const x0 = ix0 + vr * (k + 1) + e * k;
      add('Rodapé · reforço', 'rodape', x0, x0 + e, 0, R, zb + e, z1 - e, '');
    }
  }
  // fundo
  const yi0 = R + e, yi1 = A - e, xi0 = e, xi1 = L - e;
  let zf = zb;
  if (m.fundo === 'encaixado') {
    const r = C.fundoProf - 1;   // entra no rasgo, com 1 mm de folga
    add('Fundo', 'fundo', xi0 - r, xi1 + r, yi0 - r, yi1 + r, C.fundoDist, C.fundoDist + fe, '', fe);
    zf = C.fundoDist + fe;
  } else if (m.fundo === 'sobreposto') add('Fundo', 'fundo', 0, L, R, A, 0, fe, '', fe);
  const ng = Math.max(0, Math.floor(m.gavetas || 0));
  if (ng > 0) { gavetas(m, ng, { R, e, xi0, xi1, yi0, yi1, zf }, add); return ps; }   // gaveteiro: sem portas e prateleiras
  // prateleiras soltas, divididas por igual no vão
  const n = Math.max(0, Math.floor(m.prateleiras || 0));
  const vao = (yi1 - yi0 - n * e) / (n + 1);
  for (let k = 0; k < n; k++) {
    const y0 = yi0 + vao * (k + 1) + e * k;
    add('Prateleira', 'caixa', xi0 + C.folgaPrat, xi1 - C.folgaPrat, y0, y0 + e, zf, P - C.recuoPrat, '1 comprimento');
  }
  // portas sobrepostas (cobrem a caixa inteira, menos a folga)
  const np = Number(m.portas) || 0, f = C.folgaPorta;
  if (np > 0) {
    const w = (L - f * np) / np;
    for (let k = 0; k < np; k++) {
      const x0 = f / 2 + k * (w + f);
      add('Porta', 'porta', x0, x0 + w, R + f / 2, A - f / 2, P, P + e, '4 lados');
    }
  }
  return ps;
}

// Gavetas: frentes sobrepostas divididas por igual na altura; atrás de cada frente, uma caixa de gaveta.
function gavetas(m, n, { R, xi0, xi1, yi0, yi1, zf }, add) {
  const { L, A, P } = m, f = C.folgaPorta, g = G.esp;
  const hF = (A - R - f * n) / n;                         // altura de cada frente
  const largCx = xi1 - xi0 - 2 * G.folgaCorr;             // largura externa da caixa da gaveta
  const profCx = corredica(m);
  const x0 = xi0 + G.folgaCorr, x1 = x0 + largCx, z1 = P - 1, z0 = z1 - profCx;
  const r = G.fundoProf - 1;
  for (let k = 0; k < n; k++) {
    const fy0 = R + f / 2 + k * (hF + f);
    add('Frente de gaveta', 'porta', f / 2, L - f / 2, fy0, fy0 + hF, P, P + m.esp, '4 lados');
    // caixa: começa logo acima do vão de baixo e fica G.folgaAlt mais baixa que a frente
    const cy0 = Math.max(fy0 + 5, yi0 + 5), cy1 = Math.min(cy0 + hF - G.folgaAlt, yi1 - 5);
    add('Gaveta · lateral', 'gaveta', x0, x0 + g, cy0, cy1, z0, z1, '1 comprimento', g);
    add('Gaveta · lateral', 'gaveta', x1 - g, x1, cy0, cy1, z0, z1, '1 comprimento', g);
    add('Gaveta · frente interna', 'gaveta', x0 + g, x1 - g, cy0, cy1, z1 - g, z1, '1 comprimento', g);
    add('Gaveta · traseira', 'gaveta', x0 + g, x1 - g, cy0, cy1, z0, z0 + g, '1 comprimento', g);
    add('Gaveta · fundo', 'fundo', x0 + g - r, x1 - g + r, cy0 + G.fundoDist, cy0 + G.fundoDist + C.espFundo, z0 + g - r, z1 - g + r, '', C.espFundo);
  }
}
// comprimento da corrediça (= profundidade da caixa da gaveta): o maior múltiplo de 50 que cabe no vão
function corredica(m) {
  const livre = m.P - (m.fundo === 'encaixado' ? C.fundoDist + C.espFundo : m.fundo === 'sobreposto' ? C.espFundo : 0) - G.folgaFundoCaixa;
  return Math.min(G.corrMax, Math.floor(livre / 50) * 50);
}

// medidas de corte: os 2 lados que não são a espessura (comprimento = o maior)
function medidas(p) {
  const d = [p.x1 - p.x0, p.y1 - p.y0, p.z1 - p.z0].map(v => Math.round(v * 10) / 10);
  const i = d.findIndex(v => Math.abs(v - p.esp) < 0.01);
  const [c, l] = d.filter((_, j) => j !== i).sort((a, b) => b - a);
  return { c, l };
}

function problemas(m) {
  const e = [], ok = (v) => Number.isFinite(v) && v > 0;
  if (!ok(m.L) || !ok(m.A) || !ok(m.P)) e.push('Preencha largura, altura e profundidade.');
  else {
    if (m.L < 2 * m.esp + 50) e.push('Largura pequena demais para as laterais.');
    if (m.A < (m.rodape || 0) + 2 * m.esp + 50) e.push('Altura pequena demais (rodapé + base + tampo).');
    if (m.P < C.travessa + 50) e.push('Profundidade pequena demais.');
    if (m.tampo === 'travessas' && m.P < 2 * C.travessa + 20) e.push('Profundidade pequena demais para 2 travessas.');
    const ng = Math.floor(m.gavetas || 0);
    if (ng > 0) {
      if (corredica(m) < G.corrMin) e.push(`Profundidade pequena demais para corrediça (mínimo ${G.corrMin}).`);
      if ((m.A - (m.rodape || 0)) / ng - G.folgaAlt < 60) e.push('Gavetas demais para essa altura.');
      if (m.L - 2 * m.esp - 2 * G.folgaCorr < 2 * G.esp + 50) e.push('Largura pequena demais para gaveta.');
    }
  }
  return e;
}

// ---------- 3D ----------
let renderer, cena, camera, controles, grupo, iniciado = false;
const CORES = { caixa: 0xeadfc8, fundo: 0xd9ccb0, rodape: 0xc9b48e, porta: 0xc7a06a, gaveta: 0xdcc9a6 };

function iniciar3d() {
  const box = $('amb3d');
  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  box.appendChild(renderer.domElement);
  cena = new THREE.Scene();
  cena.background = new THREE.Color(0xf4f2ee);
  camera = new THREE.PerspectiveCamera(40, 1, 10, 50000);
  controles = new OrbitControls(camera, renderer.domElement);
  controles.enableDamping = true;
  cena.add(new THREE.HemisphereLight(0xffffff, 0xb8b0a0, 1.6));
  const sol = new THREE.DirectionalLight(0xffffff, 1.4); sol.position.set(1500, 3000, 4000); cena.add(sol);
  grupo = new THREE.Group(); cena.add(grupo);
  new ResizeObserver(ajustarTamanho).observe(box);
  ajustarTamanho();
  // clique (sem arrastar) num móvel seleciona o módulo
  let ini = null;
  renderer.domElement.addEventListener('pointerdown', (ev) => { ini = [ev.clientX, ev.clientY]; });
  renderer.domElement.addEventListener('pointerup', (ev) => {
    if (!ini || Math.hypot(ev.clientX - ini[0], ev.clientY - ini[1]) > 4) return;
    const r = renderer.domElement.getBoundingClientRect();
    const ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(grupo.children.filter(o => o.isMesh))[0];
    if (hit) { sel = hit.object.userData.mod; tudo(); }
  });
  (function loop() { requestAnimationFrame(loop); controles.update(); renderer.render(cena, camera); })();
  iniciado = true;
}

function ajustarTamanho() {
  const box = $('amb3d'), w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}

function desenhar3d() {
  grupo.children.slice().forEach(o => { grupo.remove(o); if (!o.isSprite) o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); });
  let x = 0;
  const xs = [];
  ambiente.forEach((m, i) => {
    if (!problemas(m).length) for (const p of pecasModulo(m)) {
      if (p.cls === 'porta' && !mostrarPortas) continue;
      const sx = p.x1 - p.x0, sy = p.y1 - p.y0, sz = p.z1 - p.z0;
      const geo = new THREE.BoxGeometry(sx, sy, sz);
      const mat = new THREE.MeshStandardMaterial({ color: CORES[p.cls], roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x + p.x0 + sx / 2, m.chao + p.y0 + sy / 2, p.z0 + sz / 2);
      mesh.userData.mod = i;
      const linhas = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: i === sel ? 0x1f6feb : 0x6b5d45 }));
      linhas.position.copy(mesh.position);
      grupo.add(mesh, linhas);
    }
    xs.push(x);
    x += m.L || 0;
  });
  if (mostrarMedidas) cotas(xs, x);
  // chão
  const larg = Math.max(x, 1000);
  const chao = new THREE.Mesh(new THREE.PlaneGeometry(larg + 2000, 3000), new THREE.MeshStandardMaterial({ color: 0xe4ded3 }));
  chao.rotation.x = -Math.PI / 2; chao.position.set(larg / 2, -1, 1500 - 300);
  grupo.add(chao);
}

// ---------- Medidas (cotas) no 3D ----------
const COR_COTA = 0x1f3b5c;
let tamTexto = 64;   // altura do texto em mm, conforme o tamanho do ambiente
function rotulo(texto) {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), fs = 44, fonte = `600 ${fs}px system-ui, sans-serif`;
  ctx.font = fonte;
  cv.width = Math.ceil(ctx.measureText(texto).width) + 24; cv.height = fs + 18;
  ctx.font = fonte; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = '#1f3b5c'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, cv.width / 2, cv.height / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  const h = tamTexto; sp.scale.set(h * cv.width / cv.height, h, 1); sp.renderOrder = 11;
  return sp;
}
// linha de cota de a até b, com traços nas pontas (direção `t`) e o valor no meio
function cota(a, b, t) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), T = new THREE.Vector3(...t);
  const pts = [A, B, A.clone().add(T), A.clone().sub(T), B.clone().add(T), B.clone().sub(T)];
  const linha = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: COR_COTA, depthTest: false }));
  linha.renderOrder = 10;
  const sp = rotulo(mm(A.distanceTo(B)));
  sp.position.copy(A).add(B).multiplyScalar(0.5);
  grupo.add(linha, sp);
}
function cotas(xs, total) {
  let topo = 0;
  const maior = Math.max(total, ...ambiente.map(m => (m.chao || 0) + (m.A || 0)));
  tamTexto = Math.min(220, Math.max(80, maior * 0.045));
  ambiente.forEach((m, i) => {
    if (problemas(m).length) return;
    const x = xs[i], z = m.P + m.esp + 30, yT = m.chao + m.A;
    topo = Math.max(topo, yT);
    // de cada módulo: largura (em cima), altura e altura do chão (na frente, junto da borda direita), profundidade (em cima, à direita)
    cota([x, yT + 90, z], [x + m.L, yT + 90, z], [0, 25, 0]);
    const xa = x + m.L - Math.min(70, m.L / 4);
    cota([xa, m.chao, z], [xa, yT, z], [25, 0, 0]);
    if (m.chao > 0) cota([xa, 0, z], [xa, m.chao, z], [25, 0, 0]);
    const xp = x + m.L - Math.min(70, m.L / 4);
    cota([xp, yT + 30, 0], [xp, yT + 30, m.P], [25, 0, 0]);
  });
  if (ambiente.length > 1 && total > 0) cota([0, topo + 260, 30], [total, topo + 260, 30], [0, 25, 0]);   // comprimento total
}

function enquadrar() {
  const larg = Math.max(ambiente.reduce((s, m) => s + (m.L || 0), 0), 800);
  const alt = Math.max(...ambiente.map(m => (m.chao || 0) + (m.A || 0)), 800);
  controles.target.set(larg / 2, alt / 2, 300);
  // distância para caber a largura e a altura do ambiente na tela, com uma sobra
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * camera.aspect;
  const dist = Math.max(larg / 2 / th, alt / 2 / tv) * 1.25 + 600;
  camera.position.set(larg / 2 + dist * 0.3, alt / 2 + dist * 0.18, dist);
  controles.update();
}

// ---------- Tela ----------
const opcoes = (nome, valores, atual) => `<select data-campo="${nome}">${Object.entries(valores).map(([v, t]) =>
  `<option value="${v}" ${String(atual) === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const campoNum = (nome, rotulo, v) => `<div class="campo"><label>${rotulo}</label><input data-campo="${nome}" inputmode="decimal" value="${v ?? ''}"></div>`;

function desenharLista() {
  $('ambLista').innerHTML = ambiente.map((m, i) =>
    `<button class="amb-mod ${i === sel ? 'ativo' : ''}" data-i="${i}">${i + 1} · ${TIPOS[m.tipo].nome} ${mm(m.L)}</button>`).join('')
    || '<p class="dica">Nenhum módulo. Adicione um acima.</p>';
  $('ambLista').querySelectorAll('button').forEach(b => b.onclick = () => { sel = Number(b.dataset.i); tudo(); });
}

function desenharEditor() {
  const m = ambiente[sel];
  if (!m) { $('ambEditor').innerHTML = ''; return; }
  if (!espLista.includes(m.esp)) { m.esp = espLista.includes(15) ? 15 : espLista[0]; salvar(); }
  const esp = Object.fromEntries(espLista.map(n => [String(n), `${mm(n)} mm`]));
  $('ambEditor').innerHTML = `
    <h3 class="amb-tit">Módulo ${sel + 1} · ${TIPOS[m.tipo].nome}</h3>
    <div class="amb-campos">
      ${campoNum('L', 'Largura (mm)', m.L)}${campoNum('A', 'Altura (mm)', m.A)}
      ${campoNum('P', 'Profundidade (mm)', m.P)}${campoNum('chao', 'Altura do chão (mm)', m.chao)}
      <div class="campo"><label>Espessura</label>${opcoes('esp', esp, m.esp)}</div>
      ${campoNum('rodape', 'Rodapé (mm, 0 = sem)', m.rodape)}
      <div class="campo"><label>Montagem</label>${opcoes('montagem', { laterais: 'Laterais por fora', base: 'Base e tampo por fora' }, m.montagem)}</div>
      <div class="campo"><label>Tampo</label>${opcoes('tampo', { inteiro: 'Inteiro', travessas: `2 travessas de ${C.travessa}` }, m.tampo)}</div>
      <div class="campo"><label>Fundo</label>${opcoes('fundo', { encaixado: 'Encaixado no rasgo', sobreposto: 'Pregado atrás', sem: 'Sem fundo' }, m.fundo)}</div>
      ${campoNum('prateleiras', 'Prateleiras', m.prateleiras)}
      <div class="campo"><label>Portas</label>${opcoes('portas', { 0: 'Sem porta', 1: '1 porta', 2: '2 portas' }, m.portas)}</div>
      ${campoNum('gavetas', 'Gavetas (0 = sem)', m.gavetas || 0)}
    </div>
    ${m.gavetas > 0 ? `<p class="dica">Com gavetas, o módulo vira gaveteiro: portas e prateleiras não entram. Corrediça de ${corredica(m)} mm.</p>` : ''}
    <p class="erro" id="ambErro"></p>
    <div class="acoes" style="justify-content:flex-start">
      <button id="ambEsq" title="Mover para a esquerda">←</button><button id="ambDir" title="Mover para a direita">→</button>
      <button id="ambDup">Duplicar</button><button id="ambDel" class="perigo">Remover</button>
    </div>`;
  $('ambEditor').querySelectorAll('[data-campo]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const k = el.dataset.campo, txt = String(el.value).trim().replace(',', '.');
    m[k] = ['montagem', 'tampo', 'fundo'].includes(k) ? el.value : Number(txt);
    tudo(k === 'gavetas');   // gavetas muda o aviso do editor
  }));
  const mover = (d) => { const j = sel + d; if (j < 0 || j >= ambiente.length) return; [ambiente[sel], ambiente[j]] = [ambiente[j], ambiente[sel]]; sel = j; tudo(); };
  $('ambEsq').onclick = () => mover(-1);
  $('ambDir').onclick = () => mover(1);
  $('ambDup').onclick = () => { ambiente.splice(sel + 1, 0, { ...m }); sel++; tudo(); };
  $('ambDel').onclick = () => { ambiente.splice(sel, 1); sel = Math.max(0, sel - 1); tudo(); };
}

function desenharPecas() {
  const linhas = [], area = {};
  ambiente.forEach((m, i) => {
    if (problemas(m).length) { linhas.push(`<tr><td>${i + 1} · ${TIPOS[m.tipo].nome}</td><td colspan="5" class="erro">${problemas(m).join(' ')}</td></tr>`); return; }
    const grupos = new Map();
    for (const p of pecasModulo(m)) {
      const { c, l } = medidas(p), k = [p.nome, c, l, p.esp, p.fita].join('|');
      const g = grupos.get(k) || { ...p, c, l, qtd: 0 };
      g.qtd++; grupos.set(k, g);
      area[p.esp] = (area[p.esp] || 0) + (c * l) / 1e6;
    }
    [...grupos.values()].forEach((g, j) => linhas.push(`<tr><td>${j ? '' : `${i + 1} · ${TIPOS[m.tipo].nome}`}</td><td>${g.nome}</td><td class="num">${g.qtd}</td>
      <td class="num">${mm(g.c)} × ${mm(g.l)}</td><td class="num">${mm(g.esp)}</td><td>${g.fita || '—'}</td></tr>`));
  });
  $('ambPecas').innerHTML = `<table><thead><tr><th>Módulo</th><th>Peça</th><th class="num">Qtd</th><th class="num">Medida (mm)</th><th class="num">Esp.</th><th>Fita de borda</th></tr></thead>
    <tbody>${linhas.join('')}</tbody></table>
    <p class="dica">Área de chapa: ${Object.entries(area).sort((a, b) => a[0] - b[0]).map(([e, a]) => `${mm(Number(e))} mm = ${a.toFixed(2).replace('.', ',')} m²`).join(' · ') || '—'}</p>`;
}

// reEditor = false quando a mudança veio do próprio editor (não redesenha os campos, para não perder o foco)
function tudo(reEditor = true) {
  salvar();
  desenharLista();
  if (reEditor) desenharEditor();
  const m = ambiente[sel];
  if ($('ambErro')) $('ambErro').textContent = m ? problemas(m).join(' ') : '';
  desenharPecas();
  if (iniciado) desenhar3d();
}

// abrir a aba de novo enquanto ainda carrega não pode montar um segundo 3D (o primeiro ficava congelado na tela)
let preparando = null;
function abrir() {
  if (!preparando) preparando = preparar();
  else if (iniciado) ajustarTamanho();
  return preparando;
}
async function preparar() {
  {
    try { const l = await window.Banco?.espessurasUsinagem?.(); if (Array.isArray(l) && l.length) espLista = l.map(e => Number(e.espessura ?? e)).filter(n => n > 0).sort((a, b) => a - b); } catch { /* fica a lista padrão */ }
    $('ambAdd').innerHTML = Object.entries(TIPOS).map(([k, t]) => `<button data-tipo="${k}">+ ${t.nome}</button>`).join('');
    $('ambAdd').querySelectorAll('button').forEach(b => b.onclick = () => { ambiente.push(novoModulo(b.dataset.tipo)); sel = ambiente.length - 1; tudo(); enquadrar(); });
    $('ambPortas').onchange = (ev) => { mostrarPortas = ev.target.checked; desenhar3d(); };
    $('ambMedidas').onchange = (ev) => { mostrarMedidas = ev.target.checked; desenhar3d(); };
    $('ambVista').onclick = enquadrar;
    $('ambLimpar').onclick = () => { if (confirm('Apagar todos os módulos do ambiente?')) { ambiente = []; sel = 0; tudo(); } };
    iniciar3d();
    tudo();
    enquadrar();
  }
}

window.Ambiente3D = { abrir, pecasModulo, medidas };
