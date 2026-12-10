// Gera o arquivo .cutplanning (GeekSystem / Cortecloud) para a SCM Star 3.4 (programa Titanium Supervisório).
// Formato conferido na máquina em 2026-12-09 (testes/gerar-cutplanning.js reproduz 100% um arquivo real do Cortecloud
// e os testes A–D abriram na SCM com o desenho certo, inclusive sem dados de etiqueta e com material genérico).
//
// É uma lista de cortes em sequência, na ordem em que a serra trabalha:
//   - níveis Y → X → U → V → S, cada um no sentido cruzado do anterior;
//   - cada grupo de filhos começa com refilo R<nível>: o refilo do retalho na chapa (RY) e nas faixas (RX),
//     e o tamanho da serra nos níveis internos (RU, RV...);
//   - peça mais estreita que o seu espaço vira contêiner + refilo + corte do nível seguinte;
//   - depois de uma sequência de peças prontas, se o próximo corte não for outra peça do mesmo nível,
//     entra o marcador "<próximo nível>*" (valor 0, quantidade 0);
//   - os valores são medidas (a serra fica implícita) e a sobra não tem corte.
// A SCM sempre começa pelo Y. Plano com faixas verticais (cut=true) vai com a chapa girada:
// o "program" troca comprimento e largura (como o Cortecloud faz) e as peças trocam w/h.
//
// Árvore: faixa/contêiner = { len, children }, peça = { w, h, ref } (mesma do arquivoCut.js).

