// Área do ADM (login pelo Supabase)
const numPos = (v) => { const n = Number(String(v ?? '').trim().replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : null; };

function mostrarTela(qual) {
  ['telaLogin', 'telaEsqueci', 'telaNovaSenha', 'painel'].forEach(t => $(t).classList.toggle('oculto', t !== qual));
  $('sair').classList.toggle('oculto', qual !== 'painel');
  $('linkUsin').classList.toggle('oculto', qual !== 'painel');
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
    if (saida) $(saida).textContent = e.message; else avisar(e.message, 'Não deu certo');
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
  ['medidas', 'historico', 'seccionadoras', 'config', 'usinagem', 'ambiente', 'conta'].forEach(a => $('aba-' + a)?.classList.toggle('oculto', a !== aba));
  if (aba === 'medidas') carregarMedidas();
  if (aba === 'historico') { preencherEspessurasHist(); preencherSeccionadorasHist(); carregarHistorico(1); }
  if (aba === 'seccionadoras') carregarSeccionadoras();
  if (aba === 'config') carregarConfig();
  if (aba === 'usinagem') carregarUsinagem();
  if (aba === 'ambiente') window.Ambiente3D?.abrir(); // aba experimental (ambiente3d.js)
}

// ---------- Medidas ----------
let medidas = [];
let editando = null;
const PRIORIDADES = ['Normal', '★ Alta', '★★ Máxima'];

function validarMedida(e, c, l, cod = '') {
  const espessura = numPos(e), comprimento = numPos(c), largura = numPos(l);
  const codigo = String(cod).trim() || null;
  if (codigo && codigo.length > 40) return { erro: 'Código muito longo (máx. 40 caracteres).' };
  if (!espessura || !comprimento || !largura) return { erro: 'Preencha espessura, comprimento e largura com números maiores que zero.' };
  if (espessura > 100) return { erro: 'Espessura inválida.' };
  if (comprimento > 6000 || largura > 6000) return { erro: 'Medida muito grande (máx. 6000 mm).' };
  return { espessura, comprimento, largura, codigo };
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
  if (!lista.length) { $('mLista').innerHTML = '<tr><td colspan="6" class="vazio">Nenhuma medida cadastrada.</td></tr>'; return; }
  $('mLista').innerHTML = lista.map(m => editando === m.id ? `
    <tr data-id="${m.id}">
      <td><input id="eEsp" value="${m.espessura}" style="width:80px"></td>
      <td style="display:flex; gap:6px; align-items:center"><input id="eComp" value="${m.comprimento}" style="width:100px"> × <input id="eLarg" value="${m.largura}" style="width:100px"></td>
      <td><input id="eCod" value="${esc(m.codigo || '')}" maxlength="40" placeholder="(opcional)" style="width:120px"></td>
      <td></td><td></td>
      <td><div class="acoes"><button class="pequeno primario" data-acao="salvar">Salvar</button><button class="pequeno" data-acao="cancelar">Cancelar</button></div></td>
    </tr>` : `
    <tr data-id="${m.id}" class="${m.ativa ? '' : 'inativa'}">
      <td>${numInt(m.espessura)} mm</td>
      <td>${numInt(m.comprimento)} × ${numInt(m.largura)}</td>
      <td>${m.codigo ? esc(m.codigo) : '<span class="vazio-cel">—</span>'}</td>
      <td><select data-acao="prioridade" aria-label="Prioridade da medida" class="prio-sel p${m.prioridade}">${PRIORIDADES.map((t, i) => `<option value="${i}" ${m.prioridade === i ? 'selected' : ''}>${t}</option>`).join('')}</select></td>
      <td><button class="chave ${m.ativa ? 'on' : ''}" data-acao="ativa" aria-label="${m.ativa ? 'Desativar' : 'Ativar'} medida"></button></td>
      <td><div class="acoes"><button class="pequeno" data-acao="editar">Editar</button><button class="pequeno perigo" data-acao="excluir">Excluir</button></div></td>
    </tr>`).join('');
}

$('mFiltro').addEventListener('change', desenharMedidas);

// Prioridade: troca direto no select da linha
$('mLista').addEventListener('change', async (ev) => {
  const s = ev.target.closest('select[data-acao="prioridade"]'); if (!s) return;
  const id = Number(s.closest('tr').dataset.id);
  $('mErro').textContent = '';
  await tentar(() => Banco.atualizarMedida(id, { prioridade: Number(s.value) }), 'mErro');
  carregarMedidas();
});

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
    const v = validarMedida($('eEsp').value, $('eComp').value, $('eLarg').value, $('eCod').value);
    if (v.erro) { $('mErro').textContent = v.erro; return; }
    if (duplicada(v, id)) { $('mErro').textContent = 'Essa medida já está cadastrada para essa espessura.'; return; }
    await tentar(() => Banco.atualizarMedida(id, v), 'mErro');
    editando = null;
  }
  if (acao === 'excluir') {
    if (!(await confirmar(`A medida ${numInt(m.comprimento)} × ${numInt(m.largura)} (${numInt(m.espessura)} mm) sai da lista.`, { titulo: 'Excluir medida?', ok: 'Excluir', perigo: true }))) return;
    await tentar(() => Banco.excluirMedida(id), 'mErro');
  }
  carregarMedidas();
});

