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

// ---------- Puxador cava ----------
// Linha (TypeNo 3) no formato dos arquivos do Cortecloud, que a máquina já importa.
// Begin/End = linha central da fresa; Width = largura do canal; Depth = profundidade.
function linha({ x1, y1, x2, y2, largura, prof, correcao = 1, fresa = '' }) {
  return ` <CAD>
  <TypeNo>3</TypeNo>
  <TypeName>Line</TypeName>
${fresa ? `  <ToolName>${fresa}</ToolName>\n` : ''}  <BeginX>${f(x1)}</BeginX>
  <BeginY>${f(y1)}</BeginY>
  <EndX>${f(x2)}</EndX>
  <EndY>${f(y2)}</EndY>
  <Width>${f(largura)}</Width>
  <Correction>${correcao}</Correction>
  <Depth>${f(prof)}</Depth>
  <Enable>1</Enable>
 </CAD>
`;
}

// D: porta 700 x 400 x 18, cava reta de ponta a ponta na borda de cima (Y = 0, lado da origem).
// Canal de 35 mm (fresa Canaletado) com o centro a 10 mm da borda: tira de 0 a 27,5 mm, 10 mm de fundo.
salvar('TESTE-KDT-D-cava-reta-inteira-700x400.xml', arquivo({ L: 700, W: 400, T: 18, nome: 'TESTE D' },
  [linha({ x1: 0, y1: 10, x2: 700, y2: 10, largura: 35, prof: 10 })]));

// E: a mesma porta, cava só no meio da borda: 200 mm centralizados (X de 250 a 450).
salvar('TESTE-KDT-E-cava-reta-meio-700x400.xml', arquivo({ L: 700, W: 400, T: 18, nome: 'TESTE E' },
  [linha({ x1: 250, y1: 10, x2: 450, y2: 10, largura: 35, prof: 10 })]));

// F: cava 45° de ponta a ponta, com a fresa da máquina "FRESA SUPERIOR 45" (Ø44,5) escolhida pelo nome
// (conferido em 11/12: a máquina pega a fresa certa).
// REGRA (usuário, 11/12): a fresa 45 tem que entrar e sair FORA da peça, senão fura a peça na entrada/saída.
// Por isso a linha começa 50 mm antes (X = -50) e termina 50 mm depois (X = L + 50).
const SOBRA_CAVA45 = 50;
salvar('TESTE-KDT-F-cava45-700x400.xml', arquivo({ L: 700, W: 400, T: 18, nome: 'TESTE F' },
  [linha({ x1: -SOBRA_CAVA45, y1: 0, x2: 700 + SOBRA_CAVA45, y2: 0, largura: 44.5, prof: 10, correcao: 0, fresa: 'FRESA SUPERIOR 45' })]));

// Caminho (Path, TypeNo 7) — formato tirado de especificação pública do KDTPanelFormat (ainda não visto em arquivo
// da nossa máquina): <Vertexes> com um <Point> (início, sem cortar) e vários <Line> (cortando até o ponto).
// Correction 0 = centro da fresa na linha; Close 0 = caminho aberto.
function caminho({ pontos, largura, prof, correcao = 0, fresa = '' }) {
  const [p0, ...resto] = pontos;
  const v = (tag, [x, y]) => `   <${tag}>\n    <X1>${f(x)}</X1>\n    <Y1>${f(y)}</Y1>\n   </${tag}>\n`;
  return ` <CAD>
  <TypeNo>7</TypeNo>
  <TypeName>Path</TypeName>
${fresa ? `  <ToolName>${fresa}</ToolName>\n` : ''}  <Width>${f(largura)}</Width>
  <Depth>${f(prof)}</Depth>
  <Correction>${correcao}</Correction>
  <Close>0</Close>
  <Enable>1</Enable>
  <Vertexes>
${v('Point', p0)}${resto.map(p => v('Line', p)).join('')}  </Vertexes>
 </CAD>
`;
}

// G: cópia do vídeo "Puxador Cava Por Caminho" (painel 600 x 400): entra fora da lateral (X −30), corre a 20 mm da
// borda Y = 400 até X 200 e sai perpendicular pela borda (Y 430, fora da peça). Cava em "L" do canto até 200 mm.
salvar('TESTE-KDT-G-cava45-caminho-L-600x400.xml', arquivo({ L: 600, W: 400, T: 18, nome: 'TESTE G' },
  [caminho({ pontos: [[-30, 380], [200, 380], [200, 430]], largura: 44.5, prof: 10, fresa: 'FRESA SUPERIOR 45' })]));

// H: mesma ideia em "U", só no meio da borda (X 200 a 400): entra de fora pela borda, corre e sai de novo por fora.
salvar('TESTE-KDT-H-cava45-caminho-U-600x400.xml', arquivo({ L: 600, W: 400, T: 18, nome: 'TESTE H' },
  [caminho({ pontos: [[200, 430], [200, 380], [400, 380], [400, 430]], largura: 44.5, prof: 10, fresa: 'FRESA SUPERIOR 45' })]));