(function (exp) {
const NIVEIS = ['Y', 'X', 'U', 'V', 'S'];
const EPS = 1e-3;
const P = 'com.geeksystem.cutplanning.cutplan';
const f1 = (n) => (Math.round(Number(n) * 10) / 10).toFixed(1);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Modelo de etiqueta do Cortecloud (vai no cabeçalho; as peças vão sem dados de etiqueta)
const ETIQUETA = "<com.geeksystem.cutplanning.cutplan.label description=\"Etiqueta\" height=\"50\" id=\"1\" language=\"java2d\" type=\"part\" width=\"100\"><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Servico:\" height=\"18\" name=\"180\" type=\"text\" width=\"57\" x=\"21\" y=\"12\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Peca:\" height=\"18\" name=\"181\" type=\"text\" width=\"40\" x=\"38\" y=\"54\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Medida:\" height=\"18\" name=\"182\" type=\"text\" width=\"56\" x=\"24\" y=\"77\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"X\" height=\"18\" name=\"183\" type=\"text\" width=\"10\" x=\"168\" y=\"78\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"bold\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Ambiente:\" height=\"18\" name=\"184\" type=\"text\" width=\"72\" x=\"8\" y=\"122\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$desc_svc\" height=\"18\" name=\"185\" type=\"text\" width=\"75\" x=\"97\" y=\"12\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$desc_peca\" height=\"18\" name=\"186\" type=\"text\" width=\"86\" x=\"98\" y=\"54\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$ambiente\" height=\"18\" name=\"187\" type=\"text\" width=\"74\" x=\"97\" y=\"122\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$c\" height=\"18\" name=\"188\" type=\"text\" width=\"16\" x=\"98\" y=\"77\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$l\" height=\"18\" name=\"189\" type=\"text\" width=\"12\" x=\"184\" y=\"77\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Cliente:\" height=\"18\" name=\"190\" type=\"text\" width=\"54\" x=\"28\" y=\"100\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$cliente\" height=\"18\" name=\"191\" type=\"text\" width=\"55\" x=\"97\" y=\"100\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Material:\" height=\"18\" name=\"192\" type=\"text\" width=\"61\" x=\"18\" y=\"34\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$desc_mat\" height=\"18\" name=\"193\" type=\"text\" width=\"78\" x=\"97\" y=\"34\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$larg_peca\" height=\"18\" name=\"194\" type=\"text\" width=\"79\" x=\"370\" y=\"105\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$alt_peca\" height=\"18\" name=\"195\" type=\"text\" width=\"69\" x=\"426\" y=\"165\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$furar\" height=\"18\" name=\"196\" type=\"text\" width=\"45\" x=\"400\" y=\"229\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"bold\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$c1\" height=\"18\" name=\"197\" type=\"text\" width=\"25\" x=\"400\" y=\"84\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"bold\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$c2\" height=\"18\" name=\"198\" type=\"text\" width=\"25\" x=\"400\" y=\"211\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"bold\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$l1\" height=\"18\" name=\"199\" type=\"text\" width=\"21\" x=\"334\" y=\"122\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"bold\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$l2\" height=\"18\" name=\"200\" type=\"text\" width=\"21\" x=\"475\" y=\"122\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"bold\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$pedido\" height=\"18\" name=\"201\" type=\"text\" width=\"56\" x=\"397\" y=\"11\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Pedido:\" height=\"18\" name=\"202\" type=\"text\" width=\"54\" x=\"332\" y=\"10\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Fita A:\" height=\"18\" name=\"203\" type=\"text\" width=\"46\" x=\"33\" y=\"143\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"Fita B:\" height=\"18\" name=\"204\" type=\"text\" width=\"46\" x=\"33\" y=\"163\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$fita1\" height=\"18\" name=\"205\" type=\"text\" width=\"39\" x=\"97\" y=\"143\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$fita2\" height=\"18\" name=\"206\" type=\"text\" width=\"39\" x=\"97\" y=\"163\" fontName=\"Arial\" fontSize=\"16\" fontStyle=\"plain\" wrapLine=\"false\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$cod_bar\" height=\"60\" name=\"160\" type=\"barcode\" width=\"200\" x=\"21\" y=\"189\" fontName=\"Arial\" fontSize=\"14\" fontStyle=\"plain\" barHeight=\"15.0\" barWidth=\"2.0\" barcodeType=\"B\" showBarcodeText=\"True\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"108\" name=\"280\" type=\"rectangle\" width=\"108\" x=\"362\" y=\"102\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"281\" type=\"rectangle\" width=\"400\" x=\"93\" y=\"33\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"282\" type=\"rectangle\" width=\"400\" x=\"93\" y=\"55\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"283\" type=\"rectangle\" width=\"160\" x=\"93\" y=\"77\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"284\" type=\"rectangle\" width=\"230\" x=\"93\" y=\"11\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"285\" type=\"rectangle\" width=\"200\" x=\"93\" y=\"99\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"286\" type=\"rectangle\" width=\"200\" x=\"93\" y=\"121\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"287\" type=\"rectangle\" width=\"100\" x=\"393\" y=\"11\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"288\" type=\"rectangle\" width=\"200\" x=\"93\" y=\"142\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"\" height=\"20\" name=\"289\" type=\"rectangle\" width=\"200\" x=\"93\" y=\"163\" fontName=\"Arial\" fontSize=\"10\" fontStyle=\"plain\"/><com.geeksystem.cutplanning.cutplan.label.field alignment=\"left\" direction=\"horizontal\" expression=\"$path_imagem\" height=\"250\" name=\"230\" type=\"image\" width=\"500\" x=\"0\" y=\"0\" wrapLine=\"false\"/></com.geeksystem.cutplanning.cutplan.label>";

// Monta a lista de cortes. sheet = medidas do "program" (já girado, se for o caso).
function montarCortes(sheet, faixas, serra, refilo) {
  const cortes = [];
  const erros = [];
  function grupo(filhos, nivel, boxW, boxH) {
    if (nivel >= NIVEIS.length) { erros.push('plano com níveis demais'); return; }
    const eixo = nivel % 2 === 0 ? 'y' : 'x';
    const L = NIVEIS[nivel];
    const r = nivel <= 1 ? refilo : serra;
    cortes.push({ type: 'R' + L, value: r });
    let cur = r;
    const total = eixo === 'y' ? boxH : boxW;
    const cruz = eixo === 'y' ? boxW : boxH;
    filhos.forEach((ch, i) => {
      if (i > 0) cur += serra;
      if (ch.children) {
        cortes.push({ type: L, value: ch.len, nivel });
        grupo(ch.children, nivel + 1, eixo === 'x' ? ch.len : boxW, eixo === 'y' ? ch.len : boxH);
        cur += ch.len;
      } else {
        const ao = eixo === 'y' ? ch.h : ch.w;
        const cr = eixo === 'y' ? ch.w : ch.h;
        if (cr > cruz + EPS) erros.push(`peça ${ch.w}x${ch.h} não cabe no espaço ${f1(boxW)}x${f1(boxH)}`);
        if (cruz - cr > EPS) {
          cortes.push({ type: L, value: ao, nivel });
          grupo([ch], nivel + 1, eixo === 'x' ? ao : boxW, eixo === 'y' ? ao : boxH);
        } else cortes.push({ type: L, value: ao, nivel, peca: true });
        cur += ao;
      }
    });
    const limite = nivel <= 1 ? total - refilo : total;
    if (cur > limite + EPS) erros.push(`estouro no nível ${L}: ${f1(cur)} > ${f1(limite)}`);
  }
  grupo(faixas, 0, sheet.w, sheet.h);
  const saida = [];
  cortes.forEach((c, i) => {
    saida.push(c);
    const prox = cortes[i + 1];
    if (c.peca && prox && !(prox.peca && prox.nivel === c.nivel))
      saida.push({ type: NIVEIS[c.nivel + 1] + '*', value: 0, marcador: true });
  });
  return { cortes: saida, erros };
}

// Troca os eixos da árvore (para a chapa girada): contêineres mantêm len, peças trocam w/h.
const girarArvore = (nos) => nos.map(n => n.children ? { len: n.len, children: girarArvore(n.children) } : { ...n, w: n.h, h: n.w });

/**
 * @returns {{ xml: string, erros: string[] }}
 */
function gerarCutplanning({ nomeMaterial, nomeServico, espessura, chapa, cut, faixas, serra, refilo }) {
  const sheet = cut ? { w: chapa.h, h: chapa.w } : { w: chapa.w, h: chapa.h };
  const { cortes, erros } = montarCortes(sheet, cut ? girarArvore(faixas) : faixas, serra, refilo);
  const nome = esc(nomeMaterial), servico = esc(nomeServico || nomeMaterial);
  const xmlCortes = cortes.map(c =>
    `<${P}.material.program.cut id="1" iswaste="false" quantity="${c.marcador ? 0 : 1}" type="${c.type}" value="${f1(c.value)}"></${P}.material.program.cut>`).join('');
  const xml = `<?xml version="1.0" encoding="UTF-8" standalone="no"?>` +
    `<${P} code="${servico}" description="${servico}" id="1" version="2.1.3b82">` + ETIQUETA +
    `<${P}.material code="0" color="" description="${nome}" id="0" lenght="${f1(chapa.w)}" stackmax="60.0" thickness="${f1(espessura)}" type="${nome}" width="${f1(chapa.h)}">` +
    `<${P}.material.program cutted="0" done="false" id="1" iswaste="false" lenght="${f1(sheet.w)}" number="1" quantity="1" stacking="60.0" thickness="${f1(espessura)}" waste="" width="${f1(sheet.h)}">` +
    xmlCortes + `</${P}.material.program></${P}.material></${P}>`;
  return { xml, erros };
}

exp.gerarCutplanning = gerarCutplanning;
exp.montarCortesScm = montarCortes;
})(typeof module !== 'undefined' ? module.exports : (window.PlanoCorte = window.PlanoCorte || {}));
