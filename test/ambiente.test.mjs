// Testes do motor do Ambiente 3D (docs/ambiente/modelo.js)
import test from 'node:test';
import assert from 'node:assert';
import * as M from '../docs/ambiente/modelo.js';
// gaveteiro de 500 com 3 gavetas (antigo modelo pronto; agora é um balcão editado)
const gaveteiro = () => ({ ...M.novoModulo('balcao'), nome: 'Gaveteiro', L: 500, vao: M.novoVao({ frente: 'gavetas', gav: 3 }) });

const medidasDe = (pecas, nome) => pecas.filter(p => p.nome === nome).map(p => { const { c, l } = M.medidas(p); return `${c}x${l}`; });

test('balcão 800: caixa, rodapé em quadro com reforço, 2 portas e 1 prateleira', () => {
  const m = M.novoModulo('balcao');
  const { pecas, avisos } = M.montar(m);
  assert.deepStrictEqual(avisos, []);
  assert.deepStrictEqual(medidasDe(pecas, 'Lateral'), ['720x535', '720x535']);   // 550 é a total: caixa 535 + porta 15
  assert.strictEqual(pecas.filter(p => p.nome.startsWith('Rodapé')).length, 5);   // frente, traseira, 2 lados, 1 reforço
  assert.strictEqual(M.montar(gaveteiro()).pecas.filter(p => p.nome === 'Rodapé · reforço').length, 0);   // 500: vão interno < 600, sem reforço
  assert.deepStrictEqual(medidasDe(pecas, 'Porta'), ['616x398', '616x398']);   // topo 3 abaixo do móvel
  assert.deepStrictEqual(medidasDe(pecas, 'Prateleira'), ['768x499']);
});

test('dividir: medidas digitadas ficam fixas, as vazias dividem o resto', () => {
  assert.deepStrictEqual(M.dividir(1000, 3, [200], 15).lens, [200, 385, 385]);
  const r = M.dividir(1000, 2, [500, 500], 15);
  assert.strictEqual(r.soma, 1000); assert.strictEqual(r.livre, 985);   // não fecha: vira aviso
});

test('vão dividido na altura: prateleira fixa e portas cobrindo até o meio dela', () => {
  const m = M.novoModulo('aereo');   // 800 x 700, sem rodapé
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao({ frente: 'porta' }), M.novoVao({ frente: 'porta' })], tam: [] });
  const { pecas, avisos } = M.montar(m);
  assert.deepStrictEqual(avisos, []);
  const pf = pecas.find(p => p.nome === 'Prateleira fixa');
  assert.ok(pf); assert.strictEqual(pf.y1 - pf.y0, 15);
  const meio = (pf.y0 + pf.y1) / 2;
  const portas = pecas.filter(p => p.nome === 'Porta').sort((a, b) => b.y0 - a.y0);
  assert.strictEqual(portas[0].y0, meio + 1);   // folga 2: metade de cada lado
  assert.strictEqual(portas[1].y1, meio - 1);
  assert.strictEqual(portas[0].y1, 700 - 3);   // folga do topo (padrão 3)
  assert.strictEqual(portas[1].y0, 1);
});

test('vão dividido na largura: divisória e gavetas só no vão da esquerda', () => {
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'gavetas', gav: 3 }), M.novoVao({ frente: 'porta', prat: 1 })], tam: [400] });
  const { pecas, avisos } = M.montar(m);
  assert.deepStrictEqual(avisos, []);
  const d = pecas.find(p => p.nome === 'Divisória');
  assert.strictEqual(d.x0, 15 + 400);
  assert.strictEqual(pecas.filter(p => p.nome === 'Frente de gaveta').length, 3);
  // caixa da gaveta: vão de 400 − 2 × 12,5
  const lat = pecas.filter(p => p.nome === 'Gaveta · lateral');
  assert.strictEqual(Math.max(...lat.map(p => p.x1)) - Math.min(...lat.map(p => p.x0)), 375);
  // frente de gaveta vai da borda esquerda até o meio da divisória
  const fg = pecas.find(p => p.nome === 'Frente de gaveta');
  assert.strictEqual(fg.x0, 1); assert.strictEqual(fg.x1, 15 + 400 + 7.5 - 1);
});

test('medidas que não fecham viram aviso', () => {
  const m = M.novoModulo('aereo');
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao(), M.novoVao()], tam: [300, 300] });
  assert.ok(M.problemas(m).some(a => /somam 600/.test(a)));
});

test('padrão da fábrica vale para todos e o módulo pode trocar (corrediça oculta)', () => {
  const m = gaveteiro();
  const tele = M.montar(m).pecas.filter(p => p.nome === 'Gaveta · contra frente').map(p => p.x1 - p.x0);
  assert.deepStrictEqual(tele, [415, 415, 415]);
  const oc = M.montar(m, { gCorr: 'oculta', gFundoDist: 15 }).pecas.filter(p => p.nome === 'Gaveta · contra frente').map(p => p.x1 - p.x0);
  assert.deepStrictEqual(oc, [428, 428, 428]);   // vão 470 − 42
  m.over = { montagem: 'base' };
  assert.strictEqual(M.montar(m).pecas.find(p => p.nome === 'Base').x0, 0);
});

test('modelos de partida montam sem aviso', () => {
  for (const k of Object.keys(M.MODELOS)) assert.deepStrictEqual(M.problemas(M.novoModulo(k)), [], k);
});

test('migra módulo salvo na versão 1', () => {
  const v = M.migrarV1({ tipo: 'gaveteiro', L: 500, A: 720, P: 550, chao: 0, esp: 15, rodape: 100, tampo: 'travessas', montagem: 'base', fundo: 'encaixado', prateleiras: 0, portas: 0, gavetas: 3 });
  assert.strictEqual(v.vao.frente, 'gavetas'); assert.strictEqual(v.over.base, 'baixo'); assert.strictEqual(v.over.topo, 'cima');
  assert.deepStrictEqual(M.problemas(v), []);
});

test('erro no vão: avisa, marca o vão e ainda desenha as frentes', () => {
  const m = gaveteiro();
  m.vao.gav = 8;
  const r = M.montar(m);
  assert.ok(r.avisos.some(a => /mínimo do padrão para corrediça telescópica é 45/.test(a)));
  assert.deepStrictEqual(r.erros, [m.vao.id]);
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Frente de gaveta').length, 8);
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Gaveta · lateral' && !p.so3d).length, 0);   // fora da lista
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Gaveta · lateral' && p.so3d).length, 16);   // mas aparece no 3D
});

test('medidas internas: espaços entre prateleiras soltas', () => {
  const m = M.novoModulo('balcao');   // vão 770 x 590, 1 prateleira
  const reg = M.montar(m).regioes[0];
  assert.deepStrictEqual(reg.alturas.map(([a, b]) => b - a), [287.5, 287.5]);
});

test('gaveta baixa: frentes 111 e 94,2 cabem com corrediça de 45', () => {
  const m = gaveteiro();
  m.vao.gav = 2; m.vao.gAlturas = [111];
  m.A = 100 + 15 + 15 + 186.7 + 0;   // vão de 186,7 como no exemplo
  const r = M.montar(m);
  assert.deepStrictEqual(r.erros, []);
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Gaveta · lateral' && !p.so3d).length, 4);
});

test('corrediça oculta pelo manual Blum: 14 embaixo, 7 em cima, fundo a 13, mínimo 68', () => {
  const pad = { gCorr: 'oculta', gFundoDist: 13, gTraseira: 'sobre' };
  const m = gaveteiro();
  m.vao.gav = 1;   // uma gaveta só: a caixa encosta no limite de cima (espaço − 21)
  m.vao.frente = 'gavetas';
  const { pecas, erros } = M.montar(m, { ...pad, gFolgaAlt: 0 });
  assert.deepStrictEqual(erros, []);
  const lat = pecas.find(p => p.nome === 'Gaveta · lateral'), fundo = pecas.find(p => p.nome === 'Gaveta · fundo');
  const vaoY0 = 100 + 15, vaoY1 = 720 - 15;
  assert.strictEqual(lat.y0, vaoY0 + 14);
  assert.strictEqual(lat.y1, vaoY1 - 7);
  assert.strictEqual(fundo.y0 - lat.y0, 13);
  const cf = pecas.find(p => p.nome === 'Gaveta · contra fundo');
  assert.strictEqual(cf.y0, fundo.y1);   // contra fundo apoiado no fundo
  // gaveta baixa demais para oculta: 7 frentes de ~86 dão caixa de ~46 (< 68)
  m.vao.gav = 7;
  assert.ok(M.montar(m, pad).avisos.some(a => /mínimo do padrão para corrediça oculta é 68/.test(a)));
});

test('travessa da frente em pé: divisória sobe até o topo com recorte; só a travessa da frente', () => {
  const m = M.novoModulo('balcao');   // 800 x 720, rodapé 100, travessas
  m.travF = 'empe'; m.travT = 'sem';
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'gavetas', gav: 2 }), M.novoVao({ frente: 'porta' })] });
  const { pecas, avisos } = M.montar(m);
  assert.deepStrictEqual(avisos, []);
  const tr = pecas.filter(p => p.nome.startsWith('Travessa'));
  assert.strictEqual(tr.length, 1);
  assert.deepStrictEqual([tr[0].nome, tr[0].x0, tr[0].x1, tr[0].y0, tr[0].y1, tr[0].z0, tr[0].z1], ['Travessa em pé', 15, 785, 620, 720, 520, 535]);
  const d = pecas.find(p => p.nome === 'Divisória com recorte');
  assert.strictEqual(d.y1, 720);   // sem peça deitada em cima: vai até o topo
  assert.deepStrictEqual(d.recortes, [{ y0: 620, y1: 720, z0: 520, z1: 535 }]);
  // gaveta de cima fica abaixo da travessa
  const lat = pecas.filter(p => p.nome === 'Gaveta · lateral');
  assert.ok(Math.max(...lat.map(p => p.y1)) <= 620);
});

test('lateral que passa das frentes: avança a espessura da porta e a porta fica por dentro', () => {
  const m = M.novoModulo('balcao');
  m.latE = 'frente';
  const { pecas } = M.montar(m);
  const le = pecas.filter(p => p.nome === 'Lateral').sort((a, b) => a.x0 - b.x0)[0];
  assert.strictEqual(le.z1, 550);   // até a face da frente, na profundidade total
  assert.strictEqual(pecas.find(p => p.nome === 'Base').z1, 535);
  const pe = pecas.filter(p => p.nome === 'Porta').sort((a, b) => a.x0 - b.x0)[0];
  assert.strictEqual(pe.x0, 15 + 2);   // folga cheia contra a lateral
});

