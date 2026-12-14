// Usinagem Flexdrill (WS_Drill): o gerador do site tem que repetir os testes conferidos na máquina em 11/12/2026.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const K = require('../docs/js/arquivoKdt');

const pasta = path.join(__dirname, '../docs/admin/testes-kdt');
const ler = (nome) => fs.readFileSync(path.join(pasta, nome), 'utf8').replace(/\r/g, '');
const cava = (o) => ({ tipo: 'cava45', borda: 'baixo', dist: 20, prof: 10, sobra: 30, ...o });

test('cava 45° em L gera o mesmo arquivo do teste G (validado na máquina)', () => {
  const peca = { L: 600, W: 400, T: 18, nome: 'TESTE G' };
  const c = cava({ forma: 'canto', canto: 'origem', comp: 200 });
  assert.deepStrictEqual(K.pontosCava45(c, peca), [[-30, 380], [200, 380], [200, 430]]);
  assert.deepStrictEqual(K.validarCava45(c, peca), []);
  assert.strictEqual(K.gerarKdt(peca, [c]), ler('TESTE-KDT-G-cava45-caminho-L-600x400.xml'));
});

test('cava 45° em U gera o mesmo arquivo do teste H (validado na máquina)', () => {
  const peca = { L: 600, W: 400, T: 18, nome: 'TESTE H' };
  const c = cava({ forma: 'trecho', inicio: 200, comp: 200 });
  assert.strictEqual(K.gerarKdt(peca, [c]), ler('TESTE-KDT-H-cava45-caminho-U-600x400.xml'));
});

test('cava inteira e nas outras bordas entram e saem fora da peça', () => {
  const peca = { L: 700, W: 400, T: 18 };
  const c = (o) => cava({ forma: 'inteira', sobra: 50, ...o });
  assert.deepStrictEqual(K.pontosCava45(c({}), peca), [[-50, 380], [750, 380]]);
  assert.deepStrictEqual(K.pontosCava45(c({ borda: 'cima' }), peca), [[-50, 20], [750, 20]]);
  assert.deepStrictEqual(K.pontosCava45(c({ borda: 'direita' }), peca), [[20, -50], [20, 450]]);
  assert.deepStrictEqual(K.pontosCava45(c({ borda: 'esquerda' }), peca), [[680, -50], [680, 450]]);
  assert.deepStrictEqual(K.pontosCava45(c({ forma: 'canto', canto: 'oposto', comp: 200 }), peca), [[750, 380], [500, 380], [500, 450]]);
  assert.strictEqual(K.validarCava45(c({ forma: 'trecho', inicio: 600, comp: 200 }), peca).length, 1);
  assert.strictEqual(K.validarCava45(c({ prof: 20 }), peca).length, 1);
});

test('muxarabi por quantidade (19 × 5) gera o mesmo arquivo do teste A', () => {
  const peca = { L: 2000, W: 600, T: 15, nome: 'TESTE A' };
  const m = { tipo: 'muxarabi', colunas: 19, linhas: 5, lado: 50, margem: 75, fresa: 6, angulo: 0 };
  const g = K.gradeMuxarabi(m, peca);
  assert.strictEqual(g.quadrados.length, 95);
  assert.strictEqual(g.margemX, 75); assert.strictEqual(g.margemY, 75);
  assert.strictEqual(g.passoX, 100); assert.strictEqual(g.passoY, 100);
  assert.deepStrictEqual(K.validarMuxarabi(m, peca), []);
  assert.strictEqual(K.gerarKdt(peca, [m]), ler('TESTE-KDT-A-muxarabi-2000x600-centralizado.xml'));
});

test('nome da peça é escapado no XML', () => {
  assert.ok(K.gerarKdt({ L: 100, W: 100, T: 15, nome: 'A&B <1>' }, []).includes('<PanelName>A&amp;B &lt;1&gt;</PanelName>'));
});