$('formMedida').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('mErro').textContent = '';
  const v = validarMedida($('mEsp').value, $('mComp').value, $('mLarg').value, $('mCod').value);
  if (v.erro) { $('mErro').textContent = v.erro; return; }
  if (duplicada(v)) { $('mErro').textContent = 'Essa medida já está cadastrada para essa espessura.'; return; }
  await tentar(async () => {
    await Banco.criarMedida(v);
    $('mComp').value = ''; $('mLarg').value = ''; $('mCod').value = ''; $('mComp').focus();
    await carregarMedidas();
  }, 'mErro');
});

// ---------- Máquinas (seccionadoras e furadeira) ----------
const NOMES_MAQUINA = { nanxing: 'Seccionadora Nanxing (.CUT)', scm: 'Seccionadora SCM (.cutplanning)', flexdrill: 'Furadeira Flexdrill (usinagem)' };
let seccionadoras = [];
let editandoSec = null;

async function carregarSeccionadoras() {
  const r = await tentar(() => Banco.listarSeccionadoras(), 'secErro');
  if (!r) return;
  seccionadoras = r;
  $('secLista').innerHTML = seccionadoras.length ? seccionadoras.map(s => editandoSec === s.id ? `
    <tr data-id="${s.id}">
      <td><input id="eSecNome" value="${esc(s.nome)}" maxlength="60" style="width:220px"></td><td></td><td></td><td></td>
      <td><div class="acoes"><button class="pequeno primario" data-acao="salvar">Salvar</button><button class="pequeno" data-acao="cancelar">Cancelar</button></div></td>
    </tr>` : `
    <tr data-id="${s.id}" class="${s.ativa ? '' : 'inativa'}">
      <td>${esc(s.nome)}</td>
      <td><select class="marca-sel" data-acao="marca" aria-label="Tipo de máquina">${Object.entries(NOMES_MAQUINA).map(([m, n]) => `<option value="${m}" ${(s.marca || 'nanxing') === m ? 'selected' : ''}>${n}</option>`).join('')}</select></td>
      <td><strong style="font-size:17px; letter-spacing:3px; font-variant-numeric:tabular-nums">${esc(s.codigo)}</strong></td>
      <td><button class="chave ${s.ativa ? 'on' : ''}" data-acao="ativa" aria-label="${s.ativa ? 'Desativar' : 'Ativar'} seccionadora"></button></td>
      <td><div class="acoes"><button class="pequeno" data-acao="editar">Renomear</button><button class="pequeno" data-acao="codigo">Novo código</button><button class="pequeno perigo" data-acao="excluir">Excluir</button></div></td>
    </tr>`).join('') : '<tr><td colspan="5" class="vazio">Nenhuma seccionadora cadastrada.</td></tr>';
}

$('formSec').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('secErro').textContent = '';
  const nome = $('sNome').value.trim();
  if (!nome) { $('secErro').textContent = 'Informe o nome da seccionadora.'; return; }
  if (seccionadoras.some(s => s.nome.toLowerCase() === nome.toLowerCase())) { $('secErro').textContent = 'Já existe uma seccionadora com esse nome.'; return; }
  await tentar(async () => { await Banco.criarSeccionadora(nome, $('sMarca').value); $('sNome').value = ''; await carregarSeccionadoras(); }, 'secErro');
});

