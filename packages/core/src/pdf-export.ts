/**
 * 零依赖纯 TypeScript PDF 1.4 表格文档编码器。
 *
 * 替代 `jspdf`：直接生成包含精确 `xref` 偏移表、自动分页、表头底纹、
 * WinAnsi 扩展符号以及 Adobe-GB1 `STSong-Light` (`UniGB-UTF16-H`) `<FEFF...>` CJK 编码的 `%PDF-1.4` 字节流。
 */
import { collectRecordFieldNames } from './ooxml-xlsx';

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

const CJK_FONT_NAME = 'STSong-Light';
const CJK_FONT_ENCODING = 'UniGB-UTF16-H';

/** Windows-1252 / WinAnsi 0x80..0x9F 扩展字符码点映射（含 `€` 与 `…`）。 */
const WIN_ANSI_CODEPOINT_TO_BYTE: ReadonlyMap<number, number> = new Map<number, number>([
  [0x20ac, 0x80],
  [0x201a, 0x82],
  [0x0192, 0x83],
  [0x201e, 0x84],
  [0x2026, 0x85],
  [0x2020, 0x86],
  [0x2021, 0x87],
  [0x02c6, 0x88],
  [0x2030, 0x89],
  [0x0160, 0x8a],
  [0x2039, 0x8b],
  [0x0152, 0x8c],
  [0x017d, 0x8e],
  [0x2018, 0x91],
  [0x2019, 0x92],
  [0x201c, 0x93],
  [0x201d, 0x94],
  [0x2022, 0x95],
  [0x2013, 0x96],
  [0x2014, 0x97],
  [0x02dc, 0x98],
  [0x2122, 0x99],
  [0x0161, 0x9a],
  [0x203a, 0x9b],
  [0x0153, 0x9c],
  [0x017e, 0x9e],
  [0x0178, 0x9f],
]);

function requiresCidFont(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code > 0xff && !WIN_ANSI_CODEPOINT_TO_BYTE.has(code)) {
      return true;
    }
  }
  return false;
}

function normalizeInlineText(raw: string): string {
  let out = '';
  for (const ch of raw) {
    const code = ch.codePointAt(0) ?? 0;
    if (code === 0x09 || code === 0x0a || code === 0x0d) {
      out += ' ';
    } else if (code >= 0x20 && (code < 0x7f || code > 0x9f)) {
      out += ch;
    }
  }
  return out;
}

function encodeWinAnsiLiteral(text: string): string {
  let out = '(';
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    const byte = WIN_ANSI_CODEPOINT_TO_BYTE.get(code) ?? (code <= 0xff ? code : 0x3f);
    if (byte === 0x5c) {
      out += '\\\\';
    } else if (byte === 0x28) {
      out += '\\(';
    } else if (byte === 0x29) {
      out += '\\)';
    } else {
      out += String.fromCharCode(byte);
    }
  }
  out += ')';
  return out;
}

/** 将包含 CJK / Unicode 的字符串编码为带 BOM 的 UTF-16BE 十六进制串（`<FEFF...>`）。 */
function encodeUtf16BeHex(text: string): string {
  let hex = 'FEFF';
  for (let i = 0; i < text.length; i += 1) {
    hex += text.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0');
  }
  return `<${hex}>`;
}

function formatCellValue(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
}

/** 按字符视觉宽度截断文本（CJK 全宽、ASCII 半宽），按完整码点切分避免截断 UTF-16 代理对。 */
function truncateTextToWidth(text: string, maxWidthPt: number, fontSize: number): string {
  const normalized = normalizeInlineText(text);
  const glyphs = Array.from(normalized);
  if (glyphs.length === 0) return '';

  const glyphWidth = (ch: string): number => {
    const code = ch.codePointAt(0) ?? 0;
    return code > 0xff && code !== 0x2026 ? fontSize : fontSize * 0.52;
  };

  let totalWidth = 0;
  for (const ch of glyphs) {
    totalWidth += glyphWidth(ch);
  }
  if (totalWidth <= maxWidthPt) return normalized;

  const ellipsis = '…';
  const ellipsisWidth = fontSize * 0.52;
  if (maxWidthPt <= ellipsisWidth * 3) {
    let acc = 0;
    let out = '';
    for (const ch of glyphs) {
      const w = glyphWidth(ch);
      if (acc + w > maxWidthPt && out.length > 0) break;
      out += ch;
      acc += w;
      if (acc >= maxWidthPt) break;
    }
    return out;
  }

  const budget = Math.max(0, maxWidthPt - ellipsisWidth);
  let used = 0;
  let prefix = '';
  for (const ch of glyphs) {
    const w = glyphWidth(ch);
    if (used + w > budget && prefix.length > 0) break;
    if (used + w > budget) return ellipsis;
    prefix += ch;
    used += w;
  }
  return `${prefix}${ellipsis}`;
}

