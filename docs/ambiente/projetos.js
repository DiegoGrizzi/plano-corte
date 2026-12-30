// Projetos do Ambiente 3D: gravação automática. Aqui só a regra (sem tela), testada no Node.
// banco = { criarProjeto(p), gravarProjeto(numero, rev, p), projeto(numero) } (docs/js/banco.js)
// meta = { chave, numero, rev, nome, cliente, sujo } — o que este navegador sabe do projeto aberto.
export const novaChave = () => crypto.randomUUID();
export const novoMeta = (nome = '', cliente = '') => ({ chave: novaChave(), numero: null, rev: 0, nome, cliente, sujo: false });
export const nomeDe = (p) => String(p?.nome || '').trim() || 'Projeto sem nome';

// Grava uma vez. Devolve { estado: 'salvo' | 'conflito' | 'sumiu', banco? }. Erro de conexão sobe para quem chamou.
export async function gravar(banco, meta, conteudo) {
  const p = { ...conteudo, nome: nomeDe(meta), cliente: String(meta.cliente || '').trim(), chave: meta.chave, gravacao: novaChave() };
  if (!meta.numero) {
    const r = await banco.criarProjeto(p);   // a chave é única: se a resposta se perder, repetir não cria outro
    meta.numero = r.numero; meta.rev = r.rev;
    return { estado: 'salvo' };
  }
  const antes = meta.tentativa;
  meta.tentativa = p.gravacao;   // lembrada antes de enviar, para reconhecer a gravação se a resposta se perder
  const ok = await banco.gravarProjeto(meta.numero, meta.rev, p);
  if (ok) { meta.rev = ok.rev; meta.tentativa = null; return { estado: 'salvo' }; }
  const atual = await banco.projeto(meta.numero);
  if (!atual) return { estado: 'sumiu' };
  // a gravação anterior chegou, mas a resposta se perdeu: é nossa mesma, segue dela
  if (antes && atual.gravacao === antes) {
    meta.rev = atual.rev; meta.tentativa = null;
    return gravar(banco, meta, conteudo);
  }
  return { estado: 'conflito', banco: atual };
}

// Padrão da fábrica × padrão do projeto: aplica em "fabrica" só o que mudou de antes para depois
export function levarMudancas(fabrica, antes, depois) {
  const f = { ...fabrica };
  for (const k of new Set([...Object.keys(antes), ...Object.keys(depois)])) {
    if (JSON.stringify(antes[k]) === JSON.stringify(depois[k])) continue;
    if (k in depois) f[k] = depois[k]; else delete f[k];
  }
  return f;
}
const ordenado = (o) => JSON.stringify(Object.entries(o || {}).filter(([, v]) => v !== undefined).sort(([a], [b]) => (a < b ? -1 : 1)));
export const mesmoPadrao = (a, b) => ordenado(a) === ordenado(b);