$('secLista').addEventListener('change', async (ev) => {
  const sel = ev.target.closest('select[data-acao="marca"]'); if (!sel) return;
  const id = Number(sel.closest('tr').dataset.id);
  const s = seccionadoras.find(x => x.id === id);
  $('secErro').textContent = '';
  const nomeMarca = NOMES_MAQUINA[sel.value];
  if (!(await confirmar(`"${s.nome}" passa a ser ${nomeMarca}. Os computadores ligados a ela passam a abrir a tela dessa máquina.`, { titulo: 'Trocar o tipo de máquina?', ok: 'Trocar' }))) { sel.value = s.marca || 'nanxing'; return; }
  await tentar(() => Banco.atualizarSeccionadora(id, { marca: sel.value }), 'secErro');
  carregarSeccionadoras();
});

$('secLista').addEventListener('click', async (ev) => {
  const b = ev.target.closest('button[data-acao]'); if (!b) return;
  const id = Number(b.closest('tr').dataset.id);
  const s = seccionadoras.find(x => x.id === id);
  $('secErro').textContent = '';
  const acao = b.dataset.acao;
  if (acao === 'editar') { editandoSec = id; carregarSeccionadoras(); return; }
  if (acao === 'cancelar') { editandoSec = null; carregarSeccionadoras(); return; }
  if (acao === 'salvar') {
    const nome = $('eSecNome').value.trim();
    if (!nome) { $('secErro').textContent = 'Informe o nome.'; return; }
    if (seccionadoras.some(x => x.id !== id && x.nome.toLowerCase() === nome.toLowerCase())) { $('secErro').textContent = 'Já existe uma seccionadora com esse nome.'; return; }
    await tentar(() => Banco.atualizarSeccionadora(id, { nome }), 'secErro');
    editandoSec = null;
  }
  if (acao === 'ativa') {
    if (s.ativa && !(await confirmar(`Os computadores ligados a "${s.nome}" ficam sem acesso até ela ser ativada de novo.`, { titulo: 'Desativar máquina?', ok: 'Desativar', perigo: true }))) return;
    await tentar(() => Banco.atualizarSeccionadora(id, { ativa: !s.ativa }), 'secErro');
  }
  if (acao === 'codigo') {
    if (!(await confirmar(`Os computadores ligados a "${s.nome}" vão pedir o código novo.`, { titulo: 'Gerar novo código?', ok: 'Gerar código' }))) return;
    await tentar(() => Banco.trocarCodigoSeccionadora(id), 'secErro');
  }
  if (acao === 'excluir') {
    if (!(await confirmar(`"${s.nome}" sai do cadastro. Os planos já gerados continuam no histórico com esse nome.`, { titulo: 'Excluir máquina?', ok: 'Excluir', perigo: true }))) return;
    await tentar(() => Banco.excluirSeccionadora(id), 'secErro');
  }
  carregarSeccionadoras();
});

// ---------- Serra e refilo (por marca) ----------
const MARCAS_ADM = ['nanxing', 'scm'];
async function carregarConfig() {
  for (const m of MARCAS_ADM) { $('cfErro-' + m).textContent = ''; $('cfOk-' + m).textContent = ''; }
  const c = await tentar(() => Banco.config(), 'cfErro-nanxing');
  if (!c) return;
  for (const m of MARCAS_ADM) {
    $('cfSerra-' + m).value = String(c[m].serra).replace('.', ',');
    $('cfRefilo-' + m).value = String(c[m].refilo).replace('.', ',');
  }
}