test('folga das frentes no topo: padrão 3, o módulo pode trocar', () => {
  const m = gaveteiro();
  const topo = (mm) => Math.max(...M.montar(mm).pecas.filter(p => p.nome === 'Frente de gaveta').map(p => p.y1));
  assert.strictEqual(topo(m), 717);
  m.over = { folgaTopo: 10 };
  assert.strictEqual(topo(m), 710);
  m.travF = 'empe';   // com travessa em pé também
  assert.strictEqual(topo(m), 710);
});

test('base e topo separados: base por baixo, topo por dentro', () => {
  const m = M.novoModulo('balcao');   // 800 x 720, rodapé 100, travessas deitadas
  m.over = { base: 'baixo', topo: 'dentro' };
  const { pecas } = M.montar(m);
  const b = pecas.find(p => p.nome === 'Base'), lat = pecas.find(p => p.nome === 'Lateral'), t = pecas.find(p => p.nome === 'Travessa');
  assert.deepStrictEqual([b.x0, b.x1], [0, 800]);            // base corre por baixo das laterais
  assert.deepStrictEqual([lat.y0, lat.y1], [115, 720]);       // lateral apoia na base e vai até o topo
  assert.deepStrictEqual([t.x0, t.x1], [15, 785]);           // travessa entre as laterais
});

test('espessuras por grupo: frente 18 e internas 18 numa caixa de 15', () => {
  const m = M.novoModulo('balcao');
  m.espFrente = 18; m.espInt = 18;
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'porta', prat: 1 }), M.novoVao({ frente: 'porta' })] });
  const { pecas, avisos } = M.montar(m);
  assert.deepStrictEqual(avisos, []);
  assert.strictEqual(pecas.find(p => p.nome === 'Porta').esp, 18);
  const d = pecas.find(p => p.nome === 'Divisória');
  assert.strictEqual(d.x1 - d.x0, 18);
  assert.strictEqual(pecas.find(p => p.nome === 'Prateleira').esp, 18);
  assert.strictEqual(pecas.find(p => p.nome === 'Lateral').esp, 15);
});

test('frentes embutidas: porta dentro da caixa com folga de 3, prateleira recua a espessura da porta', () => {
  const m = M.novoModulo('balcao');
  m.over = { frentes: 'embutida' };
  m.vao = M.novoVao({ frente: 'porta', prat: 1 });
  const { pecas } = M.montar(m);
  const p = pecas.find(x => x.nome === 'Porta');
  assert.deepStrictEqual([p.x0, p.x1, p.y0, p.y1, p.z0, p.z1], [18, 782, 118, 702, 535, 550]);
  assert.strictEqual(pecas.find(x => x.nome === 'Prateleira').z1, 535 - 20);
});

test('fundo no rebaixo, recuo da divisória e folgas das frentes', () => {
  const m = M.novoModulo('balcao');
  m.over = { fundo: 'rebaixo', recuoDiv: 30, folgaBase: 5, folgaLat: 3 };
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'porta' }), M.novoVao({ frente: 'porta' })] });
  const { pecas } = M.montar(m);
  const f = pecas.find(x => x.nome === 'Fundo');
  assert.deepStrictEqual([f.z0, f.z1], [0, 6]);
  const d = pecas.find(x => x.nome === 'Divisória');
  assert.deepStrictEqual([d.z0, d.z1], [6, 505]);
  const portas = pecas.filter(x => x.nome === 'Porta').sort((a, b) => a.x0 - b.x0);
  assert.strictEqual(portas[0].x0, 3); assert.strictEqual(portas[1].x1, 797); assert.strictEqual(portas[0].y0, 105);
});

test('travessas de reforço por fora, atrás do fundo; com fundo pregado ficam por dentro', () => {
  const m = M.novoModulo('balcao');   // 800 x 720, esp 15, rodapé 100, fundo encaixado a 10
  m.tampo = 'inteiro';
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'porta', prat: 1 }), M.novoVao({ frente: 'porta' })] });
  m.over = { reguas: 'paralelas', reguaAlt: 85 };
  let { pecas } = M.montar(m);
  let r = pecas.filter(p => p.nome === 'Travessa de reforço');
  assert.strictEqual(r.length, 2);
  assert.deepStrictEqual([r[0].x0, r[0].x1, r[0].z0, r[0].z1], [15, 785, 0, 15]);   // inteira, atrás
  assert.strictEqual(pecas.find(p => p.nome === 'Fundo').z0, 15);                     // fundo na frente dela
  assert.ok(!pecas.some(p => p.nome === 'Divisória com recorte'));                     // divisória não cruza
  assert.strictEqual(pecas.find(p => p.nome === 'Prateleira').z0, 21);
  // fundo pregado atrás: a travessa fica por dentro, com rasgo na divisória ou uma por vão
  m.over = { reguas: 'paralelas', reguaAlt: 85, fundo: 'sobreposto' };
  ({ pecas } = M.montar(m));
  const d = pecas.find(p => p.nome === 'Divisória com recorte');
  assert.match(d.obs, /recorte 15 × 85 atrás, em cima; recorte 15 × 85 atrás, embaixo/);
  m.over.reguaDiv = 'porVao';
  ({ pecas } = M.montar(m));
  assert.strictEqual(pecas.filter(p => p.nome === 'Travessa de reforço').length, 4);
});

test('ferragens: dobradiças, puxadores, fixação e suportes; fita premium', () => {
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ frente: '2portas', prat: 1 });
  m.over = { fita: 'premium', fixCaixa: 'parafusoCav' };
  const f = M.ferragens(m);
  assert.ok(f.includes('4 dobradiças retas com amortecedor, calço único (caneco 35)'));
  assert.ok(f.includes('2 puxadores alça 128 mm'));
  assert.ok(f.some(t => /parafusos 4,0 × 40/.test(t)) && f.some(t => /cavilha/.test(t)));
  assert.ok(f.includes('4 suportes de prateleira: pino metálico'));
  assert.ok(M.montar(m).pecas.filter(p => p.cls === 'caixa').every(p => p.fita === '4 lados'));
});

test('gaveta interna atrás da porta, com afastador; prateleira solta fica acima', () => {
  const m = M.novoModulo('balcao');   // vão interno 770 de largura, 115..705 de altura
  m.vao = M.novoVao({ frente: 'porta', prat: 1, gInt: 2 });
  const { pecas, avisos } = M.montar(m);
  assert.deepStrictEqual(avisos, []);
  assert.strictEqual(pecas.filter(p => p.nome === 'Gaveta interna · frente').length, 2);
  assert.strictEqual(pecas.filter(p => p.nome === 'Afastador').length, 4);
  const lat = pecas.filter(p => p.nome === 'Gaveta · lateral').sort((a, b) => a.x0 - b.x0)[0];
  assert.strictEqual(lat.x0, 15 + 15 + 12.5);              // lateral + afastador + folga da corrediça
  assert.ok(pecas.find(p => p.nome === 'Prateleira').y0 > 115 + 300);
  assert.ok(M.ferragens(m).some(t => /2 pares de corrediça .* gaveta interna/.test(t)));
});

test('porta de correr: folhas com transpasse em 2 trilhos e kit nas ferragens', () => {
  const m = M.novoModulo('balcao');   // frente cobre 0..800 (folga lat 1): 1+1..799-1
  m.vao = M.novoVao({ frente: 'correr', folhas: 2 });
  const { pecas } = M.montar(m);
  const fs = pecas.filter(p => p.nome === 'Porta de correr').sort((a, b) => a.x0 - b.x0);
  assert.strictEqual(fs.length, 2);
  const W = fs[1].x1 - fs[0].x0;
  assert.strictEqual(Math.round((fs[0].x1 - fs[0].x0) * 10) / 10, Math.round((W + 20) / 2 * 10) / 10);
  assert.notStrictEqual(fs[0].z0, fs[1].z0);
  assert.ok(M.ferragens(m).some(t => /kit porta de correr 2 folhas/.test(t)));
  assert.ok(!M.ferragens(m).some(t => /dobradiça/.test(t)));
});

test('basculante: força pela tabela do fabricante, 1 pistão quando basta, furação pelo ângulo', () => {
  const q = { ...M.PADRAO };
  // 600 x 350 x 15: 2,3 kg + puxador 0,15 = 2,45 kg; tabela: 300 → 40, 400 → 60 (2 a 3 kg) → 350 = 50 N → pistão de 60
  const a = M.pistao(600, 350, 15, q);
  assert.strictEqual(a.n, 1); assert.strictEqual(a.F, 60); assert.strictEqual(Math.round(a.precisa), 50);
  assert.deepStrictEqual([a.H, a.L, a.A], [241, 90, 25]);              // reta (calço 0), 90°
  const b = M.pistao(600, 350, 15, q, 15, 110);
  assert.deepStrictEqual([b.H, b.L, b.A], [250, 80, 45]);              // super curva, 110°
  // ponto exato da tabela: 400 de altura e 3 kg → 60 N
  assert.strictEqual(Math.round(M.pistao(600, 400, 15, { ...q, pesoPux: 3 - 0.6 * 0.4 * 15 * 0.73 }).precisa), 60);
  // pulsador: sem o peso do puxador
  assert.ok(M.pistao(600, 350, 15, { ...q, abertura: 'pulsador' }).precisa <= a.precisa);
  // fora da tabela (mais alta que 600 ou mais pesada que 6 kg): erro, sem pistão
  const c = M.pistao(600, 700, 15, q);
  assert.strictEqual(c.n, 0); assert.match(c.erro, /fora da tabela do pistão/);
  assert.strictEqual(M.pistao(800, 600, 18, q).n, 0);
  // 700 de largura × 600 de altura cabe: 1 de 150
  const d = M.pistao(700, 600, 15, q);
  assert.strictEqual(d.n, 1); assert.strictEqual(d.F, 150);
  // no módulo: erro no vão; com "sem pistão" some o erro e não vai pistão nem furo
  const alta = M.novoModulo('aereo');
  alta.vao = M.novoVao({ frente: 'basculante' });   // porta de ~696 de altura
  assert.ok(M.montar(alta).avisos.some(t => /fora da tabela do pistão/.test(t)));
  alta.vao.semPistao = 'sim';
  const r2 = M.montar(alta);
  assert.deepStrictEqual(r2.avisos, []);
  assert.ok(!M.ferragens(alta).some(t => /pistão|pistões/.test(t)));
  assert.ok(!r2.pecas.some(p => /furo do pistão/.test(p.obs || '')));
  // larga demais: 2 por causa da torção; desligado: 1
  assert.strictEqual(M.pistao(1000, 300, 15, q).n, 2);
  assert.strictEqual(M.pistao(1000, 300, 15, { ...q, pistaoLarg2: 0 }).n, 1);
  // no módulo: 1 linha de pistão nas ferragens e furo marcado na lateral e na porta
  const m = M.novoModulo('aereo');
  m.A = 400;
  m.vao = M.novoVao({ frente: 'basculante', pistaoAng: 110 });
  assert.strictEqual(M.ferragens(m).filter(t => /pistão|pistões/.test(t)).length, 1);
  const { pecas } = M.montar(m);
  const porta = pecas.find(p => p.nome === 'Porta basculante');
  assert.match(porta.obs, /suporte do pistão: 80 da borda de cima/);
  assert.ok(pecas.some(p => /^Lateral/.test(p.nome) && /furo do pistão/.test(p.obs || '')));
});

