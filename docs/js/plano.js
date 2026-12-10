// Junta otimizador + gerador: recebe o retalho e as medidas, devolve o plano pronto.
(function (exp) {
const lib = typeof module !== 'undefined'
  ? { ...require('./otimizador'), ...require('./arquivoCut'), ...require('./arquivoCutplanning') } : window.PlanoCorte;
const { otimizar, gerarCut, gerarCutplanning } = lib;

// Marcas de seccionadora: cada uma lê um formato de arquivo.
//   nanxing -> .CUT (AutoCUT / King-stone); scm -> .cutplanning (GeekSystem / Titanium Supervisório).
const MARCAS = { nanxing: 'Nanxing', scm: 'SCM' };

const fmtEsp = (e) => Number(e).toFixed(1);
const nomeMaterial = (espessura) => `RETALHO - MDF ${fmtEsp(espessura)}mm`;

// Quantidade de cortes (passadas da serra), do jeito que a seccionadora conta.
// A seccionadora corta em fases:
//  1) a chapa inteira é dividida em faixas: 1 corte de refilo na borda da frente, 1 corte entre faixas
//     vizinhas e 1 corte no fim, que solta a sobra (ou faz o refilo do lado oposto, se não sobrar nada);
//  2) as faixas são giradas e cortadas. Faixas iguais (mesmas peças na mesma posição) vão juntas,
//     então contam uma vez só. Cada grupo também leva 1 corte de refilo, os cortes entre peças e
//     1 corte no fim;
//  3) colunas dentro da faixa: 1 corte entre peças + 1 corte para soltar a sobra, se houver.
//     As bordas delas já vêm limpas da fase anterior;
//  - peça mais estreita que a coluna onde está: +1 corte para soltar a sobra ao lado;
//  - plano com faixas verticais (Cut=True): +1 corte (a máquina mostrou 1 a mais nesse caso).
// Conferido na máquina em 2026-12-09 (PROVISÓRIO, só 2 planos reais):
//   895 x 526 com 13 peças 390 x 80 (faixas verticais) = 14;
//   760 x 385 com 4 peças 390 x 80 e 4 peças 310 x 80 (faixas horizontais) = 8.
function contarCortes({ comprimento, largura, cut, faixas, serra, refilo }) {
  const EPS = 0.05;
  const uW = comprimento - 2 * refilo, uH = largura - 2 * refilo;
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
    const sobra = compEixo - usado > EPS;
    if (nivel <= 2) {
      // fases 1 e 2: as bordas são as do retalho bruto
      if (refilo > 0) cortes++;               // refilo da frente
      if (sobra || refilo > 0) cortes++;      // fim: solta a sobra ou refila o lado oposto
    } else if (sobra) cortes++;
    return cortes;
  }
  const eixo = cut ? 'x' : 'y';
  return contar(faixas, eixo === 'y' ? uH : uW, eixo === 'y' ? uW : uH, eixo, 1) + (cut ? 1 : 0);
}

function calcularPlano({ comprimento, largura, espessura, medidas, serra, refilo, marca = 'nanxing' }) {
  const scm = marca === 'scm';
  // A SCM faz um corte de limpeza do tamanho da serra no começo de cada divisão interna: o plano reserva esse espaço.
  const r = otimizar({ comprimento, largura, medidas, serra, refilo, refiloInterno: scm ? serra : 0 });
  if (r.vazio) return { ok: false, motivo: r.motivo };

  const chapa = { w: Number(comprimento), h: Number(largura) };
  const dados = { nomeMaterial: nomeMaterial(espessura), espessura: Number(espessura), chapa, cut: r.cut, faixas: r.faixas, serra, refilo };
  const base = `RETALHO-MDF ${fmtEsp(espessura)}mm-${chapa.w}x${chapa.h}`;
  // As posições (para o desenho e as conferências) vêm sempre do gerador .CUT
  let { xml, pecas, erros } = gerarCut(dados);
  if (scm && !erros.length) ({ xml, erros } = gerarCutplanning({ ...dados, nomeServico: base }));
  if (erros.length) return { ok: false, motivo: 'Erro interno ao montar o plano: ' + erros.join('; ') };

  // Resumo por medida cadastrada (girada ou não conta como a mesma medida)
  const porMedida = new Map();
  for (const p of pecas) {
    const m = medidas.find(x => x.id === p.ref);
    const chave = p.ref;
    if (!porMedida.has(chave)) porMedida.set(chave, { id: p.ref, comprimento: m.comprimento, largura: m.largura, quantidade: 0, ...(m.codigo ? { codigo: String(m.codigo) } : {}), ...(m.prioridade > 0 ? { prioridade: Number(m.prioridade) } : {}) });
    porMedida.get(chave).quantidade++;
  }
  const areaPecas = pecas.reduce((s, p) => s + p.w * p.h, 0);
  const areaRetalho = chapa.w * chapa.h;

  return {
    ok: true,
    retalho: chapa,
    espessura: Number(espessura),
    serra, refilo, marca: scm ? 'scm' : 'nanxing',
    cut: r.cut,
    pecas, // posições para desenhar
    resumo: [...porMedida.values()].sort((a, b) => b.comprimento * b.largura - a.comprimento * a.largura),
    totalPecas: pecas.length,
    totalCortes: contarCortes({ comprimento: chapa.w, largura: chapa.h, cut: r.cut, faixas: r.faixas, serra, refilo }),
    aproveitamento: Math.round(areaPecas / areaRetalho * 1000) / 10,
    areaPecasM2: Math.round(areaPecas / 1e6 * 1000) / 1000,
    areaSobraM2: Math.round((areaRetalho - areaPecas) / 1e6 * 1000) / 1000,
    xml,
    nomeArquivo: base + (scm ? '.cutplanning' : '.CUT'),
  };
}

exp.calcularPlano = calcularPlano;
exp.MARCAS = MARCAS;
exp.nomeMaterial = nomeMaterial;
exp.contarCortes = contarCortes;
})(typeof module !== 'undefined' ? module.exports : (window.PlanoCorte = window.PlanoCorte || {}));
