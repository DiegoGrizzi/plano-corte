// Tela do operador: tudo roda no navegador; o Supabase só fornece medidas/config e guarda o histórico.
let espessura = null;
let medidas = [];
let config = { serra: 4.4, refilo: 7.5 };
let planoAtual = null;

async function carregar() {
  const box = $('espessuras');
  try {
    [medidas, config] = await Promise.all([Banco.medidasAtivas(), Banco.config()]);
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
        comprimento, largura, espessura, serra: config.serra, refilo: config.refilo,
        medidas: medidas.filter(m => m.espessura === espessura),
      });
      if (!p.ok) { limparResultado(); $('erro').textContent = p.motivo; return; }
      planoAtual = p;
      mostrar(p);
    } finally { btn.disabled = false; btn.textContent = 'Gerar plano'; }
  }, 20);
}

function mostrar(d) {
  $('vazio').classList.add('oculto');
  $('plano').classList.remove('oculto');
  $('aviso').textContent = '';
  $('mPecas').textContent = d.totalPecas;
  $('mAprov').textContent = num(d.aproveitamento) + '%';
  $('mArea').textContent = num(d.areaPecasM2, 2) + ' m²';
  $('mSobra').textContent = num(d.areaSobraM2, 2) + ' m²';
  const box = $('desenho'); box.innerHTML = ''; box.appendChild(desenharPlano(d));
  $('tabela').innerHTML = d.resumo.map(m =>
    `<tr><td><span class="cor" style="background:${corDaMedida(d.resumo, m.id)}"></span>${numInt(m.comprimento)} × ${numInt(m.largura)}</td>
     <td style="text-align:right;font-weight:600">${m.quantidade}</td></tr>`).join('');
  $('infoPlano').textContent = `Retalho ${numInt(d.retalho.w)} × ${numInt(d.retalho.h)} · ${numInt(d.espessura)} mm · serra ${num(d.serra)} · refilo ${num(d.refilo)}`;
}

async function baixar() {
  if (!planoAtual) return;
  const btn = $('btnBaixar'); btn.disabled = true;
  $('aviso').textContent = '';
  let nome = planoAtual.nomeArquivo;
  try {
    const id = await Banco.registrarPlano(planoAtual);
    nome = nome.replace('.CUT', `-${id}.CUT`);
  } catch (e) {
    $('aviso').textContent = `Arquivo baixado, mas não ficou no histórico: ${e.message}`;
  }
  baixarArquivo(planoAtual.xml, nome);
  btn.disabled = false;
}

$('form').addEventListener('submit', gerar);
$('btnBaixar').addEventListener('click', baixar);
['comprimento', 'largura'].forEach(id => $(id).addEventListener('input', () => { if (planoAtual) limparResultado(); }));
carregar();