test('dobradiça curva em divisória, super curva na embutida e pulsador', () => {
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'porta', ladoDob: 'D' }), M.novoVao({ frente: 'porta' })] });
  let { pecas } = M.montar(m);
  assert.deepStrictEqual(pecas.filter(p => p.dob).map(p => p.dob), ['curva', 'curva']);
  m.vao.filhos[0].ladoDob = 'E';
  assert.deepStrictEqual(M.montar(m).pecas.filter(p => p.dob).map(p => p.dob), ['reta', 'curva']);
  m.over = { frentes: 'embutida', abertura: 'pulsador' };
  assert.ok(M.montar(m).pecas.filter(p => p.dob).every(p => p.dob === 'supercurva'));
  const f = M.ferragens(m);
  assert.ok(f.some(t => /super curvas sem amortecedor/.test(t)));
  assert.ok(f.includes('2 pulsadores (fecho toque) para porta') && !f.some(t => /^\d+ puxador/.test(t)));
});

test('lateral duplada e tamponamento cabem na largura total', () => {
  const m = M.novoModulo('balcao');
  m.over = { lateral: 'duplada' };
  m.tampE = 'sim'; m.tampT = 'sim';
  const { pecas } = M.montar(m);
  assert.strictEqual(pecas.filter(p => p.nome === 'Lateral · duplagem').length, 2);
  const tl = pecas.find(p => p.nome === 'Tamponamento lateral'), tc = pecas.find(p => p.nome === 'Tamponamento de cima');
  assert.deepStrictEqual([tl.x0, tl.x1, tc.x0, tc.x1, tc.y1], [0, 15, 0, 800, 720]);
  assert.ok(pecas.every(p => p.x0 >= 0 && p.x1 <= 800 && p.y1 <= 720));
  const base = pecas.find(p => p.nome === 'Base');
  assert.deepStrictEqual([base.x0, base.x1], [15 + 30, 800 - 30]);
});

test('internos: cabideiro, sapateira e aramado vão para as ferragens, não para a lista de chapas', () => {
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ interno: 'cabideiro' }), M.novoVao({ interno: 'sapateira', qtd: 2 }), M.novoVao({ interno: 'aramado' })] });
  const f = M.ferragens(m);
  assert.ok(f.some(t => /^1 cabideiro tubo oblongo/.test(t)));
  assert.ok(f.some(t => /^2 sapateira aramada/.test(t)));
  assert.ok(f.some(t => /^1 cesto aramado/.test(t)));
  assert.ok(M.montar(m).pecas.filter(p => p.cls === 'metal').every(p => p.so3d));
});

test('furação da dobradiça: caneco na porta e calço único na lateral', () => {
  const m = M.novoModulo('balcao');   // porta 1 de 118 a 717 aprox.; lateral de 0 a 720
  m.vao = M.novoVao({ frente: 'porta' });
  const { pecas } = M.montar(m);
  const porta = pecas.find(p => p.nome === 'Porta');
  const h = porta.y1 - porta.y0;
  assert.match(porta.obs, new RegExp(`caneco Ø35 a 22 da borda esquerda, centros a 100 / ${String(Math.round((h - 100) * 10) / 10).replace('.', ',')} de baixo`));
  const lat = pecas.find(p => p.nome === 'Lateral' && /calço único/.test(p.obs || ''));
  assert.ok(lat && lat.x0 === 0);
  const c1 = porta.y0 + 100 - lat.y0;
  assert.match(lat.obs, new RegExp(`furos a 37 da frente, em ${String(c1 - 16).replace('.', ',')} / ${String(c1 + 16).replace('.', ',')}`));
});

test('dobradiças dos dois lados da divisória não furam na mesma altura', () => {
  const b = M.novoModulo('balcao');
  b.vao = M.novoVao({ div: 'v', filhos: [M.novoVao({ frente: 'porta', ladoDob: 'D' }), M.novoVao({ frente: 'porta' })] });
  const div = M.montar(b).pecas.find(p => p.nome === 'Divisória');
  const [a, c] = div.obs.split('; ').map(t => t.match(/em ([\d,\/ ]+) de baixo/)[1].split(' / ').map(x => Number(x.replace(',', '.'))));
  assert.ok(a.every(x => c.every(y => Math.abs(x - y) >= 10)));
});

test('porta por dentro da lateral que passa das frentes usa super curva', () => {
  const m = M.novoModulo('balcao');
  m.latE = 'frente';
  m.vao = M.novoVao({ frente: 'porta' });
  assert.strictEqual(M.montar(m).pecas.find(p => p.nome === 'Porta').dob, 'supercurva');
});

test('pega das frentes: sem puxador não é pulsador; cava, perfil, travessa e passante', () => {
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao({ frente: 'gavetas', gav: 1 }), M.novoVao({ frente: '2portas' })], tam: [150] });
  m.over = { abertura: 'nenhum' };
  let f = M.ferragens(m);
  assert.ok(!f.some(t => /pulsador|puxador|push/.test(t)));
  assert.ok(f.some(t => /com amortecedor/.test(t)));
  m.over = { abertura: 'perfil' };   // nome antigo vira perfil gola
  f = M.ferragens(m);
  assert.ok(f.some(t => /^perfil gola 30 mm: 3 peças/.test(t)));
  assert.ok(M.montar(m).pecas.filter(p => p.cls === 'porta').every(p => /perfil gola 30 mm encaixado na borda de cima/.test(p.obs)));
  // vão com pega própria: gaveta com cava, portas com travessa
  m.over = {};
  m.vao.filhos[0].abertura = 'cava'; m.vao.filhos[1].abertura = 'travessa';
  const pe = M.montar(m).pecas;
  assert.match(pe.find(p => p.nome === 'Frente de gaveta').obs, /cava usinada na borda de cima/);
  assert.ok(pe.some(p => p.nome === 'Travessa puxador'));

});

test('porta passante: aéreo passa embaixo da caixa', () => {
  const m = M.novoModulo('aereo');
  m.vao = M.novoVao({ frente: '2portas' });
  const antes = M.montar(m).pecas.find(p => p.nome === 'Porta').y0;
  m.over = { abertura: 'passante' };
  const r = M.montar(m);
  const p = r.pecas.find(x => x.nome === 'Porta');
  assert.strictEqual(p.y0, antes - 25);
  assert.match(p.obs, /passa 25 da caixa embaixo/);
  assert.deepStrictEqual(r.avisos, []);
  assert.ok(!M.ferragens(m).some(t => /puxador/.test(t)));
});

test('puxador travessa (L em MDF) e perfil gola: frente mais curta, L na caixa, gaveta abaixo do L', () => {
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao({ frente: 'gavetas', gav: 2 }), M.novoVao({ frente: '2portas' })], tam: [300] });
  const antes = M.montar(m).pecas.filter(p => p.cls === 'porta').map(p => p.y1 - p.y0);
  m.over = { abertura: 'travessa' };
  const r = M.montar(m), fr = r.pecas.filter(p => p.cls === 'porta');
  assert.deepStrictEqual(fr.map(p => p.y1 - p.y0), antes.map(h => h - 30));
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Travessa puxador').length, 3);   // 2 gavetas + 1 para as 2 portas
  assert.deepStrictEqual(r.avisos, []);
  // a caixa da gaveta fica abaixo do L
  const L = r.pecas.filter(p => p.nome === 'Travessa puxador');
  for (const lat of r.pecas.filter(p => p.nome === 'Gaveta · lateral')) assert.ok(L.every(l => lat.y1 <= l.y0 + 0.01 || lat.y0 >= l.y1 - 0.01));
  m.over = { abertura: 'gola' };
  const f = M.ferragens(m);
  assert.ok(f.some(t => /^perfil gola 30 mm: 4 peças/.test(t)));   // um perfil em cada frente
  const pg = M.montar(m).pecas;
  assert.ok(!pg.some(p => /^(Perfil gola|Travessa puxador)/.test(p.nome) && !p.so3d));
  assert.deepStrictEqual(pg.filter(p => p.cls === 'porta').map(p => p.y1 - p.y0), antes.map(h => h - 30));
});

test('vão dividido na altura: frentes separadas ou uma frente inteira', () => {
  const m = M.novoModulo('roupeiro');
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao({ frente: '2portas' }), M.novoVao({ frente: '2portas', prat: 3 })], tam: [400] });
  let r = M.montar(m);
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Porta').length, 4);
  m.vao.inteira = '2portas';
  r = M.montar(m);
  const portas = r.pecas.filter(p => p.nome === 'Porta');
  assert.strictEqual(portas.length, 2);
  assert.ok(portas.every(p => p.y1 - p.y0 > 2000 && p.vao === m.vao.id && p.nDob >= 4));
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Prateleira').length, 3);   // o de dentro continua
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Prateleira fixa').length, 1);
  assert.deepStrictEqual(r.avisos, []);
});

test('perfil gola em porta alta vai em pé no lado de abrir, sem aviso', () => {
  const m = M.novoModulo('roupeiro');
  m.vao = M.novoVao({ frente: '2portas' });
  const antes = M.montar(m).pecas.filter(p => p.nome === 'Porta').map(p => p.x1 - p.x0);
  m.over = { abertura: 'gola' };
  const r = M.montar(m), portas = r.pecas.filter(p => p.nome === 'Porta').sort((a, b) => a.x0 - b.x0);
  assert.deepStrictEqual(r.avisos, []);
  assert.deepStrictEqual(portas.map(p => p.x1 - p.x0), antes.map(w => w - 30));
  assert.ok(portas.every(p => /borda do lado de abrir/.test(p.obs)));
  const pg = r.pecas.filter(p => p.gola);
  assert.ok(pg.every(p => p.y1 - p.y0 > 1500));          // perfil em pé
  m.over = { abertura: 'gola', puxBorda: 'lado' };
  m.vao = M.novoVao({ frente: 'gavetas', gav: 2 });   // gaveta não tem lado: vai em cima
  assert.deepStrictEqual(M.montar(m).avisos.filter(t => /gola/i.test(t)), []);
});

