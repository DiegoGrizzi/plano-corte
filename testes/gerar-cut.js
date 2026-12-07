// Gerador de arquivos .CUT (formato AutoCUT / King-stone) para teste na seccionadora.
// Uso: node gerar-cut.js
//
// Modelo do plano (corte guilhotinado):
//   layout.cut = false -> 1o corte gera faixas HORIZONTAIS (empilhadas em Y)
//   layout.cut = true  -> 1o corte gera faixas VERTICAIS   (empilhadas em X)
//   A cada nível a direção alterna.
//   Nó contêiner: { len, children }  (len = medida no eixo em que o pai empilha)
//   Nó peça:      { w, h }           (largura X, altura Y, já na orientação final)

const fs = require('fs');
const path = require('path');

const KERF = 4.4;   // espessura da serra (mm)
const TRIM = 7.5;   // refilo em cada borda (mm)

const f1 = (n) => Number(n).toFixed(1);

function buildLayout(sheet, layout, pieces, errors) {
  const usable = { x0: TRIM, y0: TRIM, x1: sheet.w - TRIM, y1: sheet.h - TRIM };
  const placed = [];

  // axis: 'y' = filhos empilham em Y; 'x' = filhos empilham em X
  function walk(node, px, py, boxW, boxH, axis) {
    let xml = '';
    let cursor = axis === 'y' ? py : px;
    const limit = axis === 'y' ? py + boxH : px + boxW;
    node.children.forEach((ch, i) => {
      if (i > 0) cursor += KERF;
      const cx = axis === 'x' ? cursor : px;
      const cy = axis === 'y' ? cursor : py;
      if (ch.children) {
        const w = axis === 'x' ? ch.len : boxW;
        const h = axis === 'y' ? ch.len : boxH;
        const inner = walk(ch, cx, cy, w, h, axis === 'x' ? 'y' : 'x');
        xml += `<Part Px="${f1(cx)}" X="${f1(w)}" Py="${f1(cy)}" Y="${f1(h)}">${inner}</Part>`;
        cursor += ch.len;
      } else {
        if (ch.w > boxW + 1e-6 || ch.h > boxH + 1e-6)
          errors.push(`peça ${ch.w}x${ch.h} maior que o contêiner ${boxW}x${boxH}`);
        const uid = pieces.length;
        pieces.push({ w: ch.w, h: ch.h });
        placed.push({ uid, x: cx, y: cy, w: ch.w, h: ch.h });
        xml += `<Part BID="0" Px="${f1(cx)}" Py="${f1(cy)}" UID="${uid}" X="${f1(ch.w)}" Y="${f1(ch.h)}"/>`;
        cursor += axis === 'y' ? ch.h : ch.w;
      }
    });
    if (cursor > limit + 1e-6) errors.push(`estouro no contêiner em (${f1(px)},${f1(py)}): ${f1(cursor)} > ${f1(limit)}`);
    return xml;
  }

  // Faixas de 1o nível: medida cheia da chapa no eixo cruzado (convenção do Cortecloud)
  const axis = layout.cut ? 'x' : 'y';
  const inner = walk({ children: layout.strips }, TRIM, TRIM, sheet.w, sheet.h, axis)
    // faixa de 1o nível usa a dimensão cheia da chapa (2000.0 / 1500.0), não a útil
    ;

  // Verificações físicas: dentro da área útil e sem sobreposição (considerando a serra)
  for (const p of placed) {
    if (p.x < usable.x0 - 1e-6 || p.y < usable.y0 - 1e-6 || p.x + p.w > usable.x1 + 1e-6 || p.y + p.h > usable.y1 + 1e-6)
      errors.push(`peça UID ${p.uid} fora da área útil`);
  }
  for (let i = 0; i < placed.length; i++)
    for (let j = i + 1; j < placed.length; j++) {
      const a = placed[i], b = placed[j];
      const sepX = a.x + a.w + KERF <= b.x + 1e-6 || b.x + b.w + KERF <= a.x + 1e-6;
      const sepY = a.y + a.h + KERF <= b.y + 1e-6 || b.y + b.h + KERF <= a.y + 1e-6;
      if (!sepX && !sepY) errors.push(`peças UID ${a.uid} e ${b.uid} se sobrepõem (considerando a serra)`);
    }

  return { inner, placed };
}

// O walk acima usa boxW/boxH da chapa inteira para as faixas de 1o nível,
// exatamente como o Cortecloud grava (X="2750.0" / Y="1850.0").

