import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';

export type PdfKpiTone = 'navy' | 'blue' | 'emerald' | 'rose' | 'amber';

export interface CorporatePdfKpi {
  label: string;
  value: string;
  hint?: string;
  tone?: PdfKpiTone;
}

export interface CorporatePdfSection {
  title: string;
  head: string[];
  body: any[][];
  foot?: string[];
  columnStyles?: Record<number, any>;
  emptyMessage?: string;
  tone?: 'default' | 'expense' | 'income';
  expenseColumns?: number[];
  incomeColumns?: number[];
  didParseCell?: (data: any) => void;
}

export type GroupedPdfTone = 'expense' | 'income' | 'neutral';

export interface GroupedPdfRowsOptions<T> {
  items: T[];
  totalColumns: number;
  amountColumnIndex?: number;
  tone?: GroupedPdfTone;
  showSubtotal?: boolean;
  getGroupKey: (item: T) => string;
  getGroupTitle: (item: T) => string;
  getGroupOrder?: (item: T) => number;
  isGeneralGroup?: (item: T) => boolean;
  getAmount?: (item: T) => number;
  getSortKey?: (item: T) => string;
  getSortDate?: (item: T) => string;
  preserveGroupOrder?: boolean;
  itemSingular?: string;
  itemPlural?: string;
  mapRow: (item: T) => (string | number)[];
  formatMoney?: (amount: number) => string;
  formatSubtotalValue?: (sum: number, items: T[]) => string;
  subtotalLabel?: (title: string, items: T[]) => string;
  extraSubtotalCells?: (items: T[], sum: number) => Record<number, string>;
}

const SUBTOTAL_PALETTE: Record<
  GroupedPdfTone,
  { fill: [number, number, number]; label: [number, number, number]; value: [number, number, number] }
> = {
  expense: {
    fill: [255, 241, 242],
    label: [159, 18, 57],
    value: [190, 18, 60],
  },
  income: {
    fill: [236, 253, 245],
    label: [6, 95, 70],
    value: [4, 120, 87],
  },
  neutral: {
    fill: [239, 246, 255],
    label: [30, 58, 138],
    value: [29, 78, 216],
  },
};