test('gaveta embutida atrás da porta; sob frente inteira sempre embutida', () => {
  const m = M.novoModulo('roupeiro');
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao({ frente: 'nenhuma', prat: 2 }), M.novoVao({ frente: 'gavetas', gav: 3 })], tam: [null, 600] });
  m.vao.inteira = '2portas';
  let r = M.montar(m);
  assert.deepStrictEqual(r.avisos, []);
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Gaveta interna · frente').length, 3);
  assert.ok(!r.pecas.some(p => p.nome === 'Frente de gaveta'));
  m.vao.inteira = 'sep';
  m.vao.filhos[1].gEmb = 'sim';
  r = M.montar(m);
  assert.strictEqual(r.pecas.filter(p => p.nome === 'Gaveta interna · frente').length, 3);
});

test('puxador em posição + modelo (como na Marcenaria Diferente); pega antiga migra', () => {
  assert.deepStrictEqual(M.migPega({ abertura: 'pulsador' }), { puxBorda: 'sem', toque: 'sim' });
  assert.deepStrictEqual(M.migPega({ abertura: 'nenhum' }), { puxBorda: 'sem', toque: 'nao' });
  assert.deepStrictEqual(M.migPega({ abertura: 'passante' }, 1500), { puxBorda: 'passBaixo' });
  assert.deepStrictEqual(M.migPega({ abertura: 'perfil' }), { abertura: 'gola' });
  const m = M.novoModulo('balcao');
  m.vao = M.novoVao({ div: 'h', filhos: [M.novoVao({ frente: 'gavetas', gav: 1 }), M.novoVao({ frente: '2portas' })], tam: [150] });
  // sem puxador + fecho toque
  m.over = { puxBorda: 'sem', toque: 'sim' };
  assert.ok(M.montar(m).pecas.filter(p => p.cls === 'porta').every(p => p.aber === 'pulsador'));
  // passante em cima: portas passam, a gaveta não
  m.over = { puxBorda: 'passCima' };
  const pe = M.montar(m).pecas;
  assert.strictEqual(pe.find(p => p.nome === 'Frente de gaveta').aber, 'nenhum');
  // avulso: alça 128 em pé (no 3D) e na lista de ferragens; o vão de baixo troca para ponto
  m.over = { puxBorda: 'lado', abertura: 'puxador', puxUn: 'alca', puxFuro: '160' };
  m.vao.filhos[1].puxUn = 'ponto';
  const pp = M.montar(m).pecas;
  const pux = pp.filter(p => p.nome === 'Puxador');
  assert.strictEqual(pux.length, 3);
  assert.ok(pux.every(p => p.so3d && p.cls === 'metal'));
  const alca = pux.find(p => p.y1 - p.y0 > 100 || p.x1 - p.x0 > 100);
  assert.ok(alca && Math.round(Math.max(alca.x1 - alca.x0, alca.y1 - alca.y0)) === 184);   // gaveta: deitada (não vai em pé)
  const f = M.ferragens(m);
  assert.ok(f.includes('1 puxador alça 160 mm') && f.includes('2 puxadores ponto'), f.join(' | '));
  assert.match(pp.find(p => p.nome === 'Porta').obs, /puxador ponto em pé, no lado de abrir/);
});

test('largura das travessas do tampo: digitada, de 50 até a metade da profundidade − 50', () => {
  const m = { ...M.novoModulo('balcao'), tampo: 'travessas', P: 515 };   // caixa 500 + porta 15
  const larg = (mm) => { const t = M.montar({ ...m, over: { ...(m.over || {}), travessa: mm } }).pecas.filter(p => p.nome === 'Travessa'); return t.map(p => Math.round(p.z1 - p.z0)); };
  assert.deepStrictEqual(M.limTrav(500), { min: 50, max: 200 });
  assert.deepStrictEqual(larg(120), [120, 120]);
  assert.deepStrictEqual(larg(30), [50, 50]);      // abaixo do mínimo
  assert.deepStrictEqual(larg(260), [200, 200]);   // acima de 500/2 − 50
  assert.ok(M.problemas({ ...m, P: 190 }).some(t => t.includes('mínimo 215 mm')));
  assert.deepStrictEqual(M.problemas({ ...m, over: { ...(m.over || {}), travessa: 260 } }), []);
});

test('biblioteca: todo modelo base monta sem aviso', () => {
  for (const [k, t] of Object.entries(M.MODELOS)) {
    assert.deepStrictEqual(M.montar(M.novoModulo(k)).avisos, [], k);
  }
});

test('colisão: dobradiça desvia sozinha do afastador da gaveta interna', () => {
  const m = M.novoModulo('balcao'); m.vao.gInt = 1;
  const r = M.montar(m);
  assert.deepStrictEqual(r.avisos, []);
  assert.match(r.pecas.find(p => p.nome === 'Porta').obs, /desviada para não bater: 100 → \d+/);
  for (const f of r.ferr.filter(f => f.nome === 'Dobradiça')) assert.ok(!r.pecas.some(p => p.nome === 'Afastador' && Math.min(f.y1, p.y1) - Math.max(f.y0, p.y0) > 2 && Math.min(f.x1, p.x1) - Math.max(f.x0, p.x0) > 2));
});

test('colisão: avisa o que não tem como desviar', () => {
  const m = { ...M.novoModulo('balcao'), tampo: 'travessas', travF: 'empe', vao: M.novoVao({ frente: 'porta' }), L: 400 };
  m.over = { abertura: 'travessa' };
  assert.ok(M.montar(m).avisos.some(t => /Colisão: travessa em pé bate em travessa puxador/.test(t)));
  const g = { ...M.novoModulo('comoda'), L: 180 }; g.over = { puxFuro: 256 };
  assert.ok(M.montar(g).avisos.some(t => /puxador alça 256 mm não cabe/.test(t)));
});

test('colisão de furos: desencontrados dos dois lados da chapa batem; o mesmo furo passante não', () => {
  const f = (em, s, a) => ({ nome: 'furo do suporte da prateleira', eixo: 'x', em, s, a, b: 300, d: 5, prof: 10, vao: 'v' });
  assert.strictEqual(M.colisoes([], [], [f(400, -1, 200), f(385, 1, 203)], [], {}).length, 1);   // divisória de 15: 10 + 10 se cruzam
  assert.strictEqual(M.colisoes([], [], [f(400, -1, 200), f(385, 1, 200)], [], {}).length, 0);   // mesmo lugar: passante
  assert.strictEqual(M.colisoes([], [], [f(400, -1, 200), f(385, 1, 230)], [], {}).length, 0);   // longe
});

test('porta de correr embutida no vão inteiro: o que fica dentro recua os trilhos', () => {
  const m = { ...M.novoModulo('roupeiro'), L: 1800, vao: { ...M.novoVao({ div: 'h', filhos: [M.novoVao({}), M.novoVao({ div: 'v', filhos: [M.novoVao({}), M.novoVao({ prat: 3 })] })], tam: [400] }), inteira: 'correr', folhas: 2 } };
  m.over = { frentes: 'embutida' };
  const r = M.montar(m);
  assert.deepStrictEqual(r.avisos, []);
  const folhas = r.pecas.filter(p => p.nome === 'Porta de correr'), z = Math.min(...folhas.map(p => p.z0));
  for (const p of r.pecas.filter(p => /Divisória|Prateleira/.test(p.nome))) assert.ok(p.z1 <= z + 0.01, p.nome);
});

test('porta baixa: as dobradiças ficam em ordem, 80 uma da outra', () => {
  const m = { ...M.novoModulo('aereo'), A: 220, vao: M.novoVao({ frente: 'porta' }) };
  const obs = M.montar(m).pecas.find(p => p.nome === 'Porta').obs, [a, b] = obs.match(/centros a ([\d,]+) \/ ([\d,]+)/).slice(1).map(t => Number(t.replace(',', '.')));
  assert.ok(b - a >= 80 && a >= 40, obs);
});

test('canto em L: monta sem aviso nos dois lados, portas no canto de dentro, base em 2 peças', () => {
  for (const ladoL of ['D', 'E']) {
    const m = { ...M.novoModulo('cantoL'), ladoL };
    assert.deepStrictEqual(M.problemas(m), []);
    const { pecas } = M.montar(m);
    const portas = pecas.filter(p => p.nome === 'Porta');
    assert.strictEqual(portas.length, 2);
    assert.strictEqual(pecas.filter(p => /^Base/.test(p.nome)).length, 2);
    // uma porta de frente (fina em z) e a outra de lado (fina em x), as duas na face de dentro do L
    assert.ok(portas.some(p => p.z1 - p.z0 === 15) && portas.some(p => p.x1 - p.x0 === 15));
  }
  const g = { ...M.novoModulo('cantoL'), vao: M.novoVao({ frente: '2portas', interno: 'giratoria' }) };
  assert.deepStrictEqual(M.problemas(g), []);
  assert.ok(M.ferragens(g).some(t => /bandeja giratória 3\/4/.test(t)));
  assert.ok(M.problemas({ ...M.novoModulo('cantoL'), L2: 600 }).some(t => /150 a mais/.test(t)));
});

test('canto cego: frente cega + regulador, porta só no resto e dobradiça do lado de fora', () => {
  const m = { ...M.novoModulo('balcao'), L: 1000, canto: 'E', vao: M.novoVao({ frente: 'porta' }) };
  assert.deepStrictEqual(M.problemas(m), []);
  const { pecas } = M.montar(m);
  const fc = pecas.find(p => p.nome === 'Frente cega'), rg = pecas.find(p => p.nome === 'Regulador'), pt = pecas.find(p => p.nome === 'Porta');
  assert.ok(fc && rg && pt);
  assert.ok(fc.x1 <= rg.x0 && rg.x1 < pt.x0, 'frente cega, regulador e porta em ordem');
  assert.strictEqual(pt.lado, 'D');
  // 2 portas: a do lado do canto não tem onde prender a dobradiça
  assert.ok(M.problemas({ ...m, vao: M.novoVao({ frente: '2portas' }) }).some(t => /lado do canto/.test(t)));
  // sem regulador
  assert.ok(!M.montar({ ...m, reg: 0 }).pecas.some(p => p.nome === 'Regulador'));
});

