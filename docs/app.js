// Tela do operador: tudo roda no navegador; o Supabase só fornece medidas/config e guarda o histórico.
let espessura = null;
let medidas = [];
let configs = { nanxing: { serra: 4.4, refilo: 7.5 }, scm: { serra: 4.4, refilo: 7.5 } };
// Marca da seccionadora deste computador: define o arquivo (.CUT ou .cutplanning) e a serra/refilo usados
const marca = () => (maquina && maquina.marca === 'scm' ? 'scm' : 'nanxing');
const cfg = () => configs[marca()];
let planoAtual = null;

// ---------- Seccionadora deste computador (guardada no navegador) ----------
const CHAVE_MAQUINA = 'plano-corte:seccionadora';
let maquina = null;
try { maquina = JSON.parse(localStorage.getItem(CHAVE_MAQUINA) || 'null'); } catch { maquina = null; }

// ADM logado: abre a tela mesmo sem código de máquina (escolhe Nanxing/SCM no topo; não entra no histórico)
const CHAVE_ADM_MARCA = 'plano-corte:adm-marca';
let adm = false;

function mostrarApp() {
  // computador da furadeira: abre direto a tela de usinagem (o ADM pode usar as duas)
  if (!adm && maquina && maquina.marca === 'flexdrill') { location.replace('usinagem.html'); return; }
  $('trocarBox').classList.toggle('oculto', !!maquina.adm);
  $('admMarca').classList.toggle('oculto', !maquina.adm);
  $('linkUsin').classList.toggle('oculto', !adm);
  if (maquina.adm) $('admMarca').value = maquina.marca;
  $('vinculo').classList.add('oculto');
  $('layout').classList.remove('oculto');
  $('maquina').classList.remove('oculto');
  $('maquinaNome').textContent = maquina.nome;
  $('extArquivo').textContent = marca() === 'scm' ? '.cutplanning' : '.CUT';
}
function mostrarVinculo(msg = '') {
  $('layout').classList.add('oculto');
  $('maquina').classList.add('oculto');
  $('vinculo').classList.remove('oculto');
  $('vCancelarBox').classList.toggle('oculto', !maquina);
  $('vErro').textContent = msg; $('vCodigo').value = ''; $('vCodigo').focus();
}
function desvincular(msg) {
  localStorage.removeItem(CHAVE_MAQUINA); maquina = null; mostrarVinculo(msg);
}

async function conferirMaquina() {
  try { adm = !!(await Banco.sessao()); } catch { adm = false; }
  const semSeccionadora = !maquina || !maquina.codigo || maquina.marca === 'flexdrill';
  if (adm && semSeccionadora) {
    maquina = { nome: 'ADM', marca: localStorage.getItem(CHAVE_ADM_MARCA) === 'scm' ? 'scm' : 'nanxing', adm: true };
    return mostrarApp();
  }
  if (!maquina || !maquina.codigo) return mostrarVinculo();
  try {
    const s = await Banco.seccionadoraPorCodigo(maquina.codigo);
    if (!s) return desvincular('O código deste computador não vale mais (o ADM trocou o código ou desativou a seccionadora). Digite o código atual.');
    if (maquina.marca && maquina.marca !== s.marca && planoAtual) limparResultado();
    maquina = { codigo: maquina.codigo, nome: s.nome, marca: s.marca };
    localStorage.setItem(CHAVE_MAQUINA, JSON.stringify(maquina));
  } catch { /* sem internet: segue com o nome guardado */ }
  mostrarApp();
}

$('vinculo').addEventListener('submit', async (ev) => {
  ev.preventDefault();
  $('vErro').textContent = '';
  const codigo = $('vCodigo').value.replace(/\D/g, '');
  if (codigo.length !== 6) { $('vErro').textContent = 'O código tem 6 números.'; return; }
  const btn = ev.target.querySelector('button'); btn.disabled = true;
  try {
    const s = await Banco.seccionadoraPorCodigo(codigo);
    if (!s) { $('vErro').textContent = 'Código não encontrado ou seccionadora desativada. Confira com o ADM.'; return; }
    maquina = { codigo, nome: s.nome, marca: s.marca };
    localStorage.setItem(CHAVE_MAQUINA, JSON.stringify(maquina));
    limparResultado();
    mostrarApp();
  } catch (e) { $('vErro').textContent = e.message; }
  finally { btn.disabled = false; }
});
$('admMarca').addEventListener('change', () => {
  maquina.marca = $('admMarca').value;
  localStorage.setItem(CHAVE_ADM_MARCA, maquina.marca);
  limparResultado(); mostrarApp();
});
$('trocarMaquina').addEventListener('click', (ev) => { ev.preventDefault(); mostrarVinculo(); });
$('vCancelar').addEventListener('click', (ev) => { ev.preventDefault(); if (maquina) mostrarApp(); });

