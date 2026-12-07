// Área do ADM (login pelo Supabase)
const numPos = (v) => { const n = Number(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };

function mostrarTela(qual) {
  ['telaLogin', 'telaEsqueci', 'telaNovaSenha', 'painel'].forEach(t => $(t).classList.toggle('oculto', t !== qual));
  $('sair').classList.toggle('oculto', qual !== 'painel');
}

// Chegada pelo link do e-mail de redefinição de senha (#...type=recovery) ou link vencido (#error=...)
const hashInicial = new URLSearchParams(location.hash.slice(1));
let modoRecuperacao = hashInicial.get('type') === 'recovery';
const erroLink = hashInicial.get('error_code');
Banco.aoRecuperarSenha(() => { modoRecuperacao = true; mostrarTela('telaNovaSenha'); $('nSenha').focus(); });

async function iniciar() {
  if (modoRecuperacao) { mostrarTela('telaNovaSenha'); $('nSenha').focus(); return; }
  const s = await Banco.sessao();
  if (!s) { mostrarTela('telaLogin'); $('lUsuario').focus(); return; }
  mostrarTela('painel');
  abrirAba('medidas');
}

// Erros de sessão vencida levam de volta ao login
async function tentar(fn, saida) {
  try { return await fn(); }
  catch (e) {
    if (/Sessão expirada/.test(e.message) && !(await Banco.sessao())) { iniciar(); return; }
    if (saida) $(saida).textContent = e.message; else alert(e.message);
  }
}

// ---------- Login / conta ----------
$('telaLogin').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('lErro').textContent = '';
  const btn = ev.target.querySelector('button'); btn.disabled = true;
  try { await Banco.entrar($('lUsuario').value, $('lSenha').value); $('lSenha').value = ''; iniciar(); }
  catch (e) { $('lErro').textContent = e.message; }
  finally { btn.disabled = false; }
});

$('linkEsqueci').addEventListener('click', (ev) => {
  ev.preventDefault();
  $('eEmail').value = $('lUsuario').value; $('eErro').textContent = ''; $('eOk').textContent = '';
  mostrarTela('telaEsqueci'); $('eEmail').focus();
});
$('linkVoltar').addEventListener('click', (ev) => { ev.preventDefault(); mostrarTela('telaLogin'); });

$('telaEsqueci').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('eErro').textContent = ''; $('eOk').textContent = '';
  const email = $('eEmail').value.trim();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) { $('eErro').textContent = 'Informe um e-mail válido.'; return; }
  const btn = ev.target.querySelector('button'); btn.disabled = true;
  try {
    await Banco.esqueciSenha(email);
    $('eOk').textContent = 'Se esse e-mail for de um ADM, o link chega em alguns minutos. Confira também a caixa de spam.';
  } catch (e) { $('eErro').textContent = e.message; }
  finally { btn.disabled = false; }
});

$('telaNovaSenha').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('nErro').textContent = '';
  if ($('nSenha').value.length < 6) { $('nErro').textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  if ($('nSenha').value !== $('nSenha2').value) { $('nErro').textContent = 'As senhas não conferem.'; return; }
  const btn = ev.target.querySelector('button'); btn.disabled = true;
  try {
    await Banco.trocarSenha($('nSenha').value);
    $('nSenha').value = $('nSenha2').value = '';
    modoRecuperacao = false;
    history.replaceState(null, '', location.pathname);
    iniciar();
  } catch (e) { $('nErro').textContent = /Sessão expirada/.test(e.message) ? 'O link expirou. Peça um novo em "Esqueci minha senha".' : e.message; }
  finally { btn.disabled = false; }
});

$('sair').addEventListener('click', async (ev) => { ev.preventDefault(); await Banco.sair(); iniciar(); });

$('formSenha').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('sErro').textContent = ''; $('sOk').textContent = '';
  if ($('sNova').value.length < 6) { $('sErro').textContent = 'A senha precisa ter pelo menos 6 caracteres.'; return; }
  if ($('sNova').value !== $('sNova2').value) { $('sErro').textContent = 'As senhas não conferem.'; return; }
  await tentar(async () => {
    await Banco.trocarSenha($('sNova').value);
    $('sOk').textContent = 'Senha alterada.'; $('sNova').value = $('sNova2').value = '';
  }, 'sErro');
});