test('rodapé corrido, sapata e roda-teto', () => {
  const b = { ...M.novoModulo('balcao'), rodFrente: 'fora' };
  assert.deepStrictEqual(M.problemas(b), []);
  let ps = M.montar(b).pecas;
  const rf = ps.find(p => p.nome === 'Rodapé · frente');
  assert.strictEqual(rf.x1 - rf.x0, b.L);
  assert.strictEqual(ps.filter(p => p.nome === 'Lateral com recorte').length, 2);
  const s = { ...M.novoModulo('aereo'), chao: 0, rodape: 0, sapata: 20, rodaTeto: 150 };
  assert.deepStrictEqual(M.problemas(s), []);
  ps = M.montar(s).pecas;
  assert.strictEqual(Math.min(...ps.filter(p => !p.so3d).map(p => p.y0)), 20);
  // altura digitada é a final: a caixa diminui a sapata e o roda-teto
  assert.strictEqual(Math.max(...ps.filter(p => p.nome === 'Lateral').map(p => p.y1)), s.A - 150);
  assert.ok(ps.find(p => p.nome === 'Roda-teto' && p.y0 === s.A - 150 && p.y1 === s.A));
  assert.ok(M.ferragens(s).some(t => /4 sapatas niveladoras de 20 mm/.test(t)));
});

test('dentro do vão: colmeia, adega, forno, porta-tempero, lixeira, porta-pano, bandeja interna', () => {
  const mod = (vao, extra = {}) => ({ ...M.novoModulo('balcao'), ...extra, vao: M.novoVao(vao) });
  // colmeia 3 × 2 com prateleiras inteiras: 1 prateleira inteira + 2 × 2 divisórias cortadas
  let ps = M.montar(mod({ interno: 'colmeia', colX: 3, colY: 2 })).pecas;
  assert.strictEqual(ps.filter(p => p.nome === 'Colmeia · prateleira').length, 1);
  assert.strictEqual(ps.filter(p => p.nome === 'Colmeia · divisória').length, 4);
  ps = M.montar(mod({ interno: 'colmeia', colX: 3, colY: 2, colTipo: 'prat' })).pecas;
  assert.strictEqual(ps.filter(p => p.nome === 'Colmeia · divisória').length, 2);
  assert.strictEqual(ps.filter(p => p.nome === 'Colmeia · prateleira').length, 3);
  const ad = mod({ interno: 'adega' }, { L: 600 });
  assert.deepStrictEqual(M.problemas(ad), []);
  assert.ok(M.montar(ad).regioes[0].garrafas > 10);
  // forno de 560 cabe num balcão de 600 (o fundo leva recorte atrás dele); num de 500 não
  const fo = mod({ interno: 'eletro' }, { L: 600 });
  assert.deepStrictEqual(M.problemas(fo), []);
  assert.match(M.montar(fo).pecas.find(p => p.nome === 'Fundo').obs, /recorte .* atrás do forno/);
  assert.ok(M.problemas(mod({ interno: 'eletro' }, { L: 500 })).some(t => /nicho pede 560/.test(t)));
  for (const [frente, re] of [['tempero', /porta-tempero/], ['lixeira', /lixeira deslizante/]]) {
    const m = mod({ frente }, { L: frente === 'tempero' ? 200 : 500 });
    assert.deepStrictEqual(M.problemas(m), []);
    assert.ok(M.ferragens(m).some(t => re.test(t)));
  }
  assert.ok(M.ferragens(mod({ frente: 'porta', interno: 'pano' })).some(t => /porta-pano/.test(t)));
  // bandeja interna = gaveta interna baixa (altura só deste vão)
  ps = M.montar(mod({ frente: '2portas', gInt: 2, gIntAlt: 100 })).pecas.filter(p => p.nome === 'Gaveta · lateral');
  assert.strictEqual(ps.length, 4);
  assert.ok(ps.every(p => p.y1 - p.y0 <= 70));
});

test('partes avulsas: painel ripado, prateleira, mesa e cama', () => {
  const pa = M.novoModulo('painel', 15);
  assert.deepStrictEqual(M.problemas(pa), []);
  const ripas = M.montar(pa).pecas.filter(p => p.nome === 'Ripa');
  assert.strictEqual(ripas.length, Math.floor((pa.L + 15) / 45));
  assert.ok(ripas[0].x0 > 0 && Math.abs(ripas[0].x0 - (pa.L - ripas.at(-1).x1)) < 0.01, 'ripas centralizadas');
  assert.ok(M.problemas({ ...pa, L: 3000 }).some(t => /não cabe numa chapa/.test(t)));
  const pr = M.novoModulo('prateleira', 15);
  assert.deepStrictEqual(M.problemas(pr), []);
  assert.ok(M.ferragens(pr).some(t => /suportes ocultos/.test(t)));
  assert.ok(M.problemas({ ...pr, engrossa: 0, A: 15 }).some(t => /Suporte oculto/.test(t)));
  const me = M.novoModulo('mesa', 15);
  assert.deepStrictEqual(M.problemas(me), []);
  assert.strictEqual(M.montar(me).pecas.filter(p => p.nome === 'Pé lateral').length, 2);
  const ca = M.novoModulo('cama', 15);
  assert.deepStrictEqual(M.problemas(ca), []);
  assert.strictEqual(ca.L, 1580 + 2 * (20 + 15));
  const king = M.normalizar({ ...ca, colchao: 'king' });
  assert.strictEqual(M.montar(king).pecas.filter(p => p.nome === 'Estrado').length, 2);
});

test('porta de correr: suspensa, trilho embutido com canal e descontos do kit', () => {
  const g = { ...M.novoModulo('roupeiro'), over: { frentes: 'embutida' }, vao: M.novoVao({ frente: 'correr', folhas: 2, sistema: 'suspensa', trilho: 'embutido', dCima: 40, dBaixo: 10 }) };
  assert.deepStrictEqual(M.problemas(g), []);
  const { pecas } = M.montar(g);
  const fs = pecas.filter(p => p.nome === 'Porta de correr');
  const sem = M.montar({ ...g, vao: M.novoVao({ frente: 'correr', folhas: 2 }) }).pecas.filter(p => p.nome === 'Porta de correr');
  assert.strictEqual(fs[0].y1 - fs[0].y0, sem[0].y1 - sem[0].y0 - 50);
  assert.ok(pecas.some(p => /canal do trilho de correr embaixo/.test(p.obs || '')));
  assert.ok(pecas.some(p => /canal da guia de baixo/.test(p.obs || '')));
  assert.ok(M.ferragens(g).some(t => /porta de correr suspensa 2 folhas: trilho superior embutido/.test(t)));
  assert.ok(M.problemas({ ...g, over: {} }).some(t => /trilho embutido .* é para frentes embutidas/.test(t)));
});

test('sala: cômodo automático, 4 paredes, colisão e encaixe ao arrastar', async () => {
  const S = await import('../docs/ambiente/sala.js');
  const a = M.novoModulo('balcao'), b = M.novoModulo('balcao'), c = { ...M.novoModulo('aereo'), parede: 'E' };
  let ps = S.posicoes([a, b, c]);
  assert.deepStrictEqual(ps.map(p => p.o), [0, 800, 550]);   // na esquerda, começa depois da fundura do fundo
  // girado na parede da esquerda: a profundidade vira x e a largura vira z
  const w = ps[2].caixa({ x0: 0, x1: c.L, z0: 0, z1: c.P });
  assert.deepStrictEqual([w.x0, w.x1, w.z0, w.z1], [0, c.P, 550, 550 + c.L]);
  assert.deepStrictEqual(S.conflitos([a, b, c]).flat(), []);
  // automático: começa com 5000 × 3000 × 2700; cresce para caber
  assert.deepStrictEqual([S.salaDe([a]).W, S.salaDe([a]).D, S.salaDe([a]).H], [5000, 3000, 2700]);
  assert.strictEqual(S.salaDe([a, b, { ...b, pos: 5500 }]).W, 6300);
  // na parede da direita e da frente ficam de costas para ela
  const s = { W: 4000, D: 3000, H: 2700, auto: false };
  const pd = S.posicoes([{ ...a, parede: 'D', pos: 1000 }], s)[0].caixa({ x0: 0, x1: a.L, z0: 0, z1: a.P });
  assert.deepStrictEqual([pd.x0, pd.x1, pd.z0, pd.z1], [4000 - a.P, 4000, 1000, 1800]);
  const pf = S.posicoes([{ ...a, parede: 'F', pos: 0 }], s)[0].caixa({ x0: 0, x1: a.L, z0: 0, z1: a.P });
  assert.deepStrictEqual([pf.x0, pf.x1, pf.z0, pf.z1], [0, 800, 3000 - a.P, 3000]);
  // um em cima do outro: os dois avisam; aéreo acima do balcão não bate
  const out = S.conflitos([a, { ...b, pos: 400 }]);
  assert.match(out[0][0], /Bate no módulo 2/);
  assert.match(out[1][0], /Bate no módulo 1/);
  assert.deepStrictEqual(S.conflitos([a, { ...M.novoModulo('aereo'), pos: 0 }]).flat(), []);
  // cômodo digitado: passa da parede e do teto
  const r = S.conflitos([a, b, { ...c, A: 700, chao: 1500 }], { W: 1500, D: 2000, H: 2000, auto: false });
  assert.match(r[1][0], /Passa 100 mm do fim da parede/);
  assert.ok(r[2].some(t => /Passa 200 mm do teto/.test(t)));
  // arrastar: perto do vizinho encaixa nele; longe fica onde soltou; não passa do fim da parede
  assert.strictEqual(S.encaixar([a, b], 1, 830), 800);
  assert.strictEqual(S.encaixar([a, b], 1, 1000), 1000);
  assert.strictEqual(S.encaixar([a, b], 1, 9000, s), 4000 - 800);
  // parede mais perto do cursor
  assert.deepStrictEqual(S.paredePerto(s, 2000, 200), { parede: 'fundo', ao: 2000 });
  assert.deepStrictEqual(S.paredePerto(s, 150, 1500), { parede: 'E', ao: 1500 });
  assert.deepStrictEqual(S.paredePerto(s, 3900, 1500), { parede: 'D', ao: 1500 });
  assert.deepStrictEqual(S.paredePerto(s, 2000, 2900), { parede: 'F', ao: 2000 });
  // folgas até o vizinho / canto
  assert.deepStrictEqual(S.folgas([a, { ...b, pos: 1000 }], 1, s), { antes: 200, depois: 2200 });
  // sala antiga (W/prof/E/D) vira cômodo
  assert.deepStrictEqual(S.migrarSala({ W: 4500, prof: 3000, H: 2600, E: true, D: false }), { W: 4500, D: 3000, H: 2600, auto: false });
  assert.strictEqual(S.migrarSala({ W: 0, H: 2700 }).auto, true);
  // canto em L na parede do fundo + balcão na esquerda depois dele: não bate
  const l = M.novoModulo('cantoL');
  assert.deepStrictEqual(S.conflitos([{ ...l, ladoL: 'E' }, { ...b, parede: 'E' }]).flat(), []);
});

