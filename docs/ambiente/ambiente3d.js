// Página "Ambiente 3D" (experimental): tela e 3D. As regras dos móveis ficam em modelo.js (testado no Node).
// Fica toda em docs/ambiente/ e usa docs/vendor/three; o link está no topo do ADM.
// Para tirar: apague a pasta docs/ambiente e o link #linkAmb do ADM.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/OrbitControls.js';
import * as M from './modelo.js?v=202612301939';
import { DESENHOS } from './desenhos.js?v=202612301939';
import { acharCor, buscarCor, semAcento } from './cores.js?v=202612301939';
import * as J from './projetos.js?v=202612301939';
import * as S from './sala.js?v=202612301939';
import { folha2d } from './vista2d.js?v=202612301939';

const $ = (id) => document.getElementById(id);
const CHAVE = 'ambiente3d.v2', CHAVE_V1 = 'ambiente3d.v1', CHAVE_PADRAO = 'ambiente3d.padrao.v1';
const mm = (n) => String(Math.round(n * 10) / 10).replace('.', ',');
const num = (t) => Number(String(t ?? '').trim().replace(',', '.'));

let espLista = [15, 18, 25];
const copia = (o) => JSON.parse(JSON.stringify(o));
function lerPadrao(bruto) {
  let p = M.migrarMontagem(bruto || {}) || {};
  if (p.fixPrat === 'queijinho') p.fixPrat = 'cantoneira';   // nome antigo
  p = M.migLados(M.migPega(p, 0));   // pega antiga → posição + modelo do puxador; folga dos lados → esquerda e direita
  for (const k of Object.keys(p)) if (/^(cor|fc)[A-Z]/.test(k)) delete p[k];   // cor não é mais do padrão: escolhe em cada móvel
  return p;
}
// fabrica = o padrão de hoje (vale para projeto novo). padrao = o do projeto aberto: um projeto antigo continua com as
// medidas de quando foi feito, mesmo que a fábrica mude depois. Mexer no painel muda os dois.
const CHAVE_PROJ = 'ambiente3d.projeto';
let fabrica = lerPadrao(lerJson(CHAVE_PADRAO, {}));
let proj = lerJson(CHAVE_PROJ, null) || J.novoMeta();
let padrao = proj.padrao ? lerPadrao(proj.padrao) : copia(fabrica);
let padraoAntes = copia(padrao);
let ambiente = carregar();
let selPeca = null;   // peça clicada no 3D (chave dela), para trocar a cor só dela
let sel = 0, selVao = ambiente[0]?.vao?.id || null;
const CHAVE_SALA = 'ambiente3d.sala';
let sala = S.migrarSala(lerJson(CHAVE_SALA, null));
const salaAgora = () => S.salaDe(ambiente, sala);   // o cômodo de verdade (no automático, o que cabe os módulos)
let mostrarPortas = true, mostrarMedidas = true, mostrarInternas = false, raioX = false;

function lerJson(k, padraoVal) { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? padraoVal; } catch { return padraoVal; } }
function migrarModulos(v2) {
  const migVao = (v, chao) => { const n = M.migPega(v, chao); if (n !== v) { delete v.abertura; Object.assign(v, n); } (v.filhos || []).forEach(f => migVao(f, chao)); };
  return v2.map(m => {
    if (m.over) m.over = M.migLados(M.migPega(M.migrarMontagem(m.over), m.chao));   // montagem antiga → base + topo; pega antiga → posição + modelo
    if (m.vao) migVao(m.vao, m.chao);
    return M.migModulo(m);   // folga dos lados e espessura interna: um campo para cada
  });
}
function carregar() {
  const v2 = lerJson(CHAVE, null);
  if (Array.isArray(v2)) return migrarModulos(v2);
  const v1 = lerJson(CHAVE_V1, null);
  if (Array.isArray(v1)) return v1.map(M.migrarV1);
  return [];   // primeira vez: cômodo vazio, o usuário adiciona os módulos
}
// a cópia deste navegador é na hora; o banco vem logo depois (ver "Projetos")
const guardarAqui = () => {
  localStorage.setItem(CHAVE, JSON.stringify(ambiente)); localStorage.setItem(CHAVE_SALA, JSON.stringify(sala));
  localStorage.setItem(CHAVE_PADRAO, JSON.stringify(fabrica)); localStorage.setItem(CHAVE_PROJ, JSON.stringify({ ...proj, padrao }));
};
let fotoSalva = null;
const salvar = () => {
  if (JSON.stringify(padrao) !== JSON.stringify(padraoAntes)) { fabrica = J.levarMudancas(fabrica, padraoAntes, padrao); padraoAntes = copia(padrao); }
  guardarPasso();
  const f = fotoEstado(), mudou = fotoSalva !== null && f !== fotoSalva;   // vale também para desfazer e refazer
  fotoSalva = f;
  if (mudou) mudouProjeto(); else guardarAqui();
};
// desfazer / refazer: cada mudança guarda como estava antes (digitação seguida conta como uma mudança só)
const historico = [], refazerLista = [];
let estadoAtual = null, ultimaMudanca = 0;
const fotoEstado = () => JSON.stringify({ ambiente, sala, padrao });
function guardarPasso() {
  const agora = fotoEstado();
  if (estadoAtual === null) { estadoAtual = agora; return; }
  if (agora === estadoAtual) return;
  if (Date.now() - ultimaMudanca > 800) { historico.push(estadoAtual); if (historico.length > 60) historico.shift(); }
  estadoAtual = agora; ultimaMudanca = Date.now(); refazerLista.length = 0;
  botoesDesfazer();
}
function voltarPara(foto) {
  const e = JSON.parse(foto);
  ambiente = e.ambiente; sala = e.sala; padrao = e.padrao;
  estadoAtual = foto; ultimaMudanca = 0;
  sel = Math.min(sel, Math.max(0, ambiente.length - 1));
  if (!ambiente[sel] || !M.acharVao(ambiente[sel].vao, selVao)) selVao = ambiente[sel]?.vao?.id || null;
  desenharPadrao(); desenharSala(); tudo(); botoesDesfazer();
}
function desfazer() { if (!historico.length) return; refazerLista.push(estadoAtual); voltarPara(historico.pop()); }
function refazer() { if (!refazerLista.length) return; historico.push(estadoAtual); voltarPara(refazerLista.pop()); }
function botoesDesfazer() {
  if ($('ambDesfazer')) $('ambDesfazer').disabled = !historico.length;
  if ($('ambRefazer')) $('ambRefazer').disabled = !refazerLista.length;
}
const espPadrao = () => (espLista.includes(15) ? 15 : espLista[0]);
const modAtual = () => ambiente[sel];
// avisos do módulo + os do ambiente (bate em outro módulo, passa da parede ou do teto)
const problemas = (m) => { const i = ambiente.indexOf(m); return [...M.problemas(m, padrao), ...(i >= 0 ? S.conflitos(ambiente, sala)[i] : [])]; };

// ---------- 3D ----------
let renderer, cena, camera, controles, grupo, iniciado = false;
const CORES = { led: 0xfff3b0, vidro: 0xbcd8de, colchao: 0xf2f2ee, tamp: 0xd8c3a0, metal: 0x9aa0a6, caixa: 0xeadfc8, fundo: 0xd9ccb0, rodape: 0xc9b48e, porta: 0xc7a06a, gaveta: 0xdcc9a6 };
const AZUL = 0x1f6feb, VERMELHO = 0xd1242f;
// dá para desenhar mesmo com aviso (o 3D não some; o problema fica em vermelho)
const desenhavel = (m) => [m.L, m.A, m.P, m.esp].every(v => Number.isFinite(v) && v > 0) && m.L > 2 * m.esp && m.A > (m.rodape || 0) + 2 * m.esp;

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
  // clique (sem arrastar): seleciona o módulo e o vão onde clicou
  // arrastar o módulo selecionado: corre ao longo da parede dele e encaixa nos vizinhos e nas pontas da parede
  let ini = null, arr = null, pedido = 0;
  const raio = (ev) => {
    const r = renderer.domElement.getBoundingClientRect(), ray = new THREE.Raycaster();
    ray.setFromCamera(new THREE.Vector2(((ev.clientX - r.left) / r.width) * 2 - 1, -((ev.clientY - r.top) / r.height) * 2 + 1), camera);
    return ray;
  };
  renderer.domElement.addEventListener('pointerdown', (ev) => {
    ini = [ev.clientX, ev.clientY];
    if (ev.button !== 0) return;
    const hit = raio(ev).intersectObjects(grupo.children.filter(o => o.isMesh && o.userData.mod === sel))[0];
    if (!hit || ambiente[sel]?.travado) return;   // travado: não arrasta (a câmera gira normalmente)
    const plano = new THREE.Plane(new THREE.Vector3(0, 1, 0), -hit.point.y), ps = S.posicoes(ambiente, sala), s0 = salaAgora();
    // fixa a posição de todos (senão os automáticos andariam junto) e o tamanho do cômodo enquanto arrasta
    ambiente.forEach((m, i) => { if (!Number.isFinite(m.pos)) m.pos = ps[i].o; m.parede = ps[i].parede; });
    const pp = S.paredePerto(s0, hit.point.x, hit.point.z);
    // onde pegou no módulo (para ele não pular para o meio do cursor)
    arr = { plano, s0, pega: pp.parede === ps[sel].parede ? pp.ao - ps[sel].o : (ambiente[sel].L || 0) / 2, mexeu: false };
    controles.enabled = false;
    renderer.domElement.setPointerCapture(ev.pointerId);
  });
  renderer.domElement.addEventListener('pointermove', (ev) => {
    if (!arr) return;
    const p = new THREE.Vector3();
    if (!raio(ev).ray.intersectPlane(arr.plano, p)) return;
    // encosta na parede mais perto do cursor (de costas para ela) e corre ao longo dela, encaixando nos vizinhos
    const m = ambiente[sel], pp = S.paredePerto(arr.s0, p.x, p.z), L = m.L || 0;
    if (pp.parede !== m.parede) arr.pega = L / 2;
    // canto da esquerda e da frente contam ao contrário (o módulo está girado)
    const pega = pp.parede === 'E' || pp.parede === 'F' ? L - arr.pega : arr.pega;
    const o = S.encaixar(ambiente, sel, pp.ao - pega, { ...arr.s0, auto: false }, 40, pp.parede);
    if (o === m.pos && pp.parede === m.parede) return;
    m.pos = o; m.parede = pp.parede; arr.mexeu = true;
    if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; desenhar3d(); });
  });
  const soltar = () => {
    if (!arr) return;
    // soltou: o automático volta a valer só para o tamanho do cômodo (as posições ficam fixas)
    const mexeu = arr.mexeu; arr = null; controles.enabled = true;
    if (mexeu) { ini = null; tudo(); }
  };
  renderer.domElement.addEventListener('pointercancel', soltar);
  renderer.domElement.addEventListener('pointerup', (ev) => {
    soltar();
    if (!ini || Math.hypot(ev.clientX - ini[0], ev.clientY - ini[1]) > 4) return;
    const ray = raio(ev);
    const av = ray.intersectObjects(grupo.children.filter(o => o.isSprite && o.userData.aviso !== undefined))[0];
    if (av) {
      const i = av.object.userData.aviso, m = ambiente[i];
      sel = i; tudo();
      avisar(problemas(m).map(t => '• ' + t).join('\n'), `${i + 1} · ${m.nome}`);
      return;
    }
    const hit = ray.intersectObjects(grupo.children.filter(o => o.isMesh && o.userData.mod !== undefined && !o.userData.fantasma))[0];
    if (hit) {
      // a peça clicada (num vão vazio, a primeira peça atrás dele): dá para trocar a cor só dela
      const pc = ray.intersectObjects(grupo.children.filter(o => o.isMesh && o.userData.peca && !o.userData.fantasma && o.userData.mod === hit.object.userData.mod))[0];
      sel = hit.object.userData.mod; selVao = hit.object.userData.vao; selPeca = pc?.object.userData.peca || null; tudo(); focarVao();
    }
    else if (sel >= 0) { sel = -1; selVao = null; selPeca = null; tudo(); }   // clicou fora dos móveis: nenhum selecionado
  });
  (function loop() { requestAnimationFrame(loop); controles.update(); paredesVisiveis(); renderer.render(cena, camera); })();
  iniciado = true;
}

function ajustarTamanho() {
  const box = $('amb3d'), w = box.clientWidth, h = box.clientHeight;
  if (!w || !h) return;
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
}

// peça fora do esquadro (canto em diagonal): chapa chanfrada (poli = contorno de cima) ou chapa inclinada (diag = linha da frente)
function malhaTorta(pos, m, p, mat) {
  if (p.poli) {
    const pts = p.poli.map(([x, z]) => ptM(pos, x, 0, z)), forma = new THREE.Shape(pts.map(([x, , z]) => new THREE.Vector2(x, z)));
    const geo = new THREE.ExtrudeGeometry(forma, { depth: p.y1 - p.y0, bevelEnabled: false });
    geo.rotateX(Math.PI / 2); geo.translate(0, m.chao + p.y1, 0);
    return new THREE.Mesh(geo, mat);
  }
  // diag: a peça é uma caixa local (largura × altura × espessura) em pé na linha a→b, virada para fora do canto
  const { a, b } = p.diag, d = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...d), n = [d[1] / len, -d[0] / len];
  const t = p.z1 - p.z0, c = [(a[0] + b[0]) / 2 + n[0] * t / 2, (a[1] + b[1]) / 2 + n[1] * t / 2];
  const wa = ptM(pos, ...[a[0], 0, a[1]]), wb = ptM(pos, ...[b[0], 0, b[1]]), wc = ptM(pos, c[0], 0, c[1]);
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(p.x1 - p.x0, p.y1 - p.y0, t), mat);
  mesh.position.set(wc[0], m.chao + (p.y0 + p.y1) / 2, wc[2]);
  mesh.rotation.y = -Math.atan2(wb[2] - wa[2], wb[0] - wa[0]);
  return mesh;
}
// vista explodida do módulo (para a Vista 2D / PDF): cada peça se afasta do centro do móvel na direção em que está;
// frentes vão mais para a frente. Desenha numa tela à parte e devolve a imagem (PNG)
let rendExp = null;
function explodida(m) {
  try {
    const { pecas } = M.montar(m, padrao);
    const W = 900, H = 720;
    if (!rendExp) rendExp = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    rendExp.setPixelRatio(1); rendExp.setSize(W, H, false);
    const cena2 = new THREE.Scene(); cena2.background = new THREE.Color(0xffffff);
    cena2.add(new THREE.HemisphereLight(0xffffff, 0xb8ad98, 1.6));
    const luz = new THREE.DirectionalLight(0xffffff, 1.2); luz.position.set(1, 2, 3); cena2.add(luz);
    const c = { x: m.L / 2, y: m.A / 2, z: (m.P || 0) / 2 }, f = 0.55, frente = (m.P || 400) * 0.7;
    const geos = [];
    for (const p of pecas) {
      if (p.cls === 'led') continue;
      // frentes abrem também para os lados (não tapam o que está dentro)
      const dx = ((p.x0 + p.x1) / 2 - c.x) * f * (p.cls === 'porta' ? 2.4 : 1), dy = ((p.y0 + p.y1) / 2 - c.y) * f;
      const dz = ((p.z0 + p.z1) / 2 - c.z) * f + (p.cls === 'porta' || (p.cls === 'gaveta' && /Frente/.test(p.nome)) ? frente : 0);
      const mat = new THREE.MeshStandardMaterial({ color: p.vidro ? CORES.vidro : CORES[p.cls] ?? CORES.caixa, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
        transparent: !!p.vidro, opacity: p.vidro ? 0.4 : 1 });
      for (const b of pedacos(p)) {
        const mesh = caixa3d(b.x0 + dx, b.x1 + dx, b.y0 + dy, b.y1 + dy, b.z0 + dz, b.z1 + dz, mat);
        pintar(mesh, p, b, 1, null);
        const lin = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: 0x6b5d45 }));
        lin.position.copy(mesh.position); cena2.add(mesh, lin); geos.push(mesh.geometry, lin.geometry, mat);
      }
    }
    const caixa = new THREE.Box3().setFromObject(cena2), centro = caixa.getCenter(new THREE.Vector3()), raio = caixa.getBoundingSphere(new THREE.Sphere()).radius;
    const cam = new THREE.PerspectiveCamera(30, W / H, 10, 100000), dir = new THREE.Vector3(0.75, 0.55, 1.25).normalize();
    cam.position.copy(centro).addScaledVector(dir, raio / Math.sin((30 * Math.PI / 180) / 2) * 0.92); cam.lookAt(centro);
    rendExp.render(cena2, cam);
    const url = rendExp.domElement.toDataURL('image/png');
    geos.forEach(g => g.dispose());
    return url;
  } catch { return ''; }
}
// ---------- Pintura das peças: foto da chapa em tamanho real, veio no sentido certo, fita nas bordas fitadas ----------
const LUZ = 1.34, CRU = 0xb08d62, texturas = {};   // borda sem fita: MDF cru
function textura(c) {
  if (!c.foto) return null;
  if (!texturas[c.foto]) {
    const t = new THREE.TextureLoader().load(c.foto, () => { t.pronta = true; if (iniciado) desenhar3d(); });
    t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
    texturas[c.foto] = t;
  }
  return texturas[c.foto].pronta ? texturas[c.foto] : null;
}
function matCor(nome, opac) {
  const c = acharCor(nome), map = c && textura(c);
  // LUZ: a luz da cena escurece; com isso a frente do móvel fica no mesmo tom da foto da marca (medido na tela)
  const cor = new THREE.Color(map ? 0xffffff : c ? c.tom : CORES.caixa); if (c) cor.multiplyScalar(LUZ);
  return new THREE.MeshStandardMaterial({ color: cor, map: map || null, roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
    transparent: opac < 1, opacity: opac, depthWrite: opac === 1 });
}
// onde a peça cai na chapa: cada uma pega um pedaço diferente, sem passar do fim da chapa
const [CH_VEIO, CH_LARG] = M.CHAPA;
function sorteio(t) { let h = 7; for (const x of t) h = (h * 31 + x.charCodeAt(0)) >>> 0; return [(h % 997) / 997, (h % 787) / 787]; }
// pinta uma caixa (peça p, pedaço b). pos = posição do módulo no cômodo (null = sem girar)
function pintar(mesh, p, b, opac, pos) {
  if (!acharCor(p.cor) || p.vidro || p.so3d) return;
  const g = mesh.geometry, ps = g.attributes.position, uv = g.attributes.uv, s = g.parameters;
  const o = pos ? ptM(pos, 0, 0, 0) : [0, 0, 0], ax = pos ? ptM(pos, 1, 0, 0) : [1, 0, 0], az = pos ? ptM(pos, 0, 0, 1) : [0, 0, 1];
  // eixo do mundo → eixo do módulo (e se está ao contrário)
  const dir = (w) => (w === 1 ? ['y', 1] : Math.abs(ax[w] - o[w]) > 0.5 ? ['x', Math.sign(ax[w] - o[w])] : ['z', Math.sign(az[w] - o[w])]);
  const D = [dir(0), dir(1), dir(2)], meia = [s.width / 2, s.height / 2, s.depth / 2];
  const face = M.eixosFace(p), t = ['x', 'y', 'z'].find(k => !face.includes(k)), n = (k) => p[k + '1'] - p[k + '0'];
  const veio = p.veio || (n(face[0]) >= n(face[1]) ? face[0] : face[1]), cruz = face.find(k => k !== veio);
  const [r1, r2] = sorteio(p.chave || p.nome), o1 = r1 * Math.max(0, CH_LARG - n(cruz)), o2 = r2 * Math.max(0, CH_VEIO - n(veio));
  const chapa = matCor(p.cor, opac), fita = matCor(p.fitaCor, opac), cru = matCor('', opac); cru.color.set(CRU);
  const mats = [];
  for (let f = 0; f < 6; f++) {
    const w = f >> 1, [eixo, sg] = D[w], lado = eixo + ((f % 2 === 0 ? 1 : -1) * sg > 0 ? '1' : '0');
    const grande = eixo === t, comFita = !grande && (p.fitas || []).includes(lado) && Math.abs(b[lado] - p[lado]) < 0.1;
    mats.push(grande ? chapa : comFita ? fita : cru);
    const ao = grande ? veio : face.find(k => k !== eixo), atr = grande ? cruz : t;   // na borda o desenho corre no comprimento dela
    for (let v = f * 4; v < f * 4 + 4; v++) {
      const val = {};
      [ps.getX(v), ps.getY(v), ps.getZ(v)].forEach((q, i) => { const [e, sinal] = D[i]; val[e] = b[e + '0'] + meia[i] + q * sinal; });
      uv.setXY(v, (o1 + val[atr] - p[atr + '0']) / CH_LARG, (o2 + val[ao] - p[ao + '0']) / CH_VEIO);
    }
  }
  uv.needsUpdate = true;
  mesh.material = mats;
}
// peça fora do esquadro: porta inclinada (caixa local) ou chapa chanfrada
function pintarTorta(mesh, p, opac) {
  if (!acharCor(p.cor)) return;
  if (p.diag) { pintar(mesh, { ...p, z0: 0, z1: p.esp, x1: p.x1 - p.x0, x0: 0 }, { y0: p.y0, y1: p.y1, x0: 0, x1: p.x1 - p.x0, z0: 0, z1: p.esp }, opac, null); return; }
  const ps = mesh.geometry.attributes.position, uv = mesh.geometry.attributes.uv;
  for (let v = 0; v < ps.count; v++) uv.setXY(v, ps.getZ(v) / CH_LARG, ps.getX(v) / CH_VEIO);
  mesh.material = [matCor(p.cor, opac), matCor(p.fitaCor, opac)];
}
// contorno laranja na peça clicada (aparece por cima de tudo)
function contorno(pos, m, p) {
  if (p.poli || p.diag) return;
  const w = pos.caixa(p), g = new THREE.BoxGeometry(w.x1 - w.x0 + 4, p.y1 - p.y0 + 4, w.z1 - w.z0 + 4);
  const l = new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: 0xe8750a, depthTest: false }));
  g.dispose(); l.renderOrder = 5;
  l.position.set((w.x0 + w.x1) / 2, m.chao + (p.y0 + p.y1) / 2, (w.z0 + w.z1) / 2);
  grupo.add(l);
}
function caixa3d(x0, x1, y0, y1, z0, z1, mat) {
  const sx = Math.max(x1 - x0, 0.1), sy = Math.max(y1 - y0, 0.1), sz = Math.max(z1 - z0, 0.1), geo = new THREE.BoxGeometry(sx, sy, sz);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x0 + sx / 2, y0 + sy / 2, z0 + sz / 2);
  return mesh;
}

