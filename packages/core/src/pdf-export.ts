/**
 * 零依赖 PDF 1.4 表格文档生成器（`%PDF-1.4`）。
 * 支持自动分页、表头加粗底纹、单元格文本安全转义与精确字节偏移 `xref` 表。
 */

export interface ToPdfBytesOptions {
  /** 文档标题（显示在首页顶部）。 */
  title?: string;
  /** 纸张尺寸（默认 `A4`）。 */
  pageSize?: 'A4' | 'Letter';
  /** 页面方向（默认 `portrait`）。 */
  orientation?: 'portrait' | 'landscape';
  /** 正文字号（默认 `9`）。 */
  fontSize?: number;
  /** 页边距（默认 `36` pt）。 */
  margin?: number;
}

const textEncoder = new TextEncoder();

function resolvePageDimensions(
  pageSize: 'A4' | 'Letter',
  orientation: 'portrait' | 'landscape',
): { width: number; height: number } {
  const base = pageSize === 'Letter'
    ? { width: 612, height: 792 }
    : { width: 595.28, height: 841.89 };
  return orientation === 'landscape'
    ? { width: base.height, height: base.width }
    : base;
}

function escapePdfLiteralString(raw: string): string {
  let out = '';
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    const ch = raw[i] ?? '';
    if (ch === '\\') {
      out += '\\\\';
    } else if (ch === '(') {
      out += '\\(';
    } else if (ch === ')') {
      out += '\\)';
    } else if (code >= 0x20 && code <= 0x7e) {
      out += ch;
    } else if (code >= 0xa0 && code <= 0xff) {
      out += `\\${code.toString(8).padStart(3, '0')}`;
    } else if (code === 0x0a || code === 0x0d || code === 0x09) {
      out += ' ';
    } else {
      // 标准 Type1 Helvetica 仅覆盖 WinAnsi 字符集，非单字节字符做安全占位以避免破坏 PDF 流语法。
      out += '?';
    }
  }
  return out;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

function truncateTextToWidth(text: string, maxWidthPt: number, fontSize: number): string {
  const approxCharWidth = fontSize * 0.52;
  const maxChars = Math.max(1, Math.floor(maxWidthPt / approxCharWidth));
  if (text.length <= maxChars) return text;
  if (maxChars <= 3) return text.slice(0, maxChars);
  return `${text.slice(0, maxChars - 1)}…`;
}