// ---------- Abas ----------
document.querySelectorAll('nav.menu button').forEach(b => b.addEventListener('click', () => abrirAba(b.dataset.aba)));

function abrirAba(aba) {
  document.querySelectorAll('nav.menu button').forEach(b => b.classList.toggle('ativo', b.dataset.aba === aba));
  ['medidas', 'historico', 'config', 'conta'].forEach(a => $('aba-' + a).classList.toggle('oculto', a !== aba));
  if (aba === 'medidas') carregarMedidas();
  if (aba === 'historico') { preencherEspessurasHist(); carregarHistorico(1); }
  if (aba === 'config') carregarConfig();
}

// ---------- Medidas ----------
let medidas = [];
let editando = null;

function validarMedida(e, c, l) {
  const espessura = numPos(e), comprimento = numPos(c), largura = numPos(l);
  if (!espessura || !comprimento || !largura) return { erro: 'Preencha espessura, comprimento e largura com números maiores que zero.' };
  if (espessura > 100) return { erro: 'Espessura inválida.' };
  if (comprimento > 6000 || largura > 6000) return { erro: 'Medida muito grande (máx. 6000 mm).' };
  return { espessura, comprimento, largura };
}
const duplicada = (m, ignorarId) => medidas.some(x => x.id !== ignorarId && x.espessura === m.espessura &&
  ((x.comprimento === m.comprimento && x.largura === m.largura) || (x.comprimento === m.largura && x.largura === m.comprimento)));

async function carregarMedidas() {
  const r = await tentar(() => Banco.listarMedidas(), 'mErro');
  if (!r) return;
  medidas = r;
  const esps = [...new Set(medidas.map(m => m.espessura))].sort((a, b) => a - b);
  const sel = $('mFiltro'), atual = sel.value;
  sel.innerHTML = '<option value="">Todas</option>' + esps.map(e => `<option value="${e}">${numInt(e)} mm</option>`).join('');
  if (esps.map(String).includes(atual)) sel.value = atual;
  desenharMedidas();
}

function desenharMedidas() {
  const filtro = $('mFiltro').value;
  const lista = medidas.filter(m => !filtro || String(m.espessura) === filtro);
  if (!lista.length) { $('mLista').innerHTML = '<tr><td colspan="4" class="vazio">Nenhuma medida cadastrada.</td></tr>'; return; }
  $('mLista').innerHTML = lista.map(m => editando === m.id ? `
    <tr data-id="${m.id}">
      <td><input id="eEsp" value="${m.espessura}" style="width:80px"></td>
      <td style="display:flex; gap:6px; align-items:center"><input id="eComp" value="${m.comprimento}" style="width:100px"> × <input id="eLarg" value="${m.largura}" style="width:100px"></td>
      <td></td>
      <td><div class="acoes"><button class="pequeno primario" data-acao="salvar">Salvar</button><button class="pequeno" data-acao="cancelar">Cancelar</button></div></td>
    </tr>` : `
    <tr data-id="${m.id}" class="${m.ativa ? '' : 'inativa'}">
      <td>${numInt(m.espessura)} mm</td>
      <td>${numInt(m.comprimento)} × ${numInt(m.largura)}</td>
      <td><button class="chave ${m.ativa ? 'on' : ''}" data-acao="ativa" aria-label="${m.ativa ? 'Desativar' : 'Ativar'} medida"></button></td>
      <td><div class="acoes"><button class="pequeno" data-acao="editar">Editar</button><button class="pequeno perigo" data-acao="excluir">Excluir</button></div></td>
    </tr>`).join('');
}

$('mFiltro').addEventListener('change', desenharMedidas);