for (const m of MARCAS_ADM) $('formConfig-' + m).addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('cfErro-' + m).textContent = ''; $('cfOk-' + m).textContent = '';
  const serra = numPos($('cfSerra-' + m).value), refilo = Number($('cfRefilo-' + m).value.trim().replace(',', '.'));
  if (!serra || serra > 20) { $('cfErro-' + m).textContent = 'Serra inválida (entre 0 e 20 mm).'; return; }
  if (!Number.isFinite(refilo) || refilo < 0 || refilo > 50) { $('cfErro-' + m).textContent = 'Refilo inválido (entre 0 e 50 mm).'; return; }
  await tentar(async () => { await Banco.salvarConfig({ marca: m, serra, refilo }); $('cfOk-' + m).textContent = 'Salvo. Os próximos planos já usam esses valores.'; }, 'cfErro-' + m);
});

// ---------- Padrões de usinagem ----------
const CAMPOS_USIN = { uCavaDist: 'usin_cava_dist', uCavaProf: 'usin_cava_prof', uCavaSobra: 'usin_cava_sobra',
  uMuxLado: 'usin_mux_lado', uMuxEspaco: 'usin_mux_espaco', uMuxMargem: 'usin_mux_margem', uMuxFresa: 'usin_mux_fresa', uFuroDiam: 'usin_furo_diam', uFuroProf: 'usin_furo_prof',
  uTopoDiam: 'usin_topo_diam', uTopoProf: 'usin_topo_prof',
  uDobDiam: 'usin_dob_diam', uDobProf: 'usin_dob_prof', uDobRecuo: 'usin_dob_recuo', uDobCanto: 'usin_dob_canto',
  uDobFixDiam: 'usin_dob_fix_diam', uDobFixProf: 'usin_dob_fix_prof', uDobFixEntre: 'usin_dob_fix_entre', uDobFixRecuo: 'usin_dob_fix_recuo',
  uPuxDiam: 'usin_pux_diam', uPuxProf: 'usin_pux_prof', uPuxEntre: 'usin_pux_entre',
  uRecFresa: 'usin_rec_fresa', uRecProf: 'usin_rec_prof',
  uFundoProf: 'usin_fundo_prof', uFundoFolga: 'usin_fundo_folga', uRebProf: 'usin_rebaixo_prof', uAcab: 'usin_acabamento',
  uMfxCanto: 'usin_mfx_canto', uMfxTamDiam: 'usin_mfx_tam_diam', uMfxTamProf: 'usin_mfx_tam_prof', uMfxTamRecuo: 'usin_mfx_tam_recuo',
  uMfxPinoDiam: 'usin_mfx_pino_diam', uMfxPinoProf: 'usin_mfx_pino_prof', uMfxParDiam: 'usin_mfx_par_diam', uMfxParProf: 'usin_mfx_par_prof',
  uLed1Larg: 'usin_led1_larg', uLed1Prof: 'usin_led1_prof', uLed2Larg: 'usin_led2_larg', uLed2Prof: 'usin_led2_prof', uLed3Larg: 'usin_led3_larg', uLed3Prof: 'usin_led3_prof',
  uLedFuroDiam: 'usin_led_furo_diam', uLedFolga: 'usin_led_folga' };
// Espessuras que a furadeira usina (o operador escolhe num botão)
const fmtEsp = (n) => String(n).replace('.', ',');
async function carregarEspUsin() {
  $('espUsinErro').textContent = '';
  const lista = await tentar(() => Banco.espessurasUsinagem(), 'espUsinErro');
  if (!lista) return;
  $('espUsinLista').innerHTML = lista.length
    ? lista.map(e => `<span class="chip" data-id="${e.id}">${fmtEsp(e.espessura)} mm<button type="button" title="Remover ${fmtEsp(e.espessura)} mm" aria-label="Remover ${fmtEsp(e.espessura)} mm">×</button></span>`).join('')
    : '<span class="dica">Nenhuma espessura cadastrada: o operador não consegue usinar.</span>';
}
$('formEspUsin').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('espUsinErro').textContent = '';
  const n = Number($('espUsinNova').value.trim().replace(',', '.'));
  if (!(n >= 15 && n <= 100)) { $('espUsinErro').textContent = 'A espessura tem que ser de 15 a 100 mm (a máquina não usina abaixo de 15).'; return; }
  await tentar(async () => { await Banco.criarEspessuraUsinagem(n); $('espUsinNova').value = ''; await carregarEspUsin(); }, 'espUsinErro');
});
$('espUsinLista').addEventListener('click', async (ev) => {
  const b = ev.target.closest('.chip button'); if (!b) return;
  const chip = b.closest('.chip');
  if (!(await confirmar(`O operador deixa de ver a espessura ${chip.firstChild.textContent.trim()} na tela de usinagem.`, { titulo: 'Remover espessura?', ok: 'Remover', perigo: true }))) return;
  await tentar(async () => { await Banco.excluirEspessuraUsinagem(Number(chip.dataset.id)); await carregarEspUsin(); }, 'espUsinErro');
});

