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