$('mLista').addEventListener('click', async (ev) => {
  const b = ev.target.closest('button[data-acao]'); if (!b) return;
  const id = Number(b.closest('tr').dataset.id);
  const m = medidas.find(x => x.id === id);
  $('mErro').textContent = '';
  const acao = b.dataset.acao;
  if (acao === 'editar') { editando = id; desenharMedidas(); return; }
  if (acao === 'cancelar') { editando = null; desenharMedidas(); return; }
  if (acao === 'ativa') await tentar(() => Banco.atualizarMedida(id, { ativa: !m.ativa }), 'mErro');
  if (acao === 'salvar') {
    const v = validarMedida($('eEsp').value, $('eComp').value, $('eLarg').value);
    if (v.erro) { $('mErro').textContent = v.erro; return; }
    if (duplicada(v, id)) { $('mErro').textContent = 'Essa medida já está cadastrada para essa espessura.'; return; }
    await tentar(() => Banco.atualizarMedida(id, v), 'mErro');
    editando = null;
  }
  if (acao === 'excluir') {
    if (!confirm(`Excluir a medida ${numInt(m.comprimento)} × ${numInt(m.largura)} (${numInt(m.espessura)} mm)?`)) return;
    await tentar(() => Banco.excluirMedida(id), 'mErro');
  }
  carregarMedidas();
});

$('formMedida').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('mErro').textContent = '';
  const v = validarMedida($('mEsp').value, $('mComp').value, $('mLarg').value);
  if (v.erro) { $('mErro').textContent = v.erro; return; }
  if (duplicada(v)) { $('mErro').textContent = 'Essa medida já está cadastrada para essa espessura.'; return; }
  await tentar(async () => {
    await Banco.criarMedida(v);
    $('mComp').value = ''; $('mLarg').value = ''; $('mComp').focus();
    await carregarMedidas();
  }, 'mErro');
});

// ---------- Serra e refilo ----------
async function carregarConfig() {
  $('cfErro').textContent = ''; $('cfOk').textContent = '';
  const c = await tentar(() => Banco.config(), 'cfErro');
  if (!c) return;
  $('cfSerra').value = String(c.serra).replace('.', ',');
  $('cfRefilo').value = String(c.refilo).replace('.', ',');
}

$('formConfig').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('cfErro').textContent = ''; $('cfOk').textContent = '';
  const serra = numPos($('cfSerra').value), refilo = Number($('cfRefilo').value.trim().replace(',', '.'));
  if (!serra || serra > 20) { $('cfErro').textContent = 'Serra inválida (entre 0 e 20 mm).'; return; }
  if (!Number.isFinite(refilo) || refilo < 0 || refilo > 50) { $('cfErro').textContent = 'Refilo inválido (entre 0 e 50 mm).'; return; }
  await tentar(async () => { await Banco.salvarConfig({ serra, refilo }); $('cfOk').textContent = 'Salvo. Os próximos planos já usam esses valores.'; }, 'cfErro');
});

// ---------- Histórico ----------
let pagina = 1;

async function preencherEspessurasHist() {
  const lista = medidas.length ? medidas : (await tentar(() => Banco.listarMedidas(), 'hErro')) || [];
  const esps = [...new Set(lista.map(m => m.espessura))].sort((a, b) => a - b);
  const sel = $('hEsp'), atual = sel.value;
  sel.innerHTML = '<option value="">Todas</option>' + esps.map(e => `<option value="${e}">${numInt(e)} mm</option>`).join('');
  sel.value = atual;
}

const filtros = () => ({ de: $('hDe').value, ate: $('hAte').value, espessura: $('hEsp').value });

async function carregarHistorico(pg) {
  $('hErro').textContent = '';
  const f = filtros();
  const r = await tentar(async () => [await Banco.historico(f, pg, 10), await Banco.historicoTodos(f)], 'hErro');
  if (!r) return;
  const [d, todos] = r;
  pagina = d.pagina;
  const t = Banco.totais(todos);
  $('hTotais').innerHTML = [
    ['Planos', num(t.planos, 0)], ['Peças', num(t.pecas, 0)], ['Área em peças', num(t.areaPecas, 2) + ' m²'],
    ['Sobra', num(t.areaSobra, 2) + ' m²'], ['Aproveitamento médio', num(t.aproveitamentoMedio) + '%'],
  ].map(([k, v]) => `<div class="metrica"><span>${k}</span><strong>${v}</strong></div>`).join('');
  $('hLista').innerHTML = d.itens.length ? d.itens.map(h => `
    <tr data-id="${h.id}">
      <td>${h.id}</td><td>${dataHora(h.criadoEm)}</td><td>${numInt(h.espessura)} mm</td>
      <td>${numInt(h.comprimento)} × ${numInt(h.largura)}</td><td>${h.totalPecas}</td>
      <td style="font-size:13px">${esc(descMedidas(h.resumo, ', '))}</td>
      <td>${num(h.aproveitamento)}%</td>
      <td><div class="acoes"><button class="pequeno" data-acao="ver">Ver</button><button class="pequeno" data-acao="cut">.CUT</button></div></td>
    </tr>`).join('') : '<tr><td colspan="8" class="vazio">Nenhum plano encontrado.</td></tr>';
  const ini = d.total ? (d.pagina - 1) * 10 + 1 : 0, fim = Math.min(d.pagina * 10, d.total);
  $('hInfo').textContent = `${ini}–${fim} de ${d.total} planos · página ${d.pagina} de ${d.paginas}`;
  $('hAnt').disabled = d.pagina <= 1;
  $('hProx').disabled = d.pagina >= d.paginas;
}

