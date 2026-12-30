// Coloca ?v=<data-hora> nos .js/.css do próprio site, para o navegador baixar a versão nova depois de publicar
// (o GitHub Pages deixa os arquivos 10 minutos em cache). Rode antes de cada commit: node scripts-versao.js
const fs = require('fs');
const path = require('path');
const v = new Date().toISOString().replace(/\D/g, '').slice(0, 12);
for (const f of ['docs/index.html', 'docs/usinagem.html', 'docs/admin/index.html', 'docs/ambiente/index.html']) {
  const p = path.join(__dirname, f);
  const s = fs.readFileSync(p, 'utf8').replace(/((?:src|href)="(?!https?:|vendor\/|\.\.\/vendor\/)[^"]+\.(?:js|css))(\?v=\d+)?"/g, `$1?v=${v}"`);
  fs.writeFileSync(p, s);
}
// imports entre módulos JS (o navegador também guarda esses em cache)
for (const f of ['docs/ambiente/ambiente3d.js', 'docs/ambiente/vista2d.js', 'docs/ambiente/modelo.js']) {
  const p = path.join(__dirname, f);
  const s = fs.readFileSync(p, 'utf8').replace(/(from '\.\/[^'?]+\.js)(\?v=\d+)?'/g, `$1?v=${v}'`);
  fs.writeFileSync(p, s);
}
console.log('versão', v);