test('cor da chapa e fita: por grupo, troca no módulo e no vão, metros de fita', () => {
  const b = M.novoModulo('balcao');
  let ps = M.montar(b, { corCaixa: 'Branco TX', corFrente: 'Freijó', fitaFrente: 2 }).pecas.filter(p => !p.so3d);
  assert.ok(ps.filter(p => p.cls === 'caixa').every(p => p.cor === 'Branco TX'));
  assert.ok(ps.filter(p => p.cls === 'fundo').every(p => p.cor === 'Branco TX'));   // fundo vazio = cor da caixa
  const porta = ps.find(p => p.cls === 'porta');
  assert.strictEqual(porta.cor, 'Freijó');
  assert.strictEqual(porta.fitaEsp, 2);
  assert.strictEqual(ps.find(p => p.cls === 'caixa' && p.fita).fitaEsp, 0.45);
  // módulo troca a cor das frentes; um vão troca só a dele
  const v = M.novoVao({ frente: 'porta' }), v2 = M.novoVao({ frente: 'porta', corFrente: 'Grafite' });
  const m = { ...b, over: { corFrente: 'Carvalho' }, vao: { ...M.novoVao(), div: 'v', filhos: [v, v2], tam: [] } };
  ps = M.montar(m).pecas.filter(p => p.cls === 'porta');
  assert.deepStrictEqual(ps.map(p => p.cor).sort(), ['Carvalho', 'Grafite']);
  assert.strictEqual(M.metrosFita({ fita: '4 lados' }, 700, 400), 2.2);
  assert.strictEqual(M.metrosFita({ fita: '1 comprimento' }, 700, 400), 0.7);
});

test('gabinete de pia: fundo com recorte, sem fundo, recorte da cuba no tampo', () => {
  // padrão: sem fundo, sem divisória automática (vão livre para a hidráulica)
  const g0 = M.novoModulo('pia');
  assert.ok(!M.montar(g0).pecas.some(p => p.cls === 'fundo' && /^Fundo/.test(p.nome)));
  assert.ok(!g0.vao.div && !M.montar(g0).pecas.some(p => p.nome === 'Divisória'));
  const g = { ...g0, pia: 'recorte' };
  assert.deepStrictEqual(M.problemas(g), []);
  const fs = M.montar(g).pecas.filter(p => p.cls === 'fundo' && /^Fundo/.test(p.nome)), f = fs[0];
  assert.strictEqual(fs.length, 1);   // fundo inteiro
  assert.ok(f && f.vazado && /recorte .* × 300 embaixo/.test(f.obs));
  const b0 = M.novoModulo('gabBanheiro');
  assert.strictEqual(b0.tampo, 'travessas'); assert.strictEqual(b0.pia, 'sem');
  const b = { ...b0, tampo: 'inteiro', P: 465, cubaL: 460, cubaP: 300 };   // caixa 450 + porta 15
  assert.deepStrictEqual(M.problemas(b), []);
  const t = M.montar(b).pecas.find(p => p.nome === 'Tampo com recorte');
  assert.strictEqual(t.vazado.x1 - t.vazado.x0, 460);
  assert.strictEqual(t.z1 - t.vazado.z1, 100);
  assert.ok(M.problemas({ ...b, cubaL: 780 }).some(x => /não cabe no tampo/.test(x)));
  assert.ok(M.problemas({ ...g, cubaL: 400, cubaP: 300 }).some(x => /só com tampo inteiro/.test(x)));
});

test('medida final: rodapé, sapata, roda-teto e tamponamento e frente entram dentro da medida digitada', () => {
  const g = { ...M.novoModulo('roupeiro'), rodape: 100, sapata: 15, rodaTeto: 50, tampE: 'sim', tampD: 'sim', tampT: 'sim' };
  const ps = M.montar(g).pecas.filter(p => !p.so3d || p.nome === 'Sapata');
  const max = (k) => Math.max(...ps.map(p => p[k])), min = (k) => Math.min(...ps.map(p => p[k]));
  assert.deepStrictEqual([min('x0'), max('x1'), min('y0'), max('y1')], [0, g.L, 0, g.A]);
  // profundidade: a digitada é a total; sobreposta tira a espessura da caixa, embutida fica dentro
  const caixa = M.montar(g).pecas.filter(p => p.cls === 'caixa');
  const ef = M.montar(g).pecas.find(p => p.nome === 'Porta').esp;
  assert.strictEqual(Math.max(...M.montar(g).pecas.filter(p => p.cls === 'porta').map(p => p.z1)), g.P);
  assert.strictEqual(Math.max(...caixa.map(p => p.z1)), g.P - ef);
  const emb = M.montar(g, { frentes: 'embutida' }).pecas;
  assert.ok(Math.max(...emb.filter(p => p.cls === 'porta').map(p => p.z1)) <= g.P);
});

test('porta de perfil de alumínio com vidro e prateleira de vidro: fora da chapa, na lista de ferragens/vidros', () => {
  const a = M.novoModulo('aereo');
  const folhas = [];
  (function f(v) { if (v.filhos?.length) v.filhos.forEach(f); else folhas.push(v); })(a.vao);
  const v = folhas.find(x => x.frente === '2portas' || x.frente === 'porta');
  Object.assign(v, { vidro: 'perfil', prat: 2, pratVidro: 'sim' });
  assert.deepStrictEqual(M.problemas(a), []);
  const ps = M.montar(a).pecas;
  assert.ok(ps.filter(p => p.vidro === 'perfil').every(p => p.so3d && p.nome === 'Porta de perfil com vidro'));
  assert.ok(!ps.some(p => !p.so3d && /^Porta$|^Prateleira$/.test(p.nome) && p.vao === v.id));
  const fr = M.ferragens(a);
  assert.ok(fr.some(t => /porta.* de perfil de alumínio com vidro 4 mm/.test(t)));
  assert.ok(fr.some(t => /dobradiças? para porta de perfil/.test(t)));
  assert.ok(fr.some(t => /^2 prateleiras de vidro 8 mm/.test(t)));
  assert.ok(fr.some(t => /^8 suportes para prateleira de vidro/.test(t)));
  assert.ok(!fr.some(t => /suportes de prateleira:/.test(t)));
});

test('canto em diagonal: base/tampo chanfrados, porta a 45°, espelha para a direita', () => {
  const d = M.novoModulo('diagonal');
  assert.deepStrictEqual(M.problemas(d), []);
  const ps = M.montar(d).pecas;
  const base = ps.find(p => p.nome === 'Base');
  assert.ok(base.poli.length === 5 && /chanfrada: tira 350 × 350/.test(base.obs));
  const porta = ps.find(p => p.nome === 'Porta');
  assert.ok(porta.diag && Math.abs(porta.x1 - porta.x0 - Math.hypot(365 - M.cfg(d).folgaLatE, 365 - M.cfg(d).folgaLatD)) < 0.01);
  // canto na direita (padrão): a lateral do lado da parede E fica em x = L - P .. L
  assert.ok(ps.some(p => p.nome === 'Lateral' && p.x0 === d.L - (d.P - 15) && p.x1 === d.L));
  const e = M.montar({ ...d, ladoL: 'E' }).pecas;
  assert.ok(e.some(p => p.nome === 'Lateral' && p.x0 === 0 && p.x1 === d.P - 15));
  assert.ok(M.ferragens(d).some(t => /2 dobradiças para porta em ângulo de 45°/.test(t)));
  assert.ok(M.problemas({ ...d, L: 600 }).some(t => /150 a mais/.test(t)));
});

test('móveis: escrivaninha e penteadeira com gaveteiro, gaveteiro volante com rodízio, bicama e beliche', () => {
  const es = M.novoModulo('escrivaninha');
  let ps = M.montar(es).pecas;
  assert.strictEqual(ps.filter(p => p.nome === 'Frente de gaveta').length, 3);
  assert.strictEqual(ps.filter(p => p.nome === 'Pé lateral').length, 1);            // do outro lado é o gaveteiro
  assert.ok(Math.max(...ps.filter(p => p.nome === 'Frente de gaveta').map(p => p.x1)) <= es.L);
  assert.ok(M.ferragens(es).some(t => /^gaveteiro direito: 3 pares de corrediça/.test(t)));
  const pe = M.novoModulo('penteadeira');
  assert.strictEqual(M.montar(pe).pecas.filter(p => p.nome === 'Frente de gaveta').length, 4);
  assert.ok(M.problemas({ ...pe, L: 900 }).some(t => /para as pernas/.test(t)));
  const vo = M.novoModulo('volante');
  ps = M.montar(vo).pecas;
  assert.strictEqual(ps.filter(p => p.nome === 'Rodízio').length, 4);
  assert.strictEqual(Math.max(...ps.map(p => p.y1)), vo.A);                        // rodízio dentro da altura
  assert.ok(M.ferragens(vo).some(t => /^4 rodízios de 50 mm/.test(t)));
  const bi = M.novoModulo('bicama');
  ps = M.montar(bi).pecas;
  assert.ok(ps.some(p => p.nome === 'Saia lateral') && ps.some(p => p.nome === 'Cama de baixo · estrado'));
  assert.ok(M.ferragens(bi).some(t => /4 rodízios de 50 mm \(cama de baixo\)/.test(t)));
  const be = M.novoModulo('beliche');
  ps = M.montar(be).pecas;
  assert.ok(ps.some(p => p.nome === 'Estrado de cima') && ps.filter(p => p.nome === 'Escada · degrau').length >= 4);
  assert.strictEqual(ps.find(p => p.nome === 'Cabeceira').y1, be.alt2 + 300);
  assert.ok(M.problemas({ ...be, alt2: 1000 }).some(t => /mínimo 750/.test(t)));
});

test('nicho com LED: canal na peça de cima do vão e perfil na lista de ferragens', () => {
  const n = M.novoModulo('nicho'); n.L = 800; n.vao.led = 'perfil';   // LED é opção do vão em qualquer módulo
  assert.deepStrictEqual(M.problemas(n), []);
  const ps = M.montar(n).pecas;
  const t = ps.find(p => /canal para perfil LED/.test(p.obs || ''));
  assert.ok(t && t.nome === 'Tampo' && new RegExp(`${n.L - 2 * n.esp} de comprimento`).test(t.obs));
  assert.ok(M.ferragens(n).some(x => /^1 perfil LED de embutir 770 mm/.test(x)));
  // só usinagem: canal sim, perfil não
  const u = { ...n, vao: { ...n.vao, led: 'usinagem' } };
  assert.ok(M.montar(u).pecas.some(p => /canal para perfil LED/.test(p.obs || '')));
  assert.ok(!M.ferragens(u).some(x => /perfil LED/.test(x)));
});