$('formHist').addEventListener('submit', (ev) => { ev.preventDefault(); carregarHistorico(1); });
$('hLimpar').addEventListener('click', () => { $('hDe').value = $('hAte').value = $('hEsp').value = ''; carregarHistorico(1); });
$('hAnt').addEventListener('click', () => carregarHistorico(pagina - 1));
$('hProx').addEventListener('click', () => carregarHistorico(pagina + 1));

async function relatorio(tipo, btn) {
  btn.disabled = true; $('hErro').textContent = '';
  await tentar(async () => {
    const f = filtros();
    const lista = await Banco.historicoTodos(f);
    if (tipo === 'xlsx') await Relatorios.excel(lista, f); else Relatorios.pdf(lista, f);
  }, 'hErro');
  btn.disabled = false;
}
$('hExcel').addEventListener('click', (ev) => relatorio('xlsx', ev.currentTarget));
$('hPdf').addEventListener('click', (ev) => relatorio('pdf', ev.currentTarget));

$('hLista').addEventListener('click', async (ev) => {
  const b = ev.target.closest('button[data-acao]'); if (!b) return;
  const id = Number(b.closest('tr').dataset.id);
  const h = await tentar(() => Banco.obterPlano(id), 'hErro');
  if (!h) return;
  if (b.dataset.acao === 'cut') { baixarArquivo(h.xml, h.nomeArquivo.replace('.CUT', `-${h.id}.CUT`)); return; }
  $('modalTitulo').textContent = `Plano nº ${h.id} · ${dataHora(h.criadoEm)}`;
  $('modalMetricas').innerHTML = [
    ['Retalho', `${numInt(h.comprimento)} × ${numInt(h.largura)}`], ['Espessura', numInt(h.espessura) + ' mm'],
    ['Peças', h.totalPecas], ['Aproveitamento', num(h.aproveitamento) + '%'],
  ].map(([k, v]) => `<div class="metrica"><span>${k}</span><strong>${v}</strong></div>`).join('');
  const box = $('modalDesenho'); box.innerHTML = '';
  box.appendChild(desenharPlano({ retalho: { w: h.comprimento, h: h.largura }, refilo: h.refilo, pecas: h.pecas, resumo: h.resumo }));
  $('modalTabela').innerHTML = h.resumo.map(m => `<tr><td><span class="cor" style="background:${corDaMedida(h.resumo, m.id)}"></span>${numInt(m.comprimento)} × ${numInt(m.largura)}</td><td style="text-align:right;font-weight:600">${m.quantidade}</td></tr>`).join('');
  $('modal').classList.remove('oculto');
});
$('modalFechar').addEventListener('click', () => $('modal').classList.add('oculto'));
$('modal').addEventListener('click', (ev) => { if (ev.target.id === 'modal') $('modal').classList.add('oculto'); });
document.addEventListener('keydown', (ev) => { if (ev.key === 'Escape') $('modal').classList.add('oculto'); });

if (erroLink) {
  history.replaceState(null, '', location.pathname);
  mostrarTela('telaLogin');
  $('lErro').textContent = erroLink === 'otp_expired' ? 'O link de redefinição expirou ou já foi usado. Peça um novo.' : 'Link inválido. Peça um novo em "Esqueci minha senha".';
} else iniciar();