// I: furos (furo vertical, TypeNo 1, formato do Cortecloud) — conferir a posição com a mesma origem do Rect/Path.
// Peça 600 x 400 x 18: um furo Ø 8 com 10 mm de fundo em X 100 / Y 50, e uma fila de 3 furos Ø 5 com 5 mm de fundo
// em Y 300, a partir de X 300, a cada 32 mm.
const KDT = require('../../docs/js/arquivoKdt');
salvar('TESTE-KDT-I-furos-600x400.xml', KDT.gerarKdt({ L: 600, W: 400, T: 18, nome: 'TESTE I' }, [
  { tipo: 'furos', x: 100, y: 50, diam: 8, prof: 10, qtd: 1, espaco: 0, direcao: 'x' },
  { tipo: 'furos', x: 300, y: 300, diam: 5, prof: 5, qtd: 3, espaco: 32, direcao: 'x' },
]));

// J: furos de topo (furo horizontal, TypeNo 2, formato do Cortecloud) — um em cada borda, para conferir o Quadrant.
const topo = (borda, pos) => ({ tipo: 'topo', borda, pos, diam: 8, prof: 20, qtd: 1, espaco: 0 });
salvar('TESTE-KDT-J-furos-topo-600x400.xml', KDT.gerarKdt({ L: 600, W: 400, T: 18, nome: 'TESTE J' },
  [topo('direita', 100), topo('esquerda', 300), topo('cima', 150), topo('baixo', 450)]));

// K e L (14/12/2026): dobradiça e puxador em peça de 200 × 150 × 15 (fácil de conseguir para teste).
// Valores conferidos na máquina em 14/12: caneco Ø35 × 12,5 a 21,5 da borda; 2 furos Ø3 × 1 a 24 para cada lado,
// a 27 da borda (5,5 para dentro do caneco); puxador Ø5 passante.
const peca15 = (nome) => ({ L: 200, W: 150, T: 15, nome });
const dob = (o) => ({ tipo: 'dobradica', borda: 'direita', diam: 35, prof: 12.5, recuo: 21.5, canto: 40,
  fixacao: true, fixDiam: 3, fixProf: 1, fixEntre: 48, fixRecuo: 5.5, ...o });
const pux = (o) => ({ tipo: 'puxador', diam: 5, prof: 10, passante: true, direcao: 'x', ...o });
// K: porta — 2 dobradiças na borda direita (Y 40 e 110) + puxador de 96 na vertical do outro lado (X 170)
salvar('TESTE-KDT-K-porta-dobradicas-puxador-200x150.xml', KDT.gerarKdt(peca15('TESTE K'), [
  dob({ qtd: 2 }), pux({ x: 170, y: 75, entre: 96, direcao: 'y' }),
]));
// L: 1 dobradiça com os 2 furos de fixação (meio da borda direita) + puxador de 128 na horizontal
salvar('TESTE-KDT-L-dobradica-fixacao-puxador-200x150.xml', KDT.gerarKdt(peca15('TESTE L'), [
  dob({ qtd: 1 }), pux({ x: 110, y: 120, entre: 128 }),
]));

// M (14/12/2026): recorte retangular em 200 × 150 × 15 — um rebaixo (puxador de embutir) e um vazado (tomada/passa-fio).
salvar('TESTE-KDT-M-recortes-200x150.xml', KDT.gerarKdt(peca15('TESTE M'), [
  { tipo: 'recorte', x: 100, y: 35, comp: 80, larg: 30, vazado: false, prof: 8, fresa: 6 },
  { tipo: 'recorte', x: 100, y: 100, comp: 60, larg: 40, vazado: true, prof: 8, fresa: 6 },
]));

// N (14/12/2026): rasgo de fundo de gaveta em 200 × 150 × 15.
// Embaixo: 7 mm (fresa 7) a 10 da borda; em cima: 6,7 mm (fresa 6, 2 passadas) a 15 da borda. 8 de fundo, 10 antes das pontas.
salvar('TESTE-KDT-N-fundo-gaveta-200x150.xml', KDT.gerarKdt(peca15('TESTE N'), [
  { tipo: 'fundo', borda: 'baixo', dist: 10, larg: 7, prof: 8, folga: 10 },
  { tipo: 'fundo', borda: 'cima', dist: 15, larg: 6.7, prof: 8, folga: 10 },
]));