test('prateleiras soltas: espaços iguais ou com a medida de cada espaço', () => {
  const m = M.novoModulo('roupeiro');
  const dir = m.vao.filhos[1].filhos[1];   // coluna das prateleiras
  const prats = (mm) => M.montar(mm).pecas.filter(p => p.vao === dir.id && p.nome === 'Prateleira').map(p => p.y0).sort((a, b) => a - b);
  const reg = (mm) => M.montar(mm).regioes.find(r => r.id === dir.id) || M.montar(mm).regioes.find(r => r.vao === dir.id);
  // automático: 4 prateleiras, 5 espaços iguais
  const y = prats(m), e = m.esp;
  assert.strictEqual(y.length, 4);
  const passos = y.slice(1).map((v, k) => v - y[k]);
  passos.forEach(p => assert.ok(Math.abs(p - passos[0]) < 0.01));
  // tirar e pôr: 2 prateleiras
  dir.prat = 2; assert.strictEqual(prats(m).length, 2);
  // medida de cada espaço: 1º (em cima) 300, os outros repartem
  dir.prat = 2; dir.pAlturas = [300];
  const y2 = prats(m), topo = Math.max(...M.montar(m).pecas.filter(p => p.vao === dir.id && p.nome === 'Prateleira').map(p => p.y1));
  const esp = M.espacosPrat(dir, 1000, 2, e);
  assert.strictEqual(esp.hs[0], 300);
  assert.ok(Math.abs(esp.hs[1] - esp.hs[2]) < 0.01);
  assert.strictEqual(y2.length, 2);
  // espaços que não fecham a conta avisam
  dir.pAlturas = [300, 300, 300];
  assert.ok(M.montar(m).avisos.some(t => /Prateleiras do .*somam 900/.test(typeof t === 'string' ? t : t.texto || t.t || JSON.stringify(t))));
});

test('roda-teto: só na frente, 3 lados ou em L', () => {
  const base = { ...M.novoModulo('roupeiro'), rodaTeto: 60 };
  const rts = (m) => M.montar(m).pecas.filter(p => p.nome === 'Roda-teto');
  assert.strictEqual(rts(base).length, 1);
  const tres = rts({ ...base, rtLados: '3' });
  assert.strictEqual(tres.length, 3);
  tres.forEach(p => { assert.strictEqual(p.y1, base.A); assert.strictEqual(p.y0, base.A - 60); });
  const e = rts({ ...base, rtLados: 'E' });
  assert.strictEqual(e.length, 2);
  assert.ok(e.some(p => p.x0 === 0 && p.z0 === 0 && p.x1 - p.x0 < 30));
  const d = rts({ ...base, rtLados: 'D' });
  assert.ok(d.some(p => p.x1 === base.L && p.z0 === 0 && p.x1 - p.x0 < 30));
});

test('porta-pano: lado esquerdo ou direito, olhando de frente (x = 0 é a esquerda)', () => {
  const m = M.novoModulo('balcao');
  m.vao.interno = 'pano';
  const pp = (mm) => M.montar(mm).pecas.find(p => p.nome === 'Porta-pano');
  const d = pp(m);
  assert.ok(d.x0 > m.L / 2, 'padrão: direita');
  m.vao.ladoPano = 'E';
  const e = pp(m);
  assert.ok(e.x1 < m.L / 2, 'esquerda');
  assert.ok(M.ferragens(m).some(t => /lateral esquerda/.test(t)));
});

test('frente inteira: de cima a baixo ou de um lado ao outro (divisória por trás)', () => {
  const m = M.novoModulo('roupeiro');
  const portas = (mm) => M.montar(mm).pecas.filter(p => p.cls === 'porta');
  // padrão: maleiro com 2 portas + 1 porta em cada coluna = 4
  assert.strictEqual(portas(m).length, 4);
  // de cima a baixo: 2 portas do teto ao chão, nenhuma outra
  m.vao.inteira = '2portas';
  const a = portas(m);
  assert.strictEqual(a.length, 2);
  assert.ok(a.every(p => p.y1 - p.y0 > 2000));
  // só embaixo, de um lado ao outro: maleiro 2 + 2 grandes por cima das 2 colunas
  m.vao.inteira = 'sep'; m.vao.filhos[1].inteira = '2portas';
  const b = portas(m);
  assert.strictEqual(b.length, 4);
  assert.strictEqual(b.filter(p => p.vao === m.vao.filhos[1].id).length, 2);
  assert.ok(M.montar(m).pecas.some(p => p.nome === 'Divisória'));
});

test('frente inteira não bate em nada: embutida, correr e travessa puxador', () => {
  for (const fr of ['sobreposta', 'embutida']) for (const t of ['porta', '2portas', 'correr']) {
    const m = M.novoModulo('roupeiro'); m.vao.inteira = t;
    assert.deepStrictEqual(M.problemas(m, { frentes: fr }), [], `${fr} ${t}`);
  }
  // rack com 3 nichos e 2 portas inteiras com travessa puxador: uma travessa entre cada divisória
  const r = M.novoModulo('rack'); r.vao.inteira = '2portas';
  assert.deepStrictEqual(M.problemas(r, { abertura: 'travessa' }), []);
  assert.strictEqual(M.montar(r, { abertura: 'travessa' }).pecas.filter(p => p.nome === 'Travessa puxador').length, 3);
});

test('guarda-roupa de correr: folhas dentro da profundidade, entre as laterais; dentro recua o sistema', () => {
  const m = M.novoModulo('roupeiroCorrer'), q = M.cfg(m), r = M.montar(m);
  const fs = r.pecas.filter(p => p.nome === 'Porta de correr');
  assert.strictEqual(fs.length, 2);                                    // 1800: 2 folhas
  assert.ok(fs.every(p => p.z1 <= m.P && p.x0 >= m.esp && p.x1 <= m.L - m.esp));
  const dentro = r.pecas.filter(p => ['Divisória', 'Prateleira', 'Prateleira fixa'].includes(p.nome));
  assert.ok(dentro.length && dentro.every(p => p.z1 <= m.P - q.correrProf + 0.01));
  assert.deepStrictEqual(M.problemas(m), []);
  assert.ok(M.ferragens(m).some(t => /kit porta de correr 2 folhas/.test(t)));
  assert.ok(M.ferragens(m).some(t => /2 puxadores concha/.test(t)));
  // automático: cada folha até 900; escolhida: fica a escolhida
  m.L = 2400; M.autoDividir(m);
  assert.strictEqual(M.montar(m).pecas.filter(p => p.nome === 'Porta de correr').length, 3);
  m.folhas = 4;
  assert.strictEqual(M.montar(m).pecas.filter(p => p.nome === 'Porta de correr').length, 4);
  assert.deepStrictEqual(M.problemas(m), []);
});

test('móvel largo: passou de 1000 ganha divisória e as portas se ajustam; volta quando estreita', () => {
  const m = M.novoModulo('roupeiro');
  const portas = () => M.montar(m).pecas.filter(p => p.cls === 'porta');
  m.L = 2000; M.autoDividir(m);
  assert.ok(portas().every(p => p.x1 - p.x0 <= M.PORTA_LARG_MAX));
  assert.strictEqual(portas().length, 8);                              // maleiro 4 + corpo 4
  assert.deepStrictEqual(M.problemas(m), []);
  m.L = 1200; M.autoDividir(m);
  assert.strictEqual(portas().length, 4);
  // balcão de 2000: 2 partes, cada uma com 2 portas
  const b = M.novoModulo('balcao'); b.L = 2000; M.autoDividir(b);
  assert.strictEqual(b.vao.div, 'v'); assert.strictEqual(b.vao.filhos.length, 2);
  assert.strictEqual(M.montar(b).pecas.filter(p => p.cls === 'porta').length, 4);
  // o usuário tirou a parte a mais: a divisão é dele, o sistema não refaz
  b.vao.filhos.pop(); delete b.vao.auto; b.L = 2100; M.autoDividir(b);
  assert.strictEqual(b.vao.filhos.length, 1);
});

test('chapa 2750 × 1850 (útil 2735 × 1835): peça maior avisa; fundo grande sai em partes', () => {
  const b = M.novoModulo('balcao'); b.L = 3000;
  assert.ok(M.montar(b).avisos.some(t => /Base de .* não cabe numa chapa 2750 × 1850/.test(t)));
  const g = M.novoModulo('roupeiro'); g.L = 2400; M.autoDividir(g);
  const r = M.montar(g), fd = r.pecas.filter(p => p.nome === 'Fundo');
  assert.ok(fd.length >= 2);
  assert.ok(!r.avisos.some(t => /não cabe/.test(t)));
  assert.ok(Math.abs(fd.reduce((s, p) => s + p.x1 - p.x0, 0) - (Math.max(...fd.map(p => p.x1)) - Math.min(...fd.map(p => p.x0)))) < 0.01);
});

test('painel ripado: largura da ripa (mínimo 30), vão fixo ou ripas rentes nas pontas', () => {
  const m = M.novoModulo('painel'), ri = () => M.montar(m).regioes[0].ripaInfo;
  assert.deepStrictEqual(ri(), { n: 40, larg: 30, vao: 15, sobra: 7.5, ponta: false });
  m.ripaL = 100; assert.strictEqual(ri().n, 15); assert.strictEqual(ri().sobra, 45);
  m.ripaModo = 'ponta'; const r = ri();
  assert.strictEqual(r.sobra, 0); assert.ok(Math.abs(r.n * 100 + (r.n - 1) * r.vao - m.L) < 0.01);
  m.ripaL = 20; assert.strictEqual(ri().larg, 30);
  assert.ok(M.montar(m).avisos.some(t => /mínima é 30/.test(t)));
});

test('folga das frentes por lado: esquerda e direita separadas (e a antiga, de um campo só, vale para os dois)', () => {
  const lados = (over, extra = {}) => { const m = { ...M.novoModulo('balcao'), ...extra, over }; const ps = M.montar(m).pecas.filter(p => p.nome === 'Porta'); return [Math.min(...ps.map(p => p.x0)), m.L - Math.max(...ps.map(p => p.x1))]; };
  assert.deepStrictEqual(lados({ folgaLatE: 5, folgaLatD: 12 }), [5, 12]);
  assert.deepStrictEqual(lados({ folgaLat: 3 }), [3, 3]);
  assert.deepStrictEqual(M.migLados({ folgaLat: 2, folgaTopo: 3 }), { folgaTopo: 3, folgaLatE: 2, folgaLatD: 2 });
  // canto em L: esquerda e direita como quem olha para o canto, nos dois espelhos
  for (const [ladoL, x, z] of [['D', 5, 12], ['E', 12, 5]]) {
    const m = { ...M.novoModulo('cantoL' in M.MODELOS ? 'cantoL' : Object.keys(M.MODELOS).find(k => M.MODELOS[k].forma === 'L')), ladoL, over: { folgaLatE: 5, folgaLatD: 12 } };
    const ps = M.montar(m).pecas.filter(p => p.nome === 'Porta');
    assert.strictEqual(ladoL === 'D' ? Math.min(...ps.map(p => p.x0)) : m.L - Math.max(...ps.map(p => p.x1)), x);
    assert.strictEqual(m.L2 - Math.max(...ps.map(p => p.z1)), z);
  }
});