test('muxarabi: quantidade que não cabe dá erro; 1 quadrado fica no meio', () => {
  const peca = { L: 600, W: 400, T: 15 };
  const m = { colunas: 10, linhas: 1, lado: 50, margem: 50, fresa: 6, angulo: 0 };
  assert.strictEqual(K.validarMuxarabi(m, peca).length, 1);
  const um = K.gradeMuxarabi({ ...m, colunas: 1 }, peca);
  assert.deepStrictEqual(um.quadrados, [{ x1: 275, y1: 175 }]);
});

test('furos: um furo e uma fila de furos', () => {
  const peca = { L: 600, W: 400, T: 18 };
  const u = { tipo: 'furos', x: 100, y: 50, diam: 8, prof: 10, qtd: 3, espaco: 32, direcao: 'x' };
  assert.deepStrictEqual(K.pontosFuros(u), [[100, 50], [132, 50], [164, 50]]);
  assert.deepStrictEqual(K.validarFuros(u, peca), []);
  const xml = K.gerarKdt(peca, [u]);
  assert.strictEqual((xml.match(/<TypeName>Vertical Hole<\/TypeName>/g) || []).length, 3);
  assert.ok(xml.includes('<X1>132</X1>') && xml.includes('<Diameter>8</Diameter>'));
  assert.strictEqual(K.validarFuros({ ...u, x: 2 }, peca).length, 1); // sai da peça
  assert.deepStrictEqual(K.pontosFuros({ ...u, direcao: 'y' }), [[100, 50], [100, 82], [100, 114]]);
});

test('furo de topo: borda vira Quadrant e Z no meio da espessura', () => {
  const peca = { L: 600, W: 400, T: 18 };
  const u = { tipo: 'topo', borda: 'direita', pos: 37, diam: 8, prof: 20, qtd: 2, espaco: 32 };
  assert.deepStrictEqual(K.pontosTopo(u, peca), [[0, 37], [0, 69]]);
  assert.deepStrictEqual(K.validarTopo(u, peca), []);
  const xml = K.gerarKdt(peca, [u, { ...u, borda: 'baixo', qtd: 1 }]);
  assert.strictEqual((xml.match(/<Quadrant>2<\/Quadrant>/g) || []).length, 2);
  assert.ok(xml.includes('<X1>37</X1>\n  <Y1>400</Y1>\n  <Z1>9</Z1>\n  <Quadrant>3</Quadrant>'));
  assert.strictEqual(K.validarTopo({ ...u, diam: 20 }, peca).length, 1); // maior que a espessura
  assert.strictEqual(K.validarTopo({ ...u, pos: 390 }, peca).length, 1); // sai da borda
});

test('muxarabi em bloco: quadrados juntos, centralizados, e deslocados ao arrastar', () => {
  const peca = { L: 2000, W: 600, T: 15 };
  const m = { modo: 'bloco', colunas: 5, linhas: 5, lado: 50, espaco: 20, margem: 50, fresa: 6, angulo: 0 };
  const g = K.gradeMuxarabi(m, peca);
  assert.strictEqual(g.larguraX, 330); assert.strictEqual(g.larguraY, 330); // 5 × 50 + 4 × 20
  assert.deepStrictEqual(g.sobraX, [835, 835]); assert.deepStrictEqual(g.sobraY, [135, 135]);
  assert.deepStrictEqual(g.quadrados[0], { x1: 835, y1: 135 });
  assert.deepStrictEqual(K.validarMuxarabi(m, peca), []);
  const mov = K.gradeMuxarabi({ ...m, dx: -300, dy: 100 }, peca);
  assert.deepStrictEqual(mov.quadrados[0], { x1: 535, y1: 235 });
  assert.strictEqual(K.validarMuxarabi({ ...m, dy: 100 }, peca).length, 1); // encostou na margem de baixo
});