// vão em edição (que não seja o módulo todo): ele, o que tem dentro e os vãos de fora (frente inteira) — as frentes
// desses ficam transparentes para ver as prateleiras e o que vai dentro; o clique passa por elas
function vaosAbertos(raiz, id) {
  if (!raiz || !id || raiz.id === id) return null;
  const caminho = [];
  const achar = (v) => { caminho.push(v); if (v.id === id) return true; for (const f of v.filhos || []) if (achar(f)) return true; caminho.pop(); return false; };
  if (!achar(raiz)) return null;
  const set = new Set(caminho.map(v => v.id));
  const desce = (v) => { set.add(v.id); (v.filhos || []).forEach(desce); };
  desce(caminho[caminho.length - 1]);
  return set;
}
function desenhar3d() {
  grupo.children.slice().forEach(o => { grupo.remove(o); if (!o.isSprite) o.geometry?.dispose(); else o.material?.map?.dispose(); [o.material].flat().forEach(x => x?.dispose()); });   // a foto da chapa fica guardada
  const lim = limites();
  const maior = Math.max(lim.x1 - lim.x0, lim.y1);
  tamTexto = Math.min(220, Math.max(40, maior * 0.045));
  const ps = S.posicoes(ambiente, sala);
  ambiente.forEach((m, i) => {
    const pos = ps[i];
    if (desenhavel(m)) {
      const { pecas, regioes, erros } = M.montar(m, padrao);
      const comErro = problemas(m).length > 0;
      const corBorda = comErro ? VERMELHO : i === sel ? AZUL : 0x6b5d45;
      const vista = i === sel ? vaosAbertos(m.vao, selVao) : null;   // frentes do vão em edição ficam transparentes
      for (const p of pecas) {
        if (p.cls === 'porta' && !mostrarPortas) continue;
        const fantasma = vista && p.cls === 'porta' && vista.has(p.vao);
        // raio-x: frentes quase invisíveis e caixa transparente; gavetas continuam sólidas para aparecer por dentro
        const opac = fantasma ? 0.15 : !raioX || p.cls === 'gaveta' ? 1 : p.cls === 'porta' ? 0.12 : 0.3;
        const mat = new THREE.MeshStandardMaterial({ color: CORES[p.cls], roughness: 0.85, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
          transparent: opac < 1, opacity: opac, depthWrite: opac === 1 });
        if (p.cls === 'led') { mat.emissive = new THREE.Color(0xffe680); mat.emissiveIntensity = 0.9; }
        if (p.poli || p.diag) {
          const mesh = malhaTorta(pos, m, p, mat);
          pintarTorta(mesh, p, opac);
          mesh.userData = { mod: i, vao: p.vao, fantasma, peca: p.chave };
          const linhas = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: corBorda }));
          linhas.position.copy(mesh.position); linhas.rotation.copy(mesh.rotation);
          grupo.add(mesh, linhas);
          continue;
        }
        // vidro: transparente; a porta de perfil ganha a moldura de alumínio em volta
        let partes = pedacos(p);
        if (p.vidro) {
          mat.color.set(CORES.vidro); mat.transparent = true; mat.opacity = Math.min(opac, 0.35); mat.depthWrite = false; mat.roughness = 0.1;
          if (p.vidro === 'perfil') {
            const f = M.PERFIL_LARG, mold = new THREE.MeshStandardMaterial({ color: CORES.metal, roughness: 0.4, transparent: opac < 1, opacity: opac });
            for (const b of pedacos({ ...p, vazado: { x0: p.x0 + f, x1: p.x1 - f, y0: p.y0 + f, y1: p.y1 - f } })) {
              const w = pos.caixa(b), mesh = caixa3d(w.x0, w.x1, m.chao + b.y0, m.chao + b.y1, w.z0, w.z1, mold);
              mesh.userData = { mod: i, vao: p.vao, fantasma }; grupo.add(mesh);
            }
            partes = [{ ...p, x0: p.x0 + f, x1: p.x1 - f, y0: p.y0 + f, y1: p.y1 - f }];
          }
        }
        for (const b of partes) {
          const w = pos.caixa(b);
          const mesh = caixa3d(w.x0, w.x1, m.chao + b.y0, m.chao + b.y1, w.z0, w.z1, mat);
          pintar(mesh, p, b, opac, pos);
          mesh.userData = { mod: i, vao: p.vao, fantasma, peca: p.chave };
          const linhas = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry), new THREE.LineBasicMaterial({ color: corBorda }));
          linhas.position.copy(mesh.position);
          grupo.add(mesh, linhas);
        }
      }
      if (i === sel && selPeca) for (const p of pecas) if (p.chave === selPeca) contorno(pos, m, p);
      // áreas dos vãos finais: invisíveis, só para dar para clicar num vão vazio
      for (const r of regioes) {
        if (!r.folha) continue;
        const w = pos.caixa(r);
        const alvo = caixa3d(w.x0, w.x1, m.chao + r.y0, m.chao + r.y1, w.z0, w.z1, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
        alvo.userData = { mod: i, vao: r.id };
        grupo.add(alvo);
      }
      // vãos com problema: caixa vermelha transparente + aviso em cima do módulo
      for (const id of erros) for (const r of regioes.filter(g => g.id === id)) realcar(pos, m, r, VERMELHO, 0.22);
      if (comErro) {
        const sp = rotulo('⚠ ver aviso', '#d1242f');
        sp.position.set(...ptM(pos, m.L / 2, m.chao + m.A + (mostrarMedidas ? 200 : 80), m.P));
        sp.userData = { aviso: i };
        grupo.add(sp);
      }
      // vão selecionado: caixa azul transparente
      if (i === sel && selVao !== m.vao.id && !erros.includes(selVao)) for (const r of regioes.filter(g => g.id === selVao)) realcar(pos, m, r, AZUL, 0.16);
      if (mostrarInternas) internas(pos, m, regioes);
      if (mostrarMedidas) medidasPecas(pos, m, pecas);
    }
  });
  if (mostrarMedidas) cotas(ps);
  // cômodo: o chão é ele (W × D) e as 4 paredes ficam por fora; a parede entre a câmera e o cômodo some (loop)
  const s = salaAgora(), H = s.H > 0 ? s.H : 2700, E = 100;
  const chao = caixa3d(-E, s.W + E, -20, 0, -E, s.D + E, new THREE.MeshStandardMaterial({ color: 0xe4ded3 }));
  grupo.add(chao);
  const matP = new THREE.MeshStandardMaterial({ color: 0xf2eee6, roughness: 0.95 });
  const parede = (lado, x0, x1, z0, z1) => {
    const pm = caixa3d(x0, x1, 0, H, z0, z1, matP); pm.userData.parede = lado; grupo.add(pm);
    const l = new THREE.LineSegments(new THREE.EdgesGeometry(pm.geometry), new THREE.LineBasicMaterial({ color: 0xc9c0ae }));
    l.position.copy(pm.position); l.userData.parede = lado; grupo.add(l);
  };
  parede('fundo', -E, s.W + E, -E, 0); parede('F', -E, s.W + E, s.D, s.D + E);
  parede('E', -E, 0, 0, s.D); parede('D', s.W, s.W + E, 0, s.D);
  paredesVisiveis();
}

// a parede que está entre a câmera e o cômodo não aparece (dá para ver dentro de qualquer lado)
function paredesVisiveis() {
  if (!camera || !grupo) return;
  const s = salaAgora(), c = camera.position;
  const fora = { fundo: c.z < 0, F: c.z > s.D, E: c.x < 0, D: c.x > s.W };
  for (const o of grupo.children) if (o.userData.parede) o.visible = !fora[o.userData.parede];
}

// ponto do módulo (x, y, z dentro dele) no mundo
function ptM(pos, x, y, z) { const w = pos.caixa({ x0: x, x1: x, z0: z, z1: z }); return [w.x0, y, w.z0]; }
// direção "ao longo da largura" e "para a frente" do módulo no mundo (para os tracinhos das cotas)
const deFrente = (pos) => pos.parede === 'fundo' || pos.parede === 'F';
const eixoL = (pos, n) => (deFrente(pos) ? [n, 0, 0] : [0, 0, n]);
// caixa que cabe tudo (módulos e sala), no mundo
function limites() {
  // com módulos: a caixa deles (com folga); sem módulos: o cômodo
  const s = salaAgora(), ps = S.posicoes(ambiente, sala);
  if (!ambiente.length) return { x0: 0, x1: s.W, y0: 0, y1: 800, z0: 0, z1: s.D };
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: 800, z0: Infinity, z1: -Infinity };
  ambiente.forEach((m, i) => S.volumes(m).forEach(v => {
    const w = ps[i].caixa(v);
    b.x0 = Math.min(b.x0, w.x0); b.x1 = Math.max(b.x1, w.x1); b.z0 = Math.min(b.z0, w.z0); b.z1 = Math.max(b.z1, w.z1);
    b.y0 = Math.min(b.y0, m.chao || 0); b.y1 = Math.max(b.y1, (m.chao || 0) + v.y1);
  }));
  return b;
}

// peça com recortes (cantos tirados em y × z): fatia na altura e tira da profundidade o que o recorte ocupa
function pedacos(p) {
  if (p.vazado) {
    // furo no meio da chapa (recorte da cuba no tampo, recorte da hidráulica no fundo): 4 pedaços em volta
    const v = p.vazado, a = 'y0' in v ? ['y0', 'y1'] : ['z0', 'z1'];
    return [{ ...p, x1: v.x0 }, { ...p, x0: v.x1 }, { ...p, x0: v.x0, x1: v.x1, [a[1]]: v[a[0]] }, { ...p, x0: v.x0, x1: v.x1, [a[0]]: v[a[1]] }]
      .filter(b => b.x1 - b.x0 > 0.1 && b[a[1]] - b[a[0]] > 0.1).map(b => ({ ...b, vazado: null }));
  }
  if (!p.recortes?.length) return [p];
  const ys = [...new Set([p.y0, p.y1, ...p.recortes.flatMap(c => [c.y0, c.y1])])].filter(y => y >= p.y0 && y <= p.y1).sort((a, b) => a - b);
  const out = [];
  for (let k = 0; k < ys.length - 1; k++) {
    const y0 = ys[k], y1 = ys[k + 1], ym = (y0 + y1) / 2;
    let z0 = p.z0, z1 = p.z1;
    for (const c of p.recortes) if (ym > c.y0 && ym < c.y1) { if (c.z1 >= z1 - 0.01) z1 = Math.min(z1, c.z0); else if (c.z0 <= z0 + 0.01) z0 = Math.max(z0, c.z1); }
    if (z1 > z0) out.push({ ...p, y0, y1, z0, z1 });
  }
  return out;
}

function realcar(pos, m, r, cor, opac) {
  const w = pos.caixa({ x0: r.x0 + 2, x1: r.x1 - 2, z0: r.z0 + 2, z1: r.z1 + (mostrarPortas ? m.esp + 4 : 2) });
  const realce = caixa3d(w.x0, w.x1, m.chao + r.y0 + 2, m.chao + r.y1 - 2, w.z0, w.z1,
    new THREE.MeshBasicMaterial({ color: cor, transparent: true, opacity: opac, depthWrite: false }));
  const borda = new THREE.LineSegments(new THREE.EdgesGeometry(realce.geometry), new THREE.LineBasicMaterial({ color: cor }));
  borda.position.copy(realce.position);
  grupo.add(realce, borda);
}

// medidas internas: largura e altura livres de cada vão final (e o espaço entre as prateleiras soltas)
const COR_INT = '#9a3412';
function internas(pos, m, regioes) {
  const t = tamTexto;
  tamTexto = Math.max(30, t * 0.7);
  for (const r of regioes) {
    if (!r.folha) continue;
    const z = r.z1 + 2, w = r.x1 - r.x0, h = r.y1 - r.y0;
    const y = m.chao + r.y0 + Math.min(h * 0.25, 120);
    cota(ptM(pos, r.x0, y, z), ptM(pos, r.x1, y, z), [0, 15, 0], COR_INT);
    const xv = r.x0 + Math.min(w * 0.25, 120);
    for (const [a, b] of r.alturas) cota(ptM(pos, xv, m.chao + a, z), ptM(pos, xv, m.chao + b, z), eixoL(pos, 15), COR_INT);
  }
  tamTexto = t;
}

// ---------- Medidas (cotas) no 3D ----------
let tamTexto = 64;
const COR_FRENTE = '#7a4a12', COR_ROD = '#1f6b3b';
function rotulo(texto, cor = '#1f3b5c') {
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d'), fs = 44, fonte = `600 ${fs}px system-ui, sans-serif`;
  ctx.font = fonte;
  cv.width = Math.ceil(ctx.measureText(texto).width) + 24; cv.height = fs + 18;
  ctx.font = fonte; ctx.fillStyle = 'rgba(255,255,255,.92)'; ctx.fillRect(0, 0, cv.width, cv.height);
  ctx.fillStyle = cor; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(texto, cv.width / 2, cv.height / 2 + 2);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.set(tamTexto * cv.width / cv.height, tamTexto, 1); sp.renderOrder = 11;
  return sp;
}
function cota(a, b, t, cor = '#1f3b5c') {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), T = new THREE.Vector3(...t);
  const pts = [A, B, A.clone().add(T), A.clone().sub(T), B.clone().add(T), B.clone().sub(T)];
  const linha = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: cor, depthTest: false }));
  linha.renderOrder = 10;
  const sp = rotulo(mm(A.distanceTo(B)), cor);
  sp.position.copy(A).add(B).multiplyScalar(0.5);
  grupo.add(linha, sp);
}
// altura do rodapé (na esquerda do móvel) e largura × altura de cada frente (no meio dela)
function medidasPecas(pos, m, pecas) {
  const t = tamTexto;
  tamTexto = Math.max(26, t * 0.62);
  const rod = pecas.find(p => p.nome === 'Rodapé · frente');
  if (rod) {
    const x = Math.min(70, m.L / 4), z = m.forma ? 30 : m.P + 30;
    cota(ptM(pos, x, m.chao + rod.y0, z), ptM(pos, x, m.chao + rod.y1, z), eixoL(pos, 20), COR_ROD);
  }
  if (mostrarPortas) for (const f of M.frentesDe(m, pecas)) {
    const sp = rotulo(`${mm(f.larg)} × ${mm(f.alt)}`, COR_FRENTE);
    // cabe dentro da frente e fica fora do meio, onde passa a cota da altura total
    const k = Math.min(1, f.larg * 0.62 / sp.scale.x, f.alt * 0.7 / sp.scale.y);
    sp.scale.set(sp.scale.x * k, sp.scale.y * k, 1);
    const reta = !f.lado && !f.p.diag, x = reta ? f.p.x0 + f.larg * 0.38 : f.x, y = f.alt > 400 ? f.p.y0 + f.alt * 0.74 : f.y;
    sp.position.set(...ptM(pos, x, m.chao + y, f.z));
    grupo.add(sp);
  }
  tamTexto = t;
}
function cotas(ps) {
  let topo = 0, x0 = Infinity, x1 = -Infinity;
  ambiente.forEach((m, i) => {
    if (!desenhavel(m)) return;
    const pos = ps[i], z = fundura(m) + m.esp + 30, yT = m.chao + m.A;
    topo = Math.max(topo, yT);
    if (pos.parede === 'fundo') { x0 = Math.min(x0, pos.o); x1 = Math.max(x1, pos.o + m.L); }
    cota(ptM(pos, 0, yT + 90, z), ptM(pos, m.L, yT + 90, z), [0, 25, 0]);
    const xa = m.L - Math.min(70, m.L / 4);
    cota(ptM(pos, xa, m.chao, z), ptM(pos, xa, m.chao + m.A, z), eixoL(pos, 25));
    if (m.chao > 0) cota(ptM(pos, xa, 0, z), ptM(pos, xa, m.chao, z), eixoL(pos, 25));
    cota(ptM(pos, xa, yT + 30, 0), ptM(pos, xa, yT + 30, fundura(m)), eixoL(pos, 25));
    if (m.forma === 'L') { const xl = m.ladoL === 'E' ? m.P : m.L - m.P; cota(ptM(pos, xl, yT + 30, 0), ptM(pos, xl, yT + 30, m.P), eixoL(pos, 25)); }
  });
  if (ambiente.filter((m, i) => ps[i].parede === 'fundo').length > 1 && x1 > x0) cota([x0, topo + 260, 30], [x1, topo + 260, 30], [0, 25, 0]);
}

const fundura = S.fundura;
function enquadrar() {
  const b = limites(), larg = b.x1 - b.x0, alt = b.y1 - b.y0, prof = b.z1 - b.z0;
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2, cz = (b.z0 + b.z1) / 2;
  controles.target.set(cx, cy, cz);
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), th = tv * camera.aspect;
  const dist = Math.max(larg / 2 / th, alt / 2 / tv, 1200) * 1.25 + prof / 2;
  camera.position.set(cx + dist * 0.3, cy + dist * 0.25, cz + dist);
  controles.update();
}

