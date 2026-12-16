// Cômodo do ambiente: uma caixa de largura W × profundidade D × pé-direito H, com as 4 paredes (como no Cortecloud).
// Sem medida digitada (auto), o cômodo cresce sozinho para caber os módulos. Sem DOM, sem three (testado em node).
// Mundo: x = da esquerda para a direita (0 = parede da esquerda), z = para a frente (0 = parede do fundo), y = altura.
// Cada módulo encosta numa parede, de costas para ela: 'fundo', 'E' (esquerda), 'D' (direita) ou 'F' (frente).
// Dentro do módulo: x = largura, z = profundidade (0 = parede).
// m.pos = distância do canto até o módulo, ao longo da parede (fundo e frente: a partir da parede da esquerda;
// esquerda e direita: a partir da parede do fundo). Sem pos, encosta no anterior da mesma parede.

export const SALA_PADRAO = { W: 5000, D: 3000, H: 2700, auto: true };
export const PAREDES = { fundo: 'Fundo', E: 'Esquerda', D: 'Direita', F: 'Frente' };
const MIN_W = 5000, MIN = 3000;   // cômodo automático começa com 5000 × 3000 × 2700

// até onde o módulo vem para a frente (o canto em L vem até a medida da outra parede)
export const fundura = (m) => (m.forma === 'L' || m.forma === 'diagonal' ? Math.max(m.L2 || 0, m.P || 0) : m.P || 0);
const paredeDe = (m) => (m.parede in PAREDES ? m.parede : 'fundo');
const subir = (n) => Math.ceil(n / 100) * 100;

// sala salva antes (W/prof/E/D, W = 0 sem paredes) vira o cômodo novo
export function migrarSala(s) {
  if (!s || typeof s !== 'object') return { ...SALA_PADRAO };
  if ('auto' in s) return { ...SALA_PADRAO, ...s };
  return s.W > 0 ? { W: s.W, D: s.prof > 0 ? s.prof : MIN, H: s.H > 0 ? s.H : 2700, auto: false } : { ...SALA_PADRAO, H: s.H > 0 ? s.H : 2700 };
}

// posição ao longo da parede de cada módulo (não depende do tamanho do cômodo)
function ao(ambiente) {
  const fundaDe = (p) => Math.max(0, ...ambiente.filter(m => paredeDe(m) === p).map(fundura));
  // nas paredes do lado, o automático começa depois do que está no fundo; na frente, depois do que está na esquerda
  const fim = { fundo: 0, E: fundaDe('fundo'), D: fundaDe('fundo'), F: fundaDe('E') };
  return ambiente.map((m) => {
    const parede = paredeDe(m), o = Number.isFinite(m.pos) ? m.pos : fim[parede];
    fim[parede] = Math.max(fim[parede], o + (m.L || 0));
    return { parede, o };
  });
}

// cômodo de verdade: o digitado ou, no automático, o que cabe os módulos (mínimo 5000 × 3000)
export function salaDe(ambiente, sala = SALA_PADRAO) {
  const s = migrarSala(sala);
  if (!s.auto) return s;
  const os = ao(ambiente), ext = (ps) => Math.max(0, ...ambiente.map((m, i) => (ps.includes(os[i].parede) ? os[i].o + (m.L || 0) : 0)));
  const fund = (p) => Math.max(0, ...ambiente.map((m, i) => (os[i].parede === p ? fundura(m) : 0)));
  const W = subir(Math.max(MIN_W, ext(['fundo', 'F']), fund('E') + fund('D') + 600));
  const D = subir(Math.max(MIN, ext(['E', 'D']), fund('fundo') + fund('F') + 600));
  return { ...s, W, D };
}

export const comprimento = (s, parede) => (parede === 'fundo' || parede === 'F' ? s.W : s.D);

// posição de cada módulo: { parede, o (distância do canto), caixa: (b) => caixa no mundo }
export function posicoes(ambiente, sala = SALA_PADRAO) {
  const s = salaDe(ambiente, sala);
  return ao(ambiente).map(({ parede, o }, i) => ({ parede, o, caixa: (b) => noMundo(parede, o, ambiente[i].L || 0, b, s) }));
}

// caixa do módulo (x0..x1, z0..z1) para o mundo; girar de 90 em 90° deixa a caixa ainda alinhada aos eixos
export function noMundo(parede, o, L, b, s = SALA_PADRAO) {
  if (parede === 'E') return { ...b, x0: b.z0, x1: b.z1, z0: o + (L - b.x1), z1: o + (L - b.x0) };
  if (parede === 'D') return { ...b, x0: s.W - b.z1, x1: s.W - b.z0, z0: o + b.x0, z1: o + b.x1 };
  if (parede === 'F') return { ...b, x0: o + (L - b.x1), x1: o + (L - b.x0), z0: s.D - b.z1, z1: s.D - b.z0 };
  return { ...b, x0: o + b.x0, x1: o + b.x1 };
}