function buildPageContentStream(input: {
  title: string | undefined;
  fieldNames: readonly string[];
  rows: readonly Record<string, unknown>[];
  pageWidth: number;
  pageHeight: number;
  margin: number;
  fontSize: number;
  rowHeight: number;
  pageNumber: number;
  totalPages: number;
  isFirstPage: boolean;
}): string {
  const {
    title,
    fieldNames,
    rows,
    pageWidth,
    pageHeight,
    margin,
    fontSize,
    rowHeight,
    pageNumber,
    totalPages,
    isFirstPage,
  } = input;

  const ops: string[] = [];
  const contentWidth = Math.max(100, pageWidth - margin * 2);
  let cursorY = pageHeight - margin;

  if (isFirstPage && title) {
    const titleSize = fontSize + 5;
    ops.push(
      'BT',
      `/F2 ${titleSize} Tf`,
      '0.10 0.12 0.16 rg',
      `1 0 0 1 ${margin.toFixed(2)} ${(cursorY - titleSize).toFixed(2)} Tm`,
      `(${escapePdfLiteralString(title)}) Tj`,
      'ET',
    );
    cursorY -= titleSize + 14;
  }

  if (fieldNames.length === 0) {
    ops.push(
      'BT',
      `/F1 ${fontSize} Tf`,
      '0.35 0.38 0.42 rg',
      `1 0 0 1 ${margin.toFixed(2)} ${(cursorY - fontSize).toFixed(2)} Tm`,
      '(No records to export) Tj',
      'ET',
    );
  } else {
    const colWidth = contentWidth / fieldNames.length;
    const cellPadX = 4;
    const textBaselineOffset = (rowHeight - fontSize) / 2 + 2;

    // 表头浅灰底纹与边框
    const headerBottom = cursorY - rowHeight;
    ops.push(
      '0.94 0.95 0.97 rg',
      `${margin.toFixed(2)} ${headerBottom.toFixed(2)} ${contentWidth.toFixed(2)} ${rowHeight.toFixed(2)} re f`,
      '0.78 0.80 0.84 RG 0.5 w',
      `${margin.toFixed(2)} ${headerBottom.toFixed(2)} ${contentWidth.toFixed(2)} ${rowHeight.toFixed(2)} re S`,
    );

    for (let c = 0; c < fieldNames.length; c += 1) {
      const colX = margin + c * colWidth;
      if (c > 0) {
        ops.push(`${colX.toFixed(2)} ${headerBottom.toFixed(2)} m ${colX.toFixed(2)} ${cursorY.toFixed(2)} l S`);
      }
      const headerLabel = truncateTextToWidth(fieldNames[c] ?? '', colWidth - cellPadX * 2, fontSize);
      ops.push(
        'BT',
        `/F2 ${fontSize} Tf`,
        '0.10 0.12 0.16 rg',
        `1 0 0 1 ${(colX + cellPadX).toFixed(2)} ${(headerBottom + textBaselineOffset).toFixed(2)} Tm`,
        `(${escapePdfLiteralString(headerLabel)}) Tj`,
        'ET',
      );
    }
    cursorY = headerBottom;

    for (let r = 0; r < rows.length; r += 1) {
      const row = rows[r] ?? {};
      const rowBottom = cursorY - rowHeight;
      ops.push(
        '0.85 0.87 0.90 RG 0.4 w',
        `${margin.toFixed(2)} ${rowBottom.toFixed(2)} ${contentWidth.toFixed(2)} ${rowHeight.toFixed(2)} re S`,
      );
      for (let c = 0; c < fieldNames.length; c += 1) {
        const colX = margin + c * colWidth;
        if (c > 0) {
          ops.push(`${colX.toFixed(2)} ${rowBottom.toFixed(2)} m ${colX.toFixed(2)} ${cursorY.toFixed(2)} l S`);
        }
        const rawText = formatCellValue(row[fieldNames[c] ?? '']);
        const text = truncateTextToWidth(rawText, colWidth - cellPadX * 2, fontSize);
        if (text) {
          ops.push(
            'BT',
            `/F1 ${fontSize} Tf`,
            '0.15 0.18 0.22 rg',
            `1 0 0 1 ${(colX + cellPadX).toFixed(2)} ${(rowBottom + textBaselineOffset).toFixed(2)} Tm`,
            `(${escapePdfLiteralString(text)}) Tj`,
            'ET',
          );
        }
      }
      cursorY = rowBottom;
    }
  }

  const footerText = `Page ${pageNumber} / ${totalPages}`;
  ops.push(
    'BT',
    `/F1 ${Math.max(7, fontSize - 1)} Tf`,
    '0.45 0.48 0.52 rg',
    `1 0 0 1 ${margin.toFixed(2)} ${(margin * 0.5).toFixed(2)} Tm`,
    `(${escapePdfLiteralString(footerText)}) Tj`,
    'ET',
  );

  return ops.join('\n');
}

/**
 * 将记录数组渲染为标准 PDF 1.4 表格文档字节流（`%PDF-1.4`）。
 */