test('profundidade digitada é a total em todos os modelos: nada passa dela, nem com frente de outra espessura', () => {
  for (const k of Object.keys(M.MODELOS)) for (const espFrente of [0, 18, 25]) {
    const m = M.novoModulo(k); if (espFrente) m.espFrente = espFrente;
    if (['L', 'diagonal', 'cama', 'mesa'].includes(m.forma)) continue;   // mesa: o gaveteiro recua embaixo do tampo
    const z = Math.max(...M.montar(m).pecas.filter(p => p.cls === 'porta' || !p.so3d).map(p => p.z1));
    assert.ok(Math.abs(z - m.P) < 0.01, `${k} ${espFrente}: ${z} de ${m.P}`);
  }
  const semFrente = M.novoModulo('nicho');
  assert.strictEqual(M.profCaixa(semFrente), semFrente.P);
});

test('medidas das frentes: largura × altura de cada frente, também a virada de lado no canto em L', () => {
  const m = M.novoModulo('balcao'), fs = M.frentesDe(m, M.montar(m).pecas);
  assert.strictEqual(fs.length, 2);
  assert.deepStrictEqual([fs[0].larg, fs[0].alt], [398, 616]);
  const l = M.novoModulo(Object.keys(M.MODELOS).find(k => M.MODELOS[k].forma === 'L'));
  const fl = M.frentesDe(l, M.montar(l).pecas);
  assert.ok(fl.length === 2 && fl.some(f => f.lado) && fl.every(f => f.larg > 100));
});

test('espessura de divisórias e de prateleiras separadas (a antiga, uma para as duas, continua valendo)', () => {
  const base = () => ({ ...M.novoModulo('balcao'), vao: M.novoVao({ div: 'v', filhos: [M.novoVao({ prat: 2 }), M.novoVao({ div: 'h', filhos: [M.novoVao(), M.novoVao()] })] }) });
  const esp = (extra) => { const m = { ...base(), ...extra }, ps = M.montar(m).pecas, e = (n) => ps.find(p => p.nome === n); assert.deepStrictEqual(M.problemas(m), []);
    const d = e('Divisória'), p = e('Prateleira'), f = e('Prateleira fixa'); return [d.x1 - d.x0, p.y1 - p.y0, f.y1 - f.y0].map(Math.round); };
  assert.deepStrictEqual(esp({}), [15, 15, 15]);
  assert.deepStrictEqual(esp({ espDiv: 25 }), [25, 15, 15]);
  assert.deepStrictEqual(esp({ espPrat: 18 }), [15, 18, 18]);
  assert.deepStrictEqual(esp({ espDiv: 18, espPrat: 25 }), [18, 25, 25]);
  assert.deepStrictEqual(esp({ espInt: 18 }), [18, 18, 18]);
  const mg = M.migModulo({ espInt: 18, over: { folgaLat: 2 } });
  assert.deepStrictEqual(mg, { espDiv: 18, espPrat: 18, over: { folgaLatE: 2, folgaLatD: 2 } });
  // colmeia: cada direção com a sua, sem sobrar nem faltar no vão
  const c = { ...M.novoModulo('nicho'), L: 900, A: 700, espDiv: 25, espPrat: 18, vao: M.novoVao({ interno: 'colmeia', colX: 3, colY: 3 }) };
  const ps = M.montar(c).pecas;
  assert.ok(ps.filter(p => p.nome === 'Colmeia · divisória').every(p => Math.round(p.x1 - p.x0) === 25));
  assert.ok(ps.filter(p => p.nome === 'Colmeia · prateleira').every(p => Math.round(p.y1 - p.y0) === 18));
});

test('cor: sem cor de fábrica, veio, fita acompanha o MDF, peça com cor própria', () => {
  const b = M.novoModulo('balcao'), C = 'Carvalho Poro', B = 'Branco Texturizado', de = (m, re) => M.montar(m).pecas.filter(p => p.chave && re.test(p.nome));
  assert.ok(M.montar(b).pecas.filter(p => p.chave).every(p => p.cor === '—' && !p.veio));
  // madeirado: a 1ª medida é no sentido do veio (porta e gaveta em pé ou deitadas)
  const g = { ...gaveteiro(), over: { corCaixa: B, corFrente: C } };
  let f = de(g, /^Frente de gaveta/)[0];
  assert.strictEqual(f.veio, 'y'); assert.ok(M.medidas(f).c < M.medidas(f).l);
  assert.strictEqual(M.textoFita(f), '4 lados');
  f = de({ ...g, over: { ...g.over, veioFrente: 'h' } }, /^Frente de gaveta/)[0];
  assert.strictEqual(f.veio, 'x'); assert.ok(M.medidas(f).c > M.medidas(f).l);
  // a fita acompanha a chapa; dá para trocar; frente sem cor segue a caixa (e a fita da caixa)
  assert.strictEqual(f.fitaCor, C);
  assert.strictEqual(de({ ...g, over: { ...g.over, fcFrente: B } }, /^Frente de gaveta/)[0].fitaCor, B);
  assert.strictEqual(de({ ...b, over: { corCaixa: C, fcCaixa: B } }, /^Porta/)[0].fitaCor, B);
  // prateleira com cor dela
  assert.strictEqual(de({ ...b, over: { corCaixa: C, corPrat: B } }, /^Prateleira/)[0].cor, B);
  // uma lateral de outra cor: só ela muda, e continua ao duplicar o móvel
  const lat = de(g, /^Lateral/)[1], m = { ...g, pecasCor: { [lat.chave]: { cor: C } } };
  assert.deepStrictEqual(de(m, /^Lateral/).map(p => p.cor), [B, C]);
  assert.deepStrictEqual(de({ ...m, vao: M.clonarVao(m.vao) }, /^Lateral/).map(p => p.cor), [B, C]);
  assert.strictEqual(de(m, /^Lateral/)[1].fitaCor, C);
  // no sentido do veio cabe até 2735; atravessado, só 1835
  const p = { ...M.novoModulo('painel'), L: 1000, A: 2500, over: { corFrente: C } }, pc = M.montar(p).pecas.find(x => x.nome === 'Painel');
  assert.strictEqual(pc.veio, 'y'); assert.deepStrictEqual(M.montar(p).avisos, []);
  assert.ok(M.montar({ ...p, pecasCor: { [pc.chave]: { veio: 'x' } } }).avisos.some(t => /sentido do veio/.test(t)));
});

test('fita: metros pela borda que leva a fita (base mais funda que larga conta a frente)', () => {
  const m = { ...M.novoModulo('balcao'), L: 400, vao: M.novoVao({ frente: 'porta' }) }, b = M.montar(m).pecas.find(p => p.nome === 'Base'), { c, l } = M.medidas(b);
  assert.deepStrictEqual(b.fitas, ['z1']);
  assert.strictEqual(M.metrosFita(b, c, l), (b.x1 - b.x0) / 1000);
  assert.strictEqual(M.textoFita(b), '1 largura');
});

test('projetos: número único, resposta perdida não duplica, dois computadores não se apagam', async () => {
  const J = await import('../docs/ambiente/projetos.js');
  const ls = []; let perder = false;
  const banco = {
    criarProjeto: async (p) => { let l = ls.find(x => x.chave === p.chave); if (!l) ls.push(l = { numero: ls.length + 1, rev: 1 }); Object.assign(l, p); if (perder) throw new Error('Sem conexão'); return { ...l }; },
    gravarProjeto: async (n, rev, p) => { const l = ls.find(x => x.numero === n && x.rev === rev); if (!l) return null; Object.assign(l, p, { rev: rev + 1 }); if (perder) throw new Error('Sem conexão'); return { ...l }; },
    projeto: async (n) => ls.find(x => x.numero === n) || null,
  };
  const a = J.novoMeta('Cozinha', 'Ana');
  perder = true; await assert.rejects(J.gravar(banco, a, { dados: 1 }));
  perder = false; await J.gravar(banco, a, { dados: 2 });
  assert.strictEqual(ls.length, 1); assert.strictEqual(a.numero, 1); assert.strictEqual(ls[0].dados, 2);
  perder = true; await assert.rejects(J.gravar(banco, a, { dados: 3 }));
  perder = false; assert.strictEqual((await J.gravar(banco, a, { dados: 4 })).estado, 'salvo'); assert.strictEqual(ls[0].dados, 4);
  // outro computador salvou depois
  const b = { ...a }; await J.gravar(banco, b, { dados: 5 });
  assert.strictEqual((await J.gravar(banco, a, { dados: 6 })).estado, 'conflito'); assert.strictEqual(ls[0].dados, 5);
  ls.length = 0; assert.strictEqual((await J.gravar(banco, b, { dados: 7 })).estado, 'sumiu');
  // mexer no padrão com um projeto antigo aberto leva para a fábrica só o que mudou
  assert.deepStrictEqual(J.levarMudancas({ x: 1, y: 2 }, { x: 9, z: 1 }, { x: 9, y: 5 }), { x: 1, y: 5 });
  assert.ok(J.mesmoPadrao({ a: 1, b: 2 }, { b: 2, a: 1 }));
});

test('catálogo de cores: nomes únicos, fotos existem, busca por nome sem acento', async () => {
  const { CORES_MDF, buscarCor, acharCor } = await import('../docs/ambiente/cores.js'), fs = await import('node:fs');
  assert.strictEqual(new Set(CORES_MDF.map(c => c.nome.toLowerCase())).size, CORES_MDF.length);
  for (const c of CORES_MDF) { assert.match(c.tom, /^#[0-9a-f]{6}$/); for (const f of [c.foto, c.amostra]) if (f) assert.ok(fs.existsSync(new URL('../docs/ambiente/' + f, import.meta.url)), f); }
  assert.ok(acharCor('Carvalho Poro').veio && !acharCor('Branco Texturizado').veio);
  assert.ok(buscarCor('freijo poro').some(c => c.nome === 'Louro Freijó Poro'));
  assert.strictEqual(buscarCor('arauco').length, 0);
});
