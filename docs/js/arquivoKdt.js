// Arquivo de usinagem para a furadeira Giben Flexdrill (programa KDT WS_Drill): XML "KDTPanelFormat", uma peça por arquivo.
// Tudo conferido na máquina em 11/12/2026 (testes A–H em ADM → Usinagem):
//  * origem no canto de CIMA à DIREITA da tela; X cresce para a esquerda, Y cresce para baixo;
//  * Rect (TypeNo 6): X1/Y1 é o canto mais perto da origem e cresce Length em +X e Width em +Y; Angle gira no centro;
//  * Path (TypeNo 7, "caminho"): <Point> de início + <Line> até cada ponto; ToolName escolhe a fresa pelo nome do cadastro.
// Regra da cava 45° (usuário): a fresa sempre entra e sai FORA da peça, senão fura a peça na entrada/saída.
(function (raiz) {
  const FRESA_CAVA45 = { nome: 'FRESA SUPERIOR 45', diametro: 44.5 };
  // A Flexdrill não usina peça com menos de 15 mm de espessura (informado pelo usuário, 11/12/2026)
  const ESPESSURA_MIN = 15;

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

  // Linha reta da fresa (TypeNo 3 "Line", como no arquivo do rasgo de gaveta exportado pela máquina).
  // correcao 1 (como nos arquivos do Cortecloud): a linha é a BORDA do rasgo, e o rasgo fica à esquerda de quem anda
  // de Begin para End (andando em +X, o rasgo vai para +Y). Assim a máquina mostra a medida da borda até o rasgo (regra do usuário).
  // Face (arquivo feito na máquina, 14/12/2026): "Frente" = TypeNo 3 "Vertical Line"; "inferior" (face de baixo) = TypeNo 13
  // "Back Vertical Line", com as mesmas coordenadas; "Frente e inferior" = os dois.
  function linha({ a, b, largura, prof, correcao = 0, verso = false }) {
    return ` <CAD>
  <TypeNo>${verso ? 13 : 3}</TypeNo>
  <TypeName>${verso ? 'Back Vertical Line' : 'Vertical Line'}</TypeName>
  <BeginX>${f(a[0])}</BeginX>
  <BeginY>${f(a[1])}</BeginY>
  <EndX>${f(b[0])}</EndX>
  <EndY>${f(b[1])}</EndY>
  <Width>${f(largura)}</Width>
  <Correction>${correcao}</Correction>
  <Depth>${f(prof)}</Depth>
  <Enable>1</Enable>
 </CAD>
`;
  }

  // ---------- Fundo de gaveta: rasgo ou rebaixo ----------
  // u: { modo: 'rasgo' | 'rebaixo', borda, dist (da borda da peça até a borda do rasgo: 10 ou 15; rebaixo = 0, encostado),
  //      larg (largura do rasgo/rebaixo), prof, folga (começa e para essa distância antes das pontas, para não aparecer na borda) }
  // Fresa 6 só para larguras entre 6 e 7 (ex.: 6,7 em 2 passadas); de 7 para cima, fresa 7 com quantas passadas precisar.
  const fresaFundo = (larg) => larg >= 7 ? 7 : 6;
  function passadasFundo(u, { L, W }) {
    const fr = fresaFundo(u.larg), r = fr / 2;
    const n = u.larg > fr + 0.001 ? Math.ceil((u.larg - fr) / fr - 0.001) + 1 : 1;
    const centros = Array.from({ length: n }, (_, i) => Math.round((u.dist + r + (n > 1 ? (u.larg - fr) * i / (n - 1) : 0)) * 1000) / 1000);
    const horiz = u.borda === 'baixo' || u.borda === 'cima', len = horiz ? L : W;
    // passa direto (LED em prateleira / peça entre as laterais): de borda a borda, como nos arquivos do Cortecloud (0 a L)
    const t0 = u.passaDireto ? 0 : u.folga + r, t1 = u.passaDireto ? len : len - u.folga - r;
    return centros.map(d => {
      const o = { baixo: W - d, cima: d, direita: d, esquerda: L - d }[u.borda];
      return { a: horiz ? [t0, o] : [o, t0], b: horiz ? [t1, o] : [o, t1], largura: fr, prof: u.prof };
    });
  }
  function validarFundo(u, { L, W, T }) {
    if (u.passaDireto) u = { ...u, folga: 0 }; // entre as laterais: de borda a borda
    const e = [], ok = Number.isFinite, nome = u.modo === 'rebaixo' ? 'rebaixo' : 'rasgo';
    if (!ok(u.larg) || u.larg < 6) { e.push(`A largura do ${nome} tem que ser de 6 mm para cima (a menor fresa é a de 6).`); return e; }
    if (!(u.prof > 0) || u.prof >= T) e.push(`A profundidade do ${nome} tem que ser menor que a espessura (${f(T)} mm) (ADM → Usinagem).`);
    if (!ok(u.folga) || u.folga < 0) e.push('Distância da borda até o início do rasgo inválida (ADM → Usinagem).');
    const horiz = u.borda === 'baixo' || u.borda === 'cima';
    const len = horiz ? L : W, outro = horiz ? W : L;
    if (len - 2 * u.folga <= fresaFundo(u.larg)) e.push(`A peça é curta demais para o ${nome}.`);
    if (u.dist + u.larg >= outro) e.push(`A peça é estreita demais para o ${nome}${u.modo === 'rebaixo' ? '' : ' nessa distância'}.`);
    return e;
  }
  // Passada da fresa (centro) -> linha na borda do rasgo, com Correction 1.
  // Horizontal: linha na borda de menor Y, andando em +X (igual aos arquivos reais).
  // Vertical: linha na borda de maior X, andando em +Y (mesma regra: rasgo à esquerda de quem anda).
  function linhaBorda(l) {
    const r = l.largura / 2;
    if (Math.abs(l.a[1] - l.b[1]) < 1e-9) {
      const y = Math.round((l.a[1] - r) * 1000) / 1000, x0 = Math.min(l.a[0], l.b[0]), x1 = Math.max(l.a[0], l.b[0]);
      return { ...l, a: [x0, y], b: [x1, y], correcao: 1 };
    }
    const x = Math.round((l.a[0] + r) * 1000) / 1000, y0 = Math.min(l.a[1], l.b[1]), y1 = Math.max(l.a[1], l.b[1]);
    return { ...l, a: [x, y0], b: [x, y1], correcao: 1 };
  }
  function fundosTodos(u, peca) {
    return semRepetir(copias(u).flatMap(c => passadasFundo(u, peca).map(l => ({ ...l, a: espelhar(l.a, c, peca), b: espelhar(l.b, c, peca), copia: !!(c[0] || c[1]) }))),
      (l) => [l.a, l.b].map(p => p.map(k2).join(',')).sort().join(' '));
  }
  // ---------- Rasgo para LED ----------
  // Mesma lógica do rasgo de gaveta (começa e termina antes das pontas), mas o operador digita a distância
  // da borda até o rasgo e escolhe o perfil (largura × profundidade do ADM). Pode haver vários na peça.
  // Como a peça é montada (regra do usuário, 14/12/2026):
  //  * por cima da lateral (tampo/base): o rasgo para antes da borda (u.folga, 10) e o furo do fio (passante) fica logo depois
  //    da espessura da lateral (centro = espLateral + raio), no começo e no fim do rasgo;
  //  * entre as laterais (prateleira, tampo encostado na lateral): u.passaDireto, de borda a borda, sem furo.
  const furoLedDist = (u) => u.espLateral + u.furoDiam / 2;
  function furosLed(u, peca) {
    if (!u.furo || u.passaDireto) return [];
    const len = bordaInfo(u.borda, peca.L, peca.W).compBorda, d = u.dist + u.larg / 2, t = furoLedDist(u);
    return [t, len - t].map(t => { const [x, y] = naBorda(u.borda, t, d, peca); return { x, y, diam: u.furoDiam, prof: peca.T + 0.1 }; });
  }
  function ledFurosTodos(u, peca) {
    return semRepetir(copias(u).flatMap(c => furosLed(u, peca).map(h => { const [x, y] = espelhar([h.x, h.y], c, peca); return { ...h, x, y, copia: !!(c[0] || c[1]) }; })),
      (h) => `${k2(h.x)}|${k2(h.y)}`);
  }
  function validarLed(u, peca) {
    const e = [], ok = Number.isFinite;
    if (!ok(u.dist) || u.dist < 0) e.push('Distância da borda até o rasgo inválida.');
    if (e.length) return e;
    e.push(...validarFundo(u, peca).map(m => m.replace(/do rasgo|o rasgo/g, (x) => x + ' de LED')));
    if (u.furo && !u.passaDireto) {
      const len = bordaInfo(u.borda, peca.L, peca.W).compBorda;
      if (!ok(u.furoDiam) || u.furoDiam <= 0) e.push('Diâmetro do furo do fio inválido (ADM → Usinagem).');
      else if (!ok(u.espLateral) || u.espLateral <= 0) e.push('Escolha a espessura da lateral.');
      else if (furoLedDist(u) + u.furoDiam / 2 >= len / 2) e.push('A peça é curta demais para os furos do fio no começo e no fim do rasgo.');
    }
    return e;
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
  // O operador escolhe quantos quadrados quer (colunas × linhas). Dois jeitos (m.modo):
  //  * 'bloco'  : quadrados juntos, com `espaco` mm de madeira entre eles; o bloco fica centralizado na peça,
  //               deslocado por dx/dy (mm, no sentido da máquina) quando o operador arrasta;
  //  * 'espalhar' (padrão antigo): a grade ocupa a peça toda, espalhada por igual dentro da margem.
  // Quadrados vazados (profundidade = espessura + 0,1).
  function gradeMuxarabi(m, { L, W }) {
    const ocupa = m.angulo ? m.lado * Math.SQRT2 : m.lado; // losango ocupa a diagonal do quadrado
    let centros;
    if (m.modo === 'bloco') {
      const passo = ocupa + m.espaco;
      centros = (n, tam, desloc) => Array.from({ length: n }, (_, i) => tam / 2 + (desloc || 0) - ((n - 1) * passo) / 2 + i * passo);
    } else {
      // do primeiro ao último ficam a (margem + metade do quadrado) das bordas; 1 só = no meio
      centros = (n, tam) => n === 1 ? [tam / 2]
        : Array.from({ length: n }, (_, i) => m.margem + ocupa / 2 + i * (tam - 2 * m.margem - ocupa) / (n - 1));
    }
    const cx = centros(m.colunas, L, m.dx), cy = centros(m.linhas, W, m.dy);
    const passoX = cx.length > 1 ? cx[1] - cx[0] : 0, passoY = cy.length > 1 ? cy[1] - cy[0] : 0;
    const quadrados = [];
    for (const y of cy) for (const x of cx) quadrados.push({ x1: x - m.lado / 2, y1: y - m.lado / 2 });
    return {
      quadrados, passoX, passoY,
      espacoX: m.colunas > 1 ? passoX - ocupa : null, espacoY: m.linhas > 1 ? passoY - ocupa : null,
      margemX: cx[0] - ocupa / 2, margemY: cy[0] - ocupa / 2,
      // tamanho do bloco e sobra até as bordas (lado da origem / lado oposto)
      larguraX: cx[cx.length - 1] - cx[0] + ocupa, larguraY: cy[cy.length - 1] - cy[0] + ocupa,
      sobraX: [cx[0] - ocupa / 2, L - cx[cx.length - 1] - ocupa / 2], sobraY: [cy[0] - ocupa / 2, W - cy[cy.length - 1] - ocupa / 2],
    };
  }

  function validarMuxarabi(m, { L, W }) {
    const e = [];
    const ok = (n) => Number.isFinite(n) && n > 0;
    const inteiro = (n) => Number.isInteger(n) && n >= 1 && n <= 200;
    if (!inteiro(m.colunas) || !inteiro(m.linhas)) e.push('Quantidade de quadrados inválida (número inteiro, de 1 a 200).');
    if (!ok(m.lado)) e.push('Lado do quadrado inválido.');
    if (!Number.isFinite(m.margem) || m.margem < 0) e.push('Margem inválida.');
    if (!ok(m.fresa) || (ok(m.lado) && m.fresa >= m.lado)) e.push('Fresa do muxarabi inválida.');
    if (e.length) return e;
    const ocupa = m.angulo ? m.lado * Math.SQRT2 : m.lado;
    if (m.modo === 'bloco') {
      if (!Number.isFinite(m.espaco) || m.espaco < 3) return ['O espaço entre os quadrados tem que ser de pelo menos 3 mm.'];
      const g = gradeMuxarabi(m, { L, W });
      if (Math.min(...g.sobraX, ...g.sobraY) < m.margem - 0.01) e.push(`O bloco de quadrados (${f(g.larguraX)} × ${f(g.larguraY)} mm) não cabe na peça com ${f(m.margem)} mm de margem.`);
      return e;
    }
    const cabe = (n, tam) => tam - 2 * m.margem >= n * ocupa + (n - 1) * 3; // pelo menos 3 mm de parede entre quadrados
    if (!cabe(m.colunas, L)) e.push(`Não cabem ${m.colunas} quadrados no comprimento com essa margem.`);
    if (!cabe(m.linhas, W)) e.push(`Não cabem ${m.linhas} quadrados na largura com essa margem.`);
    return e;
  }

  // ---------- Furos (furo vertical na face de cima) ----------
  // Furo em (x, y) a partir da origem; com quantidade > 1, repete a cada `espaco` mm para a esquerda (X) ou para baixo (Y).
  function furo({ x, y, diam, prof }) {
    return ` <CAD>
  <TypeNo>1</TypeNo>
  <TypeName>Vertical Hole</TypeName>
  <X1>${f(x)}</X1>
  <Y1>${f(y)}</Y1>
  <Depth>${f(prof)}</Depth>
  <Diameter>${f(diam)}</Diameter>
  <Enable>1</Enable>
  <HoleNo>1</HoleNo>
  <IntervalX>0.00</IntervalX>
  <IntervalY>0.00</IntervalY>
 </CAD>
`;
  }

  function pontosFuros(u) {
    const n = u.qtd > 0 ? u.qtd : 1;
    return Array.from({ length: n }, (_, i) => u.direcao === 'y' ? [u.x, u.y + i * (u.espaco || 0)] : [u.x + i * (u.espaco || 0), u.y]);
  }

  function validarFuros(u, { L, W, T }) {
    const e = [];
    const ok = (n) => Number.isFinite(n);
    if (!ok(u.diam) || u.diam <= 0 || u.diam > 60) e.push('Diâmetro do furo inválido.');
    if (!ok(u.prof) || u.prof <= 0 || u.prof > T + 1) e.push(`Profundidade do furo deve ser maior que 0 e no máximo ${f(T + 1)} mm (passante).`);
    if (!Number.isInteger(u.qtd) || u.qtd < 1 || u.qtd > 200) e.push('Quantidade de furos inválida (número inteiro, de 1 a 200).');
    else if (u.qtd > 1 && (!ok(u.espaco) || u.espaco <= (u.diam || 0))) e.push('O espaço entre os furos tem que ser maior que o diâmetro.');
    if (!ok(u.x) || !ok(u.y)) e.push('Posição do furo inválida.');
    if (e.length) return e;
    const r = u.diam / 2;
    if (pontosFuros(u).some(([x, y]) => x - r < 0 || y - r < 0 || x + r > L || y + r > W)) e.push('Algum furo fica fora da peça.');
    return e;
  }

  // ---------- Furo de topo (furo horizontal, na borda/espessura do MDF) ----------
  // Formato dos arquivos do Cortecloud (TypeNo 2): X1/Y1 é o ponto na borda, Z1 a altura na espessura,
  // Quadrant a borda: 1 = X = L (esquerda na tela), 2 = X = 0 (direita), 3 = Y = W (embaixo), 4 = Y = 0 (em cima).
  const QUADRANTE = { esquerda: 1, direita: 2, baixo: 3, cima: 4 };
  function furoTopo({ x, y, z, quadrante, diam, prof }) {
    return ` <CAD>
  <TypeNo>2</TypeNo>
  <TypeName>Horizontal Hole</TypeName>
  <X1>${f(x)}</X1>
  <Y1>${f(y)}</Y1>
  <Z1>${f(z)}</Z1>
  <Quadrant>${quadrante}</Quadrant>
  <Depth>${f(prof)}</Depth>
  <Diameter>${f(diam)}</Diameter>
  <Enable>1</Enable>
  <HoleNo>1</HoleNo>
  <IntervalX>0.00</IntervalX>
  <IntervalY>0.00</IntervalY>
 </CAD>
`;
  }

  // u: { borda, pos (ao longo da borda, a partir do lado da origem), diam, prof, qtd, espaco }
  // A altura (Z1) é sempre o meio da espessura (regra do usuário, 11/12/2026).
  function pontosTopo(u, { L, W }) {
    const n = u.qtd > 0 ? u.qtd : 1;
    return Array.from({ length: n }, (_, i) => {
      const t = u.pos + i * (u.espaco || 0);
      return { baixo: [t, W], cima: [t, 0], direita: [0, t], esquerda: [L, t] }[u.borda];
    });
  }

  function validarTopo(u, { L, W, T }) {
    const e = [];
    const ok = (n) => Number.isFinite(n);
    const { horiz, compBorda } = bordaInfo(u.borda, L, W);
    if (!ok(u.diam) || u.diam <= 0 || u.diam >= T) e.push(`Diâmetro do furo de topo tem que ser menor que a espessura (${f(T)} mm).`);
    if (!ok(u.prof) || u.prof <= 0 || u.prof > (horiz ? W : L)) e.push('Profundidade do furo de topo inválida.');
    if (!Number.isInteger(u.qtd) || u.qtd < 1 || u.qtd > 200) e.push('Quantidade de furos inválida (número inteiro, de 1 a 200).');
    else if (u.qtd > 1 && (!ok(u.espaco) || u.espaco <= (u.diam || 0))) e.push('O espaço entre os furos tem que ser maior que o diâmetro.');
    if (!ok(u.pos)) e.push('Posição do furo de topo inválida.');
    if (e.length) return e;
    const r = u.diam / 2, ult = u.pos + (u.qtd - 1) * (u.espaco || 0);
    if (u.pos - r < 0 || ult + r > compBorda) e.push('Algum furo de topo fica fora da borda.');
    return e;
  }

  // ---------- Ferragens: dobradiça de caneco e puxador ----------
  // Ponto a partir da borda: t = ao longo da borda (a partir do lado da origem), d = da borda para dentro da peça.
  function naBorda(borda, t, d, { L, W }) {
    return { direita: [d, t], esquerda: [L - d, t], cima: [t, d], baixo: [t, W - d] }[borda];
  }
  // Quantas dobradiças pela altura da porta (sugestão comum de fábrica)
  function qtdDobradicas(alturaPorta) {
    return alturaPorta <= 900 ? 2 : alturaPorta <= 1600 ? 3 : alturaPorta <= 2000 ? 4 : 5;
  }
  // Centro de cada dobradiça ao longo da borda: a primeira e a última a `canto` mm das pontas, as outras repartidas por igual.
  // Se o operador mudou alguma dobradiça de lugar (u.posicoes, uma por dobradiça), valem as posições dele.
  function posicoesDobradica(u, peca) {
    if (Array.isArray(u.posicoes) && u.posicoes.length === u.qtd) return [...u.posicoes].sort((a, b) => a - b);
    const len = bordaInfo(u.borda, peca.L, peca.W).compBorda;
    if (u.qtd === 1) return [len / 2];
    const passo = (len - 2 * u.canto) / (u.qtd - 1);
    return Array.from({ length: u.qtd }, (_, i) => Math.round((u.canto + i * passo) * 100) / 100);
  }
  // u: { borda, qtd, canto, recuo (da borda ao centro do caneco), diam, prof,
  //      fixacao, fixDiam, fixProf, fixEntre (entre os 2 furos), fixRecuo (do centro do caneco para dentro) }
  function pontosDobradica(u, peca) {
    const furos = [];
    for (const t of posicoesDobradica(u, peca)) {
      const [x, y] = naBorda(u.borda, t, u.recuo, peca);
      furos.push({ x, y, diam: u.diam, prof: u.prof });
      if (u.fixacao) for (const s of [-1, 1]) {
        const [fx, fy] = naBorda(u.borda, t + s * u.fixEntre / 2, u.recuo + u.fixRecuo, peca);
        furos.push({ x: fx, y: fy, diam: u.fixDiam, prof: u.fixProf });
      }
    }
    return furos;
  }
  function validarDobradica(u, peca) {
    const { L, W, T } = peca;
    const e = [];
    const ok = (n) => Number.isFinite(n);
    if (!ok(u.diam) || u.diam <= 0 || u.diam > 60) e.push('Diâmetro do caneco inválido.');
    if (!ok(u.prof) || u.prof <= 0 || u.prof >= T) e.push(`A profundidade do caneco tem que ser menor que a espessura (${f(T)} mm).`);
    if (!Number.isInteger(u.qtd) || u.qtd < 1 || u.qtd > 10) e.push('Quantidade de dobradiças inválida (de 1 a 10).');
    if (!ok(u.canto) || u.canto < 0) e.push('Distância do canto inválida.');
    if (!ok(u.recuo) || u.recuo <= 0) e.push('Distância da borda inválida.');
    if (u.fixacao) {
      if (!ok(u.fixDiam) || u.fixDiam <= 0 || u.fixDiam > 20) e.push('Diâmetro do furo de fixação inválido.');
      if (!ok(u.fixProf) || u.fixProf <= 0 || u.fixProf >= T) e.push(`A profundidade da fixação tem que ser menor que a espessura (${f(T)} mm).`);
      if (!ok(u.fixEntre) || u.fixEntre <= 0) e.push('Distância entre os furos de fixação inválida.');
      if (!ok(u.fixRecuo)) e.push('Recuo dos furos de fixação inválido.');
    }
    if (e.length) return e;
    const pos = posicoesDobradica(u, peca);
    if (pos.some((t, j) => !Number.isFinite(t) || (j > 0 && t - pos[j - 1] <= u.diam))) e.push('As dobradiças ficam encostadas: diminua a quantidade ou mude a posição.');
    if (pontosDobradica(u, peca).some(h => h.x - h.diam / 2 < 0 || h.y - h.diam / 2 < 0 || h.x + h.diam / 2 > L || h.y + h.diam / 2 > W)) e.push('Alguma dobradiça fica fora da peça.');
    return e;
  }

  // Puxador: 2 furos (ou 1, se "entre" = 0) com o centro do puxador em (x, y); passante = atravessa a peça.
  // u: { x, y, entre, direcao 'x' | 'y', diam, prof, passante }
  function pontosPuxador(u, peca) {
    const prof = u.passante ? peca.T + 0.1 : u.prof;
    const m = (u.entre || 0) / 2;
    const pts = u.entre > 0 ? (u.direcao === 'y' ? [[u.x, u.y - m], [u.x, u.y + m]] : [[u.x - m, u.y], [u.x + m, u.y]]) : [[u.x, u.y]];
    return pts.map(([x, y]) => ({ x, y, diam: u.diam, prof }));
  }
  function validarPuxador(u, peca) {
    const { L, W, T } = peca;
    const e = [];
    const ok = (n) => Number.isFinite(n);
    if (!ok(u.diam) || u.diam <= 0 || u.diam > 20) e.push('Diâmetro do furo do puxador inválido.');
    if (!u.passante && (!ok(u.prof) || u.prof <= 0 || u.prof > T + 1)) e.push('Profundidade do puxador inválida.');
    if (!ok(u.entre) || u.entre < 0 || (u.entre > 0 && u.entre <= u.diam)) e.push('Distância entre os furos do puxador inválida.');
    if (!ok(u.x) || !ok(u.y)) e.push('Posição do puxador inválida.');
    if (e.length) return e;
    if (pontosPuxador(u, peca).some(h => h.x - h.diam / 2 < 0 || h.y - h.diam / 2 < 0 || h.x + h.diam / 2 > L || h.y + h.diam / 2 > W)) e.push('O puxador fica fora da peça.');
    return e;
  }

  // ---------- Recorte retangular (Rect, TypeNo 6 — o mesmo do muxarabi, já validado) ----------
  // u: { x, y (centro do recorte), comp (em X), larg (em Y), vazado (atravessa) ou rebaixo (prof), fresa }
  // Puxador de embutir (rebaixo), cooktop, tomada, passa-fio (vazado).
  function retRecorte(u) { return { x1: u.x - u.comp / 2, y1: u.y - u.larg / 2 }; }
  function validarRecorte(u, { L, W, T }) {
    const e = [];
    const ok = (n) => Number.isFinite(n);
    if (!ok(u.comp) || u.comp <= 0 || !ok(u.larg) || u.larg <= 0) e.push('Informe comprimento e largura do recorte.');
    if (!ok(u.fresa) || u.fresa <= 0) e.push('Fresa do recorte inválida (ADM → Usinagem).');
    else if (ok(u.comp) && ok(u.larg) && Math.min(u.comp, u.larg) <= u.fresa) e.push(`O recorte tem que ser maior que a fresa (${f(u.fresa)} mm) nos dois lados.`);
    if (!u.vazado && (!ok(u.prof) || u.prof <= 0 || u.prof >= T)) e.push(`A profundidade do rebaixo tem que ser menor que a espessura (${f(T)} mm) (ADM → Usinagem).`);
    if (!ok(u.x) || !ok(u.y)) e.push('Posição do recorte inválida.');
    if (e.length) return e;
    const { x1, y1 } = retRecorte(u);
    if (x1 < 0 || y1 < 0 || x1 + u.comp > L || y1 + u.larg > W) e.push('O recorte fica fora da peça.');
    return e;
  }

  // ---------- Minifix ----------
  // Duas peças: a do TAMBOR (tambor na face + furo de topo na ponta, para a haste) e a do PARAFUSO
  // (furo do parafuso na face da outra peça, a metade da espessura da peça do tambor a partir da borda).
  // u: { lado: 'tambor' | 'parafuso', borda (a ponta onde fica o minifix), canto (da quina até o minifix, ao longo da ponta),
  //      tamDiam, tamProf, tamRecuo (da ponta até o centro do tambor), pinoDiam, pinoProf (furo de topo),
  //      parDiam, parProf, espOutra (espessura da peça do tambor, para a peça do parafuso) }
  // 2 por ponta (a `canto` mm de cada quina); ponta curta (< 2 × canto + 26) = 1 só, no meio.
  // As duas peças saem com as mesmas posições, para os furos casarem.
  // Rasgo/rebaixo de fundo de gaveta na borda vizinha (u._fundos): o minifix daquele lado se afasta dele.
  const MINIFIX_FOLGA = 3; // tambor fica pelo menos isso longe do rasgo/rebaixo
  function posicoesMinifix(u, peca) {
    const { horiz, compBorda: len } = bordaInfo(u.borda, peca.L, peca.W);
    if (len < 2 * u.canto + 26) return [Math.round(len / 2 * 100) / 100];
    let ini = u.canto, fim = u.canto;
    const r = (u.tamDiam || 15) / 2;
    for (const fu of u._fundos || []) {
      // só conta rasgo/rebaixo em borda perpendicular à ponta do minifix (correndo junto das quinas dela)
      const fh = fu.borda === 'baixo' || fu.borda === 'cima';
      if (fh === horiz) continue;
      const ocupa = (fu.dist || 0) + (fu.larg || 0) + r + MINIFIX_FOLGA;
      const bordas = new Set([fu.borda]);
      if (fu.opostoH || fu.opostoV) bordas.add({ baixo: 'cima', cima: 'baixo', direita: 'esquerda', esquerda: 'direita' }[fu.borda]);
      for (const b of bordas) {
        if (b === 'cima' || b === 'direita') ini = Math.max(ini, Math.ceil(ocupa));
        else fim = Math.max(fim, Math.ceil(ocupa));
      }
    }
    return [ini, len - fim];
  }
  // furos da face (tambor ou parafuso) e furos de topo (haste), sem as cópias
  function pontosMinifix(u, peca) {
    const face = [], topo = [];
    const tambor = u.lado !== 'parafuso';
    const recuo = tambor ? u.tamRecuo : u.espOutra / 2;
    for (const t of posicoesMinifix(u, peca)) {
      const [x, y] = naBorda(u.borda, t, recuo, peca);
      face.push(tambor ? { x, y, diam: u.tamDiam, prof: u.tamProf } : { x, y, diam: u.parDiam, prof: u.parProf });
      if (tambor) { const [tx, ty] = naBorda(u.borda, t, 0, peca); topo.push({ x: tx, y: ty, borda: u.borda, diam: u.pinoDiam, prof: u.pinoProf }); }
    }
    return { face, topo };
  }
  const BORDA_OPOSTA = { baixo: 'cima', cima: 'baixo', direita: 'esquerda', esquerda: 'direita' };
  function minifixTodos(u, peca) {
    const { face, topo } = pontosMinifix(u, peca);
    const f2 = [], t2 = [];
    for (const c of copias(u)) {
      for (const h of face) { const [x, y] = espelhar([h.x, h.y], c, peca); f2.push({ ...h, x, y, copia: !!(c[0] || c[1]) }); }
      for (const h of topo) {
        const [x, y] = espelhar([h.x, h.y], c, peca);
        const troca = (c[0] && (h.borda === 'direita' || h.borda === 'esquerda')) || (c[1] && (h.borda === 'cima' || h.borda === 'baixo'));
        t2.push({ ...h, x, y, borda: troca ? BORDA_OPOSTA[h.borda] : h.borda, copia: !!(c[0] || c[1]) });
      }
    }
    const chave = (h) => `${k2(h.x)}|${k2(h.y)}`;
    return { face: semRepetir(f2, chave), topo: semRepetir(t2, chave) };
  }
  function validarMinifix(u, peca) {
    const { L, W, T } = peca;
    const e = [], ok = Number.isFinite;
    const { horiz, compBorda: len } = bordaInfo(u.borda, L, W);
    const fundo = horiz ? W : L; // quanto a peça tem da ponta para dentro
    if (!ok(u.canto) || u.canto <= 0) e.push('Distância do canto até o minifix inválida (ADM → Usinagem).');
    if (u.lado === 'parafuso') {
      if (!ok(u.espOutra) || u.espOutra <= 0) e.push('Escolha a espessura da peça do tambor.');
      if (!ok(u.parDiam) || u.parDiam <= 0 || u.parDiam > 20) e.push('Diâmetro do furo do parafuso inválido (ADM → Usinagem).');
      if (!ok(u.parProf) || u.parProf <= 0 || u.parProf >= T) e.push(`A profundidade do furo do parafuso tem que ser menor que a espessura (${f(T)} mm) (ADM → Usinagem).`);
    } else {
      if (!ok(u.tamDiam) || u.tamDiam <= 0 || u.tamDiam > 60) e.push('Diâmetro do tambor inválido (ADM → Usinagem).');
      if (!ok(u.tamProf) || u.tamProf <= 0 || u.tamProf >= T) e.push(`A profundidade do tambor tem que ser menor que a espessura (${f(T)} mm) (ADM → Usinagem).`);
      if (!ok(u.tamRecuo) || u.tamRecuo <= 0) e.push('Distância da borda até o tambor inválida (ADM → Usinagem).');
      if (!ok(u.pinoDiam) || u.pinoDiam <= 0 || u.pinoDiam >= T) e.push(`O furo de topo do minifix tem que ser menor que a espessura (${f(T)} mm) (ADM → Usinagem).`);
      if (!ok(u.pinoProf) || u.pinoProf <= 0 || u.pinoProf >= fundo) e.push('Profundidade do furo de topo do minifix inválida (ADM → Usinagem).');
    }
    if (e.length) return e;
    const pos = posicoesMinifix(u, peca), r = (u.lado === 'parafuso' ? u.parDiam : u.tamDiam) / 2;
    if (pos.length > 1 && pos[1] - pos[0] <= 2 * r) e.push('A peça é curta demais para 2 minifix nessa borda.');
    if (pos.some(t => t - r < 0 || t + r > len)) e.push('O minifix fica fora da peça.');
    const recuo = u.lado === 'parafuso' ? u.espOutra / 2 : u.tamRecuo;
    if (recuo - r < 0) e.push('O furo do parafuso fica fora da peça.');
    if (recuo + r >= fundo / ((u.opostoH || u.opostoV) ? 2 : 1)) e.push('A peça é estreita demais para o minifix nas duas bordas.');
    return e;
  }

  // ---------- Lado oposto (como no WS_Drill) ----------
  // u.opostoH: repete do outro lado no comprimento (X vira L − X); u.opostoV: do outro lado na largura (Y vira W − Y).
  // Os dois juntos: as 4 posições. Cópias que caem no mesmo lugar (ex.: furo no meio) não se repetem.
  function copias(u) {
    return [[0, 0], u.opostoH && [1, 0], u.opostoV && [0, 1], u.opostoH && u.opostoV && [1, 1]].filter(Boolean);
  }
  const espelhar = ([x, y], [mx, my], { L, W }) => [mx ? L - x : x, my ? W - y : y];
  const semRepetir = (lista, chave) => { const vistos = new Set(); return lista.filter(i => { const k = chave(i); if (vistos.has(k)) return false; vistos.add(k); return true; }); };
  const k2 = (n) => Math.round(n * 100) / 100;

  // Tudo que a usinagem gera, já com as cópias do lado oposto (usado no arquivo e no desenho)
  function furosTodos(u, peca) {
    return semRepetir(copias(u).flatMap(c => pontosFuros(u).map(p => espelhar(p, c, peca))), ([x, y]) => `${k2(x)}|${k2(y)}`);
  }
  // furo de topo: o lado oposto troca a borda (direita <-> esquerda, em cima <-> embaixo)
  function topoTodos(u, peca) {
    const { L, W } = peca;
    const borda = ([x, y]) => x === 0 ? 'direita' : x === L ? 'esquerda' : y === 0 ? 'cima' : 'baixo';
    return semRepetir(copias(u).flatMap(c => pontosTopo(u, peca).map(p => { const q = espelhar(p, c, peca); return { x: q[0], y: q[1], borda: borda(q) }; })),
      (t) => `${k2(t.x)}|${k2(t.y)}`);
  }
  // ferragens (dobradiça, puxador): todos os furos com as cópias do lado oposto
  function ferragemTodos(u, peca) {
    const base = u.tipo === 'dobradica' ? pontosDobradica(u, peca) : pontosPuxador(u, peca);
    return semRepetir(copias(u).flatMap(c => base.map(h => { const [x, y] = espelhar([h.x, h.y], c, peca); return { ...h, x, y, copia: c[0] || c[1] }; })),
      (h) => `${k2(h.x)}|${k2(h.y)}`);
  }
  function recortesTodos(u, peca) {
    const { L, W } = peca, { x1, y1 } = retRecorte(u);
    return semRepetir(copias(u).map(([mx, my]) => ({ x1: mx ? L - x1 - u.comp : x1, y1: my ? W - y1 - u.larg : y1, copia: !!(mx || my) })),
      (q) => `${k2(q.x1)}|${k2(q.y1)}`);
  }
  function cavasTodas(u, peca) {
    return semRepetir(copias(u).map(c => pontosCava45(u, peca).map(p => espelhar(p, c, peca))),
      (pts) => pts.map(([x, y]) => `${k2(x)},${k2(y)}`).sort().join(' '));
  }
  function quadradosTodos(u, peca) {
    const { L, W } = peca;
    return semRepetir(copias(u).flatMap(([mx, my]) => gradeMuxarabi(u, peca).quadrados.map(q => ({
      x1: mx ? L - q.x1 - u.lado : q.x1, y1: my ? W - q.y1 - u.lado : q.y1 }))), (q) => `${k2(q.x1)}|${k2(q.y1)}`);
  }

  // ---------- Colisão entre usinagens ----------
  // Cada usinagem vira formas na face da peça (vistas de cima), com a profundidade:
  //   circ: furo (centro, raio) · ret: recorte/quadrado · los: quadrado girado 45° · cap: linha da fresa (cava 45)
  //   topo: furo na borda (retângulo de "prof" para dentro da peça, na altura do meio da espessura)
  // Formas de todas as cópias (lado oposto), cada uma marcada com a cópia (c) de onde veio.
  // Cópia que cai exatamente em cima da original não conta (o arquivo também não repete).
  function formas(u, peca) {
    const { L, W } = peca, base = formasUma({ ...u, opostoH: false, opostoV: false }, peca);
    const mx = (x) => L - x, my = (y) => W - y;
    const esp = (f, h, v) => {
      const X = (x) => h ? mx(x) : x, Y = (y) => v ? my(y) : y;
      if (f.t === 'ret') return { ...f, x1: Math.min(X(f.x1), X(f.x2)), x2: Math.max(X(f.x1), X(f.x2)), y1: Math.min(Y(f.y1), Y(f.y2)), y2: Math.max(Y(f.y1), Y(f.y2)) };
      if (f.t === 'cap') return { ...f, a: [X(f.a[0]), Y(f.a[1])], b: [X(f.b[0]), Y(f.b[1])] };
      return { ...f, x: X(f.x), y: Y(f.y) };
    };
    const chave = (f) => JSON.stringify(f.t === 'cap' ? [f.t, [f.a, f.b].map(p => p.map(k2)).sort()] : f.t === 'ret' ? [f.t, f.x1, f.y1, f.x2, f.y2].map(n => typeof n === 'number' ? k2(n) : n) : [f.t, k2(f.x), k2(f.y), k2(f.r)]);
    const vistos = new Set(), todas = [], face = u.face || 'frente';
    copias(u).forEach(([h, v], c) => {
      for (const f of base) { const g = esp(f, h, v), k = chave(g); if (!vistos.has(k)) { vistos.add(k); todas.push({ face, T: peca.T, ...g, c }); } }
    });
    return todas;
  }
  function formasUma(u, peca) {
    const { L, W, T } = peca, s = [];
    if (u.tipo === 'furos') for (const [x, y] of furosTodos(u, peca)) s.push({ t: 'circ', x, y, r: u.diam / 2, prof: u.prof });
    else if (u.tipo === 'dobradica') for (const h of ferragemTodos(u, peca)) s.push({ t: 'circ', x: h.x, y: h.y, r: h.diam / 2, prof: h.prof });
    else if (u.tipo === 'puxador') {
      // o puxador ocupa também o espaço entre os furos (o corpo dele fica apoiado ali)
      const hs = ferragemTodos(u, peca), m = (u.entre || 0) / 2;
      for (const h of hs) s.push({ t: 'circ', x: h.x, y: h.y, r: h.diam / 2, prof: h.prof });
      if (m > 0) for (const [mx, my] of copias(u)) {
        const [cx, cy] = espelhar([u.x, u.y], [mx, my], peca);
        const a = u.direcao === 'y' ? [cx, cy - m] : [cx - m, cy], b = u.direcao === 'y' ? [cx, cy + m] : [cx + m, cy];
        s.push({ t: 'cap', a, b, r: u.diam / 2, prof: hs[0] ? hs[0].prof : 0, corpo: true });
      }
    }
    else if (u.tipo === 'minifix') {
      const m = minifixTodos(u, peca);
      for (const h of m.face) s.push({ t: 'circ', x: h.x, y: h.y, r: h.diam / 2, prof: h.prof });
      for (const tp of m.topo) {
        const r = tp.diam / 2, p = tp.prof;
        const box = { direita: [0, tp.y - r, p, tp.y + r], esquerda: [L - p, tp.y - r, L, tp.y + r],
          cima: [tp.x - r, 0, tp.x + r, p], baixo: [tp.x - r, W - p, tp.x + r, W] }[tp.borda];
        s.push({ t: 'ret', x1: box[0], y1: box[1], x2: box[2], y2: box[3], topo: true, zMin: T / 2 - r, minifix: true });
      }
    }
    else if (u.tipo === 'led') {
      for (const l of fundosTodos(u, peca)) s.push({ t: 'cap', a: l.a, b: l.b, r: l.largura / 2, prof: l.prof });
      for (const h of ledFurosTodos(u, peca)) s.push({ t: 'circ', x: h.x, y: h.y, r: h.diam / 2, prof: h.prof });
    }
    else if (u.tipo === 'fundo') for (const l of passadasFundo(u, peca)) s.push({ t: 'cap', a: l.a, b: l.b, r: l.largura / 2, prof: l.prof });
    else if (u.tipo === 'recorte') for (const q of recortesTodos(u, peca)) s.push({ t: 'ret', x1: q.x1, y1: q.y1, x2: q.x1 + u.comp, y2: q.y1 + u.larg, prof: u.vazado ? T : u.prof });
    else if (u.tipo === 'muxarabi') for (const q of quadradosTodos(u, peca)) {
      s.push(u.angulo ? { t: 'los', x: q.x1 + u.lado / 2, y: q.y1 + u.lado / 2, r: u.lado / Math.SQRT2, prof: T }
        : { t: 'ret', x1: q.x1, y1: q.y1, x2: q.x1 + u.lado, y2: q.y1 + u.lado, prof: T });
    }
    else if (u.tipo === 'cava45') {
      // fresa 45°: na face ela abre (no máximo) a profundidade para cada lado da linha
      const r = Math.min(FRESA_CAVA45.diametro / 2, u.prof);
      for (const pts of cavasTodas(u, peca)) for (let i = 1; i < pts.length; i++)
        s.push({ t: 'cap', a: pts[i - 1], b: pts[i], r, prof: u.prof });
    }
    else if (u.tipo === 'topo') for (const tp of topoTodos(u, peca)) {
      const r = u.diam / 2, p = u.prof;
      const box = { direita: [0, tp.y - r, p, tp.y + r], esquerda: [L - p, tp.y - r, L, tp.y + r],
        cima: [tp.x - r, 0, tp.x + r, p], baixo: [tp.x - r, W - p, tp.x + r, W] }[tp.borda];
      s.push({ t: 'ret', x1: box[0], y1: box[1], x2: box[2], y2: box[3], topo: true, zMin: T / 2 - r });
    }
    return s;
  }
  const caixa = (f) => f.t === 'ret' ? [f.x1, f.y1, f.x2, f.y2]
    : f.t === 'cap' ? [Math.min(f.a[0], f.b[0]) - f.r, Math.min(f.a[1], f.b[1]) - f.r, Math.max(f.a[0], f.b[0]) + f.r, Math.max(f.a[1], f.b[1]) + f.r]
    : [f.x - f.r, f.y - f.r, f.x + f.r, f.y + f.r];
  const FOLGA = 0.05; // encostar não conta
  function dentro(f, x, y) {
    if (f.t === 'ret') return x > f.x1 + FOLGA && x < f.x2 - FOLGA && y > f.y1 + FOLGA && y < f.y2 - FOLGA;
    if (f.t === 'circ') return Math.hypot(x - f.x, y - f.y) < f.r - FOLGA;
    if (f.t === 'los') return Math.abs(x - f.x) + Math.abs(y - f.y) < f.r - FOLGA;
    const [ax, ay] = f.a, [bx, by] = f.b, dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy;
    const k = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    return Math.hypot(x - ax - k * dx, y - ay - k * dy) < f.r - FOLGA;
  }
  // pontos do contorno (a cada ~1 mm) e do meio
  function amostras(f) {
    const pts = [];
    const linha = (a, b) => { const n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]))); for (let i = 0; i <= n; i++) pts.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); };
    if (f.t === 'ret') { const c = [[f.x1, f.y1], [f.x2, f.y1], [f.x2, f.y2], [f.x1, f.y2]]; c.forEach((p, i) => linha(p, c[(i + 1) % 4])); pts.push([(f.x1 + f.x2) / 2, (f.y1 + f.y2) / 2]); }
    else if (f.t === 'los') { const c = [[f.x + f.r, f.y], [f.x, f.y + f.r], [f.x - f.r, f.y], [f.x, f.y - f.r]]; c.forEach((p, i) => linha(p, c[(i + 1) % 4])); pts.push([f.x, f.y]); }
    else if (f.t === 'circ') { const n = Math.max(12, Math.ceil(2 * Math.PI * f.r)); for (let i = 0; i < n; i++) pts.push([f.x + f.r * Math.cos(2 * Math.PI * i / n), f.y + f.r * Math.sin(2 * Math.PI * i / n)]); pts.push([f.x, f.y]); }
    else {
      const [ax, ay] = f.a, [bx, by] = f.b, l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l * f.r, ny = (bx - ax) / l * f.r;
      linha([ax + nx, ay + ny], [bx + nx, by + ny]); linha([ax - nx, ay - ny], [bx - nx, by - ny]); linha(f.a, f.b);
      for (const [cx, cy] of [f.a, f.b]) { const n = Math.max(12, Math.ceil(2 * Math.PI * f.r)); for (let i = 0; i < n; i++) pts.push([cx + f.r * Math.cos(2 * Math.PI * i / n), cy + f.r * Math.sin(2 * Math.PI * i / n)]); }
    }
    return pts;
  }
  function batem(f, g) {
    // uma na face de cima e outra na de baixo: só batem se, somadas, as profundidades passam da espessura
    const fa = f.topo ? 'ambas' : f.face || 'frente', fb = g.topo ? 'ambas' : g.face || 'frente';
    if (fa !== fb && fa !== 'ambas' && fb !== 'ambas' && !(f.prof + g.prof > (f.T || g.T || Infinity))) return false;
    // furo de topo só bate com usinagem da face que desce até ele (ou outro furo de topo)
    if (f.topo !== g.topo) { const face = f.topo ? g : f, topo = f.topo ? f : g; if (!(face.prof > topo.zMin)) return false; }
    const A = caixa(f), B = caixa(g);
    if (A[0] >= B[2] - FOLGA || B[0] >= A[2] - FOLGA || A[1] >= B[3] - FOLGA || B[1] >= A[3] - FOLGA) return false;
    return amostras(f).some(([x, y]) => dentro(g, x, y)) || amostras(g).some(([x, y]) => dentro(f, x, y));
  }
  // Pares de usinagens (índices) que se encavalam na peça
  // o minifix precisa saber dos rasgos/rebaixos de fundo da peça (para se afastar deles)
  function comContexto(usinagens) {
    const fundos = usinagens.filter(u => u && u.tipo === 'fundo');
    return usinagens.map(u => u && u.tipo === 'minifix' ? { ...u, _fundos: fundos } : u);
  }
  function colisoes(usinagens, peca) {
    usinagens = comContexto(usinagens);
    const fs = usinagens.map(u => { try { return formas(u, peca); } catch { return []; } });
    const pares = [];
    for (let i = 0; i < fs.length; i++) {
      // a usinagem batendo na própria cópia do lado oposto
      if (fs[i].some((f, a) => fs[i].some((g, b) => b > a && f.c !== g.c && batem(f, g)))) pares.push([i, i]);
      for (let j = i + 1; j < fs.length; j++)
        if (fs[i].some(f => fs[j].some(g => batem(f, g)))) pares.push([i, j]);
    }
    return pares;
  }

  // Passada de acabamento (u.acab mm, do ADM; 0 = desligado): desbasta até prof − acab e termina na prof.
  function profundidades(u) {
    const a = Number(u.acab) || 0;
    return a > 0 && u.prof - a > 0.01 ? [Math.round((u.prof - a) * 100) / 100, u.prof] : [u.prof];
  }

  // ---------- Garras da máquina ----------
  // Configuração da Flexdrill (JSON do WS_Drill, 14/12/2026): grooveFarAwayGripper = 1, grooveFarAwayGripperMinY = 55.
  // Rasgo na FACE DE BAIXO tem que ficar a 55 mm ou mais da borda onde as garras pegam (de cima ou de baixo, no sentido Y).
  // Na face de cima não tem essa regra (teste N usinou rasgo a 10 e 15 das bordas).
  // O teste T com rasgo de baixo perto das 2 bordas deu "No grippers on the panel".
  const GARRA_LIVRE = 55;
  function problemaGarras(usinagens, peca) {
    const faixas = [];
    for (const u of usinagens) {
      if (!u || (u.tipo !== 'fundo' && u.tipo !== 'led') || !(u.face === 'inferior' || u.face === 'ambas')) continue;
      try { for (const l of fundosTodos(u, peca)) { const r = l.largura / 2; faixas.push([Math.min(l.a[1], l.b[1]) - r, Math.max(l.a[1], l.b[1]) + r]); } } catch { /* erro já aparece na validação */ }
    }
    if (!faixas.length) return '';
    const cimaLivre = faixas.every(([y0]) => y0 >= GARRA_LIVRE - 0.01), baixoLivre = faixas.every(([, y1]) => peca.W - y1 >= GARRA_LIVRE - 0.01);
    return cimaLivre || baixoLivre ? ''
      : `As garras da máquina precisam de ${GARRA_LIVRE} mm sem rasgo na face de baixo, junto da borda de cima ou da de baixo. Afaste o rasgo de uma dessas bordas, ou faça na face de cima.`;
  }

  // ---------- Arquivo ----------
  // peca: { L, W, T, nome }; usinagens: [{ tipo: 'cava45', ... } | { tipo: 'muxarabi', ... }]
  function gerarKdt(peca, usinagens) {
    if (!(peca.T >= ESPESSURA_MIN)) throw new Error(`A máquina não usina peça com menos de ${ESPESSURA_MIN} mm de espessura.`);
    const cads = [];
    for (const u of comContexto(usinagens)) {
      if (u.tipo === 'cava45') {
        // 2 passadas: desbaste até (prof − acabamento) e acabamento na profundidade final, para a rampa ficar lisa
        for (const pontos of cavasTodas(u, peca)) for (const prof of profundidades(u))
          cads.push(caminho({ pontos, largura: FRESA_CAVA45.diametro, prof, fresa: FRESA_CAVA45.nome }));
      } else if (u.tipo === 'minifix') {
        const m = minifixTodos(u, peca);
        for (const h of m.face) cads.push(furo(h));
        for (const t of m.topo) cads.push(furoTopo({ x: t.x, y: t.y, z: peca.T / 2, quadrante: QUADRANTE[t.borda], diam: t.diam, prof: t.prof }));
      } else if (u.tipo === 'topo') {
        for (const t of topoTodos(u, peca)) cads.push(furoTopo({ x: t.x, y: t.y, z: peca.T / 2, quadrante: QUADRANTE[t.borda], diam: u.diam, prof: u.prof }));
      } else if (u.tipo === 'furos') {
        for (const [x, y] of furosTodos(u, peca)) cads.push(furo({ x, y, diam: u.diam, prof: u.prof }));
      } else if (u.tipo === 'dobradica' || u.tipo === 'puxador') {
        for (const h of ferragemTodos(u, peca)) cads.push(furo(h));
      } else if (u.tipo === 'fundo' || u.tipo === 'led') {
        // rasgo largo (mais de 1 passada) e rebaixo: todas as passadas no desbaste e depois todas no acabamento
        const ls = fundosTodos(u, peca);
        const prof = passadasFundo(u, peca).length > 1 || u.modo === 'rebaixo' ? profundidades(u) : [u.prof];
        const faces = u.face === 'inferior' ? [true] : u.face === 'ambas' ? [false, true] : [false];
        for (const verso of faces) for (const p of prof) for (const l of ls) cads.push(linha({ ...linhaBorda(l), prof: p, verso }));
        if (u.tipo === 'led') for (const h of ledFurosTodos(u, peca)) cads.push(furo(h));
      } else if (u.tipo === 'recorte') {
        for (const q of recortesTodos(u, peca))
          cads.push(rect({ x1: q.x1, y1: q.y1, comp: u.comp, larg: u.larg, prof: u.vazado ? peca.T + 0.1 : u.prof, fresa: u.fresa }));
      } else if (u.tipo === 'muxarabi') {
        for (const q of quadradosTodos(u, peca))
          cads.push(rect({ x1: q.x1, y1: q.y1, comp: u.lado, larg: u.lado, prof: peca.T + 0.1, fresa: u.fresa, angulo: u.angulo || 0 }));
      }
    }
    return `<KDTPanelFormat>\n${painel(peca)}${cads.join('')}</KDTPanelFormat>\n`;
  }

  const api = { furoLedDist, GARRA_LIVRE, problemaGarras, linhaBorda, furosLed, ledFurosTodos, validarLed, posicoesMinifix, pontosMinifix, minifixTodos, validarMinifix, comContexto, profundidades, FRESA_CAVA45, ESPESSURA_MIN, painel, rect, caminho, pontosCava45, validarCava45, gradeMuxarabi, validarMuxarabi, furo, pontosFuros, validarFuros, copias, furosTodos, topoTodos, cavasTodas, quadradosTodos, furoTopo, naBorda, colisoes, formas, passadasFundo, validarFundo, fundosTodos, fresaFundo, retRecorte, validarRecorte, recortesTodos, qtdDobradicas, posicoesDobradica, pontosDobradica, validarDobradica, pontosPuxador, validarPuxador, ferragemTodos, pontosTopo, validarTopo, QUADRANTE, gerarKdt, bordaInfo };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else raiz.ArquivoKdt = api;
})(typeof window !== 'undefined' ? window : globalThis);
