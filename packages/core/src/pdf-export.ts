/**
 * 基于 `jspdf` 与 PDF CIDFont Type0（`STSong-Light` / `UniGB-UTF16-H`）的同步 PDF 1.4 表格导出器。
 * 支持自动分页、表头加粗底纹、全记录列合并，以及中日韩 CJK / Unicode 省略号 `…` 的无损 `<FEFF...>` 编码。
 */
import { jsPDF } from 'jspdf';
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

interface JsPdfFontEntry {
  postScriptName: string;
  objectNumber?: number;
  isStandardFont?: boolean;
  isAlreadyPutted?: boolean;
}

interface JsPdfInternalBridge {
  events: {
    subscribe: (topic: string, callback: (payload: unknown) => void) => string;
    unsubscribe: (token: string) => boolean;
    getTopics: () => Record<string, Record<string, [(payload: unknown) => void, boolean]>>;
  };
  write: (line: string) => void;
  getCoordinateString: (value: number) => string;
  getVerticalCoordinateString: (value: number) => string;
}

const CJK_FONT_NAME = 'STSong-Light';
const CJK_FONT_ENCODING = 'UniGB-UTF16-H';

/** WinAnsi 单字节字符集可直接由内置 Helvetica 渲染；包含 `…` (U+2026) 等常用符号。 */
const WIN_ANSI_EXTRA_CODEPOINTS = new Set<number>([
  0x20ac, 0x201a, 0x0192, 0x201e, 0x2026, 0x2020, 0x2021, 0x02c6,
  0x2030, 0x0160, 0x2039, 0x0152, 0x017d, 0x2018, 0x2019, 0x201c,
  0x201d, 0x2022, 0x2013, 0x2014, 0x02dc, 0x2122, 0x0161, 0x203a,
  0x0153, 0x017e, 0x0178,
]);

function requiresCidFont(text: string): boolean {
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    if (code > 0xff && !WIN_ANSI_EXTRA_CODEPOINTS.has(code)) {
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
    } else if (code >= 0x20) {
      out += ch;
    }
  }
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

/** 在当前 `jsPDF` 实例上按需注册标准 Adobe-GB1 `STSong-Light` CIDFont Type0 字体字典。 */
function registerCjkCidFont(doc: jsPDF): string {
  const internal = doc.internal as unknown as JsPdfInternalBridge;
  const topics = internal.events.getTopics();
  const existingAddFont = Object.entries(topics['addFont'] ?? {});

  // 在实例级将 STSong-Light 标记为 PDF 标准内置 CID 字体，避免触发本地 TTF 文件读取。
  for (const [token] of existingAddFont) {
    internal.events.unsubscribe(token);
  }
  internal.events.subscribe('addFont', (payload: unknown) => {
    const font = (payload as { font?: JsPdfFontEntry }).font;
    if (font && font.postScriptName === CJK_FONT_NAME) {
      font.isStandardFont = true;
    }
  });
  for (const [, [handler]] of existingAddFont) {
    internal.events.subscribe('addFont', handler);
  }

  internal.events.subscribe('putFont', (payload: unknown) => {
    const event = payload as {
      font: JsPdfFontEntry;
      out: (line: string) => void;
      newObject: () => number;
    };
    if (event.font.postScriptName !== CJK_FONT_NAME) return;

    const descId = event.newObject();
    event.out(
      `<< /Type /FontDescriptor /FontName /${CJK_FONT_NAME} /Flags 4 `
      + '/FontBBox [0 -137 1000 859] /ItalicAngle 0 /Ascent 859 /Descent -137 /CapHeight 859 /StemV 70 >>',
    );
    event.out('endobj');

    const cidId = event.newObject();
    event.out(
      `<< /Type /Font /Subtype /CIDFontType0 /BaseFont /${CJK_FONT_NAME} `
      + `/CIDSystemInfo << /Registry (Adobe) /Ordering (GB1) /Supplement 4 >> /FontDescriptor ${descId} 0 R /DW 1000 >>`,
    );
    event.out('endobj');

    event.font.objectNumber = event.newObject();
    event.out(
      `<< /Type /Font /Subtype /Type0 /BaseFont /${CJK_FONT_NAME} `
      + `/Encoding /${CJK_FONT_ENCODING} /DescendantFonts [${cidId} 0 R] >>`,
    );
    event.out('endobj');
    event.font.isAlreadyPutted = true;
  });

  return doc.addFont(CJK_FONT_NAME, CJK_FONT_NAME, 'normal', CJK_FONT_ENCODING);
}

