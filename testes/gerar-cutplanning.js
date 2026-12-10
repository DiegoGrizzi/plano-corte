// Gerador de arquivos .cutplanning (GeekSystem / Cortecloud) para teste na SCM Star 3.4.
// Uso: node testes/gerar-cutplanning.js   (arquivos em testes/scm-cutplanning)
//
// Modelo do plano, sempre com faixas no sentido do comprimento:
//   Nó contêiner: { len, children }  (len = medida no eixo em que o pai empilha)
//   Nó peça:      { w, h }           (w = medida no comprimento da chapa, h = na largura)
//
// Formato (lido de 2 arquivos reais do Cortecloud):
//   - Lista de cortes em sequência; níveis Y → X → U → V → S, alternando o sentido.
//   - Cada grupo de filhos começa com refilo R<nível>: 7,5 na chapa (RY) e nas faixas (RX),
//     e o valor da serra (4,5) nos níveis internos (RU, RV...).
//   - Peça mais estreita que o seu espaço vira contêiner + refilo + corte do nível seguinte.
//   - Depois de uma sequência de peças prontas, se o próximo corte não for outra peça do mesmo
//     nível, entra o marcador "<próximo nível>*" com valor 0 e quantidade 0.
//   - Os valores são medidas; a serra fica implícita. A sobra não tem corte.

const fs = require('fs');
const path = require('path');

const SERRA = 4.5;
const REFILO = 7.5;
const NIVEIS = ['Y', 'X', 'U', 'V', 'S'];
const EPS = 1e-6;
const P = 'com.geeksystem.cutplanning.cutplan';
const PASTA = path.join(__dirname, 'scm-cutplanning');

const f1 = (n) => Number(n).toFixed(1);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function montarCortes(sheet, faixas, erros) {
  const cortes = [];
  const pecas = [];
  function grupo(filhos, nivel, x0, y0, boxW, boxH) {
    if (nivel >= NIVEIS.length) { erros.push('plano com níveis demais'); return; }
    const eixo = nivel % 2 === 0 ? 'y' : 'x';
    const L = NIVEIS[nivel];
    const r = nivel <= 1 ? REFILO : SERRA;
    cortes.push({ type: 'R' + L, value: r });
    let cur = r;
    const total = eixo === 'y' ? boxH : boxW;
    const cruz = eixo === 'y' ? boxW : boxH;
    filhos.forEach((ch, i) => {
      if (i > 0) cur += SERRA;
      const cx = eixo === 'x' ? x0 + cur : x0;
      const cy = eixo === 'y' ? y0 + cur : y0;
      if (ch.children) {
        cortes.push({ type: L, value: ch.len, nivel });
        grupo(ch.children, nivel + 1, cx, cy, eixo === 'x' ? ch.len : boxW, eixo === 'y' ? ch.len : boxH);
        cur += ch.len;
      } else {
        const ao = eixo === 'y' ? ch.h : ch.w;
        const cr = eixo === 'y' ? ch.w : ch.h;
        if (cr > cruz + EPS) erros.push(`peça ${ch.w}x${ch.h} não cabe no espaço ${f1(boxW)}x${f1(boxH)}`);
        if (cruz - cr > EPS) {
          cortes.push({ type: L, value: ao, nivel });
          grupo([ch], nivel + 1, cx, cy, eixo === 'x' ? ao : boxW, eixo === 'y' ? ao : boxH);
        } else {
          const uid = pecas.length + 1;
          pecas.push({ uid, x: cx, y: cy, w: ch.w, h: ch.h });
          cortes.push({ type: L, value: ao, nivel, peca: uid });
        }
        cur += ao;
      }
    });
    const limite = nivel <= 1 ? total - REFILO : total;
    if (cur > limite + EPS) erros.push(`estouro no nível ${L}: ${f1(cur)} > ${f1(limite)}`);
  }
  grupo(faixas, 0, 0, 0, sheet.w, sheet.h);
  const saida = [];
  cortes.forEach((c, i) => {
    saida.push(c);
    const prox = cortes[i + 1];
    if (c.peca && prox && !(prox.peca && prox.nivel === c.nivel))
      saida.push({ type: NIVEIS[c.nivel + 1] + '*', value: 0, marcador: true });
  });
  return { cortes: saida, pecas };
}

function dadosPeca(p, servico, material) {
  const campos = [
    ['160', String(900000 + p.uid)], ['180', 'Servico:'], ['181', 'Peca:'], ['182', 'Medida:'], ['183', 'X'],
    ['184', 'Ambiente:'], ['185', servico], ['186', 'peca '], ['187', ''], ['188', String(p.w)], ['189', String(p.h)],
    ['190', 'Cliente:'], ['191', ''], ['192', 'Material:'], ['193', material], ['194', String(p.w)], ['195', String(p.h)],
    ['196', ''], ['201', ''], ['202', 'Pedido:'], ['203', 'Fita A:'], ['204', 'Fita B:'], ['230', ''], ['205', ''],
    ['197', ''], ['198', ''], ['199', ''], ['200', ''], ['206', ''],
  ];
  return `<${P}.material.program.cut.data quantity="1" template="1">` +
    campos.map(([n, v]) => `<${P}.material.program.cut.data.field name="${n}" value="${esc(v)}"/>`).join('') +
    `</${P}.material.program.cut.data>`;
}

