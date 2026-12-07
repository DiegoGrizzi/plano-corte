// Copia as bibliotecas usadas no navegador para docs/vendor (rodar: npm run vendor)
const fs = require('fs');
const path = require('path');
const nm = (p) => path.join(__dirname, 'node_modules', p);
const arquivos = {
  'supabase.js': nm('@supabase/supabase-js/dist/umd/supabase.js'),
  'exceljs.min.js': nm('exceljs/dist/exceljs.min.js'),
  'jspdf.umd.min.js': nm('jspdf/dist/jspdf.umd.min.js'),
  'jspdf.plugin.autotable.min.js': nm('jspdf-autotable/dist/jspdf.plugin.autotable.min.js'),
};
for (const [destino, origem] of Object.entries(arquivos)) {
  fs.copyFileSync(origem, path.join(__dirname, 'docs', 'vendor', destino));
  console.log('ok', destino);
}