// ---------- Tela: campos ----------
const sel_ = (attr, nome, valores, atual) => `<select ${attr}="${nome}">${Object.entries(valores).map(([v, t]) =>
  `<option value="${v}" ${String(atual) === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
const inp = (attr, nome, v, ph = '') => `<input ${attr}="${nome}" inputmode="decimal" value="${v ?? ''}" placeholder="${ph}">`;
const txt = (attr, nome, v, ph = '') => `<input ${attr}="${nome}" list="ambCores" value="${String(v ?? '').replace(/"/g, '&quot;')}" placeholder="${ph}">`;
const FITAS = { 0.45: '0,45 mm', 1: '1 mm', 2: '2 mm' };
const campo = (rot, html) => `<div class="campo"><label>${rot}</label>${html}</div>`;
// campo de medida com desenho do que o número mede
const campoD = (rot, html, chave = html.match(/data-\w+="(?:o_)?(\w+)"/)?.[1]) => DESENHOS['med:' + chave]
  ? `<div class="campo com-img"><label>${rot}</label><div class="amb-med">${DESENHOS['med:' + chave]}${html}</div></div>` : campo(rot, html);
// escolha com desenho: um cartão por opção (o select fica escondido e recebe o valor, então os eventos são os mesmos)
// chave = nome do desenho em desenhos.js; padraoV = valor que o "Padrão" representa (para desenhar a opção "Padrão")
// escolha do módulo que pode seguir o padrão da fábrica: cada opção aparece uma vez; a do padrão leva a etiqueta
// "padrão" e escolher ela volta a seguir o padrão (não grava nada no módulo)
const escolha = (rot, k, over, pv, nomes = M.NOMES_PADRAO[k], attr = `data-campo="o_${k}"`) => {
  over = over ? String(over) : ''; pv = String(pv);
  const atual = over || pv;
  return `<div class="campo largo"><label>${rot}</label><div class="amb-cards">
    <select hidden ${attr}><option value=""></option>${Object.keys(nomes).map(v => `<option value="${v}"${over === v ? ' selected' : ''}></option>`).join('')}</select>
    ${Object.entries(nomes).map(([v, t]) => `<button type="button" data-pick="${v === pv ? '' : v}" class="${atual === v ? 'ativo' : ''}" title="${t}">
      ${v === pv ? '<em class="amb-pad">padrão</em>' : ''}${DESENHOS[`${k}:${v}`] || ''}<span>${t}</span></button>`).join('')}</div></div>`;
};
// puxador em duas escolhas, como na Marcenaria Diferente: POSIÇÃO (sem, em pé, em cima, embaixo, passante) e MODELO.
// e = valores em vigor; f(rótulo, campo, opções) = escolha com desenho; n(rótulo, campo) = medida (null = sem medidas)
function camposPux(e, f, n, tipo = '') {
  const pos = e.puxBorda, N = M.NOMES_PADRAO;
  // travessa (L na caixa), gaveta e basculante não levam puxador em pé; gaveta não é passante
  const fora = [...(e.abertura === 'travessa' || tipo === 'gavetas' || tipo === 'basculante' ? ['lado'] : []), ...(tipo === 'gavetas' ? ['passCima', 'passBaixo'] : [])];
  const posicoes = Object.fromEntries(Object.entries(N.puxBorda).filter(([k]) => !fora.includes(k)));
  let h = f('Posição do puxador', 'puxBorda', posicoes);
  if (pos === 'sem') return h + f('Sem puxador', 'toque', N.toque);
  if (pos === 'passCima' || pos === 'passBaixo') return h + (n ? n('Passante: passa da caixa', 'passante') : '');
  h += f('Modelo do puxador', 'abertura', N.abertura);
  if (e.abertura === 'puxador') h += f('Puxador avulso', 'puxUn', N.puxUn) + (e.puxUn === 'alca' ? f('Alça: distância entre os furos', 'puxFuro', N.puxFuro) : '');
  if (e.abertura === 'travessa' && n) h += n('Travessa: vão da mão', 'travVao') + n('Travessa: recuo do espelho', 'travFundo');
  return h;
}
const cartoes = (rot, attr, nome, valores, atual, chave = nome, padraoV) => `<div class="campo largo"><label>${rot}</label>
  <div class="amb-cards">${sel_(attr, nome, valores, atual).replace('<select', '<select hidden')}
  ${Object.entries(valores).map(([v, t]) => `<button type="button" data-pick="${v}" class="${String(atual) === v ? 'ativo' : ''}" title="${t}">
    ${DESENHOS[`${chave}:${v || padraoV}`] || ''}<span>${t}</span></button>`).join('')}</div></div>`;
const espOpc = () => Object.fromEntries(espLista.map(n => [String(n), `${mm(n)} mm`]));

// ---------- Padrão da fábrica ----------
function desenharPadrao() {
  const q = { ...M.PADRAO, ...padrao };
  const espF = Object.fromEntries([6, ...espLista].filter((v, i, a) => a.indexOf(v) === i).map(n => [String(n), `${mm(n)} mm`]));
  const P = 'data-pcampo';
  $('ambPadrao').innerHTML = `
    <p class="dica" style="margin-top:0">Vale para todos os módulos. Cada módulo pode trocar o que quiser no próprio módulo.</p>
    <p class="amb-sec">Caixa</p>
    <div class="amb-campos">
      ${cartoes('Laterais', P, 'lateral', M.NOMES_PADRAO.lateral, q.lateral)}
      ${cartoes('Base', P, 'base', M.NOMES_PADRAO.base, q.base)}
      ${cartoes('Posição do tampo', P, 'topo', M.NOMES_PADRAO.topo, q.topo)}
      ${campoD('Largura das travessas do tampo', inp(P, 'travessa', q.travessa))}
      <p class="dica largo" style="grid-column:1/-1;margin:0">Mínimo ${M.TRAV_MIN} mm; máximo: metade da profundidade do móvel − 50 mm (cada módulo ajusta ao próprio limite).</p>
    </div>
    <p class="amb-sec">Fundo do móvel</p>
    <div class="amb-campos">
      ${cartoes('Fundo', P, 'fundo', M.NOMES_PADRAO.fundo, q.fundo)}
      ${campoD('Espessura do fundo', sel_(P, 'espFundo', espF, q.espFundo))}
      ${q.fundo === 'encaixado' ? campoD('Rasgo: da borda de trás', inp(P, 'fundoDist', q.fundoDist)) : ''}
      ${q.fundo === 'encaixado' || q.fundo === 'rebaixo' ? campoD(q.fundo === 'rebaixo' ? 'Largura do rebaixo' : 'Profundidade do rasgo', inp(P, 'fundoProf', q.fundoProf))
        + campoD('Folga do fundo (por lado)', inp(P, 'folgaFundo', q.folgaFundo)) : ''}
    </div>
    <p class="amb-sec">Travessas de reforço (atrás do fundo)</p>
    <div class="amb-campos">
      ${cartoes('Travessas', P, 'reguas', M.NOMES_PADRAO.reguas, q.reguas)}
      ${q.reguas !== 'sem' ? campoD('Largura da travessa de reforço', inp(P, 'reguaAlt', q.reguaAlt)) : ''}
      ${['cima', 'baixo', 'paralelas'].includes(q.reguas) && q.fundo === 'sobreposto' ? cartoes('Fundo pregado com divisória', P, 'reguaDiv', M.NOMES_PADRAO.reguaDiv, q.reguaDiv) : ''}
    </div>
    <p class="amb-sec">Divisões e prateleiras</p>
    <div class="amb-campos">
      ${campoD('Recuo da divisória', inp(P, 'recuoDiv', q.recuoDiv))}
      ${campoD('Recuo da prateleira fixa', inp(P, 'recuoPratFixa', q.recuoPratFixa))}
      ${campoD('Recuo da prateleira solta', inp(P, 'recuoPrat', q.recuoPrat))}
      ${cartoes('Suporte da prateleira solta', P, 'fixPrat', M.NOMES_PADRAO.fixPrat, q.fixPrat)}
    </div>
    <p class="amb-sec">Rodapé (quadro por dentro das laterais)</p>
    <div class="amb-campos">
      ${campoD('Recuo da frente', inp(P, 'recuoRodape', q.recuoRodape))}
      ${campoD('Um reforço a cada (mm)', inp(P, 'vaoReforco', q.vaoReforco))}
    </div>
    <p class="amb-sec">Frentes</p>
    <div class="amb-campos">
      ${cartoes('Frentes', P, 'frentes', M.NOMES_PADRAO.frentes, q.frentes)}
      ${campoD('Folga entre frentes', inp(P, 'folgaPorta', q.folgaPorta))}
      ${q.frentes === 'embutida' ? campoD('Folga da caixa (embutida)', inp(P, 'folgaEmb', q.folgaEmb))
        : campoD('Abaixo do topo', inp(P, 'folgaTopo', q.folgaTopo)) + campoD('Acima da base', inp(P, 'folgaBase', q.folgaBase)) + campoD('Lado esquerdo', inp(P, 'folgaLatE', q.folgaLatE)) + campoD('Lado direito', inp(P, 'folgaLatD', q.folgaLatD))}
    </div>
    <p class="amb-sec">Puxadores</p>
    <div class="amb-campos">
      ${camposPux(q, (rot, k, nomes) => cartoes(rot, P, k, nomes, q[k]), (rot, k) => campoD(rot, inp(P, k, q[k])))}
    </div>
    <p class="amb-sec">Dobradiças</p>
    <p class="dica" style="margin-top:-4px">A usinagem fura só para calço único: 2 furos em linha na lateral.</p>
    <div class="amb-campos">
      ${cartoes('Amortecedor', P, 'dobAmort', M.NOMES_PADRAO.dobAmort, q.dobAmort)}
      ${campoD('Caneco: da borda da porta', inp(P, 'dobBorda', q.dobBorda))}
      ${campoD('Centro: das pontas da porta', inp(P, 'dobPonta', q.dobPonta))}
      ${campoD('Calço: furos da frente', inp(P, 'calcoFrente', q.calcoFrente))}
      ${campoD('Calço: entre os 2 furos', inp(P, 'calcoPasso', q.calcoPasso))}
    </div>
    <p class="amb-sec">Porta de correr</p>
    <div class="amb-campos">
      ${campoD('Transpasse entre folhas', inp(P, 'transpasse', q.transpasse))}
      ${campoD('Espaço entre os trilhos', inp(P, 'correrGap', q.correrGap))}
      ${campoD('Móvel de correr: profundidade do sistema', inp(P, 'correrProf', q.correrProf))}
    </div>
    <p class="amb-sec">Basculante: pistão a gás</p>
    <p class="dica" style="margin-top:-4px">Pistão de 270 mm (guia Renna). O ajuste é o ângulo de abertura: junto com a dobradiça
      (reta = calço 0, curva = calço 9, super curva = calço 15) ele define onde furar a lateral e a porta.
      Vai sempre o menor número de pistões (1 quando um basta) e a menor força que segura.</p>
    <div class="amb-campos">
      ${cartoes('Ângulo de abertura (padrão)', P, 'pistaoAng', { 75: '75°', 90: '90°', 110: '110°' }, q.pistaoAng)}
    </div>
    ${tabelaPistao()}
    <div class="amb-campos">
      ${campoD('Forças disponíveis (N)', `<input data-pcampo="pistoes" value="${q.pistoes}">`)}
      ${campoD('Margem (%)', inp(P, 'pistaoMargem', q.pistaoMargem))}
      ${campoD('2 pistões acima de (largura, 0 = nunca)', inp(P, 'pistaoLarg2', q.pistaoLarg2))}
      ${campoD('MDF: kg por m² por mm', inp(P, 'densidade', q.densidade))}
      ${campoD('Peso do puxador (kg)', inp(P, 'pesoPux', q.pesoPux))}
    </div>
    <p class="amb-sec">Gaveta</p>
    <div class="amb-campos">
      ${cartoes('Corrediça', P, 'gCorr', { telescopica: 'Telescópica', oculta: 'Oculta' }, q.gCorr)}
      ${cartoes('Abertura', P, 'gAbertura', { total: 'Total', parcial: 'Parcial' }, q.gAbertura)}
      ${q.gCorr === 'oculta' ? campoD('Folga por lado', `<input value="${mm(M.folgaLado(q))} mm" disabled>`, 'gFolga') : campoD('Folga por lado', inp(P, 'gFolga', q.gFolga))}
      ${campoD('Espessura da caixa', sel_(P, 'gEsp', espOpc(), q.gEsp))}
      ${cartoes('Contra fundo', P, 'gTraseira', { inteira: 'Altura toda', sobre: 'Apoiado no fundo' }, q.gTraseira)}
      ${cartoes('Fundo da gaveta', P, 'gFundo', { rasgo: 'Em rasgo', rebaixo: 'Em rebaixo', pregado: 'Pregado embaixo' }, q.gFundo)}
      ${campoD('Espessura do fundo', sel_(P, 'gFundoEsp', espF, q.gFundoEsp))}
      ${q.gFundo === 'rasgo' ? campoD('Rasgo: da borda de baixo', sel_(P, 'gFundoDist', q.gCorr === 'oculta' ? { 13: '13 mm (Blum)', 15: '15 mm' } : { 10: '10 mm', 13: '13 mm', 15: '15 mm' }, q.gFundoDist)) : ''}
      ${campoD('Caixa mais baixa que a frente', inp(P, 'gFolgaAlt', q.gFolgaAlt))}
      ${campoD('Gaveta interna: altura', inp(P, 'gIntAlt', q.gIntAlt))}
      ${campoD('Afastador: espessura (0 = sem)', inp(P, 'afastEsp', q.afastEsp))}
      ${campoD('Afastador: largura', inp(P, 'afastAlt', q.afastAlt))}
      ${q.gCorr === 'oculta' ? campoD('Altura mínima da caixa', inp(P, 'gMinCaixaOc', q.gMinCaixaOc)) : campoD('Altura mínima da caixa', inp(P, 'gMinCaixa', q.gMinCaixa))}
    </div>
    ${q.gCorr === 'oculta' ? `<p class="dica" style="margin-top:-6px">Oculta (manual Blum TANDEM): largura interna = vão − ${q.gEsp <= 16 ? M.OCULTA.menos16 : M.OCULTA.menos19}; caixa ${M.OCULTA.encurta} mm mais curta que a corrediça; fundo a ${M.OCULTA.fundoMin} da borda de baixo; caixa ${M.OCULTA.folgaBaixo} acima do apoio e ${M.OCULTA.folgaCima} livres em cima; contra fundo apoiado no fundo (se for altura toda: rasgo 35 × 13 nos cantos de trás).</p>` : ''}
    <p class="amb-sec">Internos</p>
    <div class="amb-campos">
      ${campoD('Cabideiro: abaixo do topo', inp(P, 'cabDist', q.cabDist))}
      ${campoD('Sapateira: uma a cada', inp(P, 'sapPasso', q.sapPasso))}
      ${campoD('Cesto aramado: altura', inp(P, 'aramAlt', q.aramAlt))}
    </div>
    <p class="amb-sec">Fita e fixação</p>
    <div class="amb-campos">
      ${campo('Fita da caixa (espessura)', sel_(P, 'fitaCaixa', FITAS, q.fitaCaixa))}
      ${campo('Fita das frentes (espessura)', sel_(P, 'fitaFrente', FITAS, q.fitaFrente))}
      ${cartoes('Fita de borda', P, 'fita', M.NOMES_PADRAO.fita, q.fita)}
      ${cartoes('Fixação da caixa', P, 'fixCaixa', M.NOMES_PADRAO.fixCaixa, q.fixCaixa)}
    </div>
    <button id="ambPadraoReset" class="pequeno">Voltar ao padrão original</button>`;
  const textos = ['puxBorda', 'toque', 'puxUn', 'pistoes', 'lateral', 'abertura', 'dobAmort', 'base', 'topo', 'frentes', 'fundo', 'reguas', 'reguaDiv', 'fita', 'fixCaixa', 'fixPrat', 'gCorr', 'gAbertura', 'gTraseira', 'gFundo', 'veioFrente'];
  $('ambPadrao').querySelectorAll('[data-pcampo]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const k = el.dataset.pcampo, v = textos.includes(k) ? el.value : num(el.value);
    if (!textos.includes(k) && !(v >= 0)) return;
    padrao[k] = v;
    // oculta: já deixa o recomendado pela Blum (fundo em rasgo a 13, contra fundo apoiado no fundo)
    if (k === 'gCorr' && v === 'oculta') Object.assign(padrao, { gFundo: 'rasgo', gFundoDist: M.OCULTA.fundoMin, gTraseira: 'sobre' });
    if (el.tagName === 'SELECT') desenharPadrao();
    tudo();
  }));
  const pt = $('ambPadrao').querySelector('[data-pcampo="travessa"]');
  pt.addEventListener('change', () => { if (!(padrao.travessa >= M.TRAV_MIN)) { padrao.travessa = M.TRAV_MIN; pt.value = M.TRAV_MIN; tudo(); } });
  $('ambPadraoReset').onclick = async () => { if (await confirmar('Todas as medidas e opções do padrão da fábrica voltam para as originais. Os módulos que trocaram algo por conta própria continuam como estão.', { titulo: 'Voltar ao padrão original?', ok: 'Voltar ao original', perigo: true })) { padrao = {}; desenharPadrao(); tudo(); } };
}

// tabelas do pistão (furação por dobradiça e ângulo; força por altura × peso)
function tabelaPistao() {
  const T = M.PISTAO, nomeC = { 0: 'Reta (calço 0)', 9: 'Curva (calço 9)', 15: 'Super curva (calço 15)' };
  return `<details class="amb-mais"><summary>Ver as tabelas do pistão</summary>
    <table class="tabela-mini"><tr><th>Dobradiça</th><th>Ângulo</th><th>H</th><th>L</th><th>A</th></tr>
    ${Object.entries(T.pos).map(([c, angs]) => Object.entries(angs).map(([a, [H, L, A]], i) => `<tr><td>${i ? '' : nomeC[c]}</td><td>${a}°</td><td>${H}</td><td>${L}</td><td>${A}</td></tr>`).join('')).join('')}
    </table>
    <p class="dica">H: do topo da porta fechada até o furo na lateral. A: da frente da lateral até o furo. L: da borda de cima da porta até o suporte nela. O pistão fica a ${T.lado} da face da lateral.</p>
    <table class="tabela-mini"><tr><th>Altura \ kg</th>${T.pesos.map(p => `<th>${p}</th>`).join('')}</tr>
    ${T.alturas.map((a, i) => `<tr><th>${a}</th>${T.forca[i].map(f => `<td>${f} N</td>`).join('')}</tr>`).join('')}</table>
    <p class="dica">Entre as linhas a força é interpolada. Porta acima de 600 de altura ou 6 kg dá erro: escolha "Sem pistão" no vão e resolva por fora.</p></details>`;
}

