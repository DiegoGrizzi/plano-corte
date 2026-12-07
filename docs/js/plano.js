// Junta otimizador + gerador: recebe o retalho e as medidas, devolve o plano pronto.
(function (exp) {
const lib = typeof module !== 'undefined' ? { ...require('./otimizador'), ...require('./arquivoCut') } : window.PlanoCorte;
const { otimizar, gerarCut } = lib;

const fmtEsp = (e) => Number(e).toFixed(1);
const nomeMaterial = (espessura) => `RETALHO - MDF ${fmtEsp(espessura)}mm`;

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
    if (!porMedida.has(chave)) porMedida.set(chave, { id: p.ref, comprimento: m.comprimento, largura: m.largura, quantidade: 0 });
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
    aproveitamento: Math.round(areaPecas / areaRetalho * 1000) / 10,
    areaPecasM2: Math.round(areaPecas / 1e6 * 1000) / 1000,
    areaSobraM2: Math.round((areaRetalho - areaPecas) / 1e6 * 1000) / 1000,
    xml,
    nomeArquivo: `RETALHO-MDF ${fmtEsp(espessura)}mm-${chapa.w}x${chapa.h}.CUT`,
  };
}

exp.calcularPlano = calcularPlano;
exp.nomeMaterial = nomeMaterial;
})(typeof module !== 'undefined' ? module.exports : (window.PlanoCorte = window.PlanoCorte || {}));