function gerarCut({ arquivo, material, ply, sheet, layouts }) {
  const pieces = [];
  const errors = [];
  let layoutsXml = '';
  let area = 0;
  for (const lay of layouts) {
    const { inner, placed } = buildLayout(sheet, lay, pieces, errors);
    area += placed.reduce((s, p) => s + p.w * p.h, 0);
    layoutsXml += `<Layout Count="1" Cut="${lay.cut ? 'True' : 'False'}" ID="0" SheetID="0" SheetName="${material}" X="${sheet.w}" Y="${sheet.h}">${inner}</Layout>`;
  }
  const objective = pieces.map(p => `<Shape Count="1" F12="" X="${f1(p.w)}" Y="${f1(p.h)}"/>`).join('');
  const now = new Date();
  const stamp = `${now.getMonth() + 1}/${now.getDate()}/${now.getFullYear()}, ` +
    now.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true });
  const n = layouts.length;
  const xml =
    `<AutoCUT ver="500" xmlns="http://www.King-stone.com">` +
    `<Project ApplictionVer="9.20.8.5" CutStep="3" DefaultLevel="0" Selected="-1" Update="${stamp}">` +
    `<Data Class="3" Ply="${ply}" TotalUnit="1000000" TypeName="${material}">` +
    `<Objective Count="${pieces.length}" Type="Shape">${objective}</Objective>` +
    `<Condition Count="${n}" Type="Shape"><Shape Count="${n}" Name="${material}" Turn="True" X="${sheet.w}" Y="${sheet.h}" Sx="${TRIM}" Sy="${TRIM}"/></Condition>` +
    `<Solutions Selected="0"><Solution AlgCase="1" AlgNest="21" CellParts="True" LayoutIndex="1" LevelSide="5" SheetCounts="${n}" SolverName="Cortecloud">` +
    `<Layouts>${layoutsXml}</Layouts></Solution></Solutions></Data></Project></AutoCUT>`;

  if (errors.length) {
    console.error(`ERROS em ${arquivo}:\n  ` + errors.join('\n  '));
    process.exitCode = 1;
    return;
  }
  fs.writeFileSync(path.join(__dirname, arquivo), xml, { encoding: 'utf8' }); // sem BOM, linha única, como os originais
  const util = (area / (sheet.w * sheet.h) * 100).toFixed(1);
  console.log(`${arquivo}: ${pieces.length} peças, aproveitamento ${util}%`);
}

// ---------------------------------------------------------------------------
const MATERIAL = '22559 - MDF 15.0mm BRANCO TEXTURIZADO 2F ARAUCO';
const RETALHO = { w: 2000, h: 1500 };

// TESTE 1: grade simples. 7 faixas horizontais de 200, cada uma com 9 peças 200x200.
gerarCut({
  arquivo: 'TESTE1-22559 - MDF 15.0mm BRANCO TEXTURIZADO 2F ARAUCO.CUT',
  material: MATERIAL, ply: 15, sheet: RETALHO,
  layouts: [{
    cut: false,
    strips: Array.from({ length: 7 }, () => ({
      len: 200,
      children: Array.from({ length: 9 }, () => ({ w: 200, h: 200 })),
    })),
  }],
});

// TESTE 3: igual ao teste 1, mas com nome genérico de material (só espessura).
gerarCut({
  arquivo: 'TESTE3-RETALHO - MDF 15.0mm.CUT',
  material: 'RETALHO - MDF 15.0mm', ply: 15, sheet: RETALHO,
  layouts: [{
    cut: false,
    strips: Array.from({ length: 7 }, () => ({
      len: 200,
      children: Array.from({ length: 9 }, () => ({ w: 200, h: 200 })),
    })),
  }],
});

// TESTE 2: tamanhos mistos, 3 níveis, com contêineres (colunas e células com recorte).
const col2x200 = (w) => ({ len: w, children: [{ w, h: 200 }, { w, h: 200 }] });
gerarCut({
  arquivo: 'TESTE2-22559 - MDF 15.0mm BRANCO TEXTURIZADO 2F ARAUCO.CUT',
  material: MATERIAL, ply: 15, sheet: RETALHO,
  layouts: [{
    cut: false,
    strips: [
      // faixa 1 (altura 400): 3 peças 600x400
      { len: 400, children: [{ w: 600, h: 400 }, { w: 600, h: 400 }, { w: 600, h: 400 }] },
      // faixa 2 (altura 410): 3 colunas com 2x 200x200 empilhadas + 2 células 600x410 com peça 600x400 (recorte)
      { len: 410, children: [
        col2x200(200), col2x200(200), col2x200(200),
        { len: 600, children: [{ w: 600, h: 400 }] },
        { len: 600, children: [{ w: 600, h: 400 }] },
      ] },
      // faixa 3 (altura 600): 4 peças 400x600 (600x400 girada) + coluna com 2x 300x200
      { len: 600, children: [
        { w: 400, h: 600 }, { w: 400, h: 600 }, { w: 400, h: 600 }, { w: 400, h: 600 },
        col2x200(300),
      ] },
    ],
  }],
});