// ---------- Opções do padrão da fábrica trocadas só neste móvel (m.over) ----------
// vazio / "(padrão)" = segue a fábrica; o que for trocado aqui não mexe no padrão nem nos outros móveis
const espFina = () => Object.fromEntries([6, ...espLista].filter((v, i, a) => a.indexOf(v) === i).map(n => [String(n), `${mm(n)} mm`]));
function camposDoMovel(m, q, pq) {
  const D = 'data-campo', ov = (k) => m.over?.[k];
  const n = (k, rot) => campoD(rot, inp(D, 'o_' + k, ov(k) ?? '', `${mm(pq[k])} (padrão)`));
  // lista: a do padrão vem primeiro e uma vez só
  const l = (k, rot, ops) => campoD(rot, `<select ${D}="o_${k}"><option value="">${ops[pq[k]] || mm(pq[k])} (padrão)</option>${Object.entries(ops).filter(([v]) => v !== String(pq[k]))
    .map(([v, t]) => `<option value="${v}"${String(ov(k)) === v ? ' selected' : ''}>${t}</option>`).join('')}</select>`);
  const c = (k, rot, nomes) => escolha(rot, k, ov(k), pq[k], nomes);
  const txtV = JSON.stringify(m.vao || {}), eL = m.forma === 'L', emb = q.frentes === 'embutida' && !eL && m.forma !== 'diagonal';
  const temGav = (m.gaveteiro && m.gaveteiro !== 'nao') || /"frente":"gavetas"|"gInt":[1-9]/.test(txtV), temInt = /"gInt":[1-9]|"gEmb":"sim"/.test(txtV);
  const temPorta = /"(frente|inteira)":"(porta|2portas|basculante)"/.test(txtV), temFixa = /"div":"h"/.test(txtV), temDiv = /"div":"v"/.test(txtV), temPrat = /"prat":[1-9]/.test(txtV);
  const sec = (nome, html) => html ? `<p class="amb-sec">${nome}</p><div class="amb-campos">${html}</div>` : '';
  return {
    espessuras: (q.fundo !== 'sem' && m.pia !== 'sem' ? l('espFundo', 'Fundo do móvel', espFina()) : '') + (temGav ? l('gEsp', 'Caixa da gaveta', espOpc()) + l('gFundoEsp', 'Fundo da gaveta', espFina()) : ''),
    fundo: q.fundo === 'encaixado' || q.fundo === 'rebaixo' ? (q.fundo === 'encaixado' ? n('fundoDist', 'Rasgo: da borda de trás') : '')
      + n('fundoProf', q.fundo === 'rebaixo' ? 'Largura do rebaixo' : 'Profundidade do rasgo') + n('folgaFundo', 'Folga do fundo (por lado)') : '',
    folgas: (m.forma === 'diagonal' ? '' : n('folgaPorta', 'Folga entre frentes'))
      + (emb ? n('folgaEmb', 'Folga da caixa (embutida)') : n('folgaTopo', 'Abaixo do topo') + n('folgaBase', 'Acima da base') + n('folgaLatE', 'Lado esquerdo') + n('folgaLatD', 'Lado direito')),
    correr: n('folgaPorta', 'Folga das folhas') + n('transpasse', 'Transpasse entre folhas') + n('correrGap', 'Espaço entre os trilhos'),
    rodape: m.rodape > 0 ? n('recuoRodape', 'Rodapé: recuo da frente') + (eL ? '' : n('vaoReforco', 'Rodapé: um reforço a cada')) : '',
    reforco: !eL && q.reguas !== 'sem' ? n('reguaAlt', 'Largura da travessa de reforço') : '',
    fita: l('fitaCaixa', 'Fita da caixa (espessura)', FITAS) + l('fitaFrente', 'Fita das frentes (espessura)', FITAS),
    divisoes: sec('Divisões e prateleiras', (temDiv ? n('recuoDiv', 'Recuo da divisória') : '') + (temFixa ? n('recuoPratFixa', 'Recuo da prateleira fixa') : '')
      + (temPrat ? n('recuoPrat', 'Recuo da prateleira solta') + c('fixPrat', 'Suporte da prateleira solta') : '')),
    dobradicas: sec('Dobradiças', temPorta && !m.correr ? c('dobAmort', 'Amortecedor') + n('dobBorda', 'Caneco: da borda da porta') + n('dobPonta', 'Centro: das bordas de cima e de baixo')
      + n('calcoFrente', 'Calço: furos da frente') + n('calcoPasso', 'Calço: entre os 2 furos') : ''),
    gaveta: sec('Gavetas', temGav ? c('gCorr', 'Corrediça', { telescopica: 'Telescópica', oculta: 'Oculta' }) + c('gAbertura', 'Abertura', { total: 'Total', parcial: 'Parcial' })
      + (q.gCorr === 'oculta' ? campoD('Folga por lado', `<input value="${mm(M.folgaLado(q))} mm" disabled>`, 'gFolga') : n('gFolga', 'Folga por lado'))
      + c('gTraseira', 'Contra fundo', { inteira: 'Altura toda', sobre: 'Apoiado no fundo' }) + c('gFundo', 'Fundo da gaveta', { rasgo: 'Em rasgo', rebaixo: 'Em rebaixo', pregado: 'Pregado embaixo' })
      + (q.gFundo === 'rasgo' ? l('gFundoDist', 'Rasgo: da borda de baixo', q.gCorr === 'oculta' ? { 13: '13 mm (Blum)', 15: '15 mm' } : { 10: '10 mm', 13: '13 mm', 15: '15 mm' }) : '')
      + n('gFolgaAlt', 'Caixa mais baixa que a frente')
      + (temInt ? n('gIntAlt', 'Gaveta interna: altura') + n('afastEsp', 'Afastador: espessura (0 = sem)') + n('afastAlt', 'Afastador: largura') : '') : ''),
    internos: sec('Internos', (txtV.includes('"cabideiro"') ? n('cabDist', 'Cabideiro: abaixo do topo') : '') + (txtV.includes('"sapateira"') ? n('sapPasso', 'Sapateira: uma a cada') : '')
      + (/"interno":"aram/.test(txtV) ? n('aramAlt', 'Cesto aramado: altura') : '')),
  };
}

// ---------- Lista de módulos ----------
// cômodo: largura, profundidade e pé-direito. No automático ele cresce sozinho para caber os módulos
function desenharSala() {
  const D = 'data-sala', s = salaAgora();
  $('ambSala').innerHTML = `<p class="dica" style="margin-top:0">${sala.auto
    ? 'O cômodo cresce sozinho para caber os módulos. Digite as medidas da obra para fixar.'
    : 'Medidas da obra. Os módulos encostam nas paredes e avisam se passarem do fim.'}</p>
    <div class="amb-campos">
      ${campoD('Largura (parede do fundo)', inp(D, 'W', sala.auto ? '' : s.W, `${mm(s.W)} (automático)`), 'salaW')}
      ${campoD('Profundidade (paredes do lado)', inp(D, 'D', sala.auto ? '' : s.D, `${mm(s.D)} (automático)`), 'salaD')}
      ${campoD('Pé-direito', inp(D, 'H', s.H), 'H')}
    </div>
    ${sala.auto ? '' : '<button class="pequeno" id="ambSalaAuto">Voltar ao automático</button>'}`;
  $('ambSala').querySelectorAll('[data-sala]').forEach(el => el.addEventListener('input', () => {
    const k = el.dataset.sala, n = num(el.value);
    if (k === 'H') { if (n > 0) sala.H = n; tudo(false); return; }
    if (!(n > 0)) return;
    if (sala.auto) { Object.assign(sala, salaAgora(), { auto: false }); }
    sala[k] = n;
    tudo(false);
  }));
  $('ambSala').querySelectorAll('[data-sala]').forEach(el => el.addEventListener('change', desenharSala));
  if ($('ambSalaAuto')) $('ambSalaAuto').onclick = () => { sala.auto = true; desenharSala(); tudo(false); };
}

function desenharLista() {
  $('ambLista').innerHTML = ambiente.map((m, i) =>
    `<button class="${i === sel ? 'ativo' : ''}" data-i="${i}">${i + 1} · ${m.nome} ${mm(m.L)}${m.travado ? ' 🔒' : ''}</button>`).join('')
    || '<p class="dica">Nenhum módulo. Adicione um acima.</p>';
  $('ambLista').querySelectorAll('button').forEach(b => b.onclick = () => { sel = Number(b.dataset.i); selVao = ambiente[sel].vao.id; tudo(); });
}

// ---------- Editor do módulo e do vão ----------
// cada seção do editor abre e fecha no título (lembra quais ficaram abertas); só Medidas começa aberta
const CHAVE_SECOES = 'ambiente3d.secoes';
const secoesAbertas = new Set(lerJson(CHAVE_SECOES, ['Medidas (mm)']));
// clique num vão no 3D: abre o "Módulo selecionado" e leva a edição do vão para a vista, piscando
function focarVao() {
  const box = $('ambVao'), grupo = box?.closest('details');
  if (!box || !box.innerHTML.trim()) return;
  if (grupo && !grupo.open) grupo.open = true;
  box.scrollIntoView({ behavior: 'smooth', block: 'start' });
  box.classList.remove('foco'); void box.offsetWidth; box.classList.add('foco');
}
function secoes(raiz) {
  for (const t of [...raiz.children].filter(el => el.matches('p.amb-sec'))) {
    const nome = t.textContent.trim(), det = document.createElement('details'), sum = document.createElement('summary');
    det.className = 'amb-secao'; det.open = secoesAbertas.has(nome);
    sum.className = 'amb-sec'; sum.textContent = nome;
    t.replaceWith(det); det.append(sum);
    while (det.nextElementSibling && !det.nextElementSibling.matches('p.amb-sec, .acoes, #ambVao, #ambErro')) det.append(det.nextElementSibling);
    det.addEventListener('toggle', () => {
      if (det.open) secoesAbertas.add(nome); else secoesAbertas.delete(nome);
      localStorage.setItem(CHAVE_SECOES, JSON.stringify([...secoesAbertas]));
    });
  }
}
// botão de travar, na barra do 3D: vale para o móvel selecionado
function botaoTrava() {
  const b = $('ambTrava'), m = modAtual();
  if (!b) return;
  b.disabled = !m; b.classList.toggle('ativo', !!m?.travado);
  b.textContent = m?.travado ? '🔒 Travado' : '🔓 Travar móvel';
  b.title = !m ? 'Selecione um móvel para travar' : m.travado ? 'Destrava: o móvel volta a poder mudar de lugar' : 'Prende o móvel selecionado onde está: não arrasta nem muda de parede ou posição';
}
function trocarTrava() {
  const m = modAtual();
  if (!m) return;
  if (m.travado) delete m.travado;
  else { const p = S.posicoes(ambiente, sala)[sel]; m.pos = p.o; m.parede = p.parede; m.travado = true; }   // fixa onde está agora
  tudo();
}
function desenharEditor() {
  botaoTrava();
  const m = modAtual();
  if (!m) { $('ambEditor').innerHTML = ambiente.length ? '<p class="dica">Nenhum móvel selecionado. Clique num móvel no 3D (ou na lista acima) para editar.</p>' : ''; return; }
  M.migModulo(m);   // modelo salvo antes (Meus modelos)
  if (!espLista.includes(m.esp)) { m.esp = espPadrao(); salvar(); }
  const q = M.cfg(m, padrao), pq = { ...M.PADRAO, ...padrao }, D = 'data-campo', Pc = M.profCaixa(m, padrao), lt = M.limTrav(Pc), eL = m.forma === 'L', cg = M.canto(m);
  const simples = M.SIMPLES.includes(m.forma), dm = camposDoMovel(m, q, pq);
  $('ambEditor').innerHTML = `
    <div class="amb-cab"><input class="amb-nome" ${D}="nome" value="${m.nome.replace(/"/g, '&quot;')}" title="Nome do módulo"></div>
    <p class="dica" style="margin:0 0 6px">O que você mudar aqui vale só para este móvel; o padrão da fábrica não muda.</p>
    <p class="amb-sec">Cores do MDF e da fita</p>
    ${secaoCores(m, q)}
    ${simples ? editorSimples(m, q, pq) : `
    <p class="amb-sec">Medidas (mm)</p>
    <div class="amb-campos">
      ${campoD(eL ? 'Largura na parede do fundo' : 'Largura', inp(D, 'L', m.L))}${eL ? campoD('Medida na outra parede', inp(D, 'L2', m.L2)) : ''}
      ${campoD('Altura', inp(D, 'A', m.A))}
      ${campoD(eL ? 'Profundidade (dos dois lados)' : 'Profundidade', inp(D, 'P', m.P))}${campoD('Altura do chão', inp(D, 'chao', m.chao))}
      <p class="dica largo" id="ambProfInfo" style="grid-column:1/-1;margin:0">${profTexto(m)}</p>
      ${campoD('Rodapé (0 = sem)', inp(D, 'rodape', m.rodape))}
      ${m.rodizio > 0 ? campoD('Rodízio: altura (0 = sem)', inp(D, 'rodizio', m.rodizio)) : campoD('Sapata niveladora (0 = sem)', inp(D, 'sapata', m.sapata || 0))}
      ${campoD('Roda-teto (0 = sem)', inp(D, 'rodaTeto', m.rodaTeto || 0))}
      ${m.rodaTeto > 0 && !eL ? cartoes('Roda-teto em', D, 'rtLados', { frente: 'Só na frente', 3: '3 lados (frente e os 2 lados)', E: 'L: frente + lado esquerdo', D: 'L: frente + lado direito' }, m.rtLados || 'frente') : ''}
      ${m.rodape > 0 && !eL && q.base !== 'baixo' ? cartoes('Frente do rodapé', D, 'rodFrente', { dentro: 'Entre as laterais', fora: 'Corrido (na frente das laterais)' }, m.rodFrente || 'dentro') : ''}
      ${eL ? cartoes('Lado do canto', D, 'ladoL', { D: 'Braço à direita', E: 'Braço à esquerda' }, m.ladoL || 'D') : ''}
      ${dm.rodape}
    </div>
    <p class="amb-sec">Espessuras</p>
    <div class="amb-campos">
      ${campoD('Caixa', sel_(D, 'esp', espOpc(), m.esp))}
      ${eL ? '' : campoD('Divisões', sel_(D, 'espDiv', { 0: 'Igual à caixa', ...espOpc() }, m.espDiv || 0))}
      ${campoD('Prateleiras', sel_(D, 'espPrat', { 0: 'Igual à caixa', ...espOpc() }, m.espPrat || 0))}
      ${campoD('Frentes', sel_(D, 'espFrente', { 0: 'Igual à caixa', ...espOpc() }, m.espFrente || 0))}
      ${dm.espessuras}
    </div>
    <p class="amb-sec">Caixa</p>
    <div class="amb-campos">
      ${cartoes('Tampo', D, 'tampo', { inteiro: 'Inteiro', travessas: 'Travessas' }, m.tampo)}
      ${m.tampo === 'travessas' ? campoD(`Largura das travessas (${lt.min} a ${lt.max} mm)`, inp(D, 'o_travessa', m.over?.travessa ?? '', `${mm(M.largTrav(pq.travessa, Pc))} (padrão)`))
        + (eL ? '' : cartoes('Travessa da frente', D, 'travF', { deitada: 'Deitada', empe: 'Em pé (por dentro)' }, m.travF || 'deitada')
        + cartoes('Travessa de trás', D, 'travT', { deitada: 'Deitada', empe: 'Em pé (por dentro)', sem: 'Sem' }, m.travT || 'deitada')) : ''}
      ${eL ? '' : escolha('Posição do tampo', 'topo', m.over?.topo, pq.topo)}
      ${escolha('Base', 'base', m.over?.base, pq.base)}
      ${escolha('Fundo', 'fundo', m.over?.fundo, pq.fundo)}${dm.fundo}
      ${eL ? '' : escolha('Laterais', 'lateral', m.over?.lateral, pq.lateral)
        + (m.correr ? '' : cartoes('Lateral esquerda', D, 'latE', { normal: 'Normal', frente: 'Passa das frentes' }, m.latE || 'normal')
        + cartoes('Lateral direita', D, 'latD', { normal: 'Normal', frente: 'Passa das frentes' }, m.latD || 'normal'))
        + cartoes('Pia (hidráulica)', D, 'pia', { nao: 'Não é pia', recorte: 'Fundo com recorte', sem: 'Sem fundo' }, m.pia || 'nao')
        + (m.pia === 'recorte' ? campoD('Recorte do fundo: largura', inp(D, 'piaL', m.piaL ?? '', 'vão − 100')) + campoD('Recorte do fundo: altura', inp(D, 'piaA', m.piaA ?? '', `${M.PIA_RECORTE_ALT} (padrão)`)) : '')
        + (m.tampo === 'inteiro' && m.pia && m.pia !== 'nao' ? `<p class="dica largo" style="grid-column:1/-1;margin:0">Recorte da cuba no tampo: medidas do gabarito da cuba (vazio = sem recorte).</p>`
          + campoD('Cuba: largura', inp(D, 'cubaL', m.cubaL ?? '')) + campoD('Cuba: profundidade', inp(D, 'cubaP', m.cubaP ?? ''))
          + campoD('Cuba: distância da frente', inp(D, 'cubaF', m.cubaF ?? '', '100')) + campoD('Cuba: distância da esquerda', inp(D, 'cubaX', m.cubaX ?? '', 'centralizada')) : '')
        + (m.correr ? '' : cartoes('Canto cego (canto reto)', D, 'canto', { nao: 'Não', E: 'Do lado esquerdo', D: 'Do lado direito' }, m.canto || 'nao')
        + (cg ? campoD('Largura cega (atrás do vizinho)', inp(D, 'cego', m.cego ?? '', `${mm(cg.cego)} (prof. + regulador)`))
          + campoD('Regulador (0 = sem)', inp(D, 'reg', m.reg ?? '', `${mm(M.REG_PADRAO)} (padrão)`)) : ''))}
    </div>
    ${m.correr ? correrModulo(m, q, pq) : `<p class="amb-sec">Frentes e puxadores</p>
    <div class="amb-campos">
      ${eL ? '' : escolha('Frentes', 'frentes', m.over?.frentes, pq.frentes)}
      ${dm.folgas}
      ${camposPux(q, (rot, k, nomes) => escolha(rot, k, m.over?.[k], pq[k], nomes),
        (rot, k) => campoD(rot, inp(D, 'o_' + k, m.over?.[k] ?? '', `${mm(pq[k])} (padrão)`)))}
    </div>`}
    ${dm.dobradicas}${dm.gaveta}${dm.divisoes}${dm.internos}
    ${eL ? '' : `<p class="amb-sec">Tamponamento (acabamento por fora)</p>
    <p class="dica" style="margin-top:-4px">A largura e a altura do módulo são as de fora, já com o tamponamento.</p>
    <div class="amb-campos">
      ${cartoes('Lado esquerdo', D, 'tampE', { nao: 'Sem', sim: 'Com' }, m.tampE || 'nao')}
      ${cartoes('Lado direito', D, 'tampD', { nao: 'Sem', sim: 'Com' }, m.tampD || 'nao')}
      ${cartoes('Em cima', D, 'tampT', { nao: 'Sem', sim: 'Com' }, m.tampT || 'nao')}
      ${[m.tampE, m.tampD, m.tampT].includes('sim') ? campoD('Espessura do tamponamento', sel_(D, 'espTamp', { 0: 'Igual à caixa', ...espOpc() }, m.espTamp || 0)) : ''}
    </div>`}
    <p class="amb-sec">Reforço, fita e fixação</p>
    <div class="amb-campos">
      ${eL ? '' : escolha('Travessas de reforço (atrás do fundo)', 'reguas', m.over?.reguas, pq.reguas)}${dm.reforco}
      ${['cima', 'baixo', 'paralelas'].includes(q.reguas) && q.fundo === 'sobreposto' && JSON.stringify(m.vao).includes('"div":"v"')
        ? escolha('Fundo pregado com divisória', 'reguaDiv', m.over?.reguaDiv, pq.reguaDiv) : ''}
      ${escolha('Fita de borda', 'fita', m.over?.fita, pq.fita)}
      ${dm.fita}
      ${escolha('Fixação da caixa', 'fixCaixa', m.over?.fixCaixa, pq.fixCaixa)}
    </div>`}
    <p class="amb-sec">Onde fica no ambiente</p>
    <div class="amb-campos">
      <p class="dica largo" style="grid-column:1/-1;margin:0">Arraste o módulo no 3D: ele encosta sozinho na parede mais perto e encaixa nos vizinhos. Ou digite aqui.</p>
      ${campo('Parede', sel_(D, 'parede', S.PAREDES, m.parede || 'fundo'))}
      ${campoD(`Distância do canto ${{ fundo: 'esquerdo', F: 'esquerdo', E: 'do fundo', D: 'do fundo' }[m.parede || 'fundo']}`, inp(D, 'pos', Number.isFinite(m.pos) ? m.pos : '', `${mm(S.posicoes(ambiente, sala)[sel].o)} (encostado no anterior)`))}
      ${(() => { const f = S.folgas(ambiente, sel, sala); return `<p class="dica largo" style="grid-column:1/-1;margin:0">Livre: ${mm(Math.max(0, f.antes))} mm de um lado e ${mm(Math.max(0, f.depois))} mm do outro (até o vizinho ou o canto).</p>`; })()}
    </div>
    <div class="acoes" style="justify-content:flex-start;margin-bottom:6px">
      <button id="ambEsq" class="pequeno" title="Passar para antes na lista (e na parede, se estiver encostado)">←</button><button id="ambDir" class="pequeno" title="Passar para depois na lista (e na parede, se estiver encostado)">→</button>
      <button id="ambDup" class="pequeno">Duplicar</button><button id="ambMeu" class="pequeno" title="Guarda este módulo para usar de novo em outros ambientes">Salvar em meus modelos</button><button id="ambDel" class="pequeno perigo">Remover</button>
    </div>
    <div id="ambVao" class="amb-vao"></div>
    <p class="erro" id="ambErro"></p>`;
  secoes($('ambEditor'));
  $('ambEditor').querySelectorAll('[data-cor]').forEach(b => b.onclick = () => trocarCor(b.dataset.cor));
  if ($('ambCorLimpar')) $('ambCorLimpar').onclick = () => { delete m.pecasCor; tudo(); };
  $('ambEditor').querySelectorAll('[data-campo]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const k = el.dataset.campo;
    if (k === 'nome') { m.nome = el.value.trim() || 'Módulo'; salvar(); desenharLista(); return; }
    if (k.startsWith('o_')) {
      m.over = { ...(m.over || {}) }; const c = k.slice(2), n = num(el.value);
      if (el.tagName === 'SELECT' ? el.value : String(el.value).trim() !== '' && n >= 0) m.over[c] = el.tagName !== 'SELECT' ? n : typeof M.PADRAO[c] === 'number' ? n : el.value; else delete m.over[c];
      // corrediça oculta: já deixa o recomendado pela Blum; voltou para telescópica: solta o que tinha sido colocado
      const oc = { gFundo: 'rasgo', gFundoDist: M.OCULTA.fundoMin, gTraseira: 'sobre' };
      if (c === 'gCorr') { if (m.over.gCorr === 'oculta') Object.assign(m.over, oc); else for (const x in oc) if (m.over[x] === oc[x]) delete m.over[x]; }
    }
    else if (['cego', 'reg', 'pos'].includes(k) && String(el.value).trim() === '') delete m[k];   // vazio = padrão
    else if (k === 'parede') { m.parede = el.value; delete m.pos; }   // trocou de parede: encosta no último dela
    else if (['piaL', 'piaA', 'cubaL', 'cubaP', 'cubaF', 'cubaX'].includes(k) && String(el.value).trim() === '') delete m[k];
    else m[k] = ['tampo', 'travF', 'travT', 'latE', 'latD', 'tampE', 'tampD', 'tampT', 'canto', 'ladoL', 'rodFrente', 'rtLados', 'sistema', 'trilho', 'pia', 'gaveteiro', 'ripado', 'ripaModo', 'suporte', 'pes', 'colchao'].includes(k) ? el.value : num(el.value);
    if (['espDiv', 'espPrat', 'espFrente', 'espTamp'].includes(k) && !m[k]) delete m[k];
    if (simples) {
      // medidas que saem de outras (cama pelo colchão, painel pela ripa): recalcula e mostra
      if (k === 'cL' || k === 'cC') m.colchao = 'outro';
      M.normalizar(m);
      if (['colchao', 'ripado', 'ripaModo', 'esp', 'ripaEsp', 'engrossa', 'suporte', 'gaveteiro'].includes(k)) { tudo(true); return; }
      for (const c of ['L', 'A', 'P', 'cL', 'cC']) { const i = $('ambEditor').querySelector(`[data-campo="${c}"]`); if (i && i !== el) i.value = m[c] ?? ''; }
      if ($('ambRipaInfo')) $('ambRipaInfo').innerHTML = ripaTexto(M.montar(m, padrao).regioes[0]?.ripaInfo);
    }
    if ($('ambProfInfo')) $('ambProfInfo').textContent = profTexto(m);
    tudo(el.tagName === 'SELECT');   // select pode mostrar/esconder campos
  }));
  // ao terminar de digitar a medida: confere com a chapa e divide/ajusta portas do móvel largo
  if (!simples) for (const c of ['L', 'A', 'P']) $('ambEditor').querySelector(`[data-campo="${c}"]`)?.addEventListener('change', () => medidaFeita(m, c));
  // largura das travessas: ao sair do campo, o número fica dentro do limite (50 a metade da profundidade − 50)
  const ct = $('ambEditor').querySelector('[data-campo="o_travessa"]');
  if (ct) ct.addEventListener('change', () => {
    if (m.over?.travessa === undefined) return;
    const v = M.largTrav(m.over.travessa, M.profCaixa(m, padrao));
    if (v !== m.over.travessa) { m.over.travessa = v; ct.value = v; tudo(); }
  });
  const mover = (d) => { const j = sel + d; if (j < 0 || j >= ambiente.length) return; [ambiente[sel], ambiente[j]] = [ambiente[j], ambiente[sel]]; sel = j; tudo(); };
  if (m.travado) for (const el of [$('ambEsq'), $('ambDir'), ...$('ambEditor').querySelectorAll('[data-campo="parede"], [data-campo="pos"]')]) { el.disabled = true; el.title = 'Móvel travado: destrave para mudar de lugar'; }
  $('ambEsq').onclick = () => mover(-1);
  $('ambDir').onclick = () => mover(1);
  $('ambDup').onclick = () => { const c = JSON.parse(JSON.stringify(m)); c.vao = M.clonarVao(c.vao); if (Number.isFinite(c.pos)) c.pos += c.L; ambiente.splice(sel + 1, 0, c); sel++; selVao = c.vao.id; tudo(); };
  $('ambMeu').onclick = () => salvarMeuModelo(m);
  $('ambDel').onclick = () => { ambiente.splice(sel, 1); sel = Math.max(0, sel - 1); selVao = ambiente[sel]?.vao?.id; tudo(); };
  desenharVao();
}