test('lado oposto: furo, furo de topo, cava e muxarabi', () => {
  const peca = { L: 200, W: 150, T: 15 };
  const f = { tipo: 'furos', x: 170, y: 30, diam: 3, prof: 10, qtd: 1, espaco: 0, direcao: 'x' };
  assert.deepStrictEqual(K.furosTodos({ ...f, opostoV: true }, peca), [[170, 30], [170, 120]]); // exemplo do usuário
  assert.deepStrictEqual(K.furosTodos({ ...f, opostoH: true }, peca), [[170, 30], [30, 30]]);
  assert.strictEqual(K.furosTodos({ ...f, opostoH: true, opostoV: true }, peca).length, 4);
  assert.strictEqual(K.furosTodos({ ...f, x: 100, opostoH: true }, peca).length, 1); // no meio: não repete
  const t = { tipo: 'topo', borda: 'direita', pos: 46, diam: 8, prof: 20, qtd: 1, espaco: 0, opostoH: true, opostoV: true };
  assert.deepStrictEqual(K.topoTodos(t, peca).map(o => `${o.borda} ${o.y}`), ['direita 46', 'esquerda 46', 'direita 104', 'esquerda 104']);
  const xml = K.gerarKdt(peca, [t]);
  assert.strictEqual((xml.match(/<Quadrant>1</g) || []).length, 2);
  const c = { tipo: 'cava45', borda: 'baixo', forma: 'inteira', dist: 20, prof: 10, sobra: 50, opostoV: true };
  assert.deepStrictEqual(K.cavasTodas(c, peca), [[[-50, 130], [250, 130]], [[-50, 20], [250, 20]]]);
  assert.strictEqual(K.cavasTodas({ ...c, opostoH: true }, peca).length, 2); // inteira espelhada no X é a mesma
  const m = { modo: 'bloco', colunas: 1, linhas: 1, lado: 20, espaco: 5, margem: 5, fresa: 6, angulo: 0, dx: 50, dy: 0, opostoH: true };
  assert.deepStrictEqual(K.quadradosTodos(m, peca), [{ x1: 140, y1: 65 }, { x1: 40, y1: 65 }]);
});

test('dobradiça de caneco: posições ao longo da borda, recuo e furos de fixação', () => {
  const peca = { L: 700, W: 400, T: 18 };
  const d = { tipo: 'dobradica', borda: 'direita', qtd: 3, canto: 100, recuo: 22.5, diam: 35, prof: 12 };
  // borda direita = X 0; ao longo dela vai o Y (largura 400)
  assert.deepStrictEqual(K.posicoesDobradica(d, peca), [100, 200, 300]);
  assert.deepStrictEqual(K.pontosDobradica(d, peca).map(h => [h.x, h.y]), [[22.5, 100], [22.5, 200], [22.5, 300]]);
  assert.deepStrictEqual(K.validarDobradica(d, peca), []);
  // em cima (Y = 0), 2 dobradiças nas pontas
  const c = { ...d, borda: 'cima', qtd: 2 };
  assert.deepStrictEqual(K.pontosDobradica(c, peca).map(h => [h.x, h.y]), [[100, 22.5], [600, 22.5]]);
  // esquerda (X = L) com furos de fixação 45 / 9,5
  const e = { ...d, borda: 'esquerda', qtd: 1, fixacao: true, fixDiam: 8, fixProf: 10, fixEntre: 45, fixRecuo: 9.5 };
  assert.deepStrictEqual(K.pontosDobradica(e, peca).map(h => [h.x, h.y, h.diam]), [[677.5, 200, 35], [668, 177.5, 8], [668, 222.5, 8]]);
  // caneco mais fundo que a peça não passa
  assert.ok(K.validarDobradica({ ...d, prof: 18 }, peca).length);
  assert.strictEqual(K.qtdDobradicas(700), 2); assert.strictEqual(K.qtdDobradicas(2100), 5);
  // no arquivo: furo vertical Ø35
  const xml = K.gerarKdt({ ...peca, nome: 'P' }, [d]);
  assert.strictEqual((xml.match(/<Diameter>35<\/Diameter>/g) || []).length, 3);
});