export const buildGroupedPdfRows = <T,>(
  options: GroupedPdfRowsOptions<T>
): any[][] => {
  const {
    items,
    totalColumns,
    amountColumnIndex = totalColumns - 1,
    tone = 'expense',
    showSubtotal = true,
    getGroupKey,
    getGroupTitle,
    getGroupOrder,
    isGeneralGroup,
    getAmount,
    getSortKey,
    getSortDate,
    preserveGroupOrder = false,
    itemSingular = 'registro',
    itemPlural = 'registros',
    mapRow,
    formatMoney = (n) => `$${(n || 0).toLocaleString('es-MX')} MXN`,
    formatSubtotalValue,
    subtotalLabel,
    extraSubtotalCells,
  } = options;

  if (items.length === 0) return [];

  const groupsMap = new Map<
    string,
    { key: string; title: string; order: number; isGeneral: boolean; items: T[]; total: number }
  >();

  for (const item of items) {
    const key = getGroupKey(item);
    const title = getGroupTitle(item);
    const order = getGroupOrder ? getGroupOrder(item) : 0;
    const isGeneral = isGeneralGroup ? isGeneralGroup(item) : false;
    let group = groupsMap.get(key);
    if (!group) {
      group = { key, title, order, isGeneral, items: [], total: 0 };
      groupsMap.set(key, group);
    }
    group.items.push(item);
    if (getAmount) {
      group.total += Number(getAmount(item) || 0);
    }
  }

  const groups = Array.from(groupsMap.values());
  if (!preserveGroupOrder) {
    groups.sort((a, b) => {
      if (a.order !== b.order) return a.order - b.order;
      if (a.isGeneral !== b.isGeneral) return a.isGeneral ? 1 : -1;
      return a.title.localeCompare(b.title, 'es-MX');
    });
  }

  const pal = SUBTOTAL_PALETTE[tone];
  const headerAccentFill: [number, number, number] =
    tone === 'income' ? [240, 253, 244] : tone === 'expense' ? [241, 245, 249] : [241, 245, 249];
  const headerText: [number, number, number] =
    tone === 'income' ? [6, 78, 59] : [15, 23, 42];
  const sortFn = getSortKey || getSortDate;

  const rows: any[][] = [];
  for (const group of groups) {
    const orderedItems = sortFn
      ? [...group.items].sort((a, b) =>
          String(sortFn(a) || '').localeCompare(String(sortFn(b) || ''), 'es-MX')
        )
      : group.items;

    const count = orderedItems.length;
    const labelCount = `${count} ${count === 1 ? itemSingular : itemPlural}`;

    rows.push([
      {
        content: `${group.title}  —  ${labelCount}`,
        colSpan: totalColumns,
        styles: {
          fillColor: headerAccentFill,
          textColor: headerText,
          fontStyle: 'bold',
          halign: 'left',
          cellPadding: { top: 2.6, right: 2.8, bottom: 2.6, left: 2.8 },
        },
      },
    ]);

    for (const item of orderedItems) {
      rows.push(mapRow(item));
    }

    if (showSubtotal) {
      const valueMap: Record<number, string> = {};
      if (extraSubtotalCells) {
        Object.assign(valueMap, extraSubtotalCells(orderedItems, group.total));
      }
      const formattedValue = formatSubtotalValue
        ? formatSubtotalValue(group.total, orderedItems)
        : tone === 'expense'
          ? `-${formatMoney(group.total)}`
          : tone === 'income'
            ? `+${formatMoney(group.total)}`
            : formatMoney(group.total);
      valueMap[amountColumnIndex] = formattedValue;

      const populatedCols = Object.keys(valueMap)
        .map(Number)
        .filter((idx) => idx >= 0 && idx < totalColumns)
        .sort((a, b) => a - b);

      const firstValCol = populatedCols.length > 0 ? populatedCols[0] : amountColumnIndex;
      const subtotalRow: any[] = [];

      if (firstValCol > 0) {
        subtotalRow.push({
          content: subtotalLabel ? subtotalLabel(group.title, orderedItems) : `Subtotal — ${group.title}`,
          colSpan: firstValCol,
          styles: {
            fillColor: pal.fill,
            textColor: pal.label,
            fontStyle: 'bold',
            halign: 'right',
          },
        });
      }

      for (let c = Math.max(0, firstValCol); c < totalColumns; c++) {
        if (c in valueMap) {
          const valStr = String(valueMap[c]);
          const isNumericRight =
            c === amountColumnIndex ||
            valStr.startsWith('$') ||
            valStr.startsWith('+') ||
            valStr.startsWith('-');
          subtotalRow.push({
            content: valStr,
            styles: {
              fillColor: pal.fill,
              textColor: c === amountColumnIndex ? pal.value : pal.label,
              fontStyle: 'bold',
              halign: isNumericRight ? 'right' : 'center',
            },
          });
        } else {
          subtotalRow.push({
            content: '',
            styles: {
              fillColor: pal.fill,
            },
          });
        }
      }

      rows.push(subtotalRow);
    }
  }

  return rows;
};

export interface GroupedExpenseRowsOptions<T> {
  items: T[];
  totalColumns: number;
  amountColumnIndex?: number;
  getGroupKey: (item: T) => string;
  getGroupTitle: (item: T) => string;
  isGeneralGroup?: (item: T) => boolean;
  getAmount: (item: T) => number;
  getSortDate?: (item: T) => string;
  preserveGroupOrder?: boolean;
  itemSingular?: string;
  itemPlural?: string;
  mapRow: (item: T) => (string | number)[];
  formatMoney: (amount: number) => string;
}

export const buildGroupedExpenseRows = <T,>(
  options: GroupedExpenseRowsOptions<T>
): any[][] =>
  buildGroupedPdfRows({
    ...options,
    tone: 'expense',
    itemSingular: options.itemSingular || 'gasto',
    itemPlural: options.itemPlural || 'gastos',
  });

export interface CorporatePdfConfig {
  orientation?: 'portrait' | 'landscape';
  reportCode: string;
  accentTone?: 'blue' | 'rose';
  title: string;
  subtitle?: string;
  issuedBy?: string;
  kpis?: CorporatePdfKpi[];
  sections: CorporatePdfSection[];
  includeSignatures?: boolean;
  filename: string;
}

const KEYMOTORS_LOGO_SVG = `<svg viewBox="0 0 280 62" width="640" height="142" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(2, 4)">
    <path fill="#1D4ED8" d="M22,2 A16,16 0 1,0 35,28 L39,28 L42,24 L48,24 L51,28 L57,28 L61,22 L65,26 L70,26 L76,18 L70,11 L35,11 A16,16 0 0,0 22,2 Z M16,18 A5.5,5.5 0 1,1 27,18 A5.5,5.5 0 1,1 16,18 Z" />
  </g>
  <text x="86" y="25" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-style="italic" font-size="22" letter-spacing="1" fill="#1D4ED8">KEY</text>
  <path d="M142,19 C165,4 205,4 232,16 L246,19 C220,16 184,12 152,20 Z" fill="#0F172A" />
  <text x="122" y="47" font-family="Arial, Helvetica, sans-serif" font-weight="900" font-style="italic" font-size="21" letter-spacing="1.2" fill="#0F172A">MOTORS</text>
  <line x1="86" y1="54" x2="108" y2="54" stroke="#1D4ED8" stroke-width="1.3" />
  <text x="112" y="57" font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="6.1" letter-spacing="0.55" fill="#334155">SERVICIO DE RENTA DE AUTOMÓVILES</text>
  <line x1="252" y1="54" x2="274" y2="54" stroke="#1D4ED8" stroke-width="1.3" />
</svg>`;

