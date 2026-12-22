// Formatação e download (compartilhado)
const $ = (id) => document.getElementById(id);
const num = (n, d = 1) => Number(n).toLocaleString('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d });
const numInt = (n) => num(n, Number(n) % 1 ? 1 : 0);
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const dataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
const descMedidas = (resumo, sep = '; ') => resumo.map(m => `${m.quantidade}× ${numInt(m.comprimento)}×${numInt(m.largura)}${m.codigo ? ` (cód. ${m.codigo})` : ''}`).join(sep);

function baixarArquivo(conteudo, nome, tipo = 'application/octet-stream') {
  const blob = conteudo instanceof Blob ? conteudo : new Blob([conteudo], { type: tipo });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = nome;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
}

// Janela de confirmação / aviso do próprio site (no lugar do confirm/alert do navegador).
// confirmar(texto, { titulo, ok, perigo }) → Promise<boolean>; avisar(texto, titulo) → Promise
// Com `outro`, aparece um botão a mais, que devolve 'outro'.
function janela({ titulo, texto, ok = 'OK', cancelar = null, outro = null, perigo = false }) {
  return new Promise((resolve) => {
    const d = document.createElement('dialog');
    d.className = 'janela';
    d.innerHTML = `<div class="janela-corpo"><h3>${esc(titulo)}</h3><p>${esc(texto)}</p><div class="janela-botoes">`
      + `${cancelar ? `<button type="button" data-r="0">${esc(cancelar)}</button>` : ''}`
      + `${outro ? `<button type="button" data-r="2">${esc(outro)}</button>` : ''}`
      + `<button type="button" class="${perigo ? 'perigo-cheio' : 'primario'}" data-r="1">${esc(ok)}</button></div></div>`;
    const fim = (r) => { d.close(); d.remove(); resolve(r); };
    d.addEventListener('click', (ev) => {
      const b = ev.target.closest('button[data-r]');
      if (b) fim(b.dataset.r === '2' ? 'outro' : b.dataset.r === '1'); else if (ev.target === d) fim(false); // clicou fora da janela
    });
    d.addEventListener('cancel', (ev) => { ev.preventDefault(); fim(false); }); // tecla Esc
    document.body.appendChild(d);
    d.showModal();
    // em ação perigosa o foco fica no Cancelar (Enter não apaga sem querer)
    (d.querySelector(perigo && cancelar ? 'button[data-r="0"]' : 'button[data-r="1"]')).focus();
  });
}
const confirmar = (texto, { titulo = 'Confirmar', ok = 'Confirmar', perigo = false } = {}) => janela({ titulo, texto, ok, cancelar: 'Cancelar', perigo });
const avisar = (texto, titulo = 'Aviso') => janela({ titulo, texto, ok: 'OK' });