// a profundidade digitada é a total: mostra quanto fica para a caixa quando a frente é por fora
function profTexto(m) {
  const Pc = M.profCaixa(m, padrao);
  return Pc < m.P ? `Profundidade total, já com a frente: caixa ${mm(Pc)} + frente ${mm(m.P - Pc)} = ${mm(m.P)} mm.` : 'A profundidade é a total do móvel.';
}

// ---------- Cores do MDF e da fita ----------
// O móvel começa sem cor. A cor da caixa vale para o móvel todo; frentes, prateleiras, fundo e gavetas podem ter a delas.
// A fita acompanha a chapa sozinha. Clicando numa peça no 3D dá para trocar a cor só dela (m.pecasCor).
const nomeCor = (c) => (c && c !== '—' ? escH(c) : 'sem cor');
const escH = (t) => String(t ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const amostra = (cor) => { const c = acharCor(cor); return `<span class="cor-am${c ? '' : ' sem'}"${c ? ` style="background-color:${c.tom}${c.amostra ? `;background-image:url(${c.amostra})` : ''}"` : ''}></span>`; };
const botaoCor = (alvo, rot, cor, nota = '') => `<button type="button" class="cor-bt" data-cor="${alvo}">${amostra(cor)}<span><small>${rot}</small>${nomeCor(cor)}${nota ? `<small>${nota}</small>` : ''}</span></button>`;
const GRUPOS_COR = { corCaixa: ['Caixa', 'caixa'], corFrente: ['Frentes', 'frente'], corPrat: ['Prateleiras', 'prat'], corFundo: ['Fundo', 'fundo'], corGaveta: ['Gavetas', 'gaveta'] };
const pecasDe = (m) => { try { return M.montar(m, padrao).pecas.filter(p => p.chave); } catch { return []; } };
function secaoCores(m, q) {
  const ps = pecasDe(m), tem = new Set(ps.map(M.grupoDe)), o = m.over || {}, n = ps.filter(p => m.pecasCor?.[p.chave]).length;
  const temCaixa = tem.has('caixa');
  const linhas = Object.entries(GRUPOS_COR).filter(([k, [, g]]) => tem.has(g) || (k === 'corCaixa' && !temCaixa && tem.size > 1)).map(([k, [rot, g]]) => {
    const f = 'fc' + k.slice(3), segue = k !== 'corCaixa' && temCaixa && !o[k];
    return `<div class="cor-grupo"><div>${DESENHOS['grupo:' + k]}<span>${rot}</span></div>${botaoCor(k, 'MDF', M.corDe(q, g), segue ? 'igual à caixa' : '')}
      ${g === 'fundo' ? '<span></span>' : botaoCor(f, 'Fita', M.fitaDe(q, g), o[f] ? 'trocada' : 'acompanha o MDF')}</div>`;
  }).join('');
  const veio = ps.some(p => p.veio && p.cls === 'porta' && p.nome !== 'Ripa');
  return `<div class="cor-grupos"><p class="dica" style="margin:0">Para trocar a cor de uma peça só, como uma lateral, clique nela no 3D.</p>${linhas}
    ${n ? `<p class="dica" style="margin:0">${n} ${n > 1 ? 'peças têm cor própria' : 'peça tem cor própria'}. <button type="button" class="pequeno" id="ambCorLimpar">Voltar todas à cor do móvel</button></p>` : ''}</div>
    ${veio ? `<div class="amb-campos">${cartoes('Sentido do veio das frentes', 'data-campo', 'o_veioFrente', { v: 'Vertical', h: 'Horizontal' }, q.veioFrente, 'veioFrente')}</div>` : ''}`;
}
// o módulo novo entra com o material do anterior (não com as peças trocadas uma a uma)
function herdarCores(de, m) {
  const cor = (o) => Object.fromEntries(Object.entries(o || {}).filter(([k]) => k in GRUPOS_COR || /^fc[A-Z]/.test(k) || k === 'veioFrente'));
  if (!de || Object.keys(cor(m.over)).length) return;
  const c = cor(de.over);
  if (Object.keys(c).length) m.over = { ...(m.over || {}), ...c };
}
// janela com as cores: busca pelo nome. Devolve o nome, '' (tirar a escolha) ou null (fechou)
function escolherCor(titulo, atual, vazio) {
  return new Promise((fim) => {
    const d = document.createElement('dialog');
    d.className = 'janela';
    d.innerHTML = `<div class="janela-corpo"><h3>${escH(titulo)}</h3><input class="cor-busca" type="search" placeholder="Buscar pelo nome da cor" aria-label="Buscar pelo nome da cor">
      <div class="cor-lista"></div><div class="janela-botoes">${vazio ? `<button type="button" data-v="">${vazio}</button>` : ''}<button type="button" data-fechar>Fechar</button></div></div>`;
    const busca = d.querySelector('input'), lista = d.querySelector('.cor-lista');
    const usadas = new Set(ambiente.flatMap(m => pecasDe(m).flatMap(p => [p.cor, p.fitaCor])).map(n => acharCor(n)?.nome).filter(Boolean));
    const mostrar = () => {
      // sem busca, as cores que o projeto já usa vêm primeiro
      const t = busca.value.trim(), achou = buscarCor(t), cs = t ? achou : [...achou.filter(c => usadas.has(c.nome)), ...achou.filter(c => !usadas.has(c.nome))];
      lista.innerHTML = cs.map(c => `<button type="button" class="cor-bt${semAcento(atual) === semAcento(c.nome) ? ' ativo' : ''}" data-v="${escH(c.nome)}">${amostra(c.nome)}<span>${c.nome}<small>${c.marca}${usadas.has(c.nome) ? ' · já usada neste projeto' : ''}</small></span></button>`).join('')
        || `<p class="dica" style="margin:0">Nenhuma cor com esse nome.</p>${t ? `<button type="button" class="cor-bt" data-v="${escH(t)}">${amostra('')}<span>Usar "${escH(t)}"<small>só o nome na lista de peças, sem imagem</small></span></button>` : ''}`;
    };
    const sair = (v) => { d.close(); d.remove(); fim(v); };
    d.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (b) sair('v' in b.dataset ? b.dataset.v : null); else if (ev.target === d) sair(null); });
    d.addEventListener('cancel', (ev) => { ev.preventDefault(); sair(null); });
    busca.oninput = mostrar; mostrar();
    document.body.appendChild(d); d.showModal(); busca.focus();
  });
}
async function trocarCor(alvo) {
  const m = modAtual();
  if (!m) return;
  const p = /^peca/.test(alvo) ? pecasDe(m).find(x => x.chave === selPeca) : null;
  if (p) {
    const k = alvo === 'pecaFita' ? 'fita' : 'cor', sua = m.pecasCor?.[p.chave];
    const v = await escolherCor(`${k === 'fita' ? 'Fita' : 'MDF'}: ${nomePeca(p, m)}`, k === 'fita' ? p.fitaCor : p.cor, sua?.[k] ? (k === 'fita' ? 'Acompanhar o MDF' : 'Voltar à cor do móvel') : '');
    if (v !== null) mudarPeca(m, p.chave, { [k]: v });
    return;
  }
  const fita = alvo.startsWith('fc'), kc = fita ? 'cor' + alvo.slice(2) : alvo, [rot, g] = GRUPOS_COR[kc], q = M.cfg(m, padrao);
  const v = await escolherCor(`${fita ? 'Fita' : 'MDF'}: ${rot}`, fita ? M.fitaDe(q, g) : M.corDe(q, g), m.over?.[alvo] ? (fita ? 'Acompanhar o MDF' : alvo === 'corCaixa' ? 'Sem cor' : 'Igual à caixa') : '');
  if (v === null) return;
  m.over = { ...(m.over || {}) };
  if (v) m.over[alvo] = v; else delete m.over[alvo];
  if (alvo === 'corFrente') (function f(x) { if (!x) return; delete x.corFrente; (x.filhos || []).forEach(f); })(m.vao);
  tudo();
}
function mudarPeca(m, chave, novo) {
  const n = { ...(m.pecasCor?.[chave] || {}), ...novo };
  for (const k in n) if (!n[k]) delete n[k];
  m.pecasCor = { ...(m.pecasCor || {}), [chave]: n };
  if (!Object.keys(n).length) delete m.pecasCor[chave];
  if (!Object.keys(m.pecasCor).length) delete m.pecasCor;
  tudo();
}
const nomePeca = (p, m) => (/^(Lateral|Tamponamento lateral|Pé lateral)( |$)/.test(p.nome) ? `${p.nome} ${(p.x0 + p.x1) / 2 < m.L / 2 ? 'esquerda' : 'direita'}`.replace(/((?:Tamponamento|Pé) lateral) esquerda/, '$1 esquerdo').replace(/((?:Tamponamento|Pé) lateral) direita/, '$1 direito') : p.nome);
// barra da peça clicada, em cima do 3D: cor, fita e veio só dela
function barraPeca() {
  const el = $('ambPeca'), m = modAtual(), p = m && selPeca ? pecasDe(m).find(x => x.chave === selPeca) : null;
  el.classList.toggle('oculto', !p);
  if (!p) { el.innerHTML = ''; return; }
  const { c, l } = M.medidas(p), sua = m.pecasCor?.[p.chave], eixos = M.eixosFace(p);
  const rotV = (k) => (eixos.includes('y') ? (k === 'y' ? 'Veio vertical' : 'Veio horizontal') : k === 'x' ? 'Veio na largura' : 'Veio na profundidade');
  el.innerHTML = `<span><b>${nomePeca(p, m)}</b><br><small>${mm(c)} × ${mm(l)}</small></span>${botaoCor('peca', 'MDF', p.cor, sua?.cor ? 'só desta peça' : '')}${p.fita ? botaoCor('pecaFita', 'Fita', p.fitaCor) : ''}
    ${p.veio ? `<select id="ambPecaVeio" aria-label="Sentido do veio desta peça">${eixos.map(k => `<option value="${k}"${k === p.veio ? ' selected' : ''}>${rotV(k)}</option>`).join('')}</select>` : ''}
    ${sua ? '<button type="button" id="ambPecaVolta">Voltar à cor do móvel</button>' : ''}<button type="button" id="ambPecaX" title="Fechar" aria-label="Fechar">×</button>`;
  el.querySelectorAll('[data-cor]').forEach(b => b.onclick = () => trocarCor(b.dataset.cor));
  if ($('ambPecaVeio')) $('ambPecaVeio').onchange = (ev) => mudarPeca(m, p.chave, { veio: ev.target.value });
  if ($('ambPecaVolta')) $('ambPecaVolta').onclick = () => mudarPeca(m, p.chave, { cor: '', fita: '', veio: '' });
  $('ambPecaX').onclick = () => { selPeca = null; tudo(false); };
}

// resultado do ripado: quantas ripas, o vão entre elas e a sobra nas pontas
const ripaTexto = (ri) => ri ? `<b>${ri.n} ripas de ${mm(ri.larg)} mm</b>, vão de <b>${mm(ri.vao)} mm</b> entre elas${ri.ponta ? ' (rentes nas pontas)' : `, sobra ${mm(ri.sobra)} mm em cada ponta`}.` : '';
// editor das partes avulsas e outros móveis (painel, prateleira, mesa, cama): não têm vão
function editorSimples(m, q, pq) {
  const dm = camposDoMovel(m, q, pq), D = 'data-campo', f = m.forma, fixo = (rot, val) => `<div class="campo"><label>${rot}</label><input value="${mm(val)}" disabled></div>`;
  let med = '', mais = '';
  if (f === 'painel') {
    const rip = m.ripado === 'v' || m.ripado === 'h', ri = rip ? M.montar(m, padrao).regioes[0]?.ripaInfo : null;
    med = campoD('Largura', inp(D, 'L', m.L)) + campoD('Altura', inp(D, 'A', m.A)) + campoD('Altura do chão', inp(D, 'chao', m.chao))
      + cartoes('Acabamento', D, 'ripado', { liso: 'Liso', v: 'Ripado em pé', h: 'Ripado deitado' }, m.ripado || 'liso')
      + (rip ? campoD(`Largura da ripa (mínimo ${M.RIPA_MIN})`, inp(D, 'ripaL', m.ripaL || '', `${M.RIPA_MIN} (padrão)`))
        + campoD(m.ripaModo === 'ponta' ? 'Vão mínimo entre ripas' : 'Vão entre ripas', inp(D, 'ripaVao', m.ripaVao ?? '', '15 (padrão)'))
        + cartoes('Distribuição', D, 'ripaModo', { vao: 'Vão fixo (sobra igual nas pontas)', ponta: 'Ripas rentes nas pontas (vão calculado)' }, m.ripaModo === 'ponta' ? 'ponta' : 'vao')
        + campoD('Espessura da ripa', sel_(D, 'ripaEsp', { 0: 'Igual ao painel', ...espOpc() }, m.ripaEsp || 0))
        + `<p class="dica largo" id="ambRipaInfo" style="grid-column:1/-1;margin:0">${ripaTexto(ri)}</p>` : '');
  } else if (f === 'prateleira') {
    med = campoD('Largura', inp(D, 'L', m.L)) + campoD('Profundidade', inp(D, 'P', m.P)) + campoD('Altura do chão', inp(D, 'chao', m.chao))
      + campoD('Engrossada para (0 = sem)', inp(D, 'engrossa', m.engrossa || 0));
    mais = cartoes('Suporte', D, 'suporte', { oculto: 'Suporte oculto', maoFrancesa: 'Mão francesa', cantoneira: 'Cantoneira' }, m.suporte || 'oculto');
  } else if (f === 'mesa') {
    med = campoD('Largura', inp(D, 'L', m.L)) + campoD('Altura', inp(D, 'A', m.A)) + campoD('Profundidade', inp(D, 'P', m.P)) + campoD('Tampo engrossado para (0 = sem)', inp(D, 'engrossa', m.engrossa || 0));
    mais = cartoes('Gaveteiro embaixo do tampo', D, 'gaveteiro', { nao: 'Sem', E: 'Do lado esquerdo', D: 'Do lado direito', ambos: 'Dos dois lados' }, m.gaveteiro || 'nao')
      + (m.gaveteiro && m.gaveteiro !== 'nao' ? campoD('Largura do gaveteiro', inp(D, 'gavL', m.gavL || 400)) + campoD('Gavetas em cada gaveteiro', inp(D, 'gavN', m.gavN || 3))
        : cartoes('Pés', D, 'pes', { painel: 'Painel de MDF', metal: 'Pés de metal' }, m.pes || 'painel'));
  } else if (f === 'diagonal') {
    med = campoD('Largura na parede do fundo', inp(D, 'L', m.L)) + campoD('Medida na outra parede', inp(D, 'L2', m.L2))
      + campoD('Altura', inp(D, 'A', m.A)) + campoD('Profundidade', inp(D, 'P', m.P)) + campoD('Altura do chão', inp(D, 'chao', m.chao))
      + campoD('Rodapé (0 = sem)', inp(D, 'rodape', m.rodape || 0)) + campoD('Prateleiras', inp(D, 'prat', m.prat || 0));
    mais = cartoes('Canto do lado', D, 'ladoL', { E: 'Esquerdo', D: 'Direito' }, m.ladoL === 'E' ? 'E' : 'D', 'diagLado');
  } else if (f === 'cama') {
    med = cartoes('Colchão', D, 'colchao', { solteiro: 'Solteiro 88 × 188', solteirao: 'Solteirão 96 × 203', casal: 'Casal 138 × 188', queen: 'Queen 158 × 198', king: 'King 193 × 203', outro: 'Outra medida' }, m.colchao || 'queen')
      + (m.colchao === 'outro' ? campoD('Largura do colchão', inp(D, 'cL', m.cL)) + campoD('Comprimento do colchão', inp(D, 'cC', m.cC)) : '')
      + campoD(m.tipoCama === 'beliche' ? 'Altura da cama de baixo' : 'Altura da cama (sem colchão)', inp(D, 'A', m.A))
      + (m.tipoCama === 'beliche' ? campoD('Altura da cama de cima (estrado)', inp(D, 'alt2', m.alt2 || 1300)) : campoD('Altura da cabeceira', inp(D, 'cab', m.cab || '')))
      + fixo('Largura (por fora)', m.L) + fixo('Comprimento (por fora)', m.P);
  }
  return `<p class="amb-sec">Medidas (mm)</p><div class="amb-campos">${med}</div>
    <p class="amb-sec">Material e acabamento</p><div class="amb-campos">
      ${campoD(f === 'painel' ? 'Espessura do painel' : 'Espessura', sel_(D, 'esp', espOpc(), m.esp))}${mais}
      ${escolha('Fita de borda', 'fita', m.over?.fita, pq.fita)}
      ${dm.fita}
      ${f === 'mesa' || f === 'cama' ? escolha('Fixação', 'fixCaixa', m.over?.fixCaixa, pq.fixCaixa) : ''}
    </div>${f === 'diagonal' ? `<p class="amb-sec">Folgas da frente</p><div class="amb-campos">${dm.folgas}</div>` : ''}${f === 'mesa' && dm.gaveta ? `<p class="amb-sec">Espessuras da gaveta</p><div class="amb-campos">${dm.espessuras}</div>${dm.gaveta}` : ''}`;
}

// cor das frentes só deste vão (vazio = a do módulo)


// móvel de correr: folhas, kit e a profundidade que o sistema ocupa
function correrModulo(m, q, pq) {
  const D = 'data-campo', e = m.esp, W = m.L - 2 * e - q.folgaPorta, auto = M.folhasCorrer({}, W, q.transpasse);
  const nf = M.folhasCorrer(m, W, q.transpasse), fw = (W + (nf - 1) * q.transpasse) / nf;
  const ef = m.espFrente > 0 ? m.espFrente : e, zc = Math.max(q.correrProf, 2 * ef + q.correrGap);
  return `<p class="amb-sec">Portas de correr</p>
    <div class="amb-campos">
      ${cartoes('Folhas', D, 'folhas', { 0: `Automático (${auto})`, 2: '2 folhas', 3: '3 folhas', 4: '4 folhas' }, String([2, 3, 4].includes(Number(m.folhas)) ? m.folhas : 0))}
      <p class="dica largo" style="grid-column:1/-1;margin:0">${nf} folhas de ${mm(fw)} mm (transpasse de ${mm(q.transpasse)} entre elas). No automático, cada folha fica com até ${mm(M.FOLHA_MAX)} mm.</p>
      ${cartoes('Sistema', D, 'sistema', { inferior: 'Roldana embaixo', suspensa: 'Suspensa (corre em cima)' }, m.sistema || 'inferior')}
      ${cartoes('Trilho', D, 'trilho', { sobreposto: 'Sobreposto (aparente)', embutido: 'Embutido (canal na chapa)' }, m.trilho || 'sobreposto')}
      <p class="dica largo" style="grid-column:1/-1;margin:0">Descontos da folha (em cima e embaixo): os do manual do kit de correr.</p>
      ${campoD('Desconto em cima', inp(D, 'dCima', m.dCima || 0))}${campoD('Desconto embaixo', inp(D, 'dBaixo', m.dBaixo || 0))}
      ${camposDoMovel(m, q, pq).correr}
      ${campoD('Profundidade do sistema (folhas + trilhos)', inp(D, 'o_correrProf', m.over?.correrProf ?? '', `${mm(pq.correrProf)} (padrão)`))}
      <p class="dica largo" style="grid-column:1/-1;margin:0">Profundidade total ${mm(m.P)} mm; útil dentro ${mm(m.P - zc)} mm (divisórias e prateleiras recuam ${mm(zc)}).</p>
    </div>`;
}
// medida digitada (ao sair do campo): o móvel tem de sair da chapa de MDF; largo demais vira 2 ou mais módulos
async function medidaFeita(m, c) {
  const [U0, U1] = M.CHAPA_UTIL, chapa = `${M.CHAPA.join(' × ')} mm (${U0} × ${U1} depois do refilo)`;
  if (c === 'L' && m.L > U0) {
    if (!m.forma) {
      const n = Math.ceil(m.L / U0), total = m.L, Lk = Math.round(total / n);
      const ok = await confirmar(`O MDF tem ${chapa}. Com ${mm(total)} de largura, o tampo, a base e o rodapé não saem de uma chapa. Dá para fazer ${n} módulos de ${mm(Lk)} lado a lado (mesma largura total).`,
        { titulo: 'Largura maior que a chapa', ok: `Fazer ${n} módulos` });
      if (ok) {
        const i = ambiente.indexOf(m);
        m.L = Lk;
        for (let k = 1; k < n; k++) {
          const c2 = JSON.parse(JSON.stringify(m)); c2.vao = M.clonarVao(c2.vao);
          if (k === n - 1) c2.L = total - Lk * (n - 1);
          if (Number.isFinite(m.pos)) c2.pos = m.pos + Lk * k;
          M.autoDividir(c2, padrao);
          ambiente.splice(i + k, 0, c2);
        }
      } else { m.L = U0; avisar(`A largura ficou em ${U0} mm (o máximo que sai da chapa).`, 'Largura ajustada'); }
    } else { m.L = U0; avisar(`O MDF tem ${chapa}: a largura ficou em ${U0} mm.`, 'Largura ajustada'); }
  }
  if (c === 'A' && m.A > U0) { m.A = U0; avisar(`O MDF tem ${chapa}: a altura ficou em ${U0} mm (as laterais não saem maiores).`, 'Altura ajustada'); }
  if (c === 'P' && m.P > U1) { m.P = U1; avisar(`O MDF tem ${chapa}: a profundidade ficou em ${U1} mm.`, 'Profundidade ajustada'); }
  M.autoDividir(m, padrao);
  tudo();
}
// porta de correr: sistema do kit, trilho e descontos (do manual do kit)
function correrCampos(v, m) {
  const V = 'data-vcampo', emb = M.cfg(m, padrao).frentes === 'embutida';
  return cartoes('Sistema', V, 'sistema', { inferior: 'Roldana embaixo', suspensa: 'Suspensa (corre em cima)' }, v.sistema || 'inferior')
    + (emb || v.trilho === 'embutido' ? cartoes('Trilho', V, 'trilho', { sobreposto: 'Sobreposto (aparente)', embutido: 'Embutido (canal na chapa)' }, v.trilho || 'sobreposto') : '')
    + `<p class="dica largo" style="grid-column:1/-1;margin:0">Descontos da folha: os do manual do kit de correr.</p>`
    + campoD('Desconto em cima', inp(V, 'dCima', v.dCima || 0)) + campoD('Desconto embaixo', inp(V, 'dBaixo', v.dBaixo || 0));
}

