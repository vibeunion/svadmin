/**
 * 零依赖 OOXML `.xlsx` 二进制构建器（PKZIP CRC32 + STORE）。
 * 生成符合 ECMA-376 的最小可用工作簿压缩包，兼容 Excel、LibreOffice 与 ExcelJS。
 */

export interface ToXlsxBytesOptions {
  /** 工作表名称（最长 31 字符，自动剔除非法字符，默认 `Export`）。 */
  sheetName?: string;
}

interface ZipEntry {
  name: string;
  data: Uint8Array;
}

const textEncoder = new TextEncoder();

const CRC32_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let c = i;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) !== 0 ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[i] = c >>> 0;
  }
  return table;
})();

/** 计算标准 IEEE 802.3 CRC-32 校验和。 */
export function computeCrc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i += 1) {
    const byte = bytes[i] ?? 0;
    const tableVal = CRC32_TABLE[(crc ^ byte) & 0xff] ?? 0;
    crc = (tableVal ^ (crc >>> 8)) >>> 0;
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function writeUint16LE(view: DataView, offset: number, value: number): void {
  view.setUint16(offset, value & 0xffff, true);
}

function writeUint32LE(view: DataView, offset: number, value: number): void {
  view.setUint32(offset, value >>> 0, true);
}

/** 使用 PKZIP STORE（无压缩 + CRC32）打包多个内存文件。 */
function buildZipArchive(entries: readonly ZipEntry[]): Uint8Array {
  const localChunks: Uint8Array[] = [];
  const centralChunks: Uint8Array[] = [];
  let localOffset = 0;
  let centralSize = 0;

  for (const entry of entries) {
    const nameBytes = textEncoder.encode(entry.name);
    const data = entry.data;
    const crc = computeCrc32(data);
    const size = data.byteLength;

    const localHeader = new Uint8Array(30 + nameBytes.byteLength);
    const lv = new DataView(localHeader.buffer);
    writeUint32LE(lv, 0, 0x04034b50); // 本地文件头签名
    writeUint16LE(lv, 4, 20); // 提取所需版本 2.0
    writeUint16LE(lv, 6, 0x0800); // UTF-8 文件名标志
    writeUint16LE(lv, 8, 0); // STORE 无压缩
    writeUint16LE(lv, 10, 0); // 修改时间
    writeUint16LE(lv, 12, 0x5421); // 固定 DOS 日期（1980+ 安全值）
    writeUint32LE(lv, 14, crc);
    writeUint32LE(lv, 18, size);
    writeUint32LE(lv, 22, size);
    writeUint16LE(lv, 26, nameBytes.byteLength);
    writeUint16LE(lv, 28, 0); // 扩展字段长度
    localHeader.set(nameBytes, 30);

    localChunks.push(localHeader, data);

    const centralHeader = new Uint8Array(46 + nameBytes.byteLength);
    const cv = new DataView(centralHeader.buffer);
    writeUint32LE(cv, 0, 0x02014b50); // 中央目录头签名
    writeUint16LE(cv, 4, 20); // 创建版本
    writeUint16LE(cv, 6, 20); // 所需版本
    writeUint16LE(cv, 8, 0x0800); // UTF-8 文件名标志
    writeUint16LE(cv, 10, 0); // STORE
    writeUint16LE(cv, 12, 0);
    writeUint16LE(cv, 14, 0x5421);
    writeUint32LE(cv, 16, crc);
    writeUint32LE(cv, 20, size);
    writeUint32LE(cv, 24, size);
    writeUint16LE(cv, 28, nameBytes.byteLength);
    writeUint16LE(cv, 30, 0);
    writeUint16LE(cv, 32, 0);
    writeUint16LE(cv, 34, 0);
    writeUint16LE(cv, 36, 0);
    writeUint32LE(cv, 38, 0);
    writeUint32LE(cv, 42, localOffset);
    centralHeader.set(nameBytes, 46);

    centralChunks.push(centralHeader);
    localOffset += localHeader.byteLength + data.byteLength;
    centralSize += centralHeader.byteLength;
  }

  const eocd = new Uint8Array(22);
  const ev = new DataView(eocd.buffer);
  writeUint32LE(ev, 0, 0x06054b50); // 中央目录结束记录
  writeUint16LE(ev, 4, 0);
  writeUint16LE(ev, 6, 0);
  writeUint16LE(ev, 8, entries.length);
  writeUint16LE(ev, 10, entries.length);
  writeUint32LE(ev, 12, centralSize);
  writeUint32LE(ev, 16, localOffset);
  writeUint16LE(ev, 20, 0);

  const totalLength = localOffset + centralSize + eocd.byteLength;
  const archive = new Uint8Array(totalLength);
  let cursor = 0;
  for (const chunk of localChunks) {
    archive.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  for (const chunk of centralChunks) {
    archive.set(chunk, cursor);
    cursor += chunk.byteLength;
  }
  archive.set(eocd, cursor);
  return archive;
}

function escapeXmlText(value: string): string {
  // 剔除 XML 1.0 非法控制字符，避免 Excel 解析报损坏。
  let cleaned = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (
      code === 0x09
      || code === 0x0a
      || code === 0x0d
      || (code >= 0x20 && code <= 0xd7ff)
      || (code >= 0xe000 && code <= 0xfffd)
    ) {
      cleaned += value[i] ?? '';
    }
  }
  return cleaned
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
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
  return safe.slice(0, 31);
}

function buildInlineStringCell(ref: string, text: string, styleIdx?: number): string {
  const escaped = escapeXmlText(text);
  const preserve = /^\s|\s$/.test(text) ? ' xml:space="preserve"' : '';
  const styleAttr = styleIdx !== undefined ? ` s="${styleIdx}"` : '';
  return `<c r="${ref}" t="inlineStr"${styleAttr}><is><t${preserve}>${escaped}</t></is></c>`;
}

function buildWorksheetXml(records: Record<string, unknown>[]): string {
  const firstRecord = records[0];
  if (!firstRecord) {
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'
      + '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData/></worksheet>';
  }

  const fieldNames = Object.keys(firstRecord);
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
 * 将记录数组构建为标准 OOXML `.xlsx` 二进制字节流（`Uint8Array`）。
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

  return buildZipArchive([
    { name: '[Content_Types].xml', data: textEncoder.encode(contentTypesXml) },
    { name: '_rels/.rels', data: textEncoder.encode(rootRelsXml) },
    { name: 'xl/workbook.xml', data: textEncoder.encode(workbookXml) },
    { name: 'xl/_rels/workbook.xml.rels', data: textEncoder.encode(workbookRelsXml) },
    { name: 'xl/styles.xml', data: textEncoder.encode(stylesXml) },
    { name: 'xl/worksheets/sheet1.xml', data: textEncoder.encode(sheet1Xml) },
  ]);
}