// O (14/12/2026): fundo de gaveta em 400 × 200 × 15 (mesma peça dos arquivos do Corte Cloud).
// Embaixo: rebaixo de 7 encostado na borda (Y 193 a 200), 11 de fundo. Em cima: rasgo de 15,7 a 15 da borda (Y 15 a 30,7), 3 passadas da fresa 7.
salvar('TESTE-KDT-O-rebaixo-rasgo-largo-400x200.xml', KDT.gerarKdt({ L: 400, W: 200, T: 15, nome: 'TESTE O' }, [
  { tipo: 'fundo', modo: 'rebaixo', borda: 'baixo', dist: 0, larg: 7, prof: 11, folga: 10 },
  { tipo: 'fundo', modo: 'rasgo', borda: 'cima', dist: 15, larg: 15.7, prof: 8, folga: 10 },
]));

// P e Q (14/12/2026): minifix numa gaveta de 400 × 150 × 15, com o rasgo do fundo (7 a 10 da borda de baixo).
// P = lateral (peça do tambor): nas 2 pontas, tambor Ø15 × 12 a 25 da ponta + furo de topo Ø8 × 24, a 37 das quinas (Y 37 e 113).
// Q = frente (peça do parafuso): furo Ø5 × 11 a 7,5 da ponta (metade da lateral de 15), nas mesmas alturas.
const mfx = (o) => ({ tipo: 'minifix', borda: 'direita', opostoH: true, canto: 37, tamDiam: 15, tamProf: 12, tamRecuo: 25,
  pinoDiam: 8, pinoProf: 24, parDiam: 5, parProf: 11, espOutra: 15, ...o });
const fundoGaveta = { tipo: 'fundo', modo: 'rasgo', borda: 'baixo', dist: 10, larg: 7, prof: 8, folga: 10 };
salvar('TESTE-KDT-P-minifix-tambor-400x150.xml', KDT.gerarKdt({ L: 400, W: 150, T: 15, nome: 'TESTE P' }, [mfx({ lado: 'tambor' }), fundoGaveta]));
salvar('TESTE-KDT-Q-minifix-parafuso-400x150.xml', KDT.gerarKdt({ L: 400, W: 150, T: 15, nome: 'TESTE Q' }, [mfx({ lado: 'parafuso' }), fundoGaveta]));

// R (14/12/2026): cava 45° de ponta a ponta em 2 passadas (desbaste a 9 e acabamento a 10), para ver se a rampa fica lisa.
salvar('TESTE-KDT-R-cava45-acabamento-400x200.xml', KDT.gerarKdt({ L: 400, W: 200, T: 15, nome: 'TESTE R' }, [
  { tipo: 'cava45', borda: 'baixo', forma: 'inteira', canto: 'origem', dist: 20, prof: 10, sobra: 50, acab: 1 },
]));

// S (14/12/2026): rasgo para LED + rasgo na vertical, já com a linha na BORDA do rasgo (Correction 1, como no Cortecloud).
// Peça 400 × 200 × 15. LED 11,2 × 11 (fresa 7, 2 passadas) com a beira a 30 da borda de baixo (de Y 158,8 a 170), de X 10 a 390,
// furo Ø10 passante com centro a 20 das bordas (logo depois de uma lateral de 15; peça por cima da lateral). Rasgo de gaveta 7 × 8 com a beira a 10 da borda direita (de X 10 a 17), na vertical.
salvar('TESTE-KDT-S-led-rasgo-vertical-400x200.xml', KDT.gerarKdt({ L: 400, W: 200, T: 15, nome: 'TESTE S' }, [
  { tipo: 'led', borda: 'baixo', dist: 30, larg: 11.2, prof: 11, folga: 10, furo: true, espLateral: 15, furoDiam: 10 },
  { tipo: 'fundo', modo: 'rasgo', borda: 'direita', dist: 10, larg: 7, prof: 8, folga: 10 },
]));

// T (14/12/2026, refeito 2x): face de baixo (TypeNo 13 "Back Vertical Line"), como no arquivo feito na máquina. Abrir no WS_Drill SEM usinar.
// 1ª versão deu "No grippers on the panel": rasgo de baixo perto das 2 bordas. A máquina pede rasgo de baixo a 55 mm ou mais
// da borda das garras (grooveFarAwayGripperMinY = 55). Agora: peça 400 × 200 × 15 (maior que a de 1 garra só, 360 × 300),
// rasgos de baixo a 60 mm ou mais das 2 bordas.
// Face de baixo: rasgo 7 × 8 com a beira a 60 da borda de cima (Y 60 a 67).
// As 2 faces: rasgo 7 × 5 com a beira a 100 da borda de cima (Y 100 a 107), em cima e embaixo.
salvar('TESTE-KDT-T-face-de-baixo-400x200.xml', KDT.gerarKdt({ L: 400, W: 200, T: 15, nome: 'TESTE T' }, [
  { tipo: 'fundo', modo: 'rasgo', borda: 'cima', dist: 60, larg: 7, prof: 8, folga: 10, face: 'inferior' },
  { tipo: 'fundo', modo: 'rasgo', borda: 'cima', dist: 100, larg: 7, prof: 5, folga: 10, face: 'ambas' },
]));