test('puxador: 2 furos centrados no ponto, passante e lado oposto', () => {
  const peca = { L: 500, W: 300, T: 18 };
  const u = { tipo: 'puxador', x: 250, y: 40, entre: 128, direcao: 'x', diam: 5, prof: 10, passante: true };
  assert.deepStrictEqual(K.pontosPuxador(u, peca).map(h => [h.x, h.y, h.prof]), [[186, 40, 18.1], [314, 40, 18.1]]);
  assert.deepStrictEqual(K.validarPuxador(u, peca), []);
  const v = { ...u, direcao: 'y', y: 150, passante: false };
  assert.deepStrictEqual(K.pontosPuxador(v, peca).map(h => [h.x, h.y, h.prof]), [[250, 86, 10], [250, 214, 10]]);
  assert.strictEqual(K.ferragemTodos({ ...u, opostoV: true }, peca).length, 4);
  assert.ok(K.validarPuxador({ ...u, x: 40 }, peca).length); // sai da peça
});

test('dobradiça com posição escolhida pelo operador', () => {
  const peca = { L: 700, W: 400, T: 18 };
  const d = { tipo: 'dobradica', borda: 'baixo', qtd: 2, canto: 100, recuo: 22.5, diam: 35, prof: 12, posicoes: [600, 150] };
  assert.deepStrictEqual(K.posicoesDobradica(d, peca), [150, 600]);
  assert.deepStrictEqual(K.pontosDobradica(d, peca).map(h => [h.x, h.y]), [[150, 377.5], [600, 377.5]]);
  assert.deepStrictEqual(K.validarDobradica(d, peca), []);
  assert.ok(K.validarDobradica({ ...d, posicoes: [150, 170] }, peca).length); // encostadas
  assert.ok(K.validarDobradica({ ...d, posicoes: [5, 600] }, peca).length);   // fora da peça
  // quantidade diferente da lista: volta para o automático
  assert.deepStrictEqual(K.posicoesDobradica({ ...d, qtd: 3 }, peca), [100, 350, 600]);
});

test('peça com menos de 15 mm de espessura não gera arquivo (limite da máquina)', () => {
  const furo = { tipo: 'furos', x: 50, y: 50, diam: 8, prof: 5, qtd: 1, espaco: 32, direcao: 'x' };
  assert.throws(() => K.gerarKdt({ L: 300, W: 200, T: 12, nome: 'P' }, [furo]), /15 mm/);
  assert.ok(K.gerarKdt({ L: 300, W: 200, T: 15, nome: 'P' }, [furo]).includes('Vertical Hole'));
});

test('recorte retangular: centro, vazado/rebaixo e lado oposto', () => {
  const peca = { L: 200, W: 150, T: 15, nome: 'P' };
  const u = { tipo: 'recorte', x: 100, y: 40, comp: 80, larg: 30, vazado: false, prof: 8, fresa: 6 };
  assert.deepStrictEqual(K.retRecorte(u), { x1: 60, y1: 25 });
  assert.deepStrictEqual(K.validarRecorte(u, peca), []);
  let xml = K.gerarKdt(peca, [u]);
  assert.match(xml, /<TypeNo>6<\/TypeNo>[\s\S]*<X1>60<\/X1>\s*<Y1>25<\/Y1>[\s\S]*<Length>80<\/Length>\s*<Width>30<\/Width>[\s\S]*<Depth>8<\/Depth>/);
  xml = K.gerarKdt(peca, [{ ...u, vazado: true }]);
  assert.match(xml, /<Depth>15.1<\/Depth>/);
  assert.deepStrictEqual(K.recortesTodos({ ...u, opostoV: true }, peca).map(q => [q.x1, q.y1]), [[60, 25], [60, 95]]);
  assert.ok(K.validarRecorte({ ...u, x: 30 }, peca).length);       // sai da peça
  assert.ok(K.validarRecorte({ ...u, prof: 15 }, peca).length);    // rebaixo atravessando
  assert.ok(K.validarRecorte({ ...u, larg: 5 }, peca).length);     // menor que a fresa
});

