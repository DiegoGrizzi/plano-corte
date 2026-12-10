// Otimizador de corte guilhotinado para retalhos.
//
// Monta o plano em 3 estágios (como o Cortecloud):
//   faixas (1º corte) -> colunas (2º corte) -> peças empilhadas na coluna (3º corte),
//   e, se a peça for mais estreita que a coluna, um recorte final (4º nível).
// Cada estágio é uma mochila (knapsack) 1D ilimitada, o que torna o cálculo exato
// para esse tipo de plano e rápido (< 1 s para dezenas de medidas).
//
// Truque da serra: cada peça ocupa (medida + serra) e a capacidade vira (espaço + serra).
// Assim n peças cabem quando n*medida + (n-1)*serra <= espaço.
//
// Unidades internas: décimos de milímetro (inteiros), por causa da serra de 4,4 mm.

(function (exp) {
const T = (mm) => Math.round(Number(mm) * 10);

// Prioridade definida pelo ADM em cada medida (0 normal, 1 alta, 2 máxima).
// A medida prioritária vale mais na disputa por espaço: o plano prefere ela,
// mas ainda completa o retalho com as outras medidas para não desperdiçar.
//   alta    = vale 15% a mais: só ganha quando a perda de aproveitamento é pequena;
//   máxima  = vale 50% a mais: entra quase sempre, mesmo perdendo aproveitamento.
const PESOS_PRIORIDADE = [1, 1.15, 1.5];
const pesoPrioridade = (p) => PESOS_PRIORIDADE[Number(p) || 0] || 1;

// Mochila 1D ilimitada. items: [{ len, val }]. Devolve dp (melhor valor com capacidade <= c) e escolha.
function mochila(items, cap) {
  const dp = new Float64Array(cap + 1);
  const ch = new Int32Array(cap + 1).fill(-1);
  for (let c = 1; c <= cap; c++) {
    let best = dp[c - 1], bi = -1;
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.len <= c) {
        const v = dp[c - it.len] + it.val;
        if (v > best + 1e-9) { best = v; bi = i; }
      }
    }
    dp[c] = best; ch[c] = bi;
  }
  return { dp, ch };
}

function reconstruir(ch, items, cap) {
  const out = [];
  let c = cap;
  while (c > 0) {
    const i = ch[c];
    if (i === -1) { c--; continue; }
    out.push(i);
    c -= items[i].len;
  }
  return out;
}

// Resolve com faixas empilhadas em H e colunas ao longo de W. pecas: [{ w, h, ref }] em décimos.
// ri = refilo interno (décimos): a SCM faz um corte de limpeza do tamanho da serra no começo de cada
// coluna dividida e de cada recorte de peça mais estreita. Na Nanxing ri = 0.
function resolverNormalizado(W, H, pecas, k, ri = 0) {
  const itens = pecas.filter(p => p.w <= W && p.h <= H);
  if (!itens.length) return { valor: 0, faixas: [] };

  const larguras = [...new Set(itens.map(p => p.w))].sort((a, b) => b - a);
  const alturas = [...new Set(itens.map(p => p.h))].sort((a, b) => b - a);
  const capH = H + k, capW = W + k;

  // Colunas: para cada largura de coluna, mochila de alturas com as peças que cabem nessa largura.
  // Valor = área da peça, menos 1 para desempatar a favor de menos peças (menos cortes).
  // Com ri, a peça mais estreita que a coluna precisa de ri de folga ao lado.
  const colunas = new Map();
  for (const cw of larguras) {
    const its = itens.filter(p => p.w === cw || p.w + ri <= cw).map(p => ({ len: p.h + k, val: p.w * p.h * p.peso - 1, p }));
    colunas.set(cw, { its, ...mochila(its, capH) });
  }
  // Melhor conteúdo de uma coluna de largura cw numa faixa de altura sh.
  // Sem ri: a mochila direto. Com ri: coluna dividida perde ri; 1 peça que ocupa a coluna inteira não perde nada.
  function valorColuna(cw, sh) {
    const c = colunas.get(cw);
    if (!ri) return { val: c.dp[sh + k], inteira: null };
    let val = sh + k - ri > 0 ? c.dp[sh + k - ri] : 0, inteira = null;
    for (const it of c.its) if (it.p.w === cw && it.p.h === sh && it.val > val + 1e-9) { val = it.val; inteira = it.p; }
    return { val, inteira };
  }

  // Faixas: para cada altura de faixa, mochila de colunas ao longo da largura.
  const faixas = new Map();
  for (const sh of alturas) {
    const its = [];
    for (const cw of larguras) {
      const { val, inteira } = valorColuna(cw, sh);
      if (val > 0) its.push({ len: cw + k, val, cw, inteira });
    }
    faixas.set(sh, { its, ...mochila(its, capW) });
  }

  // Chapa: mochila de faixas ao longo da altura.
  const itsChapa = alturas
    .map(sh => ({ len: sh + k, val: faixas.get(sh).dp[capW], sh }))
    .filter(it => it.val > 0);
  const chapa = mochila(itsChapa, capH);

  // Reconstrução da árvore
  const escolhidasFaixas = reconstruir(chapa.ch, itsChapa, capH).map(i => itsChapa[i].sh);
  const arvore = escolhidasFaixas.map(sh => {
    const f = faixas.get(sh);
    const cols = reconstruir(f.ch, f.its, capW).map(i => f.its[i]).sort((a, b) => b.cw - a.cw);
    const colsMontadas = cols.map(({ cw, inteira }) => {
      if (inteira) return { cw, pcs: [inteira] };
      const c = colunas.get(cw);
      const pcs = reconstruir(c.ch, c.its, sh + k - ri).map(i => c.its[i].p)
        .sort((a, b) => b.h - a.h || b.w - a.w);
      return { cw, pcs };
    });
    return { sh, cols: colsMontadas };
  });
  return { valor: chapa.dp[capH], faixas: arvore };
}