async function carregarUsinagem() {
  carregarEspUsin();
  $('uErro').textContent = ''; $('uOk').textContent = '';
  const c = await tentar(() => Banco.configUsinagem(), 'uErro');
  if (!c) return;
  for (const [id, chave] of Object.entries(CAMPOS_USIN)) $(id).value = String(c[chave]).replace('.', ',');
}
$('formUsin').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('uErro').textContent = ''; $('uOk').textContent = '';
  const v = {};
  for (const [id, chave] of Object.entries(CAMPOS_USIN)) {
    const n = Number($(id).value.trim().replace(',', '.'));
    const min = ['usin_cava_dist', 'usin_mux_margem', 'usin_dob_fix_recuo', 'usin_pux_entre', 'usin_pux_prof', 'usin_acabamento', 'usin_led2_larg', 'usin_led2_prof', 'usin_led3_larg', 'usin_led3_prof'].includes(chave) ? 0 : 0.01;
    if (!$(id).value.trim() || !Number.isFinite(n) || n < min || n > 3000) { $('uErro').textContent = `Valor inválido em "${document.querySelector(`label[for=${id}]`).textContent}".`; $(id).focus(); return; }
    v[chave] = n;
  }
  if (v.usin_cava_sobra < 22.25) { $('uErro').textContent = 'A entrada/saída fora da peça precisa ser de pelo menos 22,25 mm (metade da fresa de 44,5), senão a fresa fura a peça.'; return; }
  if (v.usin_acabamento >= Math.min(v.usin_cava_prof, v.usin_rebaixo_prof)) { $('uErro').textContent = 'A passada de acabamento tem que ser menor que a profundidade da cava e do rebaixo (ou 0 para desligar).'; return; }
  if ([1, 2, 3].some(n => (v[`usin_led${n}_larg`] > 0) !== (v[`usin_led${n}_prof`] > 0))) { $('uErro').textContent = 'Perfil de LED: preencha largura e profundidade juntas (ou 0 nas duas para não usar).'; return; }
  if ([1, 2, 3].some(n => v[`usin_led${n}_larg`] > 0 && v[`usin_led${n}_larg`] < 6)) { $('uErro').textContent = 'A largura do perfil de LED tem que ser de 6 mm para cima (a menor fresa é a de 6).'; return; }
  if (v.usin_mfx_pino_prof <= v.usin_mfx_tam_recuo - v.usin_mfx_tam_diam / 2) { $('uErro').textContent = 'O furo de topo do minifix tem que chegar até o tambor (profundidade maior que a distância da ponta até a beira do tambor).'; return; }
  if (v.usin_mux_fresa >= v.usin_mux_lado) { $('uErro').textContent = 'A fresa do muxarabi tem que ser menor que o quadrado.'; return; }
  await tentar(async () => { await Banco.salvarConfigUsinagem(v); $('uOk').textContent = 'Salvo. A tela de usinagem já usa esses valores.'; }, 'uErro');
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

async function preencherSeccionadorasHist() {
  const lista = (await tentar(() => Banco.listarSeccionadoras(), 'hErro')) || [];
  const sel = $('hSec'), atual = sel.value;
  sel.innerHTML = '<option value="">Todas</option>' + lista.filter(s => s.marca !== 'flexdrill').map(s => `<option value="${s.id}">${esc(s.nome)}</option>`).join('');
  if (lista.some(s => String(s.id) === atual)) sel.value = atual;
}

const filtros = () => {
  const sel = $('hSec');
  return { de: $('hDe').value, ate: $('hAte').value, espessura: $('hEsp').value,
    seccionadora: sel.value, seccionadoraNome: sel.value ? sel.options[sel.selectedIndex].text : '' };
};
const cortesTxt = (c) => (c == null ? '—' : num(c, 0));