function drawPdfText(input: {
  doc: jsPDF;
  cjkFontKey: string | null;
  text: string;
  x: number;
  baselineFromTop: number;
  fontSize: number;
  bold: boolean;
  rgb: readonly [number, number, number];
}): void {
  const { doc, cjkFontKey, text, x, baselineFromTop, fontSize, bold, rgb } = input;
  const cleaned = normalizeInlineText(text);
  if (!cleaned) return;

  const [r, g, b] = rgb;
  if (cjkFontKey !== null && requiresCidFont(cleaned)) {
    const internal = doc.internal as unknown as JsPdfInternalBridge;
    const rf = (r / 255).toFixed(3);
    const gf = (g / 255).toFixed(3);
    const bf = (b / 255).toFixed(3);
    const px = internal.getCoordinateString(x);
    const py = internal.getVerticalCoordinateString(baselineFromTop);
    const hex = encodeUtf16BeHex(cleaned);
    if (bold) {
      // STSong-Light 采用微偏移描边模拟表头/标题加粗视觉权重
      const pxBold = internal.getCoordinateString(x + 0.35);
      internal.write(`BT /${cjkFontKey} ${fontSize} Tf ${rf} ${gf} ${bf} rg 1 0 0 1 ${px} ${py} Tm ${hex} Tj 1 0 0 1 ${pxBold} ${py} Tm ${hex} Tj ET`);
    } else {
      internal.write(`BT /${cjkFontKey} ${fontSize} Tf ${rf} ${gf} ${bf} rg 1 0 0 1 ${px} ${py} Tm ${hex} Tj ET`);
    }
    return;
  }

  doc.setFont('helvetica', bold ? 'bold' : 'normal');
  doc.setFontSize(fontSize);
  doc.setTextColor(r, g, b);
  doc.text(cleaned, x, baselineFromTop);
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
  const fontSize = Math.max(6, Math.min(20, options.fontSize ?? 9));
  const margin = Math.max(16, options.margin ?? 36);
  const rowHeight = Math.round(fontSize * 2.1);

  const doc = new jsPDF({
    compress: false,
    orientation,
    unit: 'pt',
    format: pageSize === 'Letter' ? 'letter' : 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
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
  const cjkFontKey = hasCjk ? registerCjkCidFont(doc) : null;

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

  const contentWidth = Math.max(100, pageWidth - margin * 2);
  const totalPages = pagesRows.length;

  for (let pageIdx = 0; pageIdx < totalPages; pageIdx += 1) {
    if (pageIdx > 0) {
      doc.addPage(pageSize === 'Letter' ? 'letter' : 'a4', orientation);
    }

    let cursorTop = margin;
    if (pageIdx === 0 && options.title) {
      const titleSize = fontSize + 5;
      drawPdfText({
        doc,
        cjkFontKey,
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
        doc,
        cjkFontKey,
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
      doc.setFillColor(240, 242, 247);
      doc.setDrawColor(199, 204, 214);
      doc.setLineWidth(0.5);
      doc.rect(margin, cursorTop, contentWidth, rowHeight, 'FD');

      for (let c = 0; c < fieldNames.length; c += 1) {
        const colX = margin + c * colWidth;
        if (c > 0) {
          doc.line(colX, cursorTop, colX, cursorTop + rowHeight);
        }
        const headerLabel = truncateTextToWidth(fieldNames[c] ?? '', colWidth - cellPadX * 2, fontSize);
        drawPdfText({
          doc,
          cjkFontKey,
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
      doc.setDrawColor(217, 222, 230);
      doc.setLineWidth(0.4);
      for (let r = 0; r < rows.length; r += 1) {
        const row = rows[r] ?? {};
        doc.rect(margin, cursorTop, contentWidth, rowHeight, 'S');
        for (let c = 0; c < fieldNames.length; c += 1) {
          const colX = margin + c * colWidth;
          if (c > 0) {
            doc.line(colX, cursorTop, colX, cursorTop + rowHeight);
          }
          const rawText = formatCellValue(row[fieldNames[c] ?? '']);
          const cellText = truncateTextToWidth(rawText, colWidth - cellPadX * 2, fontSize);
          if (cellText) {
            drawPdfText({
              doc,
              cjkFontKey,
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
      doc,
      cjkFontKey: null,
      text: `Page ${pageIdx + 1} / ${totalPages}`,
      x: margin,
      baselineFromTop: pageHeight - margin * 0.5,
      fontSize: footerSize,
      bold: false,
      rgb: [115, 122, 133],
    });
  }

  const raw = new Uint8Array(doc.output('arraybuffer'));
  // 升级头部标识为 %PDF-1.4（等长字节替换不影响 xref 偏移）并确保标准末尾换行符。
  if (raw[5] === 0x31 && raw[6] === 0x2e && raw[7] === 0x33) {
    raw[7] = 0x34;
  }
  if (raw[raw.length - 1] === 0x0a) {
    return raw;
  }
  const output = new Uint8Array(raw.length + 1);
  output.set(raw);
  output[raw.length] = 0x0a;
  return output;
}