// Converte a árvore numérica no formato do gerador (mm). swap = plano resolvido com eixos trocados.
// Com ri (SCM), a coluna fica com a largura reservada (cw), para a folga do recorte caber.
function montarArvore(faixas, swap, ri = 0) {
  const mm = (t) => t / 10;
  const folha = (p) => swap ? { w: mm(p.h), h: mm(p.w), ref: p.ref } : { w: mm(p.w), h: mm(p.h), ref: p.ref };
  return faixas.map(({ sh, cols }) => {
    const filhos = cols.map(({ cw, pcs }) => {
      const larguraReal = ri ? cw : Math.max(...pcs.map(p => p.w));
      if (pcs.length === 1 && pcs[0].w === larguraReal && pcs[0].h === sh) return folha(pcs[0]);
      return {
        len: mm(larguraReal),
        children: pcs.map(p => p.w === larguraReal ? folha(p) : { len: mm(p.h), children: [folha(p)] }),
      };
    });
    return { len: mm(sh), children: filhos };
  });
}

/**
 * Calcula o melhor plano para um retalho.
 * @param {object} o
 * @param {number} o.comprimento  medida X do retalho (mm)
 * @param {number} o.largura      medida Y do retalho (mm)
 * @param {Array<{id:any, comprimento:number, largura:number, prioridade?:number}>} o.medidas  peças cadastradas
 * @param {number} o.serra   espessura da serra (mm)
 * @param {number} o.refilo  refilo em cada borda (mm)
 * @param {boolean} [o.girar=true] permite girar as peças
 * @param {number} [o.refiloInterno=0] corte de limpeza no começo de cada divisão interna (SCM: = serra)
 */
function otimizar({ comprimento, largura, medidas, serra, refilo, girar = true, refiloInterno = 0 }) {
  const k = T(serra);
  const ri = T(refiloInterno);
  const W = T(comprimento) - 2 * T(refilo);
  const H = T(largura) - 2 * T(refilo);
  if (W <= 0 || H <= 0) return { vazio: true, motivo: 'Retalho menor que o refilo.' };

  const base = [];
  for (const m of medidas) {
    const a = T(m.comprimento), b = T(m.largura);
    if (a <= 0 || b <= 0) continue;
    const peso = pesoPrioridade(m.prioridade);
    base.push({ w: a, h: b, ref: m.id, peso });
    if (girar && a !== b) base.push({ w: b, h: a, ref: m.id, peso });
  }

  // Orientação 1: faixas horizontais (Cut=False). Orientação 2: faixas verticais (Cut=True).
  const r1 = resolverNormalizado(W, H, base, k, ri);
  const r2 = resolverNormalizado(H, W, base.map(p => ({ w: p.h, h: p.w, ref: p.ref, peso: p.peso })), k, ri);
  const usar2 = r2.valor > r1.valor + 1e-9;
  const r = usar2 ? r2 : r1;
  if (!r.faixas.length) return { vazio: true, motivo: 'Nenhuma medida cadastrada cabe neste retalho.' };

  return { vazio: false, cut: usar2, faixas: montarArvore(r.faixas, usar2, ri) };
}

exp.otimizar = otimizar;
exp.PESOS_PRIORIDADE = PESOS_PRIORIDADE;
})(typeof module !== 'undefined' ? module.exports : (window.PlanoCorte = window.PlanoCorte || {}));
