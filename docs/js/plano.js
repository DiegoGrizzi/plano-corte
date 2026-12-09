// Junta otimizador + gerador: recebe o retalho e as medidas, devolve o plano pronto.
(function (exp) {
const lib = typeof module !== 'undefined' ? { ...require('./otimizador'), ...require('./arquivoCut') } : window.PlanoCorte;
const { otimizar, gerarCut } = lib;

const fmtEsp = (e) => Number(e).toFixed(1);
const nomeMaterial = (espessura) => `RETALHO - MDF ${fmtEsp(espessura)}mm`;

// Quantidade de cortes (passadas da serra), no jeito que a seccionadora conta.
// Conferido com a máquina em 2026-12-09: o teste C (1200 x 800) deu 14 cortes na máquina.
//  - refilo: 2 cortes, um na frente e um na lateral. O lado oposto é cortado junto com a sobra
//    (1 corte só), ou com 1 corte de refilo quando não sobra nada;
//  - em cada faixa ou coluna: 1 corte entre peças vizinhas + 1 corte para soltar a sobra do fim;
//  - peça mais estreita que a faixa onde está: +1 corte para soltar a sobra ao lado;
//  - faixas iguais (mesmas peças na mesma posição) são cortadas juntas: os cortes de dentro
//    delas contam uma vez só.
function contarCortes({ comprimento, largura, cut, faixas, serra, refilo }) {
  const EPS = 0.05;
  const uW = comprimento - 2 * refilo, uH = largura - 2 * refilo;
  // nivel 1 = faixas da chapa; nivel 2 = dentro da faixa. Os dois chegam até a borda do retalho.
  function contar(filhos, compEixo, compCruz, eixo, nivel) {
    let cortes = filhos.length - 1;
    let usado = (filhos.length - 1) * serra;
    const jaContadas = new Set();
    for (const f of filhos) {
      if (f.children) {
        usado += f.len;
        const chave = JSON.stringify(f);
        if (nivel === 1 && jaContadas.has(chave)) continue; // faixa igual: cortada junto com a outra
        jaContadas.add(chave);
        cortes += contar(f.children, compCruz, f.len, eixo === 'x' ? 'y' : 'x', nivel + 1);
      } else {
        usado += eixo === 'y' ? f.h : f.w;
        if (compCruz - (eixo === 'y' ? f.w : f.h) > EPS) cortes++;
      }
    }
    if (compEixo - usado > EPS) cortes++;            // solta a sobra do fim
    else if (nivel <= 2 && refilo > 0) cortes++;     // sem sobra: refilo do lado oposto
    return cortes;
  }
  const eixo = cut ? 'x' : 'y';
  return (refilo > 0 ? 2 : 0) + contar(faixas, eixo === 'y' ? uH : uW, eixo === 'y' ? uW : uH, eixo, 1);
}

function calcularPlano({ comprimento, largura, espessura, medidas, serra, refilo }) {
  const r = otimizar({ comprimento, largura, medidas, serra, refilo });
  if (r.vazio) return { ok: false, motivo: r.motivo };

  const chapa = { w: Number(comprimento), h: Number(largura) };
  const { xml, pecas, erros } = gerarCut({
    nomeMaterial: nomeMaterial(espessura), espessura: Number(espessura),
    chapa, cut: r.cut, faixas: r.faixas, serra, refilo,
  });
  if (erros.length) return { ok: false, motivo: 'Erro interno ao montar o plano: ' + erros.join('; ') };

  // Resumo por medida cadastrada (girada ou não conta como a mesma medida)
  const porMedida = new Map();
  for (const p of pecas) {
    const m = medidas.find(x => x.id === p.ref);
    const chave = p.ref;
    if (!porMedida.has(chave)) porMedida.set(chave, { id: p.ref, comprimento: m.comprimento, largura: m.largura, quantidade: 0, ...(m.prioridade > 0 ? { prioridade: Number(m.prioridade) } : {}) });
    porMedida.get(chave).quantidade++;
  }
  const areaPecas = pecas.reduce((s, p) => s + p.w * p.h, 0);
  const areaRetalho = chapa.w * chapa.h;

  return {
    ok: true,
    retalho: chapa,
    espessura: Number(espessura),
    serra, refilo,
    cut: r.cut,
    pecas, // posições para desenhar
    resumo: [...porMedida.values()].sort((a, b) => b.comprimento * b.largura - a.comprimento * a.largura),
    totalPecas: pecas.length,
    totalCortes: contarCortes({ comprimento: chapa.w, largura: chapa.h, cut: r.cut, faixas: r.faixas, serra, refilo }),
    aproveitamento: Math.round(areaPecas / areaRetalho * 1000) / 10,
    areaPecasM2: Math.round(areaPecas / 1e6 * 1000) / 1000,
    areaSobraM2: Math.round((areaRetalho - areaPecas) / 1e6 * 1000) / 1000,
    xml,
    nomeArquivo: `RETALHO-MDF ${fmtEsp(espessura)}mm-${chapa.w}x${chapa.h}.CUT`,
  };
}

exp.calcularPlano = calcularPlano;
exp.nomeMaterial = nomeMaterial;
exp.contarCortes = contarCortes;
})(typeof module !== 'undefined' ? module.exports : (window.PlanoCorte = window.PlanoCorte || {}));
