// SCM Star 3.4: arquivo .cutplanning (GeekSystem) e plano com o corte de limpeza interno.
const test = require('node:test');
const assert = require('node:assert');
const { calcularPlano } = require('../docs/js/plano');
const { montarCortesScm } = require('../docs/js/arquivoCutplanning');

const scm = { espessura: 18, serra: 4.4, refilo: 7.5, marca: 'scm' };
const sequencia = (xml) => [...xml.matchAll(/quantity="(\d)" type="([^"]+)" value="([^"]+)"/g)].map(m => `${m[2]} ${m[3]}`);

test('gerador reproduz o arquivo real do Cortecloud (serviço 24713948, 56 cortes)', () => {
  const pc = (w, h) => ({ w, h });
  const faixas = [
    { len: 450, children: [pc(322, 450), { len: 400, children: [pc(400, 425)] }, { len: 300, children: [pc(300, 400)] },
      { len: 400, children: [pc(400, 350), pc(400, 80)] }, { len: 240, children: [pc(240, 330)] },
      { len: 600, children: [pc(600, 300), pc(400, 80)] }, { len: 300, children: [pc(300, 300), pc(300, 60), pc(300, 60)] }] },
    { len: 448, children: [pc(690, 448), pc(330, 448), { len: 600, children: [pc(600, 300)] }, { len: 300, children: [pc(300, 300)] },
      { len: 722, children: [pc(722, 250), pc(645, 160)] }] },
  ];
  const { cortes, erros } = montarCortesScm({ w: 2750, h: 1850 }, faixas, 4.5, 7.5);
  assert.deepStrictEqual(erros, []);
  const real = 'RY 7.5|Y 450|RX 7.5|X 322|U* 0|X 400|RU 4.5|U 425|V* 0|X 300|RU 4.5|U 400|V* 0|X 400|RU 4.5|U 350|U 80|V* 0|' +
    'X 240|RU 4.5|U 330|V* 0|X 600|RU 4.5|U 300|V* 0|U 80|RV 4.5|V 400|S* 0|X 300|RU 4.5|U 300|U 60|U 60|V* 0|' +
    'Y 448|RX 7.5|X 690|X 330|U* 0|X 600|RU 4.5|U 300|V* 0|X 300|RU 4.5|U 300|V* 0|X 722|RU 4.5|U 250|V* 0|U 160|RV 4.5|V 645';
  assert.strictEqual(cortes.map(c => `${c.type} ${c.value}`).join('|'), real);
});

test('SCM: contagem de cortes do teste A conferido na máquina (1000 x 640, 7 peças 300 x 200 = 10)', () => {
  const { contarCortes } = require('../docs/js/plano');
  const pc = () => ({ w: 300, h: 200 });
  const faixas = [{ len: 200, children: [pc(), pc(), pc()] }, { len: 200, children: [pc(), pc(), pc()] }, { len: 200, children: [pc()] }];
  assert.strictEqual(contarCortes({ comprimento: 1000, largura: 640, cut: false, faixas, serra: 4.4, refilo: 7.5 }), 10);
});

test('SCM: arquivo .cutplanning gerado pelo sistema', () => {
  const r = calcularPlano({ ...scm, comprimento: 1000, largura: 640, medidas: [{ id: 1, comprimento: 300, largura: 200 }] });
  assert.ok(r.ok);
  assert.ok(r.totalPecas >= 7);
  assert.strictEqual(r.marca, 'scm');
  assert.match(r.nomeArquivo, /\.cutplanning$/);
  assert.match(r.xml, /^<\?xml version="1.0" encoding="UTF-8" standalone="no"\?><com\.geeksystem\.cutplanning\.cutplan /);
  assert.match(r.xml, /program [^>]*lenght="1000.0"[^>]*width="640.0"/);
  assert.strictEqual(sequencia(r.xml)[0], 'RY 7.5');
});

