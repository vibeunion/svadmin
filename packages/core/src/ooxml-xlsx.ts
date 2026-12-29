/**
 * 基于 `fflate` DEFLATE 压缩的 OOXML `.xlsx` 二进制构建器。
 * 生成符合 ECMA-376 的工作簿压缩包，兼容 Excel、LibreOffice 与 ExcelJS。
 */
import { strToU8, zipSync } from 'fflate';

export interface ToXlsxBytesOptions {
  /** 工作表名称（最长 31 字符，自动剔除非法字符，默认 `Export`）。 */
  sheetName?: string;
}

/**
 * 计算标准 IEEE 802.3 CRC-32 校验和（复用 `fflate` PKZIP 校验实现）。
 */
export function computeCrc32(bytes: Uint8Array): number {
  const archive = zipSync({ entry: [bytes, { level: 0 }] });
  return new DataView(archive.buffer, archive.byteOffset, archive.byteLength).getUint32(14, true);
}

/**
 * 按完整 Unicode 码点清理 XML 1.0 非法控制字符并转义特殊符号，
 * 完整保留 UTF-16 代理对（Emoji 及 CJK 扩展 B–I 区 `U+10000..U+10FFFF`）。
 */
export function escapeXmlText(value: string): string {
  let cleaned = '';
  for (const ch of value) {
    const code = ch.codePointAt(0) ?? 0;
    if (
      code === 0x09
      || code === 0x0a
      || code === 0x0d
      || (code >= 0x20 && code <= 0xd7ff)
      || (code >= 0xe000 && code <= 0xfffd)
      || (code >= 0x10000 && code <= 0x10ffff)
    ) {
      cleaned += ch;
    }
  }
  return cleaned
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/** 汇总所有记录中的字段名并保持首次出现顺序，避免稀疏首行丢失后续列。 */
export function collectRecordFieldNames(records: readonly Record<string, unknown>[]): string[] {
  const seen = new Set<string>();
  const fieldNames: string[] = [];
  for (const record of records) {
    for (const key of Object.keys(record)) {
      if (!seen.has(key)) {
        seen.add(key);
        fieldNames.push(key);
      }
    }
  }
  return fieldNames;
}

function toColumnRef(index: number): string {
  let col = '';
  let n = index + 1;
  while (n > 0) {
    const rem = (n - 1) % 26;
    col = String.fromCharCode(65 + rem) + col;
    n = Math.floor((n - 1) / 26);
  }
  return col;
}

function sanitizeSheetName(raw: string | undefined): string {
  const cleaned = (raw ?? 'Export')
    .replace(/[\\/*?:[\]]/g, '_')
    .replace(/^'+|'+$/g, '')
    .trim();
  const safe = cleaned || 'Export';
  return Array.from(safe).slice(0, 31).join('');
}

function buildInlineStringCell(ref: string, text: string, styleIdx?: number): string {
  const escaped = escapeXmlText(text);
  const preserve = /^\s|\s$/.test(text) ? ' xml:space="preserve"' : '';
  const styleAttr = styleIdx !== undefined ? ` s="${styleIdx}"` : '';
  return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t${preserve}>${escaped}</t></is></c>`;
}

function buildWorksheetXml(records: readonly Record<string, unknown>[]): string {
  const fieldNames = collectRecordFieldNames(records);
  if (records.length === 0 || fieldNames.length === 0) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>';
  }

  const rowsXml: string[] = [];
  const headerCells = fieldNames
    .map((fieldName, colIdx) => buildInlineStringCell(`${toColumnRef(colIdx)}1`, fieldName, 1))
    .join('');
  rowsXml.push(`<row r="1">${headerCells}</row>`);

  for (let rowIdx = 0; rowIdx < records.length; rowIdx += 1) {
    const record = records[rowIdx] ?? {};
    const excelRow = rowIdx + 2;
    const cells: string[] = [];

    for (let colIdx = 0; colIdx < fieldNames.length; colIdx += 1) {
      const fieldName = fieldNames[colIdx] ?? '';
      const ref = `${toColumnRef(colIdx)}${excelRow}`;
      const val = record[fieldName];
      if (val === null || val === undefined) continue;
      if (typeof val === 'number' && Number.isFinite(val)) {
        cells.push(`<c r="${ref}" t="n"><v>${val}</v></c>`);
      } else if (typeof val === 'boolean') {
        cells.push(`<c r="${ref}" t="b"><v>${val ? 1 : 0}</v></c>`);
      } else if (val instanceof Date) {
        const text = Number.isNaN(val.getTime()) ? '' : val.toISOString();
        cells.push(buildInlineStringCell(ref, text));
      } else if (typeof val === 'object') {
        cells.push(buildInlineStringCell(ref, JSON.stringify(val)));
      } else {
        cells.push(buildInlineStringCell(ref, String(val)));
      }
    }

    rowsXml.push(`<row r="${excelRow}">${cells.join('')}</row>`);
  }

  return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + `<sheetData>${rowsXml.join('')}</sheetData>`
    + '</worksheet>';
}

/**
 * 将记录数组构建为标准 OOXML `.xlsx` 二进制字节流（`Uint8Array`，DEFLATE 压缩）。
 */
export function toXlsxBytes(
  records: Record<string, unknown>[],
  options: ToXlsxBytesOptions = {},
): Uint8Array {
  const sheetName = escapeXmlText(sanitizeSheetName(options.sheetName));

  const contentTypesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">'
    + '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>'
    + '<Default Extension="xml" ContentType="application/xml"/>'
    + '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>'
    + '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>'
    + '<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'
    + '</Types>';

  const rootRelsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>'
    + '</Relationships>';

  const workbookXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" '
    + 'xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">'
    + `<sheets><sheet name="${sheetName}" sheetId="1" r:id="rId1"/></sheets>`
    + '</workbook>';

  const workbookRelsXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">'
    + '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>'
    + '<Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>'
    + '</Relationships>';

  const stylesXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
    + '<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">'
    + '<fonts count="2">'
    + '<font><sz val="11"/><name val="Calibri"/></font>'
    + '<font><b/><sz val="11"/><name val="Calibri"/></font>'
    + '</fonts>'
    + '<fills count="2">'
    + '<fill><patternFill patternType="none"/></fill>'
    + '<fill><patternFill patternType="gray125"/></fill>'
    + '</fills>'
    + '<borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders>'
    + '<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>'
    + '<cellXfs count="2">'
    + '<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>'
    + '<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>'
    + '</cellXfs>'
    + '<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>'
    + '</styleSheet>';

  const sheet1Xml = buildWorksheetXml(records);

  return zipSync(
    {
      '[Content_Types].xml': strToU8(contentTypesXml),
      '_rels/.rels': strToU8(rootRelsXml),
      'xl/workbook.xml': strToU8(workbookXml),
      'xl/_rels/workbook.xml.rels': strToU8(workbookRelsXml),
      'xl/styles.xml': strToU8(stylesXml),
      'xl/worksheets/sheet1.xml': strToU8(sheet1Xml),
    },
    { level: 6 },
  );
}