function gerar({ arquivo, sheet, espessura, material, comDados, faixas }) {
  const erros = [];
  const { cortes, pecas } = montarCortes(sheet, faixas, erros);
  if (erros.length) { console.error(`ERROS em ${arquivo}:\n  ` + erros.join('\n  ')); process.exitCode = 1; return; }
  const servico = arquivo.replace(/\.cutplanning$/, '');
  const etiqueta = fs.readFileSync(path.join(PASTA, 'modelo-etiqueta.xml'), 'utf8').trim();
  const xmlCortes = cortes.map(c => {
    const dados = c.peca && comDados ? dadosPeca(pecas[c.peca - 1], servico, material.descricao) : '';
    return `<${P}.material.program.cut id="1" iswaste="false" quantity="${c.marcador ? 0 : 1}" type="${c.type}" value="${f1(c.value)}">${dados}</${P}.material.program.cut>`;
  }).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>` +
    `<${P} code="${esc(servico)}" description="${esc(servico)}" id="1" version="2.1.3b82">` + etiqueta +
    `<${P}.material code="${material.codigo}" color="" description="${esc(material.descricao)}" id="${material.codigo}" lenght="${f1(sheet.w)}" stackmax="60.0" thickness="${f1(espessura)}" type="${esc(material.descricao)}" width="${f1(sheet.h)}">` +
    `<${P}.material.program cutted="0" done="false" id="1" iswaste="false" lenght="${f1(sheet.w)}" number="1" quantity="1" stacking="60.0" thickness="${f1(espessura)}" waste="" width="${f1(sheet.h)}">` +
    xmlCortes + `</${P}.material.program></${P}.material></${P}>`;
  fs.writeFileSync(path.join(PASTA, arquivo), xml, 'utf8');
  console.log(`${arquivo}: ${pecas.length} peças, ${cortes.filter(c => !c.marcador).length} linhas de corte`);
}

module.exports = { montarCortes };

if (require.main === module) {
  for (const f of fs.readdirSync(PASTA)) if (f.endsWith('.cutplanning')) fs.unlinkSync(path.join(PASTA, f));
  const GENERICO = { codigo: '0', descricao: 'RETALHO - MDF 18.0mm' };
  const REAL = { codigo: '43092', descricao: '21998 - MDF 18.0mm BEIGE MATT 2F ARAUCO' };
  const pc = (w, h) => ({ w, h });
  const grade = [
    { len: 200, children: [pc(300, 200), pc(300, 200), pc(300, 200)] },
    { len: 200, children: [pc(300, 200), pc(300, 200), pc(300, 200)] },
    { len: 200, children: [pc(300, 200)] },
  ];
  // A: como o sistema geraria (material genérico, sem etiqueta)
  gerar({ arquivo: 'TESTE-SCM-A-1000x640.cutplanning', sheet: { w: 1000, h: 640 }, espessura: 18, material: GENERICO, comDados: false, faixas: grade });
  // B: mesmo plano, com material real e dados de etiqueta (igual ao Cortecloud)
  gerar({ arquivo: 'TESTE-SCM-B-1000x640.cutplanning', sheet: { w: 1000, h: 640 }, espessura: 18, material: REAL, comDados: true, faixas: grade });
  // C: medidas misturadas, 4 níveis
  gerar({ arquivo: 'TESTE-SCM-C-1200x800.cutplanning', sheet: { w: 1200, h: 800 }, espessura: 18, material: GENERICO, comDados: false, faixas: [
    { len: 400, children: [pc(600, 400), { len: 300, children: [pc(300, 200), pc(300, 150)] }, pc(200, 400)] },
    { len: 300, children: [pc(400, 300), { len: 500, children: [pc(500, 200), pc(300, 80)] }] },
  ] });
  // D: só refilo
  gerar({ arquivo: 'TESTE-SCM-D-615x415.cutplanning', sheet: { w: 615, h: 415 }, espessura: 18, material: GENERICO, comDados: false, faixas: [{ len: 400, children: [pc(600, 400)] }] });
  // A–D abriram na SCM em 2026-12-09 com o desenho certo; o A deu 10 cortes na máquina.

  // E: gerado pelo próprio sistema, com faixas verticais (chapa girada). 13 peças 390x80, previsão 14 cortes.
  const { calcularPlano } = require('../docs/js/plano');
  const r = calcularPlano({ espessura: 15, serra: 4.4, refilo: 7.5, marca: 'scm', comprimento: 895, largura: 526, medidas: [{ id: 1, comprimento: 390, largura: 80 }] });
  fs.writeFileSync(path.join(PASTA, 'TESTE-SCM-E-girado-895x526.cutplanning'), r.xml, 'utf8');
  console.log(`TESTE-SCM-E-girado-895x526.cutplanning: ${r.totalPecas} peças, ${r.totalCortes} cortes previstos, faixas verticais: ${r.cut}`);
}