async function carregarHistorico(pg) {
  $('hErro').textContent = '';
  const f = filtros();
  const r = await tentar(async () => [await Banco.historico(f, pg, 10), await Banco.historicoTodos(f)], 'hErro');
  if (!r) return;
  const [d, todos] = r;
  pagina = d.pagina;
  const t = Banco.totais(todos);
  $('hTotais').innerHTML = [
    ['Planos', num(t.planos, 0)], ['Peças', num(t.pecas, 0)], ['Cortes', num(t.cortes, 0)], ['Área em peças', num(t.areaPecas, 2) + ' m²'],
    ['Sobra', num(t.areaSobra, 2) + ' m²'], ['Aproveitamento médio', num(t.aproveitamentoMedio) + '%'],
  ].map(([k, v]) => `<div class="metrica"><span>${k}</span><strong>${v}</strong></div>`).join('');
  $('hLista').innerHTML = d.itens.length ? d.itens.map(h => `
    <tr data-id="${h.id}">
      <td>${h.id}</td><td>${dataHora(h.criadoEm)}</td><td>${esc(h.seccionadora || '—')}</td><td>${numInt(h.espessura)} mm</td>
      <td>${numInt(h.comprimento)} × ${numInt(h.largura)}</td><td>${h.totalPecas}</td><td>${cortesTxt(h.totalCortes)}</td>
      <td style="font-size:13px">${esc(descMedidas(h.resumo, ', '))}</td>
      <td>${num(h.aproveitamento)}%</td>
      <td><div class="acoes"><button class="pequeno" data-acao="ver">Ver</button><button class="pequeno" data-acao="cut" title="Baixar o arquivo da máquina">${/\.cutplanning$/.test(h.nomeArquivo || '') ? '.cutplanning' : '.CUT'}</button></div></td>
    </tr>`).join('') : '<tr><td colspan="10" class="vazio">Nenhum plano encontrado.</td></tr>';
  const ini = d.total ? (d.pagina - 1) * 10 + 1 : 0, fim = Math.min(d.pagina * 10, d.total);
  $('hInfo').textContent = `${ini}–${fim} de ${d.total} planos · página ${d.pagina} de ${d.paginas}`;
  $('hAnt').disabled = d.pagina <= 1;
  $('hProx').disabled = d.pagina >= d.paginas;
}

$('formHist').addEventListener('submit', (ev) => { ev.preventDefault(); carregarHistorico(1); });
$('hLimpar').addEventListener('click', () => { $('hDe').value = $('hAte').value = $('hEsp').value = $('hSec').value = ''; carregarHistorico(1); });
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
  if (b.dataset.acao === 'cut') { baixarArquivo(h.xml, h.nomeArquivo.replace(/(\.CUT|\.cutplanning)$/, `-${h.id}$1`)); return; }
  $('modalTitulo').textContent = `Plano nº ${h.id} · ${dataHora(h.criadoEm)}`;
  $('modalMetricas').innerHTML = [
    ['Retalho', `${numInt(h.comprimento)} × ${numInt(h.largura)}`], ['Espessura', numInt(h.espessura) + ' mm'],
    ['Seccionadora', esc(h.seccionadora || '—')], ['Peças', h.totalPecas], ['Cortes', cortesTxt(h.totalCortes)], ['Aproveitamento', num(h.aproveitamento) + '%'],
  ].map(([k, v]) => `<div class="metrica"><span>${k}</span><strong>${v}</strong></div>`).join('');
  const box = $('modalDesenho'); box.innerHTML = '';
  box.appendChild(desenharPlano({ retalho: { w: h.comprimento, h: h.largura }, refilo: h.refilo, pecas: h.pecas, resumo: h.resumo }));
  $('modalTabela').innerHTML = h.resumo.map(m => `<tr><td><span class="cor" style="background:${corDaMedida(h.resumo, m.id)}"></span>${numInt(m.comprimento)} × ${numInt(m.largura)}${m.codigo ? ` <span class="cod">cód. ${esc(m.codigo)}</span>` : ''}</td><td style="text-align:right;font-weight:600">${m.quantidade}</td></tr>`).join('');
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
