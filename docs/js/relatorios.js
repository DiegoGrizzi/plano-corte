// Relatórios do histórico gerados no navegador: Excel (ExcelJS) e PDF (jsPDF + autoTable).
(function () {
  const dataBR = (d) => { const [a, m, di] = d.split('-'); return `${di}/${m}/${a}`; };
  const medida = (c, l) => `${num(c, 0)} × ${num(l, 0)}`;
  const agora = () => new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  const cortesTxt = (c) => (c == null ? '—' : num(c, 0));
  const nomeArq = (ext) => `relatorio-planos-${new Date().toISOString().slice(0, 10)}.${ext}`;

  function filtrosTexto(f) {
    const periodo = f.de || f.ate ? `${f.de ? dataBR(f.de) : 'início'} a ${f.ate ? dataBR(f.ate) : 'hoje'}` : 'Todo o período';
    const esp = f.espessura ? `${numInt(f.espessura)} mm` : 'Todas';
    const sec = f.seccionadoraNome || 'Todas';
    return { periodo, esp, sec };
  }

  async function excel(lista, f) {
    const t = Banco.totais(lista), porMedida = Banco.pecasPorMedida(lista), porSec = Banco.porSeccionadora(lista), { periodo, esp, sec } = filtrosTexto(f);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Plano de corte'; wb.created = new Date();
    const cab = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } },
      alignment: { vertical: 'middle', horizontal: 'center' } };
    const fina = { style: 'thin', color: { argb: 'FFD0D0D0' } };
    const borda = { top: fina, bottom: fina, left: fina, right: fina };

    const r = wb.addWorksheet('Resumo', { views: [{ showGridLines: false }] });
    r.columns = [{ width: 30 }, { width: 22 }, { width: 18 }, { width: 14 }, { width: 14 }, { width: 20 }];
    r.mergeCells('A1:F1');
    r.getCell('A1').value = 'Relatório de planos de corte de retalhos';
    r.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4E79' } };
    r.addRow([]);
    [['Período', periodo], ['Espessura', esp], ['Seccionadora', sec], ['Gerado em', agora()]].forEach(([k, v]) => { r.addRow([k, v]).getCell(1).font = { bold: true }; });
    r.addRow([]);
    r.addRow(['Totais']).font = { bold: true, size: 12 };
    [['Planos gerados', t.planos, '#,##0'], ['Peças cortadas', t.pecas, '#,##0'], ['Cortes de serra', t.cortes, '#,##0'], ['Área em peças (m²)', t.areaPecas, '#,##0.000'],
     ['Área de sobra (m²)', t.areaSobra, '#,##0.000'], ['Aproveitamento médio (%)', t.aproveitamentoMedio, '0.0']].forEach(([k, v, fmt]) => {
      const row = r.addRow([k, v]); row.getCell(2).numFmt = fmt; row.eachCell(c => { c.border = borda; });
    });
    r.addRow([]);
    r.addRow(['Por seccionadora']).font = { bold: true, size: 12 };
    r.addRow(['Seccionadora', 'Planos', 'Peças', 'Cortes', 'Sobra (m²)', 'Aproveitamento (%)']).eachCell(c => Object.assign(c, cab));
    porSec.forEach(s => {
      const row = r.addRow([s.nome, s.planos, s.pecas, s.cortes, s.areaSobra, s.aproveitamentoMedio]);
      row.eachCell(c => { c.border = borda; });
      [2, 3, 4, 6].forEach(i => { row.getCell(i).alignment = { horizontal: 'center' }; });
      row.getCell(5).numFmt = '0.000'; row.getCell(6).numFmt = '0.0';
    });
    r.addRow([]);
    r.addRow(['Peças por medida']).font = { bold: true, size: 12 };
    r.addRow(['Espessura (mm)', 'Medida (mm)', 'Código', 'Quantidade']).eachCell(c => Object.assign(c, cab));
    porMedida.forEach(m => {
      const row = r.addRow([m.espessura, medida(m.comprimento, m.largura), m.codigo || '—', m.quantidade]);
      row.eachCell(c => { c.border = borda; });
      row.getCell(1).alignment = { horizontal: 'center' }; row.getCell(3).alignment = { horizontal: 'center' }; row.getCell(4).alignment = { horizontal: 'center' };
    });

    const p = wb.addWorksheet('Planos', { views: [{ state: 'frozen', ySplit: 1 }] });
    p.columns = [
      { header: 'Nº', key: 'id', width: 8 }, { header: 'Data/hora', key: 'data', width: 18 },
      { header: 'Seccionadora', key: 'sec', width: 20 },
      { header: 'Espessura (mm)', key: 'esp', width: 15 }, { header: 'Retalho (mm)', key: 'ret', width: 16 },
      { header: 'Peças', key: 'pecas', width: 9 }, { header: 'Cortes', key: 'cortes', width: 9 }, { header: 'Medidas cortadas', key: 'med', width: 48 },
      { header: 'Aproveitamento (%)', key: 'apr', width: 19 }, { header: 'Área peças (m²)', key: 'ap', width: 16 },
      { header: 'Sobra (m²)', key: 'as', width: 12 },
    ];
    p.getRow(1).eachCell(c => Object.assign(c, cab));
    p.getRow(1).height = 22;
    lista.forEach(h => {
      const row = p.addRow({ id: h.id, data: dataHora(h.criadoEm), sec: h.seccionadora || '—', esp: h.espessura, ret: medida(h.comprimento, h.largura),
        pecas: h.totalPecas, cortes: h.totalCortes ?? '—', med: descMedidas(h.resumo), apr: h.aproveitamento, ap: h.areaPecas, as: h.areaSobra });
      row.eachCell(c => { c.border = borda; });
      ['id', 'esp', 'pecas', 'cortes', 'apr'].forEach(k => { row.getCell(k).alignment = { horizontal: 'center' }; });
      row.getCell('apr').numFmt = '0.0';
      row.getCell('ap').numFmt = '0.000'; row.getCell('as').numFmt = '0.000';
      row.getCell('med').alignment = { wrapText: true, vertical: 'top' };
    });
    p.autoFilter = { from: 'A1', to: 'K1' };

    const buf = await wb.xlsx.writeBuffer();
    baixarArquivo(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nomeArq('xlsx'));
  }

  function pdf(lista, f) {
    const t = Banco.totais(lista), porMedida = Banco.pecasPorMedida(lista), porSec = Banco.porSeccionadora(lista), { periodo, esp, sec } = filtrosTexto(f);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const L = 36, W = doc.internal.pageSize.getWidth() - 72;
    const azul = [31, 78, 121], cinza = [102, 102, 102];

    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...azul);
    doc.text('Relatório de planos de corte de retalhos', L, 48);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...cinza);
    doc.text(`Período: ${periodo}      Espessura: ${esp}      Seccionadora: ${sec}      Gerado em: ${agora()}`, L, 66);

    const caixas = [['Planos', num(t.planos, 0)], ['Peças', num(t.pecas, 0)], ['Cortes', num(t.cortes, 0)], ['Área em peças', `${num(t.areaPecas, 2)} m²`],
      ['Sobra', `${num(t.areaSobra, 2)} m²`], ['Aproveitamento médio', `${num(t.aproveitamentoMedio)}%`]];
    const gap = 10, cw = (W - gap * (caixas.length - 1)) / caixas.length, yC = 80;
    caixas.forEach(([k, v], i) => {
      const x = L + i * (cw + gap);
      doc.setFillColor(238, 243, 248).roundedRect(x, yC, cw, 46, 4, 4, 'F');
      doc.setFont('helvetica', 'normal').setFontSize(9).setTextColor(...cinza).text(k, x + 10, yC + 15);
      doc.setFont('helvetica', 'bold').setFontSize(15).setTextColor(17, 17, 17).text(v, x + 10, yC + 36);
    });

    const estilo = {
      theme: 'grid', margin: { left: L, right: L, bottom: 40 },
      styles: { font: 'helvetica', fontSize: 9, cellPadding: 4, lineColor: [208, 208, 208], lineWidth: 0.5, textColor: [17, 17, 17] },
      headStyles: { fillColor: azul, textColor: 255, fontStyle: 'bold' },
      alternateRowStyles: { fillColor: [246, 248, 250] },
    };
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...azul).text('Planos gerados', L, yC + 70);
    doc.autoTable({
      ...estilo, startY: yC + 78,
      head: [['Nº', 'Data/hora', 'Seccionadora', 'Esp. (mm)', 'Retalho (mm)', 'Peças', 'Cortes', 'Medidas cortadas', 'Aprov. (%)', 'Peças (m²)', 'Sobra (m²)']],
      body: lista.length ? lista.map(h => [h.id, dataHora(h.criadoEm), h.seccionadora || '—', numInt(h.espessura), medida(h.comprimento, h.largura), h.totalPecas,
        cortesTxt(h.totalCortes), descMedidas(h.resumo), num(h.aproveitamento), num(h.areaPecas, 3), num(h.areaSobra, 3)]) : [['', 'Nenhum plano no período.', '', '', '', '', '', '', '', '', '']],
      columnStyles: { 0: { halign: 'center', cellWidth: 30 }, 1: { cellWidth: 84 }, 2: { cellWidth: 80 }, 3: { halign: 'center', cellWidth: 44 }, 4: { cellWidth: 72 },
        5: { halign: 'center', cellWidth: 38 }, 6: { halign: 'center', cellWidth: 40 }, 8: { halign: 'right', cellWidth: 48 }, 9: { halign: 'right', cellWidth: 52 }, 10: { halign: 'right', cellWidth: 52 } },
    });

    let y = doc.lastAutoTable.finalY + 28;
    if (y > doc.internal.pageSize.getHeight() - 100) { doc.addPage(); y = 48; }
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...azul).text('Por seccionadora', L, y);
    doc.autoTable({
      ...estilo, startY: y + 8,
      head: [['Seccionadora', 'Planos', 'Peças', 'Cortes', 'Sobra (m²)', 'Aprov. médio (%)']],
      body: porSec.map(s => [s.nome, num(s.planos, 0), num(s.pecas, 0), num(s.cortes, 0), num(s.areaSobra, 3), num(s.aproveitamentoMedio)]),
      columnStyles: { 1: { halign: 'right' }, 2: { halign: 'right' }, 3: { halign: 'right' }, 4: { halign: 'right' }, 5: { halign: 'right' } },
    });

    y = doc.lastAutoTable.finalY + 28;
    if (y > doc.internal.pageSize.getHeight() - 100) { doc.addPage(); y = 48; }
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...azul).text('Peças por medida', L, y);
    doc.autoTable({
      ...estilo, startY: y + 8,
      head: [['Espessura (mm)', 'Medida (mm)', 'Código', 'Quantidade']],
      body: porMedida.map(m => [numInt(m.espessura), medida(m.comprimento, m.largura), m.codigo || '—', num(m.quantidade, 0)]),
      columnStyles: { 0: { halign: 'center' }, 3: { halign: 'right' } },
    });

    const n = doc.getNumberOfPages();
    for (let i = 1; i <= n; i++) {
      doc.setPage(i);
      doc.setFont('helvetica', 'normal').setFontSize(8).setTextColor(...cinza);
      doc.text(`Página ${i} de ${n}`, L + W, doc.internal.pageSize.getHeight() - 20, { align: 'right' });
    }
    doc.save(nomeArq('pdf'));
  }

  window.Relatorios = { excel, pdf };
})();
