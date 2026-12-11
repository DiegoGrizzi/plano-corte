// Gera arquivos de teste para o WS_Drill (KDT) da Giben Flexdrill, no mesmo formato
// do arquivo salvo pela própria máquina (ORIGINAL-maquina-2000_600_15_MUXARABI.xml).
// Uso: node testes/kdt/gerar-testes-kdt.js
const fs = require('fs');
const path = require('path');

const f = (n) => String(Math.round(n * 100) / 100);

function painel({ L, W, T, nome }) {
  return ` <PANEL>
  <CoordinateSystem>3</CoordinateSystem>
  <PanelLength>${f(L)}</PanelLength>
  <PanelWidth>${f(W)}</PanelWidth>
  <PanelThickness>${f(T)}</PanelThickness>
  <PanelName>${nome}</PanelName>
  <PanelOrderName></PanelOrderName>
  <PanelMaterial></PanelMaterial>
  <PanelTexture>0</PanelTexture>
  <PanelQuantity>1</PanelQuantity>
  <Inch>0</Inch>
  <Params>
   <Param Value="${L.toFixed(2)}" Comment="Comprimento da placa" Key="L"/>
   <Param Value="${W.toFixed(2)}" Comment="Largura da placa" Key="W"/>
   <Param Value="${T.toFixed(2)}" Comment="Espessura da placa" Key="T"/>
  </Params>
 </PANEL>
`;
}

// Retângulo (TypeNo 6). Conferido na máquina (teste C, 11/12/2026): X1/Y1 é o canto mais perto da origem
// (origem no canto de cima à direita da tela) e o retângulo cresce Length em +X e Width em +Y.
// CenterX/CenterY não mudam a posição; mantemos o padrão do arquivo da máquina (X1 - Length, Y1 - Width).
// Com Angle, a máquina gira o retângulo em torno do próprio centro (teste B).
function rect({ x1, y1, cx, cy, comp, larg, prof, fresa = 6, angulo = 0, raio = 0, vazio = 1 }) {
  return ` <CAD>
  <TypeNo>6</TypeNo>
  <TypeName>Rect</TypeName>
  <ToolName></ToolName>
  <Mode>0</Mode>
  <X1>${f(x1)}</X1>
  <Y1>${f(y1)}</Y1>
  <CenterX>${f(cx ?? x1 - comp)}</CenterX>
  <CenterY>${f(cy ?? y1 - larg)}</CenterY>
  <Z1>0.00</Z1>
  <CenterZ>0.00</CenterZ>
  <Length>${f(comp)}</Length>
  <Width>${f(larg)}</Width>
  <LineWidth>${f(fresa)}</LineWidth>
  <Correction>4</Correction>
  <CorrectionExtra>0</CorrectionExtra>
  <Radius>${f(raio)}</Radius>
  <Depth>${f(prof)}</Depth>
  <EntryZ>0</EntryZ>
  <EntryL>0</EntryL>
  <Angle>${f(angulo)}</Angle>
  <Enable>1</Enable>
  <Empty>${vazio}</Empty>
  <CoordinateName></CoordinateName>
 </CAD>
`;
}

const arquivo = (p, cads) => `<KDTPanelFormat>\n${painel(p)}${cads.join('')}</KDTPanelFormat>\n`;

// Muxarabi: grade centralizada automaticamente no painel.
function muxarabi({ L, W, T, lado, passo, margemMin, angulo = 0 }) {
  const n = (tam) => Math.floor((tam - 2 * margemMin - lado) / passo) + 1;
  const nx = n(L), ny = n(W);
  const x0 = (L - ((nx - 1) * passo + lado)) / 2 + lado / 2;
  const y0 = (W - ((ny - 1) * passo + lado)) / 2 + lado / 2;
  const cads = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
    cads.push(rect({ x1: x0 + i * passo - lado / 2, y1: y0 + j * passo - lado / 2, comp: lado, larg: lado, prof: T + 0.1, angulo }));
  return { cads, nx, ny, margemX: x0 - lado / 2, margemY: y0 - lado / 2 };
}

// Os testes ficam no site (ADM → Usinagem) para baixar direto no computador da máquina.
const PASTA = path.join(__dirname, '../../docs/admin/testes-kdt');
const salvar = (nome, conteudo) => { fs.writeFileSync(path.join(PASTA, nome), conteudo, 'utf8'); console.log(nome); };

// A: muxarabi 2000x600x15, quadrados 50, passo 100, centralizado.
const A = muxarabi({ L: 2000, W: 600, T: 15, lado: 50, passo: 100, margemMin: 50 });
salvar('TESTE-KDT-A-muxarabi-2000x600-centralizado.xml', arquivo({ L: 2000, W: 600, T: 15, nome: 'TESTE A' }, A.cads));
console.log(`  ${A.nx} x ${A.ny} = ${A.cads.length} quadrados, margens ${A.margemX} / ${A.margemY} mm`);

// B: o mesmo, com os quadrados girados 45° (losangos).
const B = muxarabi({ L: 2000, W: 600, T: 15, lado: 50, passo: 100, margemMin: 50, angulo: 45 });
salvar('TESTE-KDT-B-muxarabi-2000x600-losango.xml', arquivo({ L: 2000, W: 600, T: 15, nome: 'TESTE B' }, B.cads));

// C: descobrir o que é X1/Y1 e o que é CenterX/CenterY. Um retângulo só, 200 x 100,
// com X1/Y1 = (500, 300) e CenterX/CenterY = (150, 150): valores bem diferentes de propósito.
salvar('TESTE-KDT-C-posicao-1000x600.xml', arquivo({ L: 1000, W: 600, T: 15, nome: 'TESTE C' },
  [rect({ x1: 500, y1: 300, cx: 150, cy: 150, comp: 200, larg: 100, prof: 5, vazio: 0 })]));
