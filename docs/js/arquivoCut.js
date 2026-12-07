// Gera o arquivo .CUT (AutoCUT ver 500 / King-stone) a partir da árvore de cortes.
// Formato validado na seccionadora em 2026-12-07 (testes/gerar-cut.js):
//  - F12="" (sem etiqueta) é aceito;
//  - a serra é somada depois de cada peça E de cada contêiner (o Cortecloud não soma nos contêineres).
//
// Árvore: faixa/contêiner = { len, children }, peça = { w, h, ref }.
//   cut=false -> faixas empilhadas em Y; cut=true -> faixas empilhadas em X; o eixo alterna a cada nível.

(function (exp) {
const EPS = 1e-3;
const f1 = (n) => (Math.round(Number(n) * 10) / 10).toFixed(1);
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

// Calcula posições de cada nó. Devolve { xml, pecas: [{uid, x, y, w, h, ref}], erros }.
function posicionar({ chapa, cut, faixas, serra, refilo, uidInicial = 0 }) {
  const pecas = [];
  const erros = [];

  function walk(children, px, py, boxW, boxH, eixo) {
    let xml = '';
    let cursor = eixo === 'y' ? py : px;
    children.forEach((ch, i) => {
      if (i > 0) cursor += serra;
      const cx = eixo === 'x' ? cursor : px;
      const cy = eixo === 'y' ? cursor : py;
      if (ch.children) {
        const w = eixo === 'x' ? ch.len : boxW;
        const h = eixo === 'y' ? ch.len : boxH;
        const inner = walk(ch.children, cx, cy, w, h, eixo === 'x' ? 'y' : 'x');
        xml += `<Part Px="${f1(cx)}" X="${f1(w)}" Py="${f1(cy)}" Y="${f1(h)}">${inner}</Part>`;
        cursor += ch.len;
      } else {
        if (ch.w > boxW + EPS || ch.h > boxH + EPS) erros.push(`peça ${ch.w}x${ch.h} maior que o espaço ${boxW}x${boxH}`);
        const uid = uidInicial + pecas.length;
        pecas.push({ uid, x: cx, y: cy, w: ch.w, h: ch.h, ref: ch.ref });
        xml += `<Part BID="0" Px="${f1(cx)}" Py="${f1(cy)}" UID="${uid}" X="${f1(ch.w)}" Y="${f1(ch.h)}"/>`;
        cursor += eixo === 'y' ? ch.h : ch.w;
      }
    });
    return xml;
  }

  // Faixas de 1º nível usam a medida cheia da chapa no eixo cruzado (convenção do Cortecloud).
  const xml = walk(faixas, refilo, refilo, chapa.w, chapa.h, cut ? 'x' : 'y');

  // Verificações físicas
  const x1 = chapa.w - refilo, y1 = chapa.h - refilo;
  for (const p of pecas) {
    if (p.x < refilo - EPS || p.y < refilo - EPS || p.x + p.w > x1 + EPS || p.y + p.h > y1 + EPS)
      erros.push(`peça ${p.uid} (${p.w}x${p.h}) fora da área útil`);
  }
  for (let i = 0; i < pecas.length; i++)
    for (let j = i + 1; j < pecas.length; j++) {
      const a = pecas[i], b = pecas[j];
      const sepX = a.x + a.w + serra <= b.x + EPS || b.x + b.w + serra <= a.x + EPS;
      const sepY = a.y + a.h + serra <= b.y + EPS || b.y + b.h + serra <= a.y + EPS;
      if (!sepX && !sepY) erros.push(`peças ${a.uid} e ${b.uid} se sobrepõem`);
    }
  return { xml, pecas, erros };
}

function carimboData(d = new Date()) {
  const hora = d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  return `${d.getMonth() + 1}/${d.getDate()}/${d.getFullYear()}, ${hora}`;
}

/**
 * Monta o XML completo de um plano (1 chapa/retalho).
 * @returns {{ xml: string, pecas: Array, erros: string[] }}
 */
function gerarCut({ nomeMaterial, espessura, chapa, cut, faixas, serra, refilo }) {
  const { xml: inner, pecas, erros } = posicionar({ chapa, cut, faixas, serra, refilo });
  const nome = esc(nomeMaterial);
  const objective = pecas.map(p => `<Shape Count="1" F12="" X="${f1(p.w)}" Y="${f1(p.h)}"/>`).join('');
  const xml =
    `<AutoCUT ver="500" xmlns="http://www.King-stone.com">` +
    `<Project ApplictionVer="9.20.8.5" CutStep="3" DefaultLevel="0" Selected="-1" Update="${carimboData()}">` +
    `<Data Class="3" Ply="${espessura}" TotalUnit="1000000" TypeName="${nome}">` +
    `<Objective Count="${pecas.length}" Type="Shape">${objective}</Objective>` +
    `<Condition Count="1" Type="Shape"><Shape Count="1" Name="${nome}" Turn="True" X="${chapa.w}" Y="${chapa.h}" Sx="${refilo}" Sy="${refilo}"/></Condition>` +
    `<Solutions Selected="0"><Solution AlgCase="1" AlgNest="21" CellParts="True" LayoutIndex="1" LevelSide="5" SheetCounts="1" SolverName="Cortecloud">` +
    `<Layouts><Layout Count="1" Cut="${cut ? 'True' : 'False'}" ID="0" SheetID="0" SheetName="${nome}" X="${chapa.w}" Y="${chapa.h}">${inner}</Layout></Layouts>` +
    `</Solution></Solutions></Data></Project></AutoCUT>`;
  return { xml, pecas, erros };
}

exp.gerarCut = gerarCut;
exp.posicionar = posicionar;
})(typeof module !== 'undefined' ? module.exports : (window.PlanoCorte = window.PlanoCorte || {}));
