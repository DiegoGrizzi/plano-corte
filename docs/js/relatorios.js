// Relatórios do histórico gerados no navegador: Excel (ExcelJS) e PDF (jsPDF + autoTable).
(function () {
  const dataBR = (d) => { const [a, m, di] = d.split('-'); return `${di}/${m}/${a}`; };
  const medida = (c, l) => `${num(c, 0)} × ${num(l, 0)}`;
  const agora = () => new Date().toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' }).replace(',', '');
  const nomeArq = (ext) => `relatorio-planos-${new Date().toISOString().slice(0, 10)}.${ext}`;

  function filtrosTexto(f) {
    const periodo = f.de || f.ate ? `${f.de ? dataBR(f.de) : 'início'} a ${f.ate ? dataBR(f.ate) : 'hoje'}` : 'Todo o período';
    const esp = f.espessura ? `${numInt(f.espessura)} mm` : 'Todas';
    return { periodo, esp };
  }

  async function excel(lista, f) {
    const t = Banco.totais(lista), porMedida = Banco.pecasPorMedida(lista), { periodo, esp } = filtrosTexto(f);
    const wb = new ExcelJS.Workbook();
    wb.creator = 'Plano de corte'; wb.created = new Date();
    const cab = { font: { bold: true, color: { argb: 'FFFFFFFF' } }, fill: { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1F4E79' } },
      alignment: { vertical: 'middle', horizontal: 'center' } };
    const fina = { style: 'thin', color: { argb: 'FFD0D0D0' } };
    const borda = { top: fina, bottom: fina, left: fina, right: fina };

    const r = wb.addWorksheet('Resumo', { views: [{ showGridLines: false }] });
    r.columns = [{ width: 30 }, { width: 22 }, { width: 18 }];
    r.mergeCells('A1:C1');
    r.getCell('A1').value = 'Relatório de planos de corte de retalhos';
    r.getCell('A1').font = { bold: true, size: 16, color: { argb: 'FF1F4E79' } };
    r.addRow([]);
    [['Período', periodo], ['Espessura', esp], ['Gerado em', agora()]].forEach(([k, v]) => { r.addRow([k, v]).getCell(1).font = { bold: true }; });
    r.addRow([]);
    r.addRow(['Totais']).font = { bold: true, size: 12 };
    [['Planos gerados', t.planos, '#,##0'], ['Peças cortadas', t.pecas, '#,##0'], ['Área em peças (m²)', t.areaPecas, '#,##0.000'],
     ['Área de sobra (m²)', t.areaSobra, '#,##0.000'], ['Aproveitamento médio (%)', t.aproveitamentoMedio, '0.0']].forEach(([k, v, fmt]) => {
      const row = r.addRow([k, v]); row.getCell(2).numFmt = fmt; row.eachCell(c => { c.border = borda; });
    });
    r.addRow([]);
    r.addRow(['Peças por medida']).font = { bold: true, size: 12 };
    r.addRow(['Espessura (mm)', 'Medida (mm)', 'Quantidade']).eachCell(c => Object.assign(c, cab));
    porMedida.forEach(m => {
      const row = r.addRow([m.espessura, medida(m.comprimento, m.largura), m.quantidade]);
      row.eachCell(c => { c.border = borda; });
      row.getCell(1).alignment = { horizontal: 'center' }; row.getCell(3).alignment = { horizontal: 'center' };
    });

    const p = wb.addWorksheet('Planos', { views: [{ state: 'frozen', ySplit: 1 }] });
    p.columns = [
      { header: 'Nº', key: 'id', width: 8 }, { header: 'Data/hora', key: 'data', width: 18 },
      { header: 'Espessura (mm)', key: 'esp', width: 15 }, { header: 'Retalho (mm)', key: 'ret', width: 16 },
      { header: 'Peças', key: 'pecas', width: 9 }, { header: 'Medidas cortadas', key: 'med', width: 48 },
      { header: 'Aproveitamento (%)', key: 'apr', width: 19 }, { header: 'Área peças (m²)', key: 'ap', width: 16 },
      { header: 'Sobra (m²)', key: 'as', width: 12 },
    ];
    p.getRow(1).eachCell(c => Object.assign(c, cab));
    p.getRow(1).height = 22;
    lista.forEach(h => {
      const row = p.addRow({ id: h.id, data: dataHora(h.criadoEm), esp: h.espessura, ret: medida(h.comprimento, h.largura),
        pecas: h.totalPecas, med: descMedidas(h.resumo), apr: h.aproveitamento, ap: h.areaPecas, as: h.areaSobra });
      row.eachCell(c => { c.border = borda; });
      ['id', 'esp', 'pecas', 'apr'].forEach(k => { row.getCell(k).alignment = { horizontal: 'center' }; });
      row.getCell('apr').numFmt = '0.0';
      row.getCell('ap').numFmt = '0.000'; row.getCell('as').numFmt = '0.000';
      row.getCell('med').alignment = { wrapText: true, vertical: 'top' };
    });
    p.autoFilter = { from: 'A1', to: 'I1' };

    const buf = await wb.xlsx.writeBuffer();
    baixarArquivo(new Blob([buf], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nomeArq('xlsx'));
  }

  function pdf(lista, f) {
    const t = Banco.totais(lista), porMedida = Banco.pecasPorMedida(lista), { periodo, esp } = filtrosTexto(f);
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4' });
    const L = 36, W = doc.internal.pageSize.getWidth() - 72;
    const azul = [31, 78, 121], cinza = [102, 102, 102];

    doc.setFont('helvetica', 'bold').setFontSize(18).setTextColor(...azul);
    doc.text('Relatório de planos de corte de retalhos', L, 48);
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...cinza);
    doc.text(`Período: ${periodo}      Espessura: ${esp}      Gerado em: ${agora()}`, L, 66);

    const caixas = [['Planos', num(t.planos, 0)], ['Peças', num(t.pecas, 0)], ['Área em peças', `${num(t.areaPecas, 2)} m²`],
      ['Sobra', `${num(t.areaSobra, 2)} m²`], ['Aproveitamento médio', `${num(t.aproveitamentoMedio)}%`]];
    const gap = 10, cw = (W - gap * 4) / 5, yC = 80;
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
      head: [['Nº', 'Data/hora', 'Esp. (mm)', 'Retalho (mm)', 'Peças', 'Medidas cortadas', 'Aprov. (%)', 'Peças (m²)', 'Sobra (m²)']],
      body: lista.length ? lista.map(h => [h.id, dataHora(h.criadoEm), numInt(h.espessura), medida(h.comprimento, h.largura), h.totalPecas,
        descMedidas(h.resumo), num(h.aproveitamento), num(h.areaPecas, 3), num(h.areaSobra, 3)]) : [['', 'Nenhum plano no período.', '', '', '', '', '', '', '']],
      columnStyles: { 0: { halign: 'center', cellWidth: 34 }, 1: { cellWidth: 92 }, 2: { halign: 'center', cellWidth: 56 }, 3: { cellWidth: 82 },
        4: { halign: 'center', cellWidth: 42 }, 6: { halign: 'right', cellWidth: 60 }, 7: { halign: 'right', cellWidth: 62 }, 8: { halign: 'right', cellWidth: 62 } },
    });

    let y = doc.lastAutoTable.finalY + 28;
    if (y > doc.internal.pageSize.getHeight() - 100) { doc.addPage(); y = 48; }
    doc.setFont('helvetica', 'bold').setFontSize(12).setTextColor(...azul).text('Peças por medida', L, y);
    doc.autoTable({
      ...estilo, startY: y + 8,
      head: [['Espessura (mm)', 'Medida (mm)', 'Quantidade']],
      body: porMedida.map(m => [numInt(m.espessura), medida(m.comprimento, m.largura), num(m.quantidade, 0)]),
      columnStyles: { 0: { halign: 'center' }, 2: { halign: 'right' } },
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