function fmt(value: number): string {
  return value.toFixed(2);
}

function drawPdfText(input: {
  commands: string[];
  pageHeight: number;
  hasCjkFont: boolean;
  text: string;
  x: number;
  baselineFromTop: number;
  fontSize: number;
  bold: boolean;
  rgb: readonly [number, number, number];
}): void {
  const { commands, pageHeight, hasCjkFont, text, x, baselineFromTop, fontSize, bold, rgb } = input;
  const cleaned = normalizeInlineText(text);
  if (!cleaned) return;

  const [r, g, b] = rgb;
  const rf = (r / 255).toFixed(3);
  const gf = (g / 255).toFixed(3);
  const bf = (b / 255).toFixed(3);
  const px = fmt(x);
  const py = fmt(pageHeight - baselineFromTop);

  if (hasCjkFont && requiresCidFont(cleaned)) {
    const hex = encodeUtf16BeHex(cleaned);
    if (bold) {
      // STSong-Light 采用微偏移描边模拟表头/标题加粗视觉权重
      const pxBold = fmt(x + 0.35);
      commands.push(`BT /F3 ${fontSize} Tf ${rf} ${gf} ${bf} rg 1 0 0 1 ${px} ${py} Tm ${hex} Tj 1 0 0 1 ${pxBold} ${py} Tm ${hex} Tj ET`);
    } else {
      commands.push(`BT /F3 ${fontSize} Tf ${rf} ${gf} ${bf} rg 1 0 0 1 ${px} ${py} Tm ${hex} Tj ET`);
    }
    return;
  }

  const fontKey = bold ? 'F2' : 'F1';
  const literal = encodeWinAnsiLiteral(cleaned);
  commands.push(`BT /${fontKey} ${fontSize} Tf ${rf} ${gf} ${bf} rg 1 0 0 1 ${px} ${py} Tm ${literal} Tj ET`);
}