test('SCM: faixas verticais vão com a chapa girada (program com comprimento e largura trocados)', () => {
  // 13 peças 390 x 80 em 895 x 526: o melhor plano é com faixas verticais
  const r = calcularPlano({ ...scm, comprimento: 895, largura: 526, medidas: [{ id: 1, comprimento: 390, largura: 80 }] });
  assert.ok(r.ok);
  assert.strictEqual(r.cut, true);
  assert.match(r.xml, /material [^>]*lenght="895.0"[^>]*width="526.0"/);
  assert.match(r.xml, /program [^>]*lenght="526.0"[^>]*width="895.0"/);
  const seq = sequencia(r.xml);
  assert.strictEqual(seq[0], 'RY 7.5');
  // faixas Y ao longo do comprimento original (895), dentro do limite útil
  assert.ok(seq.filter(s => s.startsWith('Y ')).every(s => Number(s.split(' ')[1]) <= 895 - 15));
});

test('SCM: mesmo plano da Nanxing quando não há divisão interna', () => {
  const ms = [{ id: 1, comprimento: 600, largura: 400 }];
  const a = calcularPlano({ ...scm, comprimento: 615, largura: 415, medidas: ms });
  const b = calcularPlano({ ...scm, marca: 'nanxing', comprimento: 615, largura: 415, medidas: ms });
  assert.strictEqual(a.totalPecas, b.totalPecas);
  assert.strictEqual(a.totalCortes, 4);
  assert.match(b.xml, /^<AutoCUT /);
});

test('SCM: sem reservar o corte de limpeza, alguns planos estourariam; com a reserva, nenhum', () => {
  const { otimizar } = require('../docs/js/otimizador');
  const { gerarCutplanning } = require('../docs/js/arquivoCutplanning');
  let seed = 11;
  const rnd = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (seed % (b - a + 1)); };
  let semReserva = 0, comReserva = 0;
  for (let n = 0; n < 80; n++) {
    const medidas = Array.from({ length: rnd(2, 8) }, (_, i) => ({ id: i + 1, comprimento: rnd(50, 900), largura: rnd(50, 600) }));
    const comprimento = rnd(300, 2750), largura = rnd(200, 1850);
    for (const ri of [0, 4.4]) {
      const o = otimizar({ comprimento, largura, medidas, serra: 4.4, refilo: 7.5, refiloInterno: ri });
      if (o.vazio) continue;
      const { erros } = gerarCutplanning({ nomeMaterial: 'X', espessura: 18, chapa: { w: comprimento, h: largura }, cut: o.cut, faixas: o.faixas, serra: 4.4, refilo: 7.5 });
      if (erros.length) ri ? comReserva++ : semReserva++;
    }
  }
  assert.ok(semReserva > 0, 'esperava algum estouro sem a reserva');
  assert.strictEqual(comReserva, 0);
});

test('SCM: retalhos e medidas aleatórios sempre geram arquivo válido (sem estouro)', () => {
  let seed = 7;
  const rnd = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (seed % (b - a + 1)); };
  for (let n = 0; n < 80; n++) {
    const medidas = Array.from({ length: rnd(1, 8) }, (_, i) => ({ id: i + 1, comprimento: rnd(50, 1200), largura: rnd(50, 800) }));
    const r = calcularPlano({ ...scm, comprimento: rnd(300, 2750), largura: rnd(200, 1850), medidas });
    if (!r.ok) { assert.match(r.motivo, /cabe|refilo/, r.motivo); continue; }
    assert.match(r.xml, /<com\.geeksystem\.cutplanning\.cutplan /);
  }
});

test('código da medida vai no resumo do plano (e fica de fora quando não tem)', () => {
  const r = calcularPlano({ espessura: 15, serra: 4.4, refilo: 7.5, comprimento: 1000, largura: 600,
    medidas: [{ id: 1, comprimento: 310, largura: 80, codigo: 'ABC-12' }, { id: 2, comprimento: 400, largura: 400 }] });
  assert.ok(r.ok);
  for (const m of r.resumo) {
    if (m.id === 1) assert.strictEqual(m.codigo, 'ABC-12');
    else assert.ok(!('codigo' in m));
  }
});