async function carregar() {
  const box = $('espessuras');
  try {
    [medidas, configs] = await Promise.all([Banco.medidasAtivas(), Banco.config()]);
  } catch (e) { box.innerHTML = `<span class="dica">${esc(e.message)}</span>`; return; }
  const lista = [...new Set(medidas.map(m => m.espessura))].sort((a, b) => a - b);
  box.innerHTML = '';
  if (!lista.length) { box.innerHTML = '<span class="dica">Nenhuma medida cadastrada ainda. Peça ao ADM para cadastrar.</span>'; return; }
  for (const e of lista) {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'chip'; b.textContent = numInt(e);
    b.onclick = () => {
      espessura = e;
      box.querySelectorAll('.chip').forEach(c => c.classList.toggle('ativo', c === b));
      limparResultado();
    };
    box.appendChild(b);
  }
  if (lista.length === 1) box.firstChild.click();
}

function limparResultado() {
  $('plano').classList.add('oculto');
  $('alerta').classList.add('oculto');
  $('vazio').classList.remove('oculto');
  $('erro').textContent = '';
  $('aviso').textContent = '';
  planoAtual = null;
}

const lerNum = (id) => Number($(id).value.trim().replace(',', '.'));

function gerar(ev) {
  ev.preventDefault();
  $('erro').textContent = '';
  const comprimento = lerNum('comprimento'), largura = lerNum('largura');
  if (!espessura) { $('erro').textContent = 'Escolha a espessura.'; return; }
  if (!(comprimento > 0)) { $('erro').textContent = 'Informe o comprimento do retalho.'; return; }
  if (!(largura > 0)) { $('erro').textContent = 'Informe a largura do retalho.'; return; }
  if (comprimento > 6000 || largura > 6000) { $('erro').textContent = 'Medida do retalho muito grande (máx. 6000 mm).'; return; }
  const btn = $('btnGerar');
  btn.disabled = true; btn.textContent = 'Calculando…';
  setTimeout(() => { // deixa o botão atualizar antes do cálculo
    try {
      const p = PlanoCorte.calcularPlano({
        comprimento, largura, espessura, serra: cfg().serra, refilo: cfg().refilo, marca: marca(),
        medidas: medidas.filter(m => m.espessura === espessura),
      });
      if (!p.ok) { limparResultado(); mostrarAlerta(comprimento, largura, p.motivo); return; }
      planoAtual = p;
      mostrar(p);
    } finally { btn.disabled = false; btn.textContent = 'Gerar plano'; }
  }, 20);
}