let cachedLogoDataUrl: string | null = null;

const getKeyMotorsLogoPng = async (): Promise<string | null> => {
  if (cachedLogoDataUrl) return cachedLogoDataUrl;
  if (typeof document === 'undefined') return null;

  return new Promise((resolve) => {
    try {
      const svgBlob = new Blob([KEYMOTORS_LOGO_SVG], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(svgBlob);
      const img = new Image();
      img.onload = () => {
        try {
          const canvas = document.createElement('canvas');
          canvas.width = 640;
          canvas.height = 142;
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            URL.revokeObjectURL(url);
            resolve(null);
            return;
          }
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          URL.revokeObjectURL(url);
          cachedLogoDataUrl = canvas.toDataURL('image/png');
          resolve(cachedLogoDataUrl);
        } catch {
          URL.revokeObjectURL(url);
          resolve(null);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve(null);
      };
      img.src = url;
    } catch {
      resolve(null);
    }
  });
};

const TONE_COLORS: Record<PdfKpiTone, { bar: [number, number, number]; text: [number, number, number] }> = {
  navy: { bar: [15, 23, 42], text: [15, 23, 42] },
  blue: { bar: [29, 78, 216], text: [30, 64, 175] },
  emerald: { bar: [5, 150, 105], text: [4, 120, 87] },
  rose: { bar: [225, 29, 72], text: [190, 18, 60] },
  amber: { bar: [217, 119, 6], text: [180, 83, 9] },
};

const formatDateCode = (d: Date) => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}${m}${day}`;
};

export const generateCorporatePdfReport = async (config: CorporatePdfConfig): Promise<void> => {
  const orientation = config.orientation || 'portrait';
  const doc = new jsPDF({
    orientation,
    unit: 'mm',
    format: 'letter',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 14;
  const contentWidth = pageWidth - marginX * 2;
  const now = new Date();
  const fechaEmision = now.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  const horaEmision = now.toLocaleTimeString('es-MX', {
    hour: '2-digit',
    minute: '2-digit',
  });
  const folio = `INF-${config.reportCode.toUpperCase()}-${formatDateCode(now)}`;
  const issuedBy = config.issuedBy || 'Administración KEYMOTORS';
  const accentRgb: [number, number, number] =
    config.accentTone === 'rose' ? [190, 18, 60] : [29, 78, 216];

  // 1. Banda superior corporativa doble
  doc.setFillColor(15, 23, 42);
  doc.rect(0, 0, pageWidth, 4.5, 'F');
  doc.setFillColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.rect(0, 4.5, pageWidth, 1.4, 'F');

  // 2. Logo oficial KEYMOTORS (izquierda) + Dirección corporativa
  const logoPng = await getKeyMotorsLogoPng();
  if (logoPng) {
    doc.addImage(logoPng, 'PNG', marginX, 9.5, 58, 12.8);
  } else {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(17);
    doc.setTextColor(15, 23, 42);
    doc.text('KEYMOTORS', marginX, 18);
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.2);
  doc.setTextColor(71, 85, 105);
  doc.text('Oficina Grupo Keysistem  •  Centro, C.P. 42950 Tlaxcoapan, Hgo.', marginX, 25.5);

  // 3. Recuadro de control documental (derecha)
  const boxW = 66;
  const boxH = 17.5;
  const boxX = pageWidth - marginX - boxW;
  const boxY = 9;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(0.3);
  doc.roundedRect(boxX, boxY, boxW, boxH, 1.8, 1.8, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(6.5);
  doc.setTextColor(100, 116, 139);
  doc.text('FOLIO DE INFORME', boxX + 3.5, boxY + 4.3);
  doc.setFont('courier', 'bold');
  doc.setFontSize(8.8);
  doc.setTextColor(accentRgb[0], accentRgb[1], accentRgb[2]);
  doc.text(folio, boxX + boxW - 3.5, boxY + 4.4, { align: 'right' });

  doc.setDrawColor(226, 232, 240);
  doc.line(boxX + 3.5, boxY + 6.2, boxX + boxW - 3.5, boxY + 6.2);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(6.8);
  doc.setTextColor(71, 85, 105);
  doc.text(`Emisión: ${fechaEmision}, ${horaEmision}`, boxX + 3.5, boxY + 10.6);
  doc.text(`Emitido por: ${issuedBy}`, boxX + 3.5, boxY + 14.5, { maxWidth: boxW - 7 });

  // 4. Línea divisoria de membrete y título oficial
  doc.setDrawColor(15, 23, 42);
  doc.setLineWidth(0.5);
  doc.line(marginX, 29.2, pageWidth - marginX, 29.2);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(orientation === 'landscape' ? 14.5 : 13.5);
  doc.setTextColor(15, 23, 42);
  doc.text(config.title.toUpperCase(), marginX, 36.2);

  let cursorY = 40.5;
  if (config.subtitle) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.3);
    doc.setTextColor(71, 85, 105);
    doc.text(config.subtitle, marginX, cursorY, { maxWidth: contentWidth });
    cursorY += 5.5;
  }

  // 5. Tarjetas KPI ejecutivas
  if (config.kpis && config.kpis.length > 0) {
    const gap = 3.5;
    const count = config.kpis.length;
    const cardW = (contentWidth - gap * (count - 1)) / count;
    const cardH = 18;

    config.kpis.forEach((kpi, idx) => {
      const x = marginX + idx * (cardW + gap);
      const tone = TONE_COLORS[kpi.tone || 'navy'];

      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(203, 213, 225);
      doc.setLineWidth(0.25);
      doc.roundedRect(x, cursorY, cardW, cardH, 1.5, 1.5, 'FD');

      doc.setFillColor(tone.bar[0], tone.bar[1], tone.bar[2]);
      doc.rect(x, cursorY, cardW, 1.3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(6.4);
      doc.setTextColor(100, 116, 139);
      doc.text(kpi.label.toUpperCase(), x + 3, cursorY + 5.6, { maxWidth: cardW - 6 });

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(orientation === 'landscape' ? 11.2 : 10);
      doc.setTextColor(tone.text[0], tone.text[1], tone.text[2]);
      doc.text(kpi.value, x + 3, cursorY + 11.5, { maxWidth: cardW - 6 });

      if (kpi.hint) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(6.2);
        doc.setTextColor(100, 116, 139);
        doc.text(kpi.hint, x + 3, cursorY + 15.5, { maxWidth: cardW - 6 });
      }
    });

    cursorY += cardH + 7;
  } else {
    cursorY += 2;
  }

  // 6. Secciones y tablas formales
  config.sections.forEach((section) => {
    if (cursorY > pageHeight - 40) {
      doc.addPage();
      cursorY = 18;
    }

    const isExpenseSection = section.tone === 'expense';
    const isIncomeSection = section.tone === 'income';
    const sectionBarRgb: [number, number, number] = isExpenseSection
      ? [190, 18, 60]
      : isIncomeSection
        ? [4, 120, 87]
        : [29, 78, 216];
    doc.setFillColor(sectionBarRgb[0], sectionBarRgb[1], sectionBarRgb[2]);
    doc.rect(marginX, cursorY - 3.6, 1.6, 4.6, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.2);
    doc.setTextColor(15, 23, 42);
    doc.text(section.title.toUpperCase(), marginX + 3.2, cursorY);
    cursorY += 2.6;

    const rows =
      section.body.length > 0
        ? section.body
        : [[section.emptyMessage || 'Sin registros para mostrar en este corte.']];

    const isEmpty = section.body.length === 0;

    autoTable(doc, {
      startY: cursorY,
      head: [section.head.map((h) => h.toUpperCase())],
      body: isEmpty
        ? [[{ content: rows[0][0], colSpan: section.head.length, styles: { halign: 'center', textColor: [100, 116, 139], fontStyle: 'italic' } }]]
        : rows,
      foot: section.foot ? [section.foot] : undefined,
      margin: { left: marginX, right: marginX, bottom: 18, top: 14 },
      theme: 'grid',
      styles: {
        font: 'helvetica',
        fontSize: orientation === 'landscape' ? 7.6 : 7.8,
        cellPadding: { top: 2.3, right: 2.5, bottom: 2.3, left: 2.5 },
        lineColor: [226, 232, 240],
        lineWidth: 0.2,
        textColor: [30, 41, 59],
        valign: 'middle',
      },
      headStyles: {
        fillColor: [15, 23, 42],
        textColor: [255, 255, 255],
        fontStyle: 'bold',
        fontSize: orientation === 'landscape' ? 6.9 : 7.1,
        lineColor: [15, 23, 42],
      },
      alternateRowStyles: {
        fillColor: isExpenseSection
          ? [255, 247, 248]
          : isIncomeSection
            ? [244, 252, 248]
            : [248, 250, 252],
      },
      footStyles: isExpenseSection
        ? {
            fillColor: [255, 228, 230],
            textColor: [159, 18, 57],
            fontStyle: 'bold',
            lineColor: [253, 164, 175],
            lineWidth: 0.3,
          }
        : isIncomeSection
          ? {
              fillColor: [209, 250, 229],
              textColor: [6, 95, 70],
              fontStyle: 'bold',
              lineColor: [110, 231, 183],
              lineWidth: 0.3,
            }
          : {
              fillColor: [239, 246, 255],
              textColor: [15, 23, 42],
              fontStyle: 'bold',
              lineColor: [191, 219, 254],
              lineWidth: 0.3,
            },
      columnStyles: section.columnStyles,
      didParseCell: (data) => {
        if (data.section === 'body' || data.section === 'foot') {
          const rawVal = data.cell.raw as any;
          const isMergedCell =
            typeof rawVal === 'object' && rawVal !== null && Number(rawVal.colSpan || 1) > 1;
          const text = (
            typeof rawVal === 'object' && rawVal !== null && 'content' in rawVal
              ? String(rawVal.content ?? '')
              : String(rawVal ?? '')
          ).trim();

          if (!isMergedCell && section.expenseColumns?.includes(data.column.index)) {
            data.cell.styles.textColor = [190, 18, 60];
            data.cell.styles.fontStyle = 'bold';
          }
          if (!isMergedCell && section.incomeColumns?.includes(data.column.index)) {
            data.cell.styles.textColor = [4, 120, 87];
            data.cell.styles.fontStyle = 'bold';
          }

          if (!isMergedCell && text.startsWith('-$')) {
            data.cell.styles.textColor = [190, 18, 60];
            data.cell.styles.fontStyle = 'bold';
          } else if (!isMergedCell && text === 'EGRESO') {
            data.cell.styles.textColor = [190, 18, 60];
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [255, 241, 242];
          } else if (!isMergedCell && text.startsWith('+$')) {
            data.cell.styles.textColor = [4, 120, 87];
            data.cell.styles.fontStyle = 'bold';
          } else if (!isMergedCell && text === 'INGRESO') {
            data.cell.styles.textColor = [4, 120, 87];
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [236, 253, 245];
          }
        }
        section.didParseCell?.(data);
      },
    });

    cursorY = ((doc as any).lastAutoTable?.finalY || cursorY + 12) + 8;
  });

  // 7. Bloque formal de firmas (Elaboró / Vo. Bo.)
  if (config.includeSignatures !== false) {
    if (cursorY > pageHeight - 38) {
      doc.addPage();
      cursorY = 24;
    } else {
      cursorY = Math.max(cursorY + 6, pageHeight - 40);
    }

    const sigGap = 24;
    const sigW = (contentWidth - sigGap) / 2;
    const leftX = marginX;
    const rightX = marginX + sigW + sigGap;

    doc.setDrawColor(100, 116, 139);
    doc.setLineWidth(0.35);
    doc.line(leftX + 10, cursorY + 10, leftX + sigW - 10, cursorY + 10);
    doc.line(rightX + 10, cursorY + 10, rightX + sigW - 10, cursorY + 10);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.setTextColor(15, 23, 42);
    doc.text('ELABORÓ / REVISÓ', leftX + sigW / 2, cursorY + 14, { align: 'center' });
    doc.text('VO. BO. / DIRECCIÓN GENERAL', rightX + sigW / 2, cursorY + 14, { align: 'center' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(issuedBy, leftX + sigW / 2, cursorY + 17.6, { align: 'center' });
    doc.text('KEYMOTORS — Administración', rightX + sigW / 2, cursorY + 17.6, { align: 'center' });
  }

  // 8. Pie de página corporativo en todas las páginas
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setDrawColor(203, 213, 225);
    doc.setLineWidth(0.25);
    doc.line(marginX, pageHeight - 12, pageWidth - marginX, pageHeight - 12);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(6.8);
    doc.setTextColor(100, 116, 139);
    doc.text(
      `KEYMOTORS — Servicio de Renta de Automóviles  •  Documento Administrativo Confidencial  •  ${folio}`,
      marginX,
      pageHeight - 7.8
    );
    doc.setFont('helvetica', 'bold');
    doc.text(`Página ${p} de ${totalPages}`, pageWidth - marginX, pageHeight - 7.8, {
      align: 'right',
    });
  }

  doc.save(config.filename);
};