test('colisão entre usinagens', () => {
  const peca = { L: 800, W: 700, T: 15, nome: 'P' };
  const rec = { tipo: 'recorte', x: 400, y: 350, comp: 100, larg: 50, vazado: true, prof: 8, fresa: 6 };
  const pux = { tipo: 'puxador', x: 400, y: 350, entre: 96, direcao: 'x', diam: 5, passante: true };
  assert.deepStrictEqual(K.colisoes([rec, pux], peca), [[0, 1]]);              // puxador dentro do recorte
  assert.deepStrictEqual(K.colisoes([rec, { ...pux, y: 200 }], peca), []);     // longe
  assert.deepStrictEqual(K.colisoes([rec, { ...pux, y: 375 + 2.5 }], peca), []); // encostando na borda do recorte
  assert.deepStrictEqual(K.colisoes([rec, { ...pux, y: 376 }], peca), [[0, 1]]); // pegando 1,5 mm
  // furo de topo raso não bate com furo de face raso, mas bate com o vazado
  const topo = { tipo: 'topo', borda: 'direita', pos: 350, qtd: 1, espaco: 0, diam: 8, prof: 30 };
  const furo = { tipo: 'furos', x: 20, y: 350, qtd: 1, espaco: 0, direcao: 'x', diam: 5, prof: 2 };
  assert.deepStrictEqual(K.colisoes([topo, furo], peca), []);
  assert.deepStrictEqual(K.colisoes([topo, { ...furo, prof: 10 }], peca), [[0, 1]]);
});

test('colisão: puxador por cima do recorte (furos fora, corpo em cima)', () => {
  const peca = { L: 800, W: 700, T: 15, nome: 'P' };
  const rec = { tipo: 'recorte', x: 400, y: 350, comp: 100, larg: 50, vazado: true, prof: 8, fresa: 6 };
  const pux = { tipo: 'puxador', x: 400, y: 350, entre: 128, direcao: 'x', diam: 5, passante: true };
  assert.deepStrictEqual(K.colisoes([rec, pux], peca), [[0, 1]]);
});

test('colisão: usinagem com a própria cópia do lado oposto', () => {
  const peca = { L: 400, W: 200, T: 15, nome: 'P' };
  const pux = { tipo: 'puxador', x: 256, y: 42, entre: 128, direcao: 'x', diam: 5, passante: true, opostoH: true };
  assert.deepStrictEqual(K.colisoes([pux], peca), [[0, 0]]);                         // 192–320 e 80–208 se cruzam
  assert.deepStrictEqual(K.colisoes([{ ...pux, x: 330 }], peca), []);                 // 266–394 e 6–134: livres
  assert.deepStrictEqual(K.colisoes([{ ...pux, opostoH: false, opostoV: true }], peca), []); // Y 42 e 158
  const furoMeio = { tipo: 'furos', x: 200, y: 100, qtd: 1, espaco: 0, direcao: 'x', diam: 5, prof: 10, opostoH: true };
  assert.deepStrictEqual(K.colisoes([furoMeio], peca), []);                          // cópia cai no mesmo lugar: não repete
});