function buildPdfBytes(objects: ReadonlyArray<{ id: number; body: string }>): Uint8Array {
  let maxId = 0;
  for (const obj of objects) {
    if (obj.id > maxId) maxId = obj.id;
  }

  let pdf = '%PDF-1.4\n';
  const offsets = new Map<number, number>();
  for (const obj of objects) {
    offsets.set(obj.id, pdf.length);
    pdf += `${obj.id} 0 obj\n${obj.body}\nendobj\n`;
  }

  const xrefOffset = pdf.length;
  pdf += `xref\n0 ${maxId + 1}\n0000000000 65535 f \n`;
  for (let id = 1; id <= maxId; id += 1) {
    const offset = offsets.get(id) ?? 0;
    pdf += `${String(offset).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${maxId + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  const bytes = new Uint8Array(pdf.length);
  for (let i = 0; i < pdf.length; i += 1) {
    bytes[i] = pdf.charCodeAt(i) & 0xff;
  }
  return bytes;
}

/**
 * 将记录数组同步渲染为标准 PDF 1.4 表格文档字节流（`%PDF-1.4`）。
 */
export function toPdfBytes(
  records: Record<string, unknown>[],
  options: ToPdfBytesOptions = {},
): Uint8Array {
  const pageSize = options.pageSize ?? 'A4';
  const orientation = options.orientation ?? 'portrait';
  const rawFontSize = options.fontSize;
  const fontSize = Math.max(6, Math.min(20, rawFontSize !== undefined && Number.isFinite(rawFontSize) ? rawFontSize : 9));
  const rawMargin = options.margin;
  const margin = Math.max(16, Math.min(120, rawMargin !== undefined && Number.isFinite(rawMargin) ? rawMargin : 36));
  const rowHeight = Math.round(fontSize * 2.1);

  const baseWidth = pageSize === 'Letter' ? 612 : 595.28;
  const baseHeight = pageSize === 'Letter' ? 792 : 841.89;
  const pageWidth = orientation === 'landscape' ? baseHeight : baseWidth;
  const pageHeight = orientation === 'landscape' ? baseWidth : baseHeight;

  const fieldNames = collectRecordFieldNames(records);

  // 仅当标题、表头或任意单元格含非 WinAnsi 字符时按需注册 STSong-Light CIDFont Type0。
  let hasCjk = Boolean(options.title && requiresCidFont(options.title))
    || fieldNames.some((name) => requiresCidFont(name));
  if (!hasCjk) {
    outer: for (const record of records) {
      for (const fieldName of fieldNames) {
        if (requiresCidFont(formatCellValue(record[fieldName]))) {
          hasCjk = true;
          break outer;
        }
      }
    }
  }

  const titleOffset = options.title ? fontSize + 19 : 0;
  const usableFirstPageHeight = Math.max(rowHeight * 2, pageHeight - margin * 2 - titleOffset - rowHeight);
  const usableNextPageHeight = Math.max(rowHeight * 2, pageHeight - margin * 2 - rowHeight);
  const firstPageRows = Math.max(1, Math.floor(usableFirstPageHeight / rowHeight));
  const nextPageRows = Math.max(1, Math.floor(usableNextPageHeight / rowHeight));

  const pagesRows: Array<Record<string, unknown>[]> = [];
  if (records.length === 0 || fieldNames.length === 0) {
    pagesRows.push([]);
  } else {
    pagesRows.push(records.slice(0, firstPageRows));
    let offset = firstPageRows;
    while (offset < records.length) {
      pagesRows.push(records.slice(offset, offset + nextPageRows));
      offset += nextPageRows;
    }
  }

  const contentWidth = Math.max(100, pageWidth - margin * 2);
  const totalPages = pagesRows.length;

  const objects: Array<{ id: number; body: string }> = [
    { id: 1, body: '' }, // 占位：Catalog
    { id: 2, body: '' }, // 占位：Pages
    { id: 3, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>' },
    { id: 4, body: '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>' },
  ];

  let nextId = 5;
  if (hasCjk) {
    objects.push({
      id: 5,
      body: `<< /Type /FontDescriptor /FontName /${CJK_FONT_NAME} /Flags 4 /FontBBox [0 -137 1000 859] /ItalicAngle 0 /Ascent 859 /Descent -137 /CapHeight 859 /StemV 70 >>`,
    });
    objects.push({
      id: 6,
      body: `<< /Type /Font /Subtype /CIDFontType0 /BaseFont /${CJK_FONT_NAME} /CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> /FontDescriptor 5 0 R /DW 1000 >>`,
    });
    objects.push({
      id: 7,
      body: `<< /Type /Font /Subtype /Type0 /BaseFont /${CJK_FONT_NAME} /Encoding /${CJK_FONT_ENCODING} /DescendantFonts [6 0 R] >>`,
    });
    nextId = 8;
  }

  const fontDict = hasCjk ? '/F1 3 0 R /F2 4 0 R /F3 7 0 R' : '/F1 3 0 R /F2 4 0 R';
  const pageObjIds: number[] = [];

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx += 1) {
    const commands: string[] = [];
    let cursorTop = margin;

    if (pageIdx === 0 && options.title) {
      const titleSize = fontSize + 5;
      drawPdfText({
        commands,
        pageHeight,
        hasCjkFont: hasCjk,
        text: options.title,
        x: margin,
        baselineFromTop: cursorTop + titleSize,
        fontSize: titleSize,
        bold: true,
        rgb: [26, 31, 41],
      });
      cursorTop += titleSize + 14;
    }

    if (fieldNames.length === 0) {
      drawPdfText({
        commands,
        pageHeight,
        hasCjkFont: hasCjk,
        text: 'No records to export',
        x: margin,
        baselineFromTop: cursorTop + fontSize,
        fontSize,
        bold: false,
        rgb: [89, 97, 107],
      });
    } else {
      const colWidth = contentWidth / fieldNames.length;
      const cellPadX = 4;
      const baselineOffsetFromTop = rowHeight - ((rowHeight - fontSize) / 2 + 2);

      // 表头浅灰底纹与边框
      const headerBottom = pageHeight - cursorTop - rowHeight;
      commands.push(
        `0.941 0.949 0.969 rg 0.780 0.800 0.839 RG 0.50 w ${fmt(margin)} ${fmt(headerBottom)} ${fmt(contentWidth)} ${fmt(rowHeight)} re B`,
      );

      for (let c = 0; c < fieldNames.length; c += 1) {
        const colX = margin + c * colWidth;
        if (c > 0) {
          commands.push(`${fmt(colX)} ${fmt(pageHeight - cursorTop)} m ${fmt(colX)} ${fmt(headerBottom)} l S`);
        }
        const headerLabel = truncateTextToWidth(fieldNames[c] ?? '', colWidth - cellPadX * 2, fontSize);
        drawPdfText({
          commands,
          pageHeight,
          hasCjkFont: hasCjk,
          text: headerLabel,
          x: colX + cellPadX,
          baselineFromTop: cursorTop + baselineOffsetFromTop,
          fontSize,
          bold: true,
          rgb: [26, 31, 41],
        });
      }
      cursorTop += rowHeight;

      const rows = pagesRows[pageIdx] ?? [];
      for (let r = 0; r < rows.length; r += 1) {
        const row = rows[r] ?? {};
        const rowBottom = pageHeight - cursorTop - rowHeight;
        commands.push(
          `0.851 0.871 0.902 RG 0.40 w ${fmt(margin)} ${fmt(rowBottom)} ${fmt(contentWidth)} ${fmt(rowHeight)} re S`,
        );
        for (let c = 0; c < fieldNames.length; c += 1) {
          const colX = margin + c * colWidth;
          if (c > 0) {
            commands.push(`${fmt(colX)} ${fmt(pageHeight - cursorTop)} m ${fmt(colX)} ${fmt(rowBottom)} l S`);
          }
          const rawText = formatCellValue(row[fieldNames[c] ?? '']);
          const cellText = truncateTextToWidth(rawText, colWidth - cellPadX * 2, fontSize);
          if (cellText) {
            drawPdfText({
              commands,
              pageHeight,
              hasCjkFont: hasCjk,
              text: cellText,
              x: colX + cellPadX,
              baselineFromTop: cursorTop + baselineOffsetFromTop,
              fontSize,
              bold: false,
              rgb: [38, 46, 56],
            });
          }
        }
        cursorTop += rowHeight;
      }
    }

    const footerSize = Math.max(7, fontSize - 1);
    drawPdfText({
      commands,
      pageHeight,
      hasCjkFont: false,
      text: `Page ${pageIdx + 1} / ${totalPages}`,
      x: margin,
      baselineFromTop: pageHeight - margin * 0.5,
      fontSize: footerSize,
      bold: false,
      rgb: [115, 122, 133],
    });

    const streamBody = commands.join('\n');
    const contentObjId = nextId++;
    const pageObjId = nextId++;
    pageObjIds.push(pageObjId);

    objects.push({
      id: contentObjId,
      body: `<< /Length ${streamBody.length} >>\nstream\n${streamBody}\nendstream`,
    });
    objects.push({
      id: pageObjId,
      body: `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${fmt(pageWidth)} ${fmt(pageHeight)}] /Resources << /Font << ${fontDict} >> >> /Contents ${contentObjId} 0 R >>`,
    });
  }

  objects[0] = { id: 1, body: '<< /Type /Catalog /Pages 2 0 R >>' };
  objects[1] = {
    id: 2,
    body: `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${totalPages} >>`,
  };

  return buildPdfBytes(objects);
}