export function toPdfBytes(
  records: Record<string, unknown>[],
  options: ToPdfBytesOptions = {},
): Uint8Array {
  const pageSize = options.pageSize ?? 'A4';
  const orientation = options.orientation ?? 'portrait';
  const fontSize = Math.max(6, Math.min(20, options.fontSize ?? 9));
  const margin = Math.max(16, options.margin ?? 36);
  const rowHeight = Math.round(fontSize * 2.1);
  const { width: pageWidth, height: pageHeight } = resolvePageDimensions(pageSize, orientation);

  const firstRecord = records[0];
  const fieldNames = firstRecord ? Object.keys(firstRecord) : [];
  const titleOffset = options.title ? fontSize + 19 : 0;
  const usableFirstPageHeight = Math.max(rowHeight * 2, pageHeight - margin * 2 - titleOffset - rowHeight);
  const usableNextPageHeight = Math.max(rowHeight * 2, pageHeight - margin * 2 - rowHeight);
  const firstPageRows = Math.max(1, Math.floor(usableFirstPageHeight / rowHeight));
  const nextPageRows = Math.max(1, Math.floor(usableNextPageHeight / rowHeight));

  const pagesRows: Array<Record<string, unknown>[]> = [];
  if (records.length === 0) {
    pagesRows.push([]);
  } else {
    pagesRows.push(records.slice(0, firstPageRows));
    let offset = firstPageRows;
    while (offset < records.length) {
      pagesRows.push(records.slice(offset, offset + nextPageRows));
      offset += nextPageRows;
    }
  }

  // 对象编号布局：1=Catalog, 2=Pages, 3=FontRegular, 4=FontBold, 5..=成对 (Page, ContentStream)
  const objects: Array<{ id: number; body: string }> = [];
  const pageIds: number[] = [];

  for (let i = 0; i < pagesRows.length; i += 1) {
    const pageObjId = 5 + i * 2;
    const contentObjId = pageObjId + 1;
    pageIds.push(pageObjId);

    const streamText = buildPageContentStream({
      title: options.title,
      fieldNames,
      rows: pagesRows[i] ?? [],
      pageWidth,
      pageHeight,
      margin,
      fontSize,
      rowHeight,
      pageNumber: i + 1,
      totalPages: pagesRows.length,
      isFirstPage: i === 0,
    });
    const streamLength = textEncoder.encode(streamText).byteLength;

    objects.push({
      id: pageObjId,
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageWidth.toFixed(2)} ${pageHeight.toFixed(2)}] `
        + `/Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>`,
    });
    objects.push({
      id: contentObjId,
      body: `<< /Length ${streamLength} >>\nstream\n${streamText}\nendstream`,
    });
  }

  const allObjects: Array<{ id: number; body: string }> = [
    { id: 1, body: '<< /Type /Catalog /Pages 2 0 R >>' },
    { id: 2, body: `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageIds.length} >>` },
    { id: 3, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>' },
    { id: 4, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>' },
    ...objects,
  ];

  const chunks: Uint8Array[] = [];
  const headerBytes = new Uint8Array([
    0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, // "%PDF-1.4\n"
    0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a, // 二进制注释标识
  ]);
  chunks.push(headerBytes);
  let byteOffset = headerBytes.byteLength;

  const offsets = new Map<number, number>();
  for (const obj of allObjects) {
    offsets.set(obj.id, byteOffset);
    const serialized = `${obj.id} 0 obj\n${obj.body}\nendobj\n`;
    const encoded = textEncoder.encode(serialized);
    chunks.push(encoded);
    byteOffset += encoded.byteLength;
  }

  const xrefOffset = byteOffset;
  const maxObjId = allObjects.length;
  const xrefLines: string[] = [
    'xref',
    `0 ${maxObjId + 1}`,
    '0000000000 65535 f ',
  ];
  for (let id = 1; id <= maxObjId; id += 1) {
    const off = offsets.get(id) ?? 0;
    xrefLines.push(`${String(off).padStart(10, '0')} 00000 n `);
  }
  const trailer = `trailer\n<< /Size ${maxObjId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;
  const footerBytes = textEncoder.encode(`${xrefLines.join('\n')}\n${trailer}`);
  chunks.push(footerBytes);

  const totalSize = byteOffset + footerBytes.byteLength;
  const output = new Uint8Array(totalSize);
  let pos = 0;
  for (const chunk of chunks) {
    output.set(chunk, pos);
    pos += chunk.byteLength;
  }
  return output;
}