test('rasgo de fundo de gaveta: 7 (1 passada) e 6,7 (2 passadas com fresa 6), parado antes das pontas', () => {
  const peca = { L: 510, W: 105.5, T: 15, nome: 'LATERAL' };
  const u = { tipo: 'fundo', borda: 'baixo', dist: 10, larg: 7, prof: 8, folga: 10 };
  assert.deepStrictEqual(K.validarFundo(u, peca), []);
  let ps = K.passadasFundo(u, peca);
  assert.strictEqual(ps.length, 1);
  assert.deepStrictEqual([ps[0].a, ps[0].b, ps[0].largura], [[13.5, 92], [496.5, 92], 7]); // rasgo de 88,5 a 95,5: 10 da borda
  const xml = K.gerarKdt(peca, [u]);
  // no arquivo: linha na borda do rasgo (88,5 = 10 da borda de baixo), Correction 1, como nos arquivos do Cortecloud
  assert.match(xml, /<TypeNo>3<\/TypeNo>\s*<TypeName>Vertical Line<\/TypeName>\s*<BeginX>13.5<\/BeginX>\s*<BeginY>88.5<\/BeginY>\s*<EndX>496.5<\/EndX>\s*<EndY>88.5<\/EndY>\s*<Width>7<\/Width>\s*<Correction>1<\/Correction>\s*<Depth>8<\/Depth>/);
  ps = K.passadasFundo({ ...u, larg: 6.7, dist: 15 }, peca);
  assert.deepStrictEqual(ps.map(l => [l.a[1], l.largura]), [[87.5, 6], [86.8, 6]]);       // de 83,8 a 90,5: 15 da borda, 6,7 de largura
  ps = K.passadasFundo({ ...u, borda: 'direita' }, { L: 400, W: 300, T: 15 });
  assert.deepStrictEqual([ps[0].a, ps[0].b], [[13.5, 13.5], [13.5, 286.5]]);
  assert.ok(K.validarFundo({ ...u, prof: 15 }, peca).length);
});

test('fundo de gaveta: rasgo largo (MDF 12/15/18) e rebaixo encostado na borda', () => {
  const peca = { L: 400, W: 200, T: 15, nome: 'P' };
  const r = { tipo: 'fundo', modo: 'rasgo', borda: 'baixo', dist: 15, larg: 12.7, prof: 8, folga: 10 };
  let ps = K.passadasFundo(r, peca);
  assert.deepStrictEqual(ps.map(l => [l.a[1], l.largura]), [[181.5, 7], [175.8, 7]]);   // de 172,3 a 185 (15 da borda)
  ps = K.passadasFundo({ ...r, larg: 18.7 }, peca);
  assert.strictEqual(ps.length, 3);
  assert.deepStrictEqual([ps[0].a[1] + 3.5, ps[2].a[1] - 3.5], [185, 166.3]);            // de 166,3 a 185
  const reb = { tipo: 'fundo', modo: 'rebaixo', borda: 'baixo', dist: 0, larg: 7, prof: 11, folga: 10 };
  ps = K.passadasFundo(reb, peca);
  assert.deepStrictEqual(ps.map(l => [l.a[1], l.largura, l.prof]), [[196.5, 7, 11]]);    // de 193 a 200, como no arquivo
  assert.deepStrictEqual(K.passadasFundo({ ...reb, larg: 6 }, peca).map(l => [l.a[1], l.largura]), [[197, 6]]);
  assert.strictEqual(K.passadasFundo({ ...reb, larg: 18 }, peca).length, 3);
  assert.ok(K.validarFundo({ ...reb, larg: 5 }, peca).length);
});