// Alerta grande quando o retalho não comporta nenhuma medida cadastrada da espessura escolhida.
const mm = (n) => Number.isInteger(n) ? numInt(n) : num(n);
function mostrarAlerta(comprimento, largura, motivo) {
  const r = cfg().refilo;
  const uC = comprimento - 2 * r, uL = largura - 2 * r;
  $('vazio').classList.add('oculto');
  $('alerta').classList.remove('oculto');
  const util = uC > 0 && uL > 0 ? ` Descontando o refilo de ${num(r)} mm em cada borda, sobram ${mm(uC)} × ${mm(uL)} mm úteis.` : '';
  $('alertaTexto').textContent = `Retalho de ${numInt(comprimento)} × ${numInt(largura)} mm em ${numInt(espessura)} mm.${util}` +
    (motivo && !/Nenhuma medida/.test(motivo) ? ' ' + motivo : '');
  // Menores medidas da espessura e o retalho mínimo que cada uma precisa (com refilo)
  const menores = medidas.filter(m => m.espessura === espessura)
    .map(m => ({ m, min: [Math.max(m.comprimento, m.largura) + 2 * r, Math.min(m.comprimento, m.largura) + 2 * r] }))
    .sort((x, y) => x.min[0] * x.min[1] - y.min[0] * y.min[1]).slice(0, 3);
  $('alertaLista').innerHTML = menores.length ? `<p>As menores medidas cadastradas em ${numInt(espessura)} mm precisam de um retalho de pelo menos:</p><ul>` +
    menores.map(({ m, min }) => `<li><b>${numInt(m.comprimento)} × ${numInt(m.largura)}</b> → retalho mínimo de ${mm(min[0])} × ${mm(min[1])} mm</li>`).join('') + '</ul>' : '';
  $('resultado').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function mostrar(d) {
  $('alerta').classList.add('oculto');
  $('vazio').classList.add('oculto');
  $('plano').classList.remove('oculto');
  $('aviso').textContent = '';
  $('mPecas').textContent = d.totalPecas;
  $('mCortes').textContent = d.totalCortes;
  $('mAprov').textContent = num(d.aproveitamento) + '%';
  $('mArea').textContent = num(d.areaPecasM2, 2) + ' m²';
  $('mSobra').textContent = num(d.areaSobraM2, 2) + ' m²';
  const box = $('desenho'); box.innerHTML = ''; box.appendChild(desenharPlano(d));
  $('tabela').innerHTML = d.resumo.map(m =>
    `<tr><td><span class="cor" style="background:${corDaMedida(d.resumo, m.id)}"></span>${numInt(m.comprimento)} × ${numInt(m.largura)}${m.codigo ? ` <span class="cod">cód. ${esc(m.codigo)}</span>` : ''}${m.prioridade ? ' <span class="prio" title="Medida prioritária">★</span>' : ''}</td>
     <td style="text-align:right;font-weight:600">${m.quantidade}</td></tr>`).join('');
  $('infoPlano').textContent = `Retalho ${numInt(d.retalho.w)} × ${numInt(d.retalho.h)} · ${numInt(d.espessura)} mm · serra ${num(d.serra)} · refilo ${num(d.refilo)} · ${PlanoCorte.MARCAS[d.marca]}`;
}

// ---------- Plano repetido ----------
// Cada registro soma cortes no histórico. Se o plano for igual ao último que este computador baixou hoje,
// pergunta se é o mesmo arquivo de novo (não registra) ou outra chapa igual (registra).
const CHAVE_ULTIMO = 'plano-corte:ultimo-plano';
const chavePlano = (p) => JSON.stringify([maquina && maquina.codigo, p.marca, p.espessura, p.retalho.w, p.retalho.h, p.serra, p.refilo,
  p.pecas.map(q => [q.x, q.y, q.w, q.h])]);
function ultimoIgual(p) {
  try {
    const u = JSON.parse(localStorage.getItem(CHAVE_ULTIMO) || 'null');
    return u && u.chave === chavePlano(p) && new Date(u.quando).toDateString() === new Date().toDateString() ? u : null;
  } catch { return null; }
}
function guardarUltimo(p, id) {
  try { localStorage.setItem(CHAVE_ULTIMO, JSON.stringify({ chave: chavePlano(p), id, quando: Date.now() })); } catch { /* sem espaço: só não pergunta */ }
}
function haQuanto(ms) {
  const s = Math.max(1, Math.round(ms / 1000));
  if (s < 60) return `há ${s} ${s === 1 ? 'segundo' : 'segundos'}`;
  const min = Math.round(s / 60);
  if (min < 60) return `há ${min} ${min === 1 ? 'minuto' : 'minutos'}`;
  const h = Math.floor(min / 60);
  return `há mais de ${h} ${h === 1 ? 'hora' : 'horas'}`;
}

async function baixar() {
  if (!planoAtual) return;
  const btn = $('btnBaixar'); btn.disabled = true;
  $('aviso').textContent = '';
  let nome = planoAtual.nomeArquivo;
  if (maquina && maquina.adm) { // ADM sem máquina vinculada: só baixa
    baixarArquivo(planoAtual.xml, nome);
    $('aviso').textContent = 'Baixado pelo ADM: este plano não entra no histórico (não é de uma seccionadora).';
    btn.disabled = false; return;
  }
  const plano = planoAtual;
  const comNumero = (id) => nome.replace(/(\.CUT|\.cutplanning)$/, `-${id}$1`);
  const igual = ultimoIgual(plano);
  if (igual) {
    const r = await janela({
      titulo: 'Este plano já foi baixado',
      texto: `É igual ao plano nº ${igual.id}, baixado ${haQuanto(Date.now() - igual.quando)}. Você vai cortar outra chapa igual ou só precisa do arquivo de novo?`,
      ok: 'Só o arquivo de novo', outro: 'É outra chapa igual', cancelar: 'Cancelar',
    });
    if (r === true) {
      baixarArquivo(plano.xml, comNumero(igual.id));
      $('aviso').textContent = `Arquivo do plano nº ${igual.id} baixado de novo. Não somou no histórico.`;
    }
    if (r !== 'outro') { btn.disabled = false; return; }
  }
  try {
    const id = await Banco.registrarPlano(plano, maquina && maquina.codigo);
    guardarUltimo(plano, id);
    nome = comNumero(id);
  } catch (e) {
    $('aviso').textContent = `Arquivo baixado, mas não ficou no histórico: ${e.message}`;
  }
  baixarArquivo(plano.xml, nome);
  btn.disabled = false;
}

$('form').addEventListener('submit', gerar);
$('btnBaixar').addEventListener('click', baixar);
['comprimento', 'largura'].forEach(id => $(id).addEventListener('input', () => { if (planoAtual) limparResultado(); }));
conferirMaquina();
carregar();