// puxador de uma frente do vão: segue o módulo, ou troca só aqui (cada escolha mostra a do módulo como "padrão")
// seções do editor do vão (abrem e fecham; guarda as fechadas). Começam abertas só Prateleiras e Frente
const CHAVE_SECV = 'ambiente3d.secoesVao';
const secvFechadas = new Set(lerJson(CHAVE_SECV, ['Puxador', 'Cor da frente', 'Dentro do vão', 'LED']));
// 1 porta só até 700 de largura (mais larga empena e força a dobradiça): acima disso a opção some (a menos que já esteja escolhida)
const PORTA_LARG_MAX = M.PORTA_LARG_MAX;
// porta de correr é de móvel de correr (Adicionar → Portas de correr); nos de giro só fica se já estava escolhida
function semCorrer(ops, atual) { if (atual === 'correr') return ops; const { correr, ...r } = ops; return r; }
function semPortaLarga(ops, reg, atual) {
  if (!reg || reg.x1 - reg.x0 <= PORTA_LARG_MAX || atual === 'porta') return ops;
  const { porta, ...resto } = ops; return resto;
}
function secV(nome, campos, extra = '') {
  const c = String(campos).trim(), x = String(extra || '').trim();
  if (!c && !x) return '';
  return `<details class="amb-secao amb-secv" data-secv="${nome}" ${secvFechadas.has(nome) ? '' : 'open'}><summary class="amb-sec">${nome}</summary>
    ${c ? `<div class="amb-campos">${c}</div>` : ''}${x}</details>`;
}
function puxVao(m, v, titulo = true) {
  const qm = M.cfg(m, padrao), e = { ...qm };
  for (const k of ['puxBorda', 'abertura', 'toque', 'puxUn', 'puxFuro']) if (v[k]) e[k] = v[k];
  return (titulo ? `<p class="amb-sec largo" style="grid-column:1/-1;margin:4px 0 0">Puxador desta frente</p>` : '')
    + camposPux(e, (rot, k, nomes) => escolha(rot, k, v[k], qm[k], nomes, `data-vcampo="${k}"`), null, v.frente);
}

function desenharVao() {
  const m = modAtual(), box = $('ambVao');
  if (!m || !box) return;
  if (M.SIMPLES.includes(m.forma)) { box.innerHTML = ''; return; }   // painel, prateleira, mesa, cama: sem vão
  let ach = M.acharVao(m.vao, selVao);
  if (!ach) { selVao = m.vao.id; ach = { no: m.vao, pai: null }; }
  const v = ach.no, raiz = v === m.vao;
  // vãos de fora deste (do mais perto ao módulo todo) e o que já tem frente inteira cobrindo este vão
  const fora = []; { let a = ach.pai; while (a) { fora.push(a); a = M.acharVao(m.vao, a.id)?.pai; } }
  // móvel de correr: as folhas do módulo cobrem tudo (os vãos só têm o que vai dentro)
  const deFora = m.correr ? { inteira: 'correr', div: null } : fora.find(a => ['porta', '2portas', 'correr'].includes(a.inteira)) || null;
  const regs = M.montar(m, padrao).regioes, reg = regs.find(r => r.id === v.id);
  const tam = reg ? `${mm(reg.x1 - reg.x0)} × ${mm(reg.y1 - reg.y0)} mm (livre)` : '';
  const titulo = raiz ? 'Vão inteiro' : `Vão ${reg?.cam.join('.') || ''}`;
  const V = 'data-vcampo';
  let corpo;
  if (m.forma === 'L') {
    corpo = `<p class="dica" style="margin-top:0">Canto em L: 2 portas no canto de dentro (uma em cada lado), prateleiras em L ou bandeja giratória.</p>
      <div class="amb-campos">
        ${cartoes('Frente', V, 'frente', { nenhuma: 'Sem frente', '2portas': '2 portas no canto' }, v.frente === '2portas' ? '2portas' : 'nenhuma', 'frenteL')}
        ${cartoes('Dentro do vão', V, 'interno', { nenhum: 'Prateleiras', giratoria: 'Bandeja giratória 3/4' }, v.interno === 'giratoria' ? 'giratoria' : 'nenhum')}
        ${v.interno === 'giratoria' ? campo('Quantas bandejas', inp(V, 'qtd', v.qtd || 2)) : campoD('Prateleiras soltas', inp(V, 'prat', v.prat))}
        ${v.frente === '2portas' ? puxVao(m, v) : ''}
      </div>`;
  } else if (v.div) {
    const alt = v.div === 'h', n = v.filhos.length;
    const total = reg ? (alt ? reg.y1 - reg.y0 : reg.x1 - reg.x0) : 0;
    const { lens } = M.dividir(total, n, v.tam, v.div === 'h' ? M.espPratDe(m) : M.espDivDe(m));
    const nomeParte = (k) => alt ? (k === 0 ? '1º (em cima)' : k === n - 1 ? `${k + 1}º (embaixo)` : `${k + 1}º`) : (k === 0 ? '1º (esquerda)' : k === n - 1 ? `${k + 1}º (direita)` : `${k + 1}º`);
    corpo = `<p class="dica" style="margin-top:0">Dividido na ${alt ? 'altura (prateleira fixa entre as partes)' : 'largura (divisória entre as partes)'}.
      Digite só as medidas que importam; as vazias dividem o resto (número cinza).</p>
      <div class="amb-partes">${v.filhos.map((f, k) => `<div class="campo"><label>${nomeParte(k)} ${alt ? 'altura' : 'largura'}</label>
        <div class="amb-linha amb-med">${DESENHOS[`parte:${alt ? 'h' : 'v'}:${Math.min(k, 2)}:${Math.min(n, 3)}`] || ''}${inp('data-tam', k, v.tam[k] > 0 ? v.tam[k] : '', mm(lens[k]))}<button class="pequeno" data-ir="${f.id}">Editar</button></div></div>`).join('')}</div>
      ${true ? `<div class="amb-campos">
        ${deFora ? `<p class="dica largo" style="grid-column:1/-1;margin:0">${m.correr ? 'As folhas de correr do módulo cobrem a frente toda (veja em Portas de correr, no módulo).' : 'Um vão de fora já tem frente inteira cobrindo este.'}</p>` : cartoes(`Frentes das partes (${alt ? 'de cima a baixo' : 'de um lado ao outro'})`, V, 'inteira', semCorrer(semPortaLarga({ sep: 'Separadas (cada parte a sua)', porta: '1 porta inteira', '2portas': '2 portas inteiras', correr: 'Correr inteira' }, reg, v.inteira), v.inteira), v.inteira || 'sep')}
        ${['porta', '2portas'].includes(v.inteira) ? cartoes('Material da porta', V, 'vidro', { nao: 'MDF', perfil: 'Perfil de alumínio com vidro' }, v.vidro === 'perfil' ? 'perfil' : 'nao') : ''}
        ${v.inteira === 'porta' ? cartoes('Dobradiça do lado', V, 'ladoDob', { E: 'Esquerdo', D: 'Direito' }, v.ladoDob === 'D' ? 'D' : 'E') : ''}
        ${v.inteira === 'correr' ? campoD('Folhas', sel_(V, 'folhas', { 2: '2', 3: '3', 4: '4' }, v.folhas || 2)) + correrCampos(v, m) : ''}
        ${['porta', '2portas', 'correr'].includes(v.inteira) ? puxVao(m, v) : ''}
      </div>` : ''}
      <div class="acoes" style="justify-content:flex-start">
        <button class="pequeno" id="vMais">+ 1 parte</button>${n > 2 ? '<button class="pequeno" id="vMenos">− 1 parte</button>' : ''}
        <button class="pequeno perigo" id="vJuntar">Desfazer divisão</button>
      </div>`;
  } else {
    const gav = v.frente === 'gavetas', dentroInteira = !!deFora;
    let alturas = '';
    if (gav && reg) {
      const capaH = M.montar(m, padrao).pecas.filter(p => p.vao === v.id && p.nome === 'Frente de gaveta');
      const hs = capaH.length ? capaH.map(p => p.y1 - p.y0) : [];
      const n = Math.max(1, Math.floor(v.gav || 1));
      alturas = `<p class="amb-sec" style="margin-top:6px">Altura de cada frente</p>
        <div class="amb-campos">${Array.from({ length: n }, (_, k) => {
          const nome = n === 1 ? 'Frente' : k === 0 ? '1ª (em cima)' : k === n - 1 ? `${k + 1}ª (embaixo)` : `${k + 1}ª`;
          return campoD(nome, inp('data-gal', k, v.gAlturas?.[k] > 0 ? v.gAlturas[k] : '', hs[k] ? mm(hs[k]) : ''), 'gal');
        }).join('')}</div>`;
    }
    corpo = `<div class="amb-dividir">
        <span>Dividir em</span>${sel_('id', 'vN', { 2: '2', 3: '3', 4: '4', 5: '5', 6: '6' }, 2)}
        <button class="pequeno" id="vAlt" title="Prateleiras fixas entre as partes">na altura</button>
        <button class="pequeno" id="vLarg" title="Divisórias entre as partes">na largura</button>
      </div>
      ${!!deFora ? `<p class="dica">${m.correr ? 'A frente é a das folhas de correr do módulo' : 'A frente deste vão é a inteira do vão de fora'}; aqui vale só o que vai dentro.</p>` : ''}
      ${secV('Prateleiras', '', blocoPrat(v, reg, gav))}
      ${secV('Frente', `
        ${fora.length && !m.correr ? cartoes('Esta frente cobre', V, 'cobre', Object.fromEntries([['so', 'Só esta parte'], ...fora.map((a, k) => {
          const ra = regs.find(g => g.id === a.id), tam = ra ? ` (${mm(ra.x1 - ra.x0)} × ${mm(ra.y1 - ra.y0)})` : '';
          return [`${a.div}${k}`, `Junto com ${a.div === 'h' ? 'as partes de cima e de baixo' : 'as partes do lado'}${tam}`];
        })]), deFora ? `${deFora.div}${fora.indexOf(deFora)}` : 'so') : ''}
        ${!!deFora ? cartoes('Dentro', V, 'frente', { nenhuma: 'Prateleiras', gavetas: 'Gavetas embutidas' }, v.frente === 'gavetas' ? 'gavetas' : 'nenhuma', 'dentroInt') : cartoes('Frente', V, 'frente', semCorrer(semPortaLarga({ nenhuma: 'Sem frente', porta: '1 porta', '2portas': '2 portas', gavetas: 'Gavetas', correr: 'Porta de correr', basculante: 'Basculante', tempero: 'Porta-tempero', lixeira: 'Lixeira deslizante' }, reg, v.frente), v.frente), v.frente)}
        ${gav && !(!!deFora) ? cartoes('Gaveta', V, 'gEmb', { nao: 'Externa (com frente)', sim: 'Embutida (atrás da porta)' }, v.gEmb === 'sim' ? 'sim' : 'nao') : ''}
        ${gav ? campoD('Quantas gavetas', inp(V, 'gav', v.gav)) : ''}
        ${v.frente === 'correr' ? campoD('Folhas', sel_(V, 'folhas', { 2: '2', 3: '3', 4: '4' }, v.folhas || 2)) + correrCampos(v, m) : ''}
        ${['porta', '2portas', 'correr', 'basculante'].includes(v.frente) ? campoD('Gavetas internas', inp(V, 'gInt', v.gInt || 0)) : ''}
        ${(['porta', '2portas', 'correr', 'basculante'].includes(v.frente) && v.gInt > 0) || (gav && (v.gEmb === 'sim' || dentroInteira)) ? campoD('Altura de cada gaveta interna (bandeja: 100)', inp(V, 'gIntAlt', v.gIntAlt || '', `${mm(M.cfg(m, padrao).gIntAlt)} (padrão)`)) : ''}
        ${['porta', '2portas'].includes(v.frente) && !(!!deFora) ? cartoes('Material da porta', V, 'vidro', { nao: 'MDF', perfil: 'Perfil de alumínio com vidro' }, v.vidro === 'perfil' ? 'perfil' : 'nao') : ''}
        ${v.frente === 'porta' ? cartoes('Dobradiça do lado', V, 'ladoDob', { E: 'Esquerdo', D: 'Direito' }, M.ladoDobDe(v, m)) : ''}
        ${['porta', '2portas', 'basculante'].includes(v.frente) ? cartoes('Dobradiça', V, 'dob', { auto: 'Automática', reta: 'Reta', curva: 'Curva', supercurva: 'Super curva', 165: 'Abre 165°' }, v.dob || 'auto') : ''}
        ${v.frente === 'basculante' ? cartoes('Pistão', V, 'semPistao', { nao: 'Com pistão', sim: 'Sem pistão (resolvo por fora)' }, v.semPistao === 'sim' ? 'sim' : 'nao') : ''}
        ${v.frente === 'basculante' && v.semPistao !== 'sim' ? escolha('Ângulo de abertura', 'pistaoAng', v.pistaoAng, M.cfg(m, padrao).pistaoAng, { 75: '75°', 90: '90°', 110: '110°' }, `data-vcampo="pistaoAng"`) : ''}
        ${v.frente === 'basculante' && M.montar(m, padrao).pecas.find(p => p.vao === v.id && p.pistao)?.pistao.n === 1 ? cartoes('Pistão do lado', V, 'ladoPistao', { E: 'Esquerdo', D: 'Direito' }, v.ladoPistao === 'D' ? 'D' : 'E') : ''}
        ${v.frente === 'basculante' ? `<p class="dica largo" style="grid-column:1/-1;margin:0 0 6px">${M.montar(m, padrao).pecas.find(p => p.vao === v.id && p.pistao)?.pistao.texto || ''}</p>` : ''}`, alturas)}
      ${secV('Puxador', `
        ${v.frente !== 'nenhuma' && !dentroInteira ? puxVao(m, v, false) : ''}`)}
      ${secV('Cor da frente', ``)}
      ${secV('Dentro do vão', `
        ${!gav && !['tempero', 'lixeira'].includes(v.frente) ? cartoes('Dentro do vão', V, 'interno', { nenhum: 'Nada', cabideiro: 'Cabideiro', sapateira: 'Sapateira', aramado: 'Cesto aramado', colmeia: 'Colmeia', adega: 'Adega', pano: 'Porta-pano', eletro: 'Forno / micro-ondas' }, v.interno || 'nenhum') : ''}
        ${v.interno === 'pano' ? cartoes('Porta-pano do lado (olhando de frente)', V, 'ladoPano', { E: 'Esquerdo', D: 'Direito' }, v.ladoPano === 'E' ? 'E' : 'D') : ''}
        ${v.interno === 'sapateira' || v.interno === 'aramado' ? campo(v.interno === 'sapateira' ? 'Quantas sapateiras (0 = enche)' : 'Quantos cestos', inp(V, 'qtd', v.qtd || 0)) : ''}
        ${v.interno === 'colmeia' ? campoD('Colunas', inp(V, 'colX', v.colX || 3)) + campoD('Linhas', inp(V, 'colY', v.colY || 3))
          + cartoes('Peça inteira', V, 'colTipo', { div: 'Prateleiras inteiras (divisória repartida)', prat: 'Divisórias inteiras (prateleira repartida)' }, v.colTipo || 'div') : ''}
        ${v.interno === 'adega' ? campoD('Nicho de cada garrafa', inp(V, 'cel', v.cel || '', '100 (padrão)')) + (reg?.garrafas ? `<p class="dica largo" style="grid-column:1/-1;margin:0">${reg.garrafas} garrafas</p>` : '') : ''}
        ${v.interno === 'eletro' ? cartoes('Aparelho', V, 'eletro', { forno: 'Forno de embutir', micro: 'Micro-ondas de embutir' }, v.eletro || 'forno')
          + `<p class="dica largo" style="grid-column:1/-1;margin:0">Medida do nicho pedida no manual do aparelho (vazio = medida comum).</p>`
          + campoD('Nicho: largura', inp(V, 'eL', v.eL || '', mm(M.ELETRO[v.eletro || 'forno'].L))) + campoD('Nicho: altura', inp(V, 'eA', v.eA || '', mm(M.ELETRO[v.eletro || 'forno'].A))) + campoD('Nicho: profundidade', inp(V, 'eP', v.eP || '', mm(M.ELETRO[v.eletro || 'forno'].P))) : ''}`)}
      ${secV('LED', `
        ${gav ? '' : cartoes('LED embaixo da peça de cima', V, 'led', { nao: 'Sem', usinagem: 'Só a usinagem (canal)', perfil: 'Usinagem + perfil' }, v.led || 'nao')}`)}`;
  }
  box.innerHTML = `<div class="amb-vao-cab"><b>${titulo}</b><span class="dica">${tam}</span></div>
    ${raiz ? '' : '<button class="pequeno amb-subir" id="vSubir">↑ Vão de fora</button>'}${corpo}`;

  const redesenha = () => tudo();
  box.querySelectorAll('details[data-secv]').forEach(d => d.addEventListener('toggle', () => {
    if (d.open) secvFechadas.delete(d.dataset.secv); else secvFechadas.add(d.dataset.secv);
    localStorage.setItem(CHAVE_SECV, JSON.stringify([...secvFechadas]));
  }));
  box.querySelector('#vSubir')?.addEventListener('click', () => { selVao = ach.pai.id; tudo(); });
  box.querySelectorAll('[data-ir]').forEach(b => b.onclick = () => { selVao = b.dataset.ir; tudo(); });
  box.querySelectorAll('[data-tam]').forEach(el => el.addEventListener('change', () => {
    const t = [...(v.tam || [])], n = num(el.value); t[Number(el.dataset.tam)] = n > 0 ? n : null; v.tam = t; delete v.auto; redesenha();
  }));
  box.querySelectorAll('[data-pal]').forEach(el => el.addEventListener('change', () => {
    const t = [...(v.pAlturas || [])], n = num(el.value); t[Number(el.dataset.pal)] = n > 0 ? n : null; v.pAlturas = t; redesenha();
  }));
  box.querySelectorAll('[data-pmais]').forEach(b => b.onclick = () => {
    v.prat = Math.max(0, Math.floor(v.prat || 0) + Number(b.dataset.pmais)); v.pAlturas = (v.pAlturas || []).slice(0, v.prat + 1); redesenha();
  });
  box.querySelector('#pLimpar')?.addEventListener('click', () => { v.pAlturas = []; redesenha(); });
  box.querySelectorAll('[data-gal]').forEach(el => el.addEventListener('change', () => {
    const t = [...(v.gAlturas || [])], n = num(el.value); t[Number(el.dataset.gal)] = n > 0 ? n : null; v.gAlturas = t; redesenha();
  }));
  box.querySelectorAll('[data-vcampo]').forEach(el => el.addEventListener('change', () => {
    const k = el.dataset.vcampo;
    if (k === 'cobre') {
      // só esta parte: tira a frente inteira dos vãos de fora; junto: o vão de fora escolhido ganha a frente inteira
      // (1 porta até 700 de largura, senão 2) e fica selecionado para escolher o tipo
      fora.forEach(a => { if (['porta', '2portas', 'correr'].includes(a.inteira)) a.inteira = 'sep'; });
      if (el.value !== 'so') {
        const a = fora[Number(el.value.slice(1))], ra = regs.find(g => g.id === a.id);
        a.inteira = ra && ra.x1 - ra.x0 <= 700 ? 'porta' : '2portas'; selVao = a.id;
      }
      redesenha(); return;
    }
    v[k] = ['puxBorda', 'toque', 'puxUn', 'puxFuro', 'gEmb', 'inteira', 'abertura', 'frente', 'ladoDob', 'ladoPistao', 'semPistao', 'dob', 'interno', 'pistaoAng', 'colTipo', 'eletro', 'sistema', 'trilho', 'vidro', 'pratVidro', 'led', 'pModo', 'ladoPano'].includes(k) ? el.value : Math.max(k === 'gav' ? 1 : 0, Math.floor(num(el.value) || 0));
    if (k === 'gav') v.gAlturas = [];
    if (k === 'frente' || k === 'inteira') delete v.autoPortas;   // escolha do usuário: o sistema não troca mais
    if (k === 'prat') v.pAlturas = (v.pAlturas || []).slice(0, v.prat + 1);
    if (k === 'pModo') { delete v.pModo; if (el.value === 'auto') v.pAlturas = []; else v.pModo = 'medida'; }
    if (k === 'interno' && v.interno === 'giratoria') v.prat = 0;   // as bandejas ocupam o canto
    redesenha();
  }));
  const fazerDiv = (d) => {
    const n = Number(box.querySelector('#vN').value);
    // o conteúdo atual vai para a 1ª parte; as outras começam vazias
    const { prat, frente, gav, gAlturas, gInt, folhas, ladoDob, dob, interno, qtd } = v;
    const primeiro = M.novoVao({ prat, frente, gav, gAlturas, gInt, folhas, ladoDob, dob, interno, qtd });
    Object.assign(v, { div: d, filhos: [primeiro, ...Array.from({ length: n - 1 }, () => M.novoVao())], tam: [], prat: 0, frente: 'nenhuma', gInt: 0, interno: 'nenhum', qtd: 0 });
    selVao = v.id; redesenha();
  };
  box.querySelector('#vAlt')?.addEventListener('click', () => fazerDiv('h'));
  box.querySelector('#vLarg')?.addEventListener('click', () => fazerDiv('v'));
  box.querySelector('#vMais')?.addEventListener('click', () => { v.filhos.push(M.novoVao()); delete v.auto; redesenha(); });
  box.querySelector('#vMenos')?.addEventListener('click', () => { v.filhos.pop(); v.tam = v.tam.slice(0, v.filhos.length); delete v.auto; redesenha(); });
  box.querySelector('#vJuntar')?.addEventListener('click', async () => {
    if (!(await confirmar('O vão volta a ser um só. O que estiver dentro das partes (prateleiras, frentes, gavetas) some.', { titulo: 'Desfazer a divisão?', ok: 'Desfazer', perigo: true }))) return;
    Object.assign(v, { div: null, filhos: [], tam: [] }); redesenha();
  });
}

