// Cores de MDF do Ambiente 3D. A busca é só pelo NOME (o cliente nem sempre sabe a marca).
// foto = imagem oficial da chapa inteira, em pé: 1850 de largura × 2750 de altura, com o veio na altura (2750).
// Cor lisa não precisa de foto: basta o tom. veio: true = madeirado (a 1ª medida da peça é no sentido do veio).
// Carvalho Poro: arauco.com.br/produto/carvalho. A Arauco não publica foto do branco texturizado (cor lisa).
export const CORES_MDF = [
  { nome: 'Branco Texturizado', marca: 'Arauco', tom: '#f4f4f1' },
  { nome: 'Carvalho Poro', marca: 'Arauco', tom: '#c9ae87', foto: 'cores/arauco-carvalho-poro.jpg', veio: true },
];
export const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
const porNome = new Map(CORES_MDF.map(c => [semAcento(c.nome), c]));
export const acharCor = (nome) => porNome.get(semAcento(nome)) || null;
export const buscarCor = (texto) => { const b = semAcento(texto).split(/\s+/).filter(Boolean); return CORES_MDF.filter(c => b.every(p => semAcento(c.nome).includes(p))); };
