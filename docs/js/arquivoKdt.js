// Arquivo de usinagem para a furadeira Giben Flexdrill (programa KDT WS_Drill): XML "KDTPanelFormat", uma peça por arquivo.
// Tudo conferido na máquina em 11/12/2026 (testes A–H em ADM → Usinagem):
//  * origem no canto de CIMA à DIREITA da tela; X cresce para a esquerda, Y cresce para baixo;
//  * Rect (TypeNo 6): X1/Y1 é o canto mais perto da origem e cresce Length em +X e Width em +Y; Angle gira no centro;
//  * Path (TypeNo 7, "caminho"): <Point> de início + <Line> até cada ponto; ToolName escolhe a fresa pelo nome do cadastro.
// Regra da cava 45° (usuário): a fresa sempre entra e sai FORA da peça, senão fura a peça na entrada/saída.
(function (raiz) {
  const FRESA_CAVA45 = { nome: 'FRESA SUPERIOR 45', diametro: 44.5 };

  const f = (n) => String(Math.round(n * 100) / 100);
  const xml = (s) => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function painel({ L, W, T, nome = '' }) {
    return ` <PANEL>
  <CoordinateSystem>3</CoordinateSystem>
  <PanelLength>${f(L)}</PanelLength>
  <PanelWidth>${f(W)}</PanelWidth>
  <PanelThickness>${f(T)}</PanelThickness>
  <PanelName>${xml(nome)}</PanelName>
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

  // Retângulo (mesmos campos do arquivo salvo pela máquina). CenterX/Y não mudam a posição: segue o padrão da máquina.
  function rect({ x1, y1, comp, larg, prof, fresa = 6, angulo = 0, raio = 0, vazio = 1 }) {
    return ` <CAD>
  <TypeNo>6</TypeNo>
  <TypeName>Rect</TypeName>
  <ToolName></ToolName>
  <Mode>0</Mode>
  <X1>${f(x1)}</X1>
  <Y1>${f(y1)}</Y1>
  <CenterX>${f(x1 - comp)}</CenterX>
  <CenterY>${f(y1 - larg)}</CenterY>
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

  // Caminho aberto, fresa no centro da linha (Correction 0 = "Médio" no WS_Drill).
  function caminho({ pontos, largura, prof, fresa = '' }) {
    const [p0, ...resto] = pontos;
    const v = (tag, [x, y]) => `   <${tag}>\n    <X1>${f(x)}</X1>\n    <Y1>${f(y)}</Y1>\n   </${tag}>\n`;
    return ` <CAD>
  <TypeNo>7</TypeNo>
  <TypeName>Path</TypeName>
${fresa ? `  <ToolName>${xml(fresa)}</ToolName>\n` : ''}  <Width>${f(largura)}</Width>
  <Depth>${f(prof)}</Depth>
  <Correction>0</Correction>
  <Close>0</Close>
  <Enable>1</Enable>
  <Vertexes>
${v('Point', p0)}${resto.map(p => v('Line', p)).join('')}  </Vertexes>
 </CAD>
`;
  }

  // ---------- Cava 45° ----------
  // borda: 'baixo' | 'cima' | 'esquerda' | 'direita' (como aparece na tela do WS_Drill).
  // forma: 'inteira' (ponta a ponta) | 'canto' (em L, do canto até `comp`) | 'trecho' (em U, de `inicio` até `inicio + comp`).
  // canto: 'origem' (canto do lado da origem: direita nas bordas de cima/baixo, cima nas laterais) | 'oposto'.
  // Medidas ao longo da borda contam a partir do lado da origem, como no WS_Drill. `dist` = centro da fresa até a borda.
  function bordaInfo(borda, L, W) {
    const horiz = borda === 'baixo' || borda === 'cima';
    return { horiz, compBorda: horiz ? L : W };
  }

  function pontosCava45(c, { L, W }) {
    const { horiz, compBorda } = bordaInfo(c.borda, L, W);
    const dentro = { baixo: W - c.dist, cima: c.dist, direita: c.dist, esquerda: L - c.dist }[c.borda];
    const fora = { baixo: W + c.sobra, cima: -c.sobra, direita: -c.sobra, esquerda: L + c.sobra }[c.borda];
    const P = (t, d) => { const o = d ? dentro : fora; return horiz ? [t, o] : [o, t]; };
    if (c.forma === 'inteira') return [P(-c.sobra, 1), P(compBorda + c.sobra, 1)];
    if (c.forma === 'canto') {
      return c.canto === 'oposto'
        ? [P(compBorda + c.sobra, 1), P(compBorda - c.comp, 1), P(compBorda - c.comp, 0)]
        : [P(-c.sobra, 1), P(c.comp, 1), P(c.comp, 0)];
    }
    return [P(c.inicio, 0), P(c.inicio, 1), P(c.inicio + c.comp, 1), P(c.inicio + c.comp, 0)];
  }

  // Devolve a lista de problemas (vazia = ok).
  function validarCava45(c, { L, W, T }) {
    const e = [];
    const { compBorda } = bordaInfo(c.borda, L, W);
    const ok = (n) => Number.isFinite(n);
    if (!ok(c.prof) || c.prof <= 0 || c.prof > T) e.push(`Profundidade da cava deve ser maior que 0 e no máximo ${f(T)} mm.`);
    if (!ok(c.dist) || c.dist < 0 || c.dist > compBorda) e.push('Distância da borda inválida.');
    if (!ok(c.sobra) || c.sobra < FRESA_CAVA45.diametro / 2) e.push(`A entrada/saída fora da peça precisa ser de pelo menos ${f(FRESA_CAVA45.diametro / 2)} mm (metade da fresa).`);
    if (c.forma === 'canto' && (!ok(c.comp) || c.comp <= 0 || c.comp >= compBorda)) e.push(`Comprimento da cava deve ficar entre 0 e ${f(compBorda)} mm.`);
    if (c.forma === 'trecho') {
      if (!ok(c.comp) || c.comp <= 0) e.push('Comprimento da cava inválido.');
      else if (!ok(c.inicio) || c.inicio < 0 || c.inicio + c.comp > compBorda) e.push(`O trecho tem que caber na borda (0 a ${f(compBorda)} mm).`);
    }
    return e;
  }

  // ---------- Muxarabi ----------
  // Grade de quadrados vazados (profundidade = espessura + 0,1), centralizada na peça.
  function gradeMuxarabi(m, { L, W }) {
    const ocupa = m.angulo ? m.lado * Math.SQRT2 : m.lado; // losango ocupa a diagonal do quadrado
    const n = (tam) => Math.max(0, Math.floor((tam - 2 * m.margem - ocupa) / m.passo) + 1);
    const nx = n(L), ny = n(W);
    const x0 = (L - ((nx - 1) * m.passo + m.lado)) / 2;
    const y0 = (W - ((ny - 1) * m.passo + m.lado)) / 2;
    const quadrados = [];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) quadrados.push({ x1: x0 + i * m.passo, y1: y0 + j * m.passo });
    return { nx, ny, quadrados, margemX: x0, margemY: y0 };
  }

  function validarMuxarabi(m, peca) {
    const e = [];
    const ok = (n) => Number.isFinite(n) && n > 0;
    if (!ok(m.lado)) e.push('Lado do quadrado inválido.');
    if (!ok(m.passo)) e.push('Passo inválido.');
    else if (ok(m.lado) && m.passo <= m.lado * (m.angulo ? Math.SQRT2 : 1)) e.push('O passo tem que ser maior que o quadrado (senão os quadrados se encostam).');
    if (!Number.isFinite(m.margem) || m.margem < 0) e.push('Margem inválida.');
    if (!ok(m.fresa) || (ok(m.lado) && m.fresa >= m.lado)) e.push('Fresa do muxarabi inválida.');
    if (!e.length && !gradeMuxarabi(m, peca).quadrados.length) e.push('Nenhum quadrado cabe nesta peça com essa margem.');
    return e;
  }

  // ---------- Arquivo ----------
  // peca: { L, W, T, nome }; usinagens: [{ tipo: 'cava45', ... } | { tipo: 'muxarabi', ... }]
  function gerarKdt(peca, usinagens) {
    const cads = [];
    for (const u of usinagens) {
      if (u.tipo === 'cava45') {
        cads.push(caminho({ pontos: pontosCava45(u, peca), largura: FRESA_CAVA45.diametro, prof: u.prof, fresa: FRESA_CAVA45.nome }));
      } else if (u.tipo === 'muxarabi') {
        for (const q of gradeMuxarabi(u, peca).quadrados)
          cads.push(rect({ x1: q.x1, y1: q.y1, comp: u.lado, larg: u.lado, prof: peca.T + 0.1, fresa: u.fresa, angulo: u.angulo || 0 }));
      }
    }
    return `<KDTPanelFormat>\n${painel(peca)}${cads.join('')}</KDTPanelFormat>\n`;
  }

  const api = { FRESA_CAVA45, painel, rect, caminho, pontosCava45, validarCava45, gradeMuxarabi, validarMuxarabi, gerarKdt, bordaInfo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.ArquivoKdt = api;
})(typeof window !== 'undefined' ? window : globalThis);
