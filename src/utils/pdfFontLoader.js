import cairoFontUrl from '../assets/fonts/Cairo-Regular.ttf?url';

export const prepareArabic = (text) => (text == null ? '' : String(text));

const escapeHtml = (value) =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

const extractTableData = (docDefinition) => {
  const content = Array.isArray(docDefinition?.content) ? docDefinition.content : [];
  const textBlocks = content.filter((item) => item?.text);
  const tableBlock = content.find((item) => item?.table?.body);
  return {
    title: textBlocks[0]?.text ?? '',
    subtitle: textBlocks[1]?.text ?? '',
    table: tableBlock?.table ?? null,
    orientation: docDefinition?.pageOrientation === 'landscape' ? 'landscape' : 'portrait',
  };
};

const buildTableMarkup = (table) => {
  if (!table?.body?.length) {
    return '<div class="pdf-empty">لا توجد بيانات متاحة</div>';
  }

  const [headerRow, ...dataRows] = table.body;

  // معالجة الهيدر
  const headers = headerRow
    .map((cell) => {
      // التأكد من استخراج النص سواء كان الخلية string أو object
      const cellText = typeof cell === 'object' ? (cell?.text ?? '') : cell;
      return `<th>${escapeHtml(cellText)}</th>`;
    })
    .join('');

  // معالجة الصفوف
  const rows = dataRows
    .map((row) => {
      const cells = row
        .map((cell) => {
          const cellText = typeof cell === 'object' ? (cell?.text ?? '') : cell;
          const alignment = cell?.alignment ?? 'right';
          return `<td class="align-${alignment}">${escapeHtml(cellText)}</td>`;
        })
        .join('');
      return `<tr>${cells}</tr>`;
    })
    .join('');

  return `
    <table>
      <thead><tr>${headers}</tr></thead>
      <tbody>${rows}</tbody>
    </table>
  `;
};

export const exportToPdf = async (docDefinition, filename = 'report.pdf') => {
  let container = null;
  try {
    if (!docDefinition || typeof docDefinition !== 'object')
      throw new Error('Invalid PDF document definition');

    const { title, subtitle, table, orientation } = extractTableData(docDefinition);
    if (!table?.body?.length) throw new Error('No table data to export');

    // 1. إنشاء حاوية خارج الشاشة (لكنها موجودة في DOM)
    container = document.createElement('div');
    container.dir = 'rtl';
    container.style.position = 'fixed';
    container.style.top = '-10000px';
    container.style.left = '0';
    container.style.width = orientation === 'landscape' ? '1120px' : '794px';
    container.style.backgroundColor = '#ffffff';
    container.style.opacity = '1';
    container.style.zIndex = '9999';

    const tableMarkup = buildTableMarkup(table);
    container.innerHTML = `
      <div class="pdf-root">
        <div class="pdf-title">${escapeHtml(title)}</div>
        <div class="pdf-subtitle">${escapeHtml(subtitle)}</div>
        ${tableMarkup}
      </div>
    `;

    // 2. استخدام خطوط نظام فقط (ضمان ظهور النصوص)
    const style = document.createElement('style');
    style.textContent = `
      .pdf-root {
        font-family: 'Segoe UI', Tahoma, Arial, sans-serif;
        direction: rtl;
        background: #ffffff;
        padding: 32px;
        box-sizing: border-box;
      }
      .pdf-title { font-size: 28px; font-weight: 800; text-align: center; margin-bottom: 10px; }
      .pdf-subtitle { font-size: 14px; text-align: right; margin-bottom: 20px; color: #475569; }
      .pdf-root table { width: 100%; border-collapse: collapse; }
      .pdf-root th, .pdf-root td { border: 1px solid #e2e8f0; padding: 8px 10px; font-size: 12px; }
      .pdf-root th { background: #4F46E5; color: white; }
      .align-center { text-align: center; }
      .align-right { text-align: right; }
      .align-left { text-align: left; }
    `;
    container.prepend(style);
    document.body.appendChild(container);

    // انتظار تحميل الخطوط وتوزيع العناصر
    await document.fonts.ready;
    await new Promise(r => setTimeout(r, 200));

    // 3. استيراد المكتبات ديناميكياً
    const html2canvas = (await import('html2canvas')).default;
    const jsPDF = (await import('jspdf')).default;

    // 4. تحويل الحاوية إلى Canvas
    const canvas = await html2canvas(container, {
      scale: 2,
      backgroundColor: '#ffffff',
      logging: true
    });

    const imgData = canvas.toDataURL('image/png');
    const pdf = new jsPDF({
      orientation: orientation,
      unit: 'mm',
      format: 'a4'
    });

    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = pdf.internal.pageSize.getHeight();
    const imgWidth = pdfWidth;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    let heightLeft = imgHeight;
    let position = 0;

    pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
    heightLeft -= pdfHeight;

    // إضافة صفحات إضافية إذا لزم الأمر
    while (heightLeft > 0) {
      position = heightLeft - imgHeight;
      pdf.addPage();
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pdfHeight;
    }

    pdf.save(filename);
  } catch (error) {
    console.error('PDF Export Error:', error);
    alert('حدث خطأ في تصدير PDF: ' + error.message);
  } finally {
    if (container?.parentNode) container.parentNode.removeChild(container);
  }
};