test('minifix: tambor + furo de topo nas 2 pontas, parafuso a metade da outra peça, afasta do fundo', () => {
  const peca = { L: 400, W: 150, T: 15, nome: 'G' };
  const t = { tipo: 'minifix', lado: 'tambor', borda: 'direita', opostoH: true, canto: 37, tamDiam: 15, tamProf: 12, tamRecuo: 25, pinoDiam: 8, pinoProf: 24 };
  assert.deepStrictEqual(K.validarMinifix(t, peca), []);
  const m = K.minifixTodos(t, peca);
  assert.deepStrictEqual(m.face.map(h => [h.x, h.y]), [[25, 37], [25, 113], [375, 37], [375, 113]]);
  assert.deepStrictEqual(m.topo.map(h => [h.x, h.y, h.borda]), [[0, 37, 'direita'], [0, 113, 'direita'], [400, 37, 'esquerda'], [400, 113, 'esquerda']]);
  const xml = K.gerarKdt(peca, [t]);
  assert.match(xml, /<Quadrant>2<\/Quadrant>\s*<Depth>24<\/Depth>\s*<Diameter>8<\/Diameter>/);
  assert.match(xml, /<Quadrant>1<\/Quadrant>/);
  const p = { tipo: 'minifix', lado: 'parafuso', borda: 'direita', opostoH: true, canto: 37, parDiam: 5, parProf: 11, espOutra: 15 };
  assert.deepStrictEqual(K.minifixTodos(p, peca).face.map(h => [h.x, h.y, h.diam]), [[7.5, 37, 5], [7.5, 113, 5], [392.5, 37, 5], [392.5, 113, 5]]);
  // ponta curta: 1 só, no meio
  assert.deepStrictEqual(K.posicoesMinifix(t, { L: 400, W: 90, T: 15 }), [45]);
  // rasgo largo no fundo: o de baixo se afasta (15 + 18,7 + 7,5 + 3 = 44,2 -> 45)
  const fundo = { tipo: 'fundo', modo: 'rasgo', borda: 'baixo', dist: 15, larg: 18.7, prof: 8, folga: 10 };
  assert.deepStrictEqual(K.posicoesMinifix({ ...t, _fundos: [fundo] }, peca), [37, 105]);
  assert.deepStrictEqual(K.colisoes([t, fundo], peca), []);
  assert.ok(K.validarMinifix({ ...p, parProf: 15 }, peca).length);
});

test('passada de acabamento: cava e rasgo largo em 2 profundidades, rasgo estreito numa só', () => {
  const peca = { L: 400, W: 200, T: 15, nome: 'A' };
  const cava = { tipo: 'cava45', borda: 'baixo', forma: 'inteira', dist: 20, prof: 10, sobra: 50, acab: 1 };
  assert.deepStrictEqual(K.gerarKdt(peca, [cava]).match(/<Depth>[^<]+/g), ['<Depth>9', '<Depth>10']);
  assert.deepStrictEqual(K.gerarKdt(peca, [{ ...cava, acab: 0 }]).match(/<Depth>[^<]+/g), ['<Depth>10']);
  const largo = { tipo: 'fundo', modo: 'rasgo', borda: 'cima', dist: 15, larg: 12.7, prof: 8, folga: 10, acab: 1 };
  assert.deepStrictEqual(K.gerarKdt(peca, [largo]).match(/<Depth>[^<]+/g), ['<Depth>7', '<Depth>7', '<Depth>8', '<Depth>8']);
  assert.deepStrictEqual(K.gerarKdt(peca, [{ ...largo, larg: 7 }]).match(/<Depth>[^<]+/g), ['<Depth>8']);
  const reb = { tipo: 'fundo', modo: 'rebaixo', borda: 'baixo', dist: 0, larg: 7, prof: 11, folga: 10, acab: 1 };
  assert.deepStrictEqual(K.gerarKdt(peca, [reb]).match(/<Depth>[^<]+/g), ['<Depth>10', '<Depth>11']);
});

test('linha do rasgo pela borda (Correction 1) e rasgo para LED com furos do fio', () => {
  assert.deepStrictEqual(K.linhaBorda({ a: [13.5, 18.5], b: [186.5, 18.5], largura: 7 }), { a: [13.5, 15], b: [186.5, 15], largura: 7, correcao: 1 });
  assert.deepStrictEqual(K.linhaBorda({ a: [13.5, 136.5], b: [13.5, 13.5], largura: 7 }), { a: [17, 13.5], b: [17, 136.5], largura: 7, correcao: 1 });
  const peca = { L: 800, W: 300, T: 18 };
  const led = { tipo: 'led', borda: 'baixo', dist: 30, larg: 11.2, prof: 11, folga: 10, furo: true, espLateral: 20, furoDiam: 10 };
  assert.deepStrictEqual(K.validarLed(led, peca), []);
  const xml = K.gerarKdt(peca, [led]);
  assert.deepStrictEqual(xml.match(/<BeginY>[^<]+/g), ['<BeginY>263', '<BeginY>258.8']); // rasgo de 258,8 a 270: 30 da borda de baixo
  assert.deepStrictEqual(K.ledFurosTodos(led, peca).map(h => [h.x, h.y, h.prof]), [[25, 264.4, 18.1], [775, 264.4, 18.1]]);
  assert.ok(K.validarLed({ ...led, espLateral: 400 }, peca).length);
  // lateral de 15: furo com centro a 20 da borda; entre as laterais: passa direto (0 a L), sem furo
  assert.deepStrictEqual(K.ledFurosTodos({ ...led, espLateral: 15 }, peca).map(h => h.x), [20, 780]);
  const pd = { ...led, passaDireto: true, folga: undefined };
  assert.deepStrictEqual(K.validarLed(pd, peca), []);
  assert.deepStrictEqual(K.passadasFundo(pd, peca).map(l => [l.a[0], l.b[0]]), [[0, 800], [0, 800]]);
  assert.deepStrictEqual(K.ledFurosTodos(pd, peca), []);
  assert.ok(K.validarLed({ ...led, dist: 290 }, peca).length);
  assert.deepStrictEqual(K.colisoes([led, { ...led, dist: 35 }], peca), [[0, 1]]);
});