// bloco de prateleiras do vão final: quantidade com − / +, espaços iguais (automático) ou a medida de cada espaço
function blocoPrat(v, reg, gav) {
  const V = 'data-vcampo';
  if (gav) return '<p class="dica" style="margin:4px 0">Vão com gavetas: sem prateleiras. Para pôr prateleiras, escolha outra frente (sem frente, porta…).</p>';
  const ocupa = { tempero: 'O porta-tempero', lixeira: 'A lixeira deslizante' }[v.frente] || { colmeia: 'A colmeia', adega: 'A adega', eletro: 'O forno / micro-ondas', giratoria: 'A bandeja giratória' }[v.interno];
  if (ocupa) return `<p class="dica" style="margin:4px 0">${ocupa} ocupa o vão todo: sem prateleiras.</p>`;
  const n = Math.max(0, Math.floor(v.prat || 0));
  const medida = v.pModo === 'medida' || (v.pAlturas || []).some(h => h > 0);
  const hs = (reg?.alturas || []).map(([a, b]) => b - a).reverse();   // o 1º é o de cima
  let espacos = '';
  if (n && medida) {
    espacos = `<p class="dica" style="margin:4px 0">Digite a medida livre de cada espaço, de cima para baixo. Os que ficarem em branco repartem o que sobra.</p>
      <div class="amb-campos">${Array.from({ length: n + 1 }, (_, k) => {
        const nome = k === 0 ? '1º espaço (em cima)' : k === n ? `${k + 1}º (embaixo)` : `${k + 1}º espaço`;
        return campoD(nome, inp('data-pal', k, v.pAlturas?.[k] > 0 ? v.pAlturas[k] : '', hs[k] ? mm(hs[k]) : ''), 'pal');
      }).join('')}</div>
      ${(v.pAlturas || []).some(h => h > 0) ? '<div class="acoes" style="justify-content:flex-start;margin:0"><button class="pequeno" id="pLimpar">Limpar medidas</button></div>' : ''}`;
  } else if (n && hs.length) espacos = `<p class="dica" style="margin:4px 0">${n + 1} espaços iguais de ${mm(hs[0])} mm.</p>`;
  return `<div class="amb-prat">
    <div class="amb-dividir"><b>Prateleiras soltas</b>
      <button class="pequeno" data-pmais="-1" ${n ? '' : 'disabled'} title="Tirar uma prateleira">−</button>
      ${inp(V, 'prat', n).replace('<input', '<input style="width:56px;text-align:center"')}
      <button class="pequeno" data-pmais="1" title="Pôr mais uma prateleira">+</button></div>
    ${n ? `<div class="amb-campos">${cartoes('Espaço entre as prateleiras', V, 'pModo', { auto: 'Iguais (automático)', medida: 'Medida de cada espaço' }, medida ? 'medida' : 'auto')}
      ${cartoes('Prateleiras de', V, 'pratVidro', { nao: 'MDF', sim: 'Vidro 8 mm' }, v.pratVidro === 'sim' ? 'sim' : 'nao')}</div>` : ''}
    ${espacos}</div>`;
}

// ---------- Lista de peças ----------
let pecasPdf = '';   // tabela completa, para a Vista 2D / PDF
function desenharPecas() {
  const linhas = [], curtas = [], area = {}, fita = {}, ferr = [], ferrMod = [];
  ambiente.forEach((m, i) => {
    const nome = `${i + 1} · ${m.nome}`;
    const pr = problemas(m);
    if (pr.length) { linhas.push(`<tr><td>${nome}</td><td colspan="6" class="erro">${pr.join(' ')}</td></tr>`); curtas.push(`<tr class="mod"><td colspan="4">${nome}</td></tr><tr><td colspan="4" class="erro">${pr.join(' ')}</td></tr>`); return; }
    const grupos = new Map();
    for (const p of M.montar(m, padrao).pecas.filter(p => !p.so3d)) {
      const { c, l } = M.medidas(p), k = [p.nome, c, l, p.esp, p.cor, p.fitaCor, M.textoFita(p), p.fitaEsp, p.veio ? 1 : 0, p.obs || ''].join('|');
      const g = grupos.get(k) || { ...p, fita: M.textoFita(p), c, l, qtd: 0 };
      g.qtd++; grupos.set(k, g);
      const ka = `${nomeCor(p.cor)}|${p.esp}`;
      area[ka] = (area[ka] || 0) + (c * l) / 1e6;
      const mf = M.metrosFita(p, c, l);
      if (mf) { const kf = `${nomeCor(p.fitaCor)}|${p.fitaEsp}`; fita[kf] = (fita[kf] || 0) + mf; }
    }
    const fm = M.ferragens(m, padrao);
    fm.forEach(t => ferr.push(`${nome}: ${t}`));
    if (fm.length) ferrMod.push(`<h4>${nome}</h4><ul>${fm.map(t => `<li>${t}</li>`).join('')}</ul>`);
    curtas.push(`<tr class="mod"><td colspan="4">${nome}</td></tr>`, ...[...grupos.values()].map(g => `<tr><td>${g.nome}<small>${nomeCor(g.cor)}${g.veio ? ' · veio no comprimento' : ''}${g.fita ? ` · fita ${g.fita}, ${String(g.fitaEsp).replace('.', ',')} mm${g.fitaCor !== g.cor ? `, ${nomeCor(g.fitaCor)}` : ''}` : ' · sem fita'}</small>${g.obs ? `<small>${g.obs}</small>` : ''}</td>
      <td class="num">${g.qtd}</td><td class="num">${mm(g.c)} × ${mm(g.l)}</td><td class="num">${mm(g.esp)}</td></tr>`));
    [...grupos.values()].forEach((g, j) => linhas.push(`<tr><td>${j ? '' : nome}</td><td>${g.nome}${g.obs ? `<br><span class="dica">${g.obs}</span>` : ''}</td><td class="num">${g.qtd}</td>
      <td class="num">${mm(g.c)} × ${mm(g.l)}</td><td class="num">${mm(g.esp)}</td><td>${nomeCor(g.cor)}${g.veio ? '<br><span class="dica">veio no comprimento</span>' : ''}</td><td>${g.fita ? `${g.fita} · ${String(g.fitaEsp).replace('.', ',')} mm${g.fitaCor !== g.cor ? ` · ${nomeCor(g.fitaCor)}` : ''}` : '—'}</td></tr>`));
  });
  const m2 = (n) => n.toFixed(2).replace('.', ',');
  const porCor = (obj, un, fe) => Object.entries(obj).map(([k, n]) => { const [c, e] = k.split('|'); return { c, e: Number(e), n }; })
    .sort((a, b) => a.c.localeCompare(b.c, 'pt-BR') || a.e - b.e).map(x => `<tr><td>${x.c}</td><td class="num">${String(x.e).replace('.', ',')} mm</td><td class="num">${m2(x.n)} ${un}</td></tr>`).join('');
  const dicaLado = '<p class="dica" style="margin:0 0 8px">Esquerda e direita: sempre de quem olha o móvel de frente, como aparece no 3D. É assim que monta. Madeirado: a primeira medida é no sentido do veio.</p>';
  const resumo = Object.keys(area).length ? `<h3 class="amb-tit" style="margin-top:14px">Chapa e fita por cor</h3>
    <div style="display:flex;gap:28px;flex-wrap:wrap">
      <table><thead><tr><th>Chapa</th><th class="num">Esp.</th><th class="num">Área</th></tr></thead><tbody>${porCor(area, 'm²')}</tbody></table>
      ${Object.keys(fita).length ? `<table><thead><tr><th>Fita</th><th class="num">Esp.</th><th class="num">Metros</th></tr></thead><tbody>${porCor(fita, 'm')}</tbody></table>` : ''}
    </div><p class="dica">Área e metros das peças, sem perda de corte nem sobra de fita.</p>` : '';
  pecasPdf = `${dicaLado}<table><thead><tr><th>Módulo</th><th>Peça</th><th class="num">Qtd</th><th class="num">Medida (mm)</th><th class="num">Esp.</th><th>Cor</th><th>Fita de borda</th></tr></thead>
    <tbody>${linhas.join('')}</tbody></table>
    ${resumo}
    ${ferr.length ? `<h3 class="amb-tit" style="margin-top:14px">Ferragens</h3><ul class="dica" style="margin:0;padding-left:18px">${ferr.map(t => `<li>${t}</li>`).join('')}</ul>` : ''}`;
  const vazio = '<p class="dica" style="margin:0">Adicione um módulo para ver a lista.</p>';
  $('ambPecas').innerHTML = curtas.length ? `${dicaLado}<table><thead><tr><th>Peça</th><th class="num">Qtd</th><th class="num">Medida (mm)</th><th class="num">Esp.</th></tr></thead><tbody>${curtas.join('')}</tbody></table>${resumo}` : vazio;
  $('ambFerragens').innerHTML = ferrMod.join('') || (ambiente.length ? '<p class="dica" style="margin:0">Nenhuma ferragem nos móveis do ambiente.</p>' : vazio);
}

// reEditor = false quando a mudança veio de um campo do módulo (não redesenha os campos, para não perder o foco)
function tudo(reEditor = true) {
  salvar();
  desenharLista();
  if (reEditor) desenharEditor(); else desenharVao();
  const m = modAtual();
  if ($('ambErro')) $('ambErro').textContent = m ? problemas(m).join(' ') : '';
  desenharPecas();
  if (iniciado) desenhar3d();
  barraPeca();
}

// ---------- Adicionar módulo: biblioteca por categoria, cada módulo com a imagem dele ----------
// a imagem sai do próprio modelo (vista de frente das peças montadas), então sempre bate com o que entra no ambiente
const COR_MINI = { porta: ['#d9b48a', '#8a6440'], metal: ['#6b6b6b', '#4a4a4a'], tamp: ['#e9dcc6', '#8a6440'] };
function miniatura(m) {
  const pc = M.montar(m, padrao).pecas;
  const W = 100, H = 74, pad = 4, esc = Math.min((W - 2 * pad) / m.L, (H - 2 * pad) / m.A);
  const ox = (W - m.L * esc) / 2, oy = (H - m.A * esc) / 2;
  const r = (p) => { const [f, s] = COR_MINI[p.cls] || ['#f3ead9', '#8a6440'];
    return `<rect x="${(ox + p.x0 * esc).toFixed(1)}" y="${(oy + (m.A - p.y1) * esc).toFixed(1)}" width="${Math.max(.6, (p.x1 - p.x0) * esc).toFixed(1)}" height="${Math.max(.6, (p.y1 - p.y0) * esc).toFixed(1)}" fill="${f}" stroke="${s}" stroke-width=".5"/>`; };
  // de trás para a frente: o que fica na frente cobre o de trás
  return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true">${[...pc].sort((a, b) => a.z1 - b.z1).map(r).join('')}</svg>`;
}
// "Meus modelos": módulos que o usuário salvou para reaproveitar. Ficam no banco (servem em qualquer computador);
// sem o banco (sem internet ou sem a atualização 18 rodada), ficam neste navegador. A cópia local continua como reserva.
const CHAVE_MEUS = 'ambiente3d.meusModelos';
let meus = lerJson(CHAVE_MEUS, []), buscaAdd = '', meusNoBanco = false;
const salvarMeus = () => localStorage.setItem(CHAVE_MEUS, JSON.stringify(meus));
async function carregarMeus() {
  if (!window.Banco?.modelosAmbiente || !(await window.Banco.sessao?.().catch(() => null))) return;
  try {
    const banco = await window.Banco.modelosAmbiente();
    // o que só existe neste navegador (salvo antes do banco) sobe uma vez
    const nomes = new Set(banco.map(x => x.mod.nome));
    for (const x of meus.filter(x => !nomes.has(x.mod.nome))) { await window.Banco.salvarModeloAmbiente(x.mod); banco.push(x); }
    meus = banco.sort((a, b) => a.mod.nome.localeCompare(b.mod.nome, 'pt-BR'));
    meusNoBanco = true; salvarMeus(); desenharAdd();
  } catch { /* sem a tabela ou sem conexão: segue com os do navegador */ }
}
const cartaoMod = (attr, m, sub, extra = '') => `<div class="amb-mod">${extra}<button type="button" ${attr} title="Adicionar ${m.nome}">${miniatura(m)}<span>${m.nome}</span><small>${sub}</small></button></div>`;
function desenharAdd() {
  const cart = (g) => Object.entries(M.MODELOS).filter(([, t]) => (t.grupo || 'giro') === g).map(([k, t]) => cartaoMod(`data-tipo="${k}"`, M.novoModulo(k, 15), t.dica)).join('');
  $('ambAdd').innerHTML = `<p class="amb-sec" style="margin-top:8px">Portas de giro (ou sem porta)</p>
    <p class="dica" style="margin:-4px 0 6px">Escolha a caixa; portas, gavetas e divisões você monta no módulo, do jeito que quiser. Passou de 1000 de largura, o sistema já divide e ajusta as portas.</p>
    <div class="amb-mods">${cart('giro')}</div>
    <p class="amb-sec" style="margin-top:12px">Portas de correr</p>
    <p class="dica" style="margin:-4px 0 6px">As folhas cobrem a frente toda e correm dentro da profundidade do móvel; dentro você monta divisões, prateleiras e gavetas internas.</p>
    <div class="amb-mods">${cart('correr')}</div>
    <p class="amb-sec" style="margin-top:12px">Partes avulsas e outros móveis</p>
    <div class="amb-mods">${cart('avulso')}</div>
    <p class="amb-sec" style="margin-top:12px">Meus modelos${meus.length ? ` (${meus.length})` : ''}</p>
    ${meus.length > 6 ? `<input type="search" id="ambBusca" placeholder="Procurar nos meus modelos" value="${buscaAdd}">` : ''}
    <div class="amb-mods" id="ambMeus"></div>`;
  $('ambAdd').querySelectorAll('[data-tipo]').forEach(b => b.onclick = () => entrar(M.novoModulo(b.dataset.tipo, espPadrao())));
  if ($('ambBusca')) $('ambBusca').oninput = (ev) => { buscaAdd = ev.target.value; listarMeus(); };
  listarMeus();
}
function entrar(m) { herdarCores(ambiente[ambiente.length - 1], m); ambiente.push(m); selPeca = null; sel = ambiente.length - 1; selVao = m.vao.id; tudo(); enquadrar(); }
function listarMeus() {
  const b = semAcento(buscaAdd.trim()).split(/\s+/).filter(Boolean);
  const lista = meus.map((x, i) => [x, i]).filter(([x]) => b.every(p => semAcento(x.mod.nome).includes(p)));
  $('ambMeus').innerHTML = !meus.length
    ? '<p class="dica" style="grid-column:1/-1;margin:0">Monte um módulo do jeito que você usa e clique em "Salvar em meus modelos" no módulo selecionado. Ele aparece aqui para usar de novo.</p>'
    : lista.map(([x, i]) => cartaoMod(`data-meu="${i}"`, x.mod, `${x.mod.L} × ${x.mod.A} × ${x.mod.P}`, `<button type="button" class="amb-mod-x" data-tirar="${i}" title="Tirar de meus modelos">×</button>`)).join('')
      || '<p class="dica" style="grid-column:1/-1;margin:0">Nenhum modelo com esse nome.</p>';
  $('ambMeus').querySelectorAll('[data-meu]').forEach(el => el.onclick = () => {
    const c = JSON.parse(JSON.stringify(meus[el.dataset.meu].mod)); c.vao = M.clonarVao(c.vao); entrar(c);
  });
  $('ambMeus').querySelectorAll('[data-tirar]').forEach(el => el.onclick = async () => {
    const x = meus[el.dataset.tirar];
    if (!await confirmar(`"${x.mod.nome}" sai de meus modelos. Os módulos que já estão no ambiente continuam.`, { titulo: 'Tirar o modelo?', ok: 'Tirar', perigo: true })) return;
    if (meusNoBanco) { try { await window.Banco.excluirModeloAmbiente(x.mod.nome); } catch (e) { avisar(e.message, 'Não deu para tirar'); return; } }
    meus.splice(Number(el.dataset.tirar), 1); salvarMeus(); desenharAdd();
  });
}
async function salvarMeuModelo(m) {
  const mod = JSON.parse(JSON.stringify(m)), i = meus.findIndex(x => x.mod.nome === mod.nome);
  if (i >= 0 && !await confirmar(`Já existe "${mod.nome}" em meus modelos. Ele é trocado por este. (Para guardar os dois, mude o nome do módulo antes.)`, { titulo: 'Substituir o modelo?', ok: 'Substituir' })) return;
  if (meusNoBanco) { try { await window.Banco.salvarModeloAmbiente(mod); } catch (e) { avisar(e.message, 'Não deu para salvar'); return; } }
  if (i >= 0) meus[i] = { mod }; else meus.push({ mod });
  salvarMeus(); desenharAdd();
  avisar(`"${mod.nome}" está em meus modelos, no Adicionar módulo${meusNoBanco ? ' (em qualquer computador)' : ' (só neste navegador: o banco não respondeu)'}.`, 'Modelo salvo');
}

