// Sala do ambiente: paredes e onde cada módulo fica nelas. Sem DOM, sem three (testado em node).
// Mundo: x = ao longo da parede do fundo (da esquerda para a direita), z = para a frente (0 = parede do fundo), y = altura.
// Cada módulo fica numa parede: 'fundo' (de frente para quem olha), 'E' (parede esquerda, virado para a direita)
// ou 'D' (parede direita, virado para a esquerda). Dentro do módulo: x = largura, z = profundidade (0 = parede).
// m.pos = distância do canto do fundo até o módulo, ao longo da parede; sem pos, encosta no anterior da mesma parede.

export const SALA_PADRAO = { W: 0, prof: 0, H: 2700, E: false, D: false };   // W = 0: sem paredes desenhadas

// até onde o módulo vem para a frente (o canto em L vem até a medida da outra parede)
export const fundura = (m) => (m.forma === 'L' ? Math.max(m.L2 || 0, m.P || 0) : m.P || 0);
const paredeDe = (m) => (m.parede === 'E' || m.parede === 'D' ? m.parede : 'fundo');

// posição de cada módulo: { parede, o (distância do canto), caixa: (b) => caixa no mundo }
export function posicoes(ambiente, sala = SALA_PADRAO) {
  const fim = { fundo: 0, E: 0, D: 0 };
  // nas paredes do lado, o automático começa depois da profundidade do que está no fundo (para não bater no canto)
  const profFundo = Math.max(0, ...ambiente.filter(m => paredeDe(m) === 'fundo').map(fundura));
  fim.E = fim.D = profFundo;
  return ambiente.map((m) => {
    const parede = paredeDe(m), L = m.L || 0;
    const o = Number.isFinite(m.pos) ? m.pos : fim[parede];
    fim[parede] = Math.max(fim[parede], o + L);
    return { parede, o, caixa: (b) => noMundo(parede, o, L, b, sala) };
  });
}

// caixa do módulo (x0..x1, z0..z1) para o mundo; girar 90° deixa a caixa ainda alinhada aos eixos
export function noMundo(parede, o, L, b, sala = SALA_PADRAO) {
  if (parede === 'E') return { ...b, x0: b.z0, x1: b.z1, z0: o + (L - b.x1), z1: o + (L - b.x0) };
  if (parede === 'D') { const W = sala.W || 0; return { ...b, x0: W - b.z1, x1: W - b.z0, z0: o + b.x0, z1: o + b.x1 }; }
  return { ...b, x0: o + b.x0, x1: o + b.x1 };
}

// volume de fora do módulo (no próprio módulo): o canto em L são 2 caixas
export function volumes(m) {
  const y0 = 0, y1 = (m.A || 0) + (m.rodaTeto > 0 ? m.rodaTeto : 0);
  if (m.forma === 'L') {
    const { L, P, L2 } = m, braco = m.ladoL === 'E' ? { x0: 0, x1: P } : { x0: L - P, x1: L };
    return [{ x0: 0, x1: L, y0, y1, z0: 0, z1: P }, { ...braco, y0, y1, z0: P, z1: L2 }];
  }
  return [{ x0: 0, x1: m.L || 0, y0, y1, z0: 0, z1: m.P || 0 }];
}

// módulos que batem um no outro, e módulos que passam da parede (quando a sala tem medida)
export function conflitos(ambiente, sala = SALA_PADRAO) {
  const ps = posicoes(ambiente, sala), out = ambiente.map(() => []);
  const caixas = ambiente.map((m, i) => volumes(m).map(v => ps[i].caixa({ ...v, y0: v.y0 + (m.chao || 0), y1: v.y1 + (m.chao || 0) })));
  const cruza = (a, b) => a.x0 < b.x1 - 1 && b.x0 < a.x1 - 1 && a.y0 < b.y1 - 1 && b.y0 < a.y1 - 1 && a.z0 < b.z1 - 1 && b.z0 < a.z1 - 1;
  for (let i = 0; i < ambiente.length; i++) for (let j = i + 1; j < ambiente.length; j++) {
    if (caixas[i].some(a => caixas[j].some(b => cruza(a, b)))) {
      out[i].push(`Bate no módulo ${j + 1} (${ambiente[j].nome}): afaste um dos dois.`);
      out[j].push(`Bate no módulo ${i + 1} (${ambiente[i].nome}): afaste um dos dois.`);
    }
  }
  if (sala.W > 0) ambiente.forEach((m, i) => {
    const comp = ps[i].parede === 'fundo' ? sala.W : sala.prof;
    if (comp > 0 && ps[i].o + (m.L || 0) > comp + 1) out[i].push(`Passa ${Math.round(ps[i].o + m.L - comp)} mm do fim da parede.`);
    if (ps[i].parede !== 'fundo' && !sala[ps[i].parede]) out[i].push(`Está na parede ${ps[i].parede === 'E' ? 'esquerda' : 'direita'}, que não existe na sala.`);
    if (sala.H > 0 && caixas[i].some(c => c.y1 > sala.H + 1)) out[i].push(`Passa ${Math.round(Math.max(...caixas[i].map(c => c.y1)) - sala.H)} mm do teto.`);
  });
  return out;
}

// arrastar: posição nova encaixa nas pontas dos vizinhos da mesma parede e nas pontas da parede (dentro de "ima" mm)
export function encaixar(ambiente, i, o, sala = SALA_PADRAO, ima = 40) {
  const ps = posicoes(ambiente, sala), m = ambiente[i], L = m.L || 0, par = ps[i].parede;
  const alvos = [0];
  const comp = par === 'fundo' ? sala.W : sala.prof;
  if (comp > 0) alvos.push(comp - L);
  ps.forEach((p, j) => { if (j !== i && p.parede === par) alvos.push(p.o + (ambiente[j].L || 0), p.o - L); });
  let melhor = o, dist = ima;
  for (const a of alvos) if (Math.abs(a - o) < dist) { dist = Math.abs(a - o); melhor = a; }
  return Math.max(0, Math.round(melhor));
}