test('rasgo na face de baixo (TypeNo 13) e nas 2 faces; colisão só se as profundidades somadas passam da espessura', () => {
  const p = { L: 200, W: 150, T: 15 };
  const a = { tipo: 'fundo', borda: 'cima', dist: 15, larg: 7, prof: 8, folga: 10 };
  assert.deepStrictEqual(K.gerarKdt(p, [{ ...a, face: 'inferior' }]).match(/<TypeNo>[^<]+/g), ['<TypeNo>13']);
  assert.deepStrictEqual(K.gerarKdt(p, [{ ...a, face: 'ambas' }]).match(/<TypeNo>[^<]+/g), ['<TypeNo>3', '<TypeNo>13']);
  assert.deepStrictEqual(K.gerarKdt(p, [a]).match(/<TypeName>[^<]+/g), ['<TypeName>Vertical Line']);
  assert.deepStrictEqual(K.colisoes([{ ...a, face: 'inferior', prof: 5 }, { ...a, prof: 5 }], p), []);
  assert.deepStrictEqual(K.colisoes([{ ...a, face: 'inferior' }, a], p), [[0, 1]]);
});

test('garras: rasgo na face de baixo a 55 mm ou mais da borda de cima ou da de baixo', () => {
  const p = { L: 200, W: 150, T: 15 };
  const r = (borda, dist, face) => ({ tipo: 'fundo', borda, dist, larg: 7, prof: 5, folga: 10, face });
  assert.ok(K.problemaGarras([r('cima', 15, 'inferior'), r('baixo', 15, 'ambas')], p));   // o 1º teste T: deu "No grippers"
  assert.strictEqual(K.problemaGarras([r('cima', 15, 'inferior'), r('cima', 45, 'ambas')], p), '');   // borda de baixo livre
  assert.strictEqual(K.problemaGarras([r('cima', 15), r('baixo', 10)], p), '');   // face de cima: sem regra (teste N)
  assert.ok(K.problemaGarras([r('direita', 10, 'inferior')], p));   // na vertical passa perto das 2 bordas
});

test('fundo de gaveta entre as laterais: passa direto de borda a borda', () => {
  const peca = { L: 400, W: 200, T: 15 };
  const u = { tipo: 'fundo', modo: 'rasgo', borda: 'baixo', dist: 10, larg: 7, prof: 8, folga: 15, passaDireto: true };
  assert.deepStrictEqual(K.validarFundo(u, peca), []);
  assert.deepStrictEqual(K.gerarKdt(peca, [u]).match(/<BeginX>[^<]+|<EndX>[^<]+/g), ['<BeginX>0', '<EndX>400']);
  assert.deepStrictEqual(K.gerarKdt(peca, [{ ...u, passaDireto: false }]).match(/<BeginX>[^<]+|<EndX>[^<]+/g), ['<BeginX>18.5', '<EndX>381.5']);
});
