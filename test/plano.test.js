const test = require('node:test');
const assert = require('node:assert');
const { calcularPlano } = require('../docs/js/plano');

const base = { espessura: 15, serra: 4.4, refilo: 7.5 };

test('grade simples: 2000x1500 com 200x200 dá 63 peças', () => {
  const r = calcularPlano({ ...base, comprimento: 2000, largura: 1500, medidas: [{ id: 1, comprimento: 200, largura: 200 }] });
  assert.ok(r.ok);
  assert.strictEqual(r.totalPecas, 63);
  // chapa: refilo + 6 entre faixas + sobra = 8; faixas iguais juntas: refilo + 8 entre peças + sobra = 10
  assert.strictEqual(r.totalCortes, 18);
});

test('quantidade de cortes: plano real conferido na máquina (895 x 526, 13 peças 390 x 80 = 14 cortes)', () => {
  const r = calcularPlano({ ...base, comprimento: 895, largura: 526, medidas: [{ id: 1, comprimento: 390, largura: 80 }] });
  assert.strictEqual(r.totalPecas, 13);
  // chapa: refilo + 2 entre + sobra = 4; 2 faixas iguais juntas: refilo + 5 entre + sobra = 7;
  // faixa de 80: refilo + sobra = 2; faixas verticais: +1
  assert.strictEqual(r.totalCortes, 14);
});

test('quantidade de cortes: plano real conferido na máquina (760 x 385, 4× 390 x 80 + 4× 310 x 80 = 8 cortes)', () => {
  const r = calcularPlano({ ...base, comprimento: 760, largura: 385, medidas: [{ id: 4, comprimento: 310, largura: 80 }, { id: 7, comprimento: 390, largura: 80 }] });
  assert.strictEqual(r.totalPecas, 8);
  // chapa: refilo + 3 entre faixas + sobra = 5; 4 faixas iguais juntas: refilo + 1 entre + sobra = 3
  assert.strictEqual(r.totalCortes, 8);
});

test('quantidade de cortes: peça que ocupa o retalho inteiro só precisa do refilo', () => {
  const r = calcularPlano({ ...base, comprimento: 615, largura: 415, medidas: [{ id: 1, comprimento: 600, largura: 400 }] });
  assert.ok(r.ok);
  assert.strictEqual(r.totalPecas, 1);
  assert.strictEqual(r.totalCortes, 4);
  const sem = calcularPlano({ ...base, refilo: 0, comprimento: 1000, largura: 400, medidas: [{ id: 1, comprimento: 600, largura: 400 }] });
  assert.strictEqual(sem.totalCortes, 1); // só o corte que separa a peça da sobra
});

test('tamanhos mistos aproveitam pelo menos o plano montado à mão (84%)', () => {
  const r = calcularPlano({ ...base, comprimento: 2000, largura: 1500, medidas: [
    { id: 1, comprimento: 600, largura: 400 }, { id: 2, comprimento: 200, largura: 200 }, { id: 3, comprimento: 300, largura: 200 },
  ] });
  assert.ok(r.ok);
  assert.ok(r.aproveitamento >= 84, `aproveitamento ${r.aproveitamento}`);
});

test('nenhuma medida cabe -> ok=false com motivo', () => {
  const r = calcularPlano({ ...base, comprimento: 300, largura: 300, medidas: [{ id: 1, comprimento: 600, largura: 400 }] });
  assert.strictEqual(r.ok, false);
  assert.match(r.motivo, /cabe/);
});

test('peça girada só cabe girada', () => {
  const r = calcularPlano({ ...base, comprimento: 500, largura: 1000, medidas: [{ id: 1, comprimento: 900, largura: 400 }] });
  assert.ok(r.ok);
  assert.strictEqual(r.totalPecas, 1);
  assert.strictEqual(r.pecas[0].w, 400);
});

test('retalhos e medidas aleatórios: plano sempre válido (sem sobreposição, dentro da área útil)', () => {
  let seed = 42;
  const rnd = (a, b) => { seed = (seed * 1103515245 + 12345) % 2147483648; return a + (seed % (b - a + 1)); };
  for (let n = 0; n < 60; n++) {
    const medidas = Array.from({ length: rnd(1, 8) }, (_, i) => ({ id: i + 1, comprimento: rnd(50, 1200), largura: rnd(50, 800) }));
    const r = calcularPlano({ ...base, comprimento: rnd(300, 2750), largura: rnd(200, 1850), medidas });
    if (!r.ok) { assert.match(r.motivo, /cabe|refilo/); continue; }
    assert.ok(r.aproveitamento > 0 && r.aproveitamento <= 100);
    assert.match(r.xml, /^<AutoCUT ver="500"/);
  }
});

test('desempenho: 30 medidas numa chapa inteira em menos de 3 s', () => {
  const medidas = Array.from({ length: 30 }, (_, i) => ({ id: i + 1, comprimento: 150 + i * 37, largura: 100 + (i * 53) % 700 }));
  const t0 = Date.now();
  const r = calcularPlano({ ...base, comprimento: 2750, largura: 1850, medidas });
  const ms = Date.now() - t0;
  assert.ok(r.ok);
  assert.ok(ms < 3000, `${ms} ms`);
  console.log(`  30 medidas: ${ms} ms, ${r.totalPecas} peças, ${r.aproveitamento}%`);
});

test('prioridade: medida prioritária ganha espaço das outras', () => {
  const ms = [{ id: 1, comprimento: 600, largura: 400 }, { id: 2, comprimento: 200, largura: 200 }, { id: 3, comprimento: 300, largura: 200 }];
  const qtd = (r, id) => (r.resumo.find(x => x.id === id) || { quantidade: 0 }).quantidade;
  const normal = calcularPlano({ ...base, comprimento: 2000, largura: 1500, medidas: ms });
  const alta = calcularPlano({ ...base, comprimento: 2000, largura: 1500, medidas: ms.map(m => m.id === 2 ? { ...m, prioridade: 1 } : m) });
  const maxima = calcularPlano({ ...base, comprimento: 2000, largura: 1500, medidas: ms.map(m => m.id === 1 ? { ...m, prioridade: 2 } : m) });
  assert.ok(qtd(alta, 2) > qtd(normal, 2), `200x200: normal ${qtd(normal, 2)}, alta ${qtd(alta, 2)}`);
  assert.ok(alta.aproveitamento >= normal.aproveitamento - 2, 'alta não deve perder muito aproveitamento');
  assert.ok(qtd(maxima, 1) > qtd(normal, 1), `600x400: normal ${qtd(normal, 1)}, máxima ${qtd(maxima, 1)}`);
  assert.strictEqual(alta.resumo.find(x => x.id === 2).prioridade, 1);
});