// ---------- Projetos: número único, salvos no banco (supabase/19-projetos-ambiente.sql) ----------
// Salva sozinho. O projeto ganha número quando entra o primeiro móvel. Sem conexão, fica neste navegador e sobe depois.
let projBanco = null, projEstado = '', projErro = '', projEspera = 0, gravando = null, projParado = false;
const dadosProjeto = () => ({ versao: 1, ambiente, sala, padrao });
function mudouProjeto() {
  proj.sujo = true;
  guardarAqui();
  agendarGravacao();
  if ($('projSt')) barraProjeto();
}
function agendarGravacao(ms = 1500) {
  clearTimeout(projEspera);
  if (!projBanco || projParado || (!proj.numero && !ambiente.length)) return;
  projEspera = setTimeout(gravarProjeto, ms);
}
// imagem do cartão: o ambiente visto de frente, sem cotas e sem seleção
function fotoProjeto() {
  if (!iniciado || !ambiente.length || !renderer.domElement.width) return null;
  const antes = [sel, selVao, selPeca, mostrarMedidas, mostrarInternas, raioX, mostrarPortas], cam = camera.position.clone(), alvo = controles.target.clone();
  try {
    sel = -1; selVao = selPeca = null; mostrarMedidas = mostrarInternas = raioX = false; mostrarPortas = true;
    desenhar3d(); enquadrar(); camera.position.sub(controles.target).multiplyScalar(1.35).add(controles.target); camera.updateMatrixWorld(); paredesVisiveis(); renderer.render(cena, camera);
    const o = renderer.domElement, c = document.createElement('canvas'); c.width = 460; c.height = 300;
    const k = Math.max(c.width / o.width, c.height / o.height), x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(o, (c.width - o.width * k) / 2, (c.height - o.height * k) / 2, o.width * k, o.height * k);
    return c.toDataURL('image/jpeg', 0.75);
  } catch { return null; }
  finally {
    [sel, selVao, selPeca, mostrarMedidas, mostrarInternas, raioX, mostrarPortas] = antes;
    camera.position.copy(cam); controles.target.copy(alvo); controles.update(); desenhar3d();
  }
}
// uma gravação por vez; o que mudar no meio vai na próxima. Devolve true se ficou tudo no banco
async function gravarProjeto() {
  clearTimeout(projEspera);
  if (gravando) { await gravando; if (!proj.sujo) return true; }
  if (!projBanco || projParado) return false;
  if (!proj.sujo || (!proj.numero && !ambiente.length)) return true;
  if (!controles.enabled) { agendarGravacao(); return false; }   // está arrastando um móvel
  const meta = proj;
  const vez = (async () => {
    projEstado = 'salvando'; barraProjeto();
    const imagem = fotoProjeto(), conteudo = { dados: copia(dadosProjeto()), modulos: ambiente.length, ...(imagem || !ambiente.length ? { imagem } : {}) };
    meta.sujo = false;
    try {
      const r = await J.gravar(projBanco, meta, conteudo);
      if (r.estado === 'salvo') { projEstado = 'salvo'; projErro = ''; }
      else { meta.sujo = true; projParado = true; projEstado = 'parado'; return r; }
    } catch (e) { meta.sujo = true; projEstado = 'erro'; projErro = e.message; }
    return null;
  })();
  gravando = vez;
  const r = await vez; gravando = null;
  if (meta !== proj) return !meta.sujo;
  guardarAqui(); barraProjeto();
  if (r) { resolverConflito(r); return false; }
  if (proj.sujo) agendarGravacao(projEstado === 'erro' ? 20000 : 1500);
  return !proj.sujo;
}
async function resolverConflito(r) {
  if (r.estado === 'sumiu') {
    const v = await confirmar(`O projeto nº ${proj.numero} foi excluído em outro lugar. O que está nesta tela pode ser salvo como um projeto novo, com outro número.`, { titulo: 'Projeto excluído', ok: 'Salvar como novo' });
    if (v) { Object.assign(proj, { chave: J.novaChave(), numero: null, rev: 0, tentativa: null }); projParado = false; guardarAqui(); gravarProjeto(); }
    return;
  }
  const v = await janela({ titulo: 'Projeto mudado em outro lugar', texto: `O projeto nº ${proj.numero} foi salvo em outro computador ou em outra aba enquanto estava aberto aqui.\nQual versão fica?`, ok: 'Abrir a do outro lugar', outro: 'Ficar com a desta tela', cancelar: 'Decidir depois' });
  if (v === 'outro') { proj.rev = r.banco.rev; projParado = false; gravarProjeto(); }
  else if (v) colocarProjeto(r.banco);
}
// põe um projeto do banco na tela
function colocarProjeto(l) {
  const d = l.dados || {};
  proj = { chave: l.chave, numero: l.numero, rev: l.rev, nome: l.nome, cliente: l.cliente, sujo: false };
  ambiente = migrarModulos(copia(d.ambiente || [])); sala = S.migrarSala(d.sala || null); padrao = lerPadrao(copia(d.padrao || fabrica));
  projEstado = 'salvo';
  trocouProjeto();
}
function trocouProjeto() {
  clearTimeout(projEspera);
  padraoAntes = copia(padrao); projParado = false; projErro = '';
  historico.length = refazerLista.length = 0; estadoAtual = fotoSalva = null; ultimaMudanca = 0;   // desfazer não volta para o outro projeto
  sel = 0; selVao = ambiente[0]?.vao?.id || null; selPeca = null;
  desenharPadrao(); desenharSala(); desenharAdd(); tudo(); botoesDesfazer(); enquadrar(); barraProjeto();
}
// antes de sair do projeto aberto: garante que está no banco
async function podeSair() {
  if (gravando) await gravando;
  if (!proj.sujo || (!proj.numero && !ambiente.length)) return true;
  if (await gravarProjeto()) return true;
  return confirmar(`"${J.nomeDe(proj)}" tem mudanças que ainda não foram para o banco${projErro ? ` (${projErro})` : ''}. Se sair agora, elas se perdem.`, { titulo: 'Sair sem salvar?', ok: 'Sair e perder', perigo: true });
}
async function novoProjeto() {
  if (!await podeSair()) return;
  proj = J.novoMeta(); ambiente = []; sala = S.migrarSala(null); padrao = copia(fabrica); projEstado = '';
  trocouProjeto();
  $('ambProjetos').classList.add('oculto');
  document.querySelector('[data-grupo=add]').open = true;
  $('projNome')?.focus();
}
async function abrirProjeto(numero) {
  if (numero === proj.numero && !projParado) { $('ambProjetos').classList.add('oculto'); return; }
  if (!await podeSair()) return;
  try {
    const l = await projBanco.projeto(numero);
    if (!l) { avisar('Esse projeto foi excluído em outro lugar.', 'Projeto não encontrado'); mostrarProjetos(); return; }
    colocarProjeto(l);
    $('ambProjetos').classList.add('oculto');
  } catch (e) { avisar(e.message, 'Não deu para abrir'); }
}
async function duplicarProjeto(numero) {
  if (numero === proj.numero) await gravarProjeto();
  try {
    const l = await projBanco.projeto(numero);
    if (!l) { mostrarProjetos(); return; }
    await projBanco.criarProjeto({ chave: J.novaChave(), gravacao: J.novaChave(), nome: `${l.nome} (cópia)`, cliente: l.cliente, modulos: l.modulos, imagem: l.imagem, dados: l.dados });
  } catch (e) { avisar(e.message, 'Não deu para duplicar'); }
  mostrarProjetos();
}
async function excluirProjeto(l) {
  if (!await confirmar(`O projeto nº ${l.numero}, "${l.nome}"${l.cliente ? `, de ${l.cliente}` : ''}, com ${l.modulos} ${l.modulos === 1 ? 'módulo' : 'módulos'}, é apagado de vez. Não dá para recuperar.`, { titulo: 'Excluir o projeto?', ok: 'Excluir', perigo: true })) return;
  const daTela = l.numero === proj.numero;
  if (daTela) { clearTimeout(projEspera); projParado = true; if (gravando) await gravando; }
  try { await projBanco.excluirProjeto(l.numero); }
  catch (e) { if (daTela) projParado = false; avisar(e.message, 'Não deu para excluir'); return; }
  if (daTela) { proj = J.novoMeta(); ambiente = []; sala = S.migrarSala(null); padrao = copia(fabrica); projEstado = ''; trocouProjeto(); }
  mostrarProjetos();
}
let listaProj = [];
const dataHora = (t) => new Date(t).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
async function mostrarProjetos() {
  $('ambProjetos').classList.remove('oculto');
  if (!listaProj.length) $('projLista').innerHTML = '<p class="dica">Carregando…</p>';
  try { listaProj = await projBanco.projetos(); listarProjetos(); }
  catch (e) { $('projLista').innerHTML = `<p class="erro">${escH(e.message)}</p>`; }
}
function listarProjetos() {
  const b = semAcento($('projBusca').value).split(/\s+/).filter(Boolean), o = $('projOrdem').value;
  const ls = listaProj.filter(l => b.every(t => semAcento(`${l.numero} ${l.nome} ${l.cliente}`).includes(t)))
    .sort((x, y) => (o === 'az' ? x.nome.localeCompare(y.nome, 'pt-BR', { numeric: true }) : (o === 'velho' ? 1 : -1) * (new Date(x.atualizado_em) - new Date(y.atualizado_em))));
  $('projLista').innerHTML = ls.map(l => `<div class="proj-card${l.numero === proj.numero ? ' aberto' : ''}">
      <button type="button" class="proj-img" data-abrir="${l.numero}" aria-label="Abrir ${escH(l.nome)}"${/^data:image\/jpeg;base64,[\w+/=]+$/.test(l.imagem || '') ? ` style="background-image:url(${l.imagem})"` : ''}></button>
      <div class="proj-info"><b>${escH(l.nome)}</b>nº ${l.numero} · ${l.cliente ? escH(l.cliente) : 'sem cliente'}<br><span>${l.modulos} ${l.modulos === 1 ? 'módulo' : 'módulos'} · ${dataHora(l.atualizado_em)}${l.numero === proj.numero ? ' · aberto agora' : ''}</span></div>
      <div class="proj-bts"><button type="button" class="pequeno primario" data-abrir="${l.numero}">Abrir</button><button type="button" class="pequeno" data-dup="${l.numero}">Duplicar</button><button type="button" class="pequeno perigo" data-exc="${l.numero}">Excluir</button></div></div>`).join('')
    || `<p class="dica">${listaProj.length ? 'Nenhum projeto com essa busca.' : 'Nenhum projeto salvo ainda. Ele é salvo sozinho quando entra o primeiro móvel.'}</p>`;
}
// quadro do projeto no topo do menu
function barraProjeto() {
  const el = $('ambProjeto'), foco = el.contains(document.activeElement) ? document.activeElement.id : null;
  const t = !projBanco ? 'só neste navegador' : projEstado === 'salvando' ? 'Salvando…' : projEstado === 'erro' ? 'Não salvou no banco' : projEstado === 'parado' ? 'Parou de salvar' : proj.sujo && (proj.numero || ambiente.length) ? 'Salvando…' : proj.numero ? 'Salvo' : 'Salva quando entrar um móvel';
  const ruim = ['erro', 'parado'].includes(projEstado);
  if (!$('projNome')) {
    el.innerHTML = `<div class="proj-topo"><b id="projNum"></b><small id="projSt" role="status"></small></div>
      <div class="proj-campos"><div class="campo"><label for="projNome">Nome do projeto</label><input id="projNome" maxlength="120" placeholder="Projeto sem nome"></div>
      <div class="campo"><label for="projCli">Cliente</label><input id="projCli" maxlength="120" placeholder="Sem cliente"></div></div>
      <div id="projAviso"></div><div class="proj-bts"><button type="button" class="pequeno" id="projAbrir">Meus projetos</button><button type="button" class="pequeno" id="projNovo">Novo projeto</button></div>`;
    $('projNome').oninput = (ev) => { proj.nome = ev.target.value; mudouProjeto(); barraProjeto(); };
    $('projCli').oninput = (ev) => { proj.cliente = ev.target.value; mudouProjeto(); barraProjeto(); };
    $('projAbrir').onclick = mostrarProjetos;
    $('projNovo').onclick = $('projNovo2').onclick = novoProjeto;
    $('projFechar').onclick = () => $('ambProjetos').classList.add('oculto');
    $('projBusca').oninput = $('projOrdem').onchange = listarProjetos;
    $('projLista').onclick = (ev) => {
      const b = ev.target.closest('button'); if (!b) return;
      if (b.dataset.abrir) abrirProjeto(Number(b.dataset.abrir));
      else if (b.dataset.dup) { b.disabled = true; duplicarProjeto(Number(b.dataset.dup)); }
      else if (b.dataset.exc) excluirProjeto(listaProj.find(l => l.numero === Number(b.dataset.exc)));
    };
  }
  $('projNum').textContent = proj.numero ? `Projeto nº ${proj.numero}` : 'Projeto novo';
  $('projSt').textContent = t; $('projSt').classList.toggle('ruim', ruim); $('projSt').title = projErro;
  if (foco !== 'projNome') $('projNome').value = proj.nome === 'Projeto sem nome' ? '' : proj.nome || '';
  if (foco !== 'projCli') $('projCli').value = proj.cliente || '';
  $('projAbrir').disabled = !projBanco;
  const dif = !J.mesmoPadrao(padrao, fabrica);
  $('projAviso').innerHTML = (projEstado === 'erro' ? `<p class="erro" style="margin:0 0 8px">${escH(projErro)} O projeto está guardado neste navegador. <button type="button" class="pequeno" id="projTenta">Tentar agora</button></p>` : '')
    + (projEstado === 'parado' ? '<p class="erro" style="margin:0 0 8px">Este projeto mudou ou foi excluído em outro lugar. <button type="button" class="pequeno" id="projResolve">Resolver</button></p>' : '')
    + (dif ? '<p class="dica" style="margin:0 0 8px">Este projeto usa o padrão da fábrica de quando foi feito, diferente do atual. <button type="button" class="pequeno" id="projPadrao">Usar o padrão atual</button></p>' : '');
  if ($('projTenta')) $('projTenta').onclick = gravarProjeto;
  if ($('projResolve')) $('projResolve').onclick = () => { projParado = false; proj.sujo = true; gravarProjeto(); };
  if ($('projPadrao')) $('projPadrao').onclick = async () => {
    if (!await confirmar('As medidas e opções do padrão da fábrica de hoje passam a valer neste projeto. Os móveis podem mudar de medida. Dá para voltar com Desfazer.', { titulo: 'Usar o padrão atual?', ok: 'Usar o atual' })) return;
    padrao = copia(fabrica); padraoAntes = copia(padrao); desenharPadrao(); tudo(); barraProjeto();
  };
}
async function iniciarProjetos() {
  barraProjeto();
  window.addEventListener('online', () => { if (proj.sujo) gravarProjeto(); });
  window.addEventListener('beforeunload', (ev) => { if (projBanco && !projParado && (gravando || proj.sujo) && (proj.numero || ambiente.length)) ev.preventDefault(); });
  if (projBanco?.temProjetos && !(await projBanco.temProjetos().catch(() => true))) { projBanco = null; clearTimeout(projEspera); barraProjeto(); }   // sem a tabela: só neste navegador
  if (!projBanco) return;
  if (!proj.numero) {   // o que já estava montado neste navegador vira projeto
    if (ambiente.length) { proj.sujo = true; agendarGravacao(300); }
    else { try { listaProj = await projBanco.projetos(); if (listaProj.length && !ambiente.length) { listarProjetos(); $('ambProjetos').classList.remove('oculto'); } } catch { /* sem conexão: começa vazio */ } }
    return;
  }
  if (proj.sujo) { agendarGravacao(300); return; }
  // o projeto pode ter mudado em outro computador desde a última vez
  try {
    const l = await projBanco.projeto(proj.numero);
    if (proj.sujo) return;
    if (!l) { projParado = true; projEstado = 'parado'; proj.sujo = true; barraProjeto(); resolverConflito({ estado: 'sumiu' }); }
    else if (l.rev !== proj.rev) colocarProjeto(l);
  } catch (e) { projEstado = 'erro'; projErro = e.message; barraProjeto(); }
}
// banco de mentira para ?teste=1: guarda só neste navegador
function bancoDeTeste() {
  const K = 'ambiente3d.testeProjetos', ler = () => lerJson(K, []), por = (l) => localStorage.setItem(K, JSON.stringify(l)), agora = () => new Date().toISOString();
  return {
    projetos: async () => ler().map(({ dados, ...l }) => l).sort((a, b) => (a.atualizado_em < b.atualizado_em ? 1 : -1)),
    projeto: async (n) => ler().find(l => l.numero === n) || null,
    criarProjeto: async (p) => { const ls = ler(), l = ls.find(x => x.chave === p.chave) || { numero: Number(lerJson(K + '.n', 0)) + 1, rev: 1 }; if (!ls.includes(l)) { ls.push(l); localStorage.setItem(K + '.n', l.numero); } Object.assign(l, p, { atualizado_em: agora() }); por(ls); return { numero: l.numero, rev: l.rev }; },
    gravarProjeto: async (n, rev, p) => { const ls = ler(), l = ls.find(x => x.numero === n && x.rev === rev); if (!l) return null; Object.assign(l, p, { rev: rev + 1, atualizado_em: agora() }); por(ls); return { numero: n, rev: l.rev }; },
    excluirProjeto: async (n) => por(ler().filter(l => l.numero !== n)),
  };
}

let preparando = null;
function abrir() {
  if (!preparando) preparando = preparar();
  else if (iniciado) ajustarTamanho();
  return preparando;
}
async function preparar() {
  try { const l = await window.Banco?.espessurasUsinagem?.(); if (Array.isArray(l) && l.length) espLista = l.map(e => Number(e.espessura ?? e)).filter(n => n > 0).sort((a, b) => a - b); } catch { /* fica a lista padrão */ }
  desenharAdd();
  $('ambPortas').onchange = (ev) => { mostrarPortas = ev.target.checked; desenhar3d(); };
  $('ambMedidas').onchange = (ev) => { mostrarMedidas = ev.target.checked; desenhar3d(); };
  $('ambRaioX').onchange = (ev) => { raioX = ev.target.checked; desenhar3d(); };
  $('ambInternas').onchange = (ev) => { mostrarInternas = ev.target.checked; desenhar3d(); };
  $('ambVista').onclick = enquadrar;
  $('ambTrava').onclick = trocarTrava;
  $('ambDesfazer').onclick = desfazer;
  $('ambRefazer').onclick = refazer;
  // Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z); dentro de um campo de texto fica o desfazer do próprio campo
  document.addEventListener('keydown', (ev) => {
    if (!(ev.ctrlKey || ev.metaKey) || ev.altKey) return;
    const t = ev.target, campoTexto = t && (t.tagName === 'TEXTAREA' || (t.tagName === 'INPUT' && !['checkbox', 'radio', 'button'].includes(t.type)));
    if (campoTexto || !$('amb2d').classList.contains('oculto')) return;
    const k = ev.key.toLowerCase();
    if (k === 'z' && !ev.shiftKey) { ev.preventDefault(); desfazer(); }
    else if (k === 'y' || (k === 'z' && ev.shiftKey)) { ev.preventDefault(); refazer(); }
  });
  // vista 2D: planta, paredes e módulos com cotas; imprimir pelo navegador (lá dá para salvar em PDF)
  const v2Pecas = () => { $('amb2dPecasBox').innerHTML = $('amb2dPecas').checked ? `<h2 style="font-size:16px">Lista de peças e ferragens</h2>${pecasPdf}` : ''; };
  $('amb2dBtn').onclick = () => {
    $('amb2dCorpo').innerHTML = ambiente.length ? folha2d(ambiente, sala, (m) => M.montar(m, padrao), (m) => (desenhavel(m) ? explodida(m) : '')) : '<p class="dica">Nenhum módulo no ambiente.</p>';
    v2Pecas();
    $('amb2d').classList.remove('oculto');
  };
  $('amb2dPecas').onchange = v2Pecas;
  $('amb2dPdf').onclick = () => window.print();
  $('amb2dFechar').onclick = () => $('amb2d').classList.add('oculto');
  $('ambLimpar').onclick = async () => { if (await confirmar(`Os ${ambiente.length} módulos do ambiente são apagados (dá para voltar com Desfazer, enquanto esta tela estiver aberta).`, { titulo: 'Limpar o ambiente?', ok: 'Apagar tudo', perigo: true })) { ambiente = []; sel = 0; selVao = null; tudo(); } };
  // cada grupo do menu lembra se ficou aberto ou fechado
  // largura do menu: arrasta a barra entre o menu e o 3D (fica salva)
  const tela = $('ambTela'), bar = $('ambArrasta');
  const largura = (w) => { w = Math.max(320, Math.min(w, window.innerWidth * 0.6)); tela.style.setProperty('--lado', w + 'px'); return w; };
  largura(lerJson('ambiente3d.lado', 460));
  bar.addEventListener('pointerdown', (ev) => {
    bar.setPointerCapture(ev.pointerId); bar.classList.add('ativo');
    const ini = ev.clientX, w0 = tela.querySelector('.amb-lado').offsetWidth;
    const mov = (e) => largura(w0 + e.clientX - ini);
    bar.addEventListener('pointermove', mov);
    bar.addEventListener('pointerup', () => {
      bar.removeEventListener('pointermove', mov); bar.classList.remove('ativo');
      localStorage.setItem('ambiente3d.lado', JSON.stringify(tela.querySelector('.amb-lado').offsetWidth));
    }, { once: true });
  });
  const abertos = lerJson('ambiente3d.grupos', {});
  document.querySelectorAll('details.amb-grupo').forEach(d => {
    if (d.dataset.grupo in abertos) d.open = abertos[d.dataset.grupo];
    if (!ambiente.length && d.dataset.grupo === 'add') d.open = true;   // cômodo vazio: começa adicionando (sem gravar)
    // grava só o que o usuário abriu/fechou no título (abrir sozinho, como no cômodo vazio, não conta)
    d.querySelector('summary').addEventListener('click', () => setTimeout(() => { abertos[d.dataset.grupo] = d.open; localStorage.setItem('ambiente3d.grupos', JSON.stringify(abertos)); }, 0));
  });
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest('.amb-cards [data-pick]');
    if (!b) return;
    const s = b.parentElement.querySelector('select');
    if (s.value === b.dataset.pick) return;
    s.value = b.dataset.pick;
    s.dispatchEvent(new Event('change'));
  });
  desenharPadrao();
  desenharSala();
  carregarMeus();
  iniciar3d();
  tudo();
  enquadrar();
  iniciarProjetos();
}

window.Ambiente3D = { abrir, M };

// Só para quem entrou no ADM (a sessão do Supabase fica guardada no navegador)
(async function iniciarPagina() {
  let ok = false;
  try { ok = !!(await window.Banco?.sessao?.()); } catch { /* sem conexão: trata como sem login */ }
  const teste = location.hostname === 'localhost' && /[?&]teste=1/.test(location.search);   // só para testar no computador
  if (teste) projBanco = bancoDeTeste();   // teste no computador nunca grava no banco de verdade
  else if (ok) projBanco = window.Banco;
  if (!ok && !teste) { $('semLogin').classList.remove('oculto'); return; }
  $('ambTela').classList.remove('oculto');
  abrir();
})();