// volume de fora do módulo (no próprio módulo): o canto em L são 2 caixas
export function volumes(m) {
  const y0 = 0, y1 = m.A || 0;   // a altura digitada já é a final (com sapata e roda-teto)
  if (m.forma === 'L' || m.forma === 'diagonal') {
    const { L, P, L2 } = m, braco = m.ladoL === 'E' ? { x0: 0, x1: P } : { x0: L - P, x1: L };
    return [{ x0: 0, x1: L, y0, y1, z0: 0, z1: P }, { ...braco, y0, y1, z0: P, z1: L2 }];
  }
  return [{ x0: 0, x1: m.L || 0, y0, y1, z0: 0, z1: m.P || 0 }];
}

// módulos que batem um no outro, que passam do fim da parede ou do teto
export function conflitos(ambiente, sala = SALA_PADRAO) {
  const s = salaDe(ambiente, sala), ps = posicoes(ambiente, sala), out = ambiente.map(() => []);
  const caixas = ambiente.map((m, i) => volumes(m).map(v => ps[i].caixa({ ...v, y0: v.y0 + (m.chao || 0), y1: v.y1 + (m.chao || 0) })));
  const cruza = (a, b) => a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.y0 < b.y1 - 1 && b.y0 < a.y1 - 1 && a.z0 < b.z1 - 1 && b.z0 < a.z1 - 1;
  for (let i = 0; i < ambiente.length; i++) for (let j = i + 1; j < ambiente.length; j++) {
    if (caixas[i].some(a => caixas[j].some(b => cruza(a, b)))) {
      out[i].push(`Bate no módulo ${j + 1} (${ambiente[j].nome}): afaste um dos dois.`);
      out[j].push(`Bate no módulo ${i + 1} (${ambiente[i].nome}): afaste um dos dois.`);
    }
  }
  ambiente.forEach((m, i) => {
    const comp = comprimento(s, ps[i].parede);
    if (ps[i].o + (m.L || 0) > comp + 1) out[i].push(`Passa ${Math.round(ps[i].o + m.L - comp)} mm do fim da parede.`);
    const topo = Math.max(...caixas[i].map(c => c.y1));
    if (s.H > 0 && topo > s.H + 1) out[i].push(`Passa ${Math.round(topo - s.H)} mm do teto.`);
  });
  return out;
}

// arrastar: posição nova encaixa nas pontas dos vizinhos da mesma parede e nas pontas da parede (dentro de "ima" mm)
export function encaixar(ambiente, i, o, sala = SALA_PADRAO, ima = 40, parede = null) {
  const s = salaDe(ambiente, sala), ps = posicoes(ambiente, sala), m = ambiente[i], L = m.L || 0, par = parede || ps[i].parede;
  const comp = comprimento(s, par), alvos = [0, comp - L];
  ps.forEach((p, j) => { if (j !== i && p.parede === par) alvos.push(p.o + (ambiente[j].L || 0), p.o - L); });
  let melhor = o, dist = ima;
  for (const a of alvos) if (Math.abs(a - o) < dist) { dist = Math.abs(a - o); melhor = a; }
  return Math.round(Math.min(Math.max(0, melhor), Math.max(0, comp - L)));
}

// arrastar no chão: a parede mais perto do ponto (x, z) e a posição ao longo dela
export function paredePerto(s, x, z) {
  const d = { fundo: z, F: s.D - z, E: x, D: s.W - x };
  const parede = Object.keys(d).reduce((a, b) => (d[b] < d[a] ? b : a));
  return { parede, ao: parede === 'fundo' || parede === 'F' ? x : z };
}

// distância livre de cada lado do módulo na parede dele (até o vizinho ou até a parede do canto)
export function folgas(ambiente, i, sala = SALA_PADRAO) {
  const s = salaDe(ambiente, sala), ps = posicoes(ambiente, sala), p = ps[i], L = ambiente[i].L || 0;
  let antes = p.o, depois = comprimento(s, p.parede) - (p.o + L);
  ps.forEach((q, j) => {
    if (j === i || q.parede !== p.parede) return;
    const fim = q.o + (ambiente[j].L || 0);
    if (fim <= p.o + 1) antes = Math.min(antes, p.o - fim);
    if (q.o >= p.o + L - 1) depois = Math.min(depois, q.o - (p.o + L));
  });
  return { antes, depois };
}
