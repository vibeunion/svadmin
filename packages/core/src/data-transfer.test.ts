import { describe, expect, test } from 'bun:test';
import ExcelJS from 'exceljs';
import { downloadData, escapeCsvField, toCsv, toJson, toPdfBytes, toXlsx, toXlsxBytes } from './export-format';
import { parseDelimitedRows } from './delimited-text';
import { parseImportRows } from './import-contract';
import { parseCSV } from './helpers-pure';

describe('parseCSV', () => {
  test('simple comma-separated values', () => {
    expect(parseCSV('a,b,c')).toEqual([['a', 'b', 'c']]);
  });

  test('values with whitespace are trimmed', () => {
    expect(parseCSV(' hello , world , test ')).toEqual([['hello', 'world', 'test']]);
  });

  test('quoted values preserve commas', () => {
    expect(parseCSV('"hello, world",b,c')).toEqual([['hello, world', 'b', 'c']]);
  });

  test('escaped quotes inside quoted values', () => {
    expect(parseCSV('"say ""hello""",b')).toEqual([['say "hello"', 'b']]);
  });

  test('empty values', () => {
    expect(parseCSV('a,,c')).toEqual([['a', '', 'c']]);
  });

  test('single value', () => {
    expect(parseCSV('hello')).toEqual([['hello']]);
  });

  test('empty input', () => {
    expect(parseCSV('')).toEqual([]);
  });

  test('quoted value with newline character', () => {
    expect(parseCSV('"line1\nline2",b')).toEqual([['line1\nline2', 'b']]);
  });

  test('mixed quoted and unquoted', () => {
    expect(parseCSV('1,"John Doe","admin@test.com",true')).toEqual([
      ['1', 'John Doe', 'admin@test.com', 'true'],
    ]);
  });
});

describe('escapeCsvField', () => {
  test('simple string passes through', () => {
    expect(escapeCsvField('hello')).toBe('hello');
  });

  test('string with comma is quoted', () => {
    expect(escapeCsvField('hello, world')).toBe('"hello, world"');
  });

  test('string with double quote is escaped', () => {
    expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
  });

  test('string with newline is quoted', () => {
    expect(escapeCsvField('line1\nline2')).toBe('"line1\nline2"');
  });

  test('prefixes spreadsheet formulas with an apostrophe', () => {
    expect(escapeCsvField('=SUM(A1:A2)')).toBe("'=SUM(A1:A2)");
  });
});

describe('toCsv', () => {
  test('generates valid CSV with headers', () => {
    const csv = toCsv([{ id: 1, name: 'Alice' }]);
    expect(csv).toContain('id,name');
    expect(csv).toContain('1,Alice');
  });

  test('handles multiple records', () => {
    const csv = toCsv([{ id: 1, name: 'A' }, { id: 2, name: 'B' }]);
    const lines = csv.split('\n');
    expect(lines).toHaveLength(3);
    expect(lines[1]).toBe('1,A');
    expect(lines[2]).toBe('2,B');
  });

  test('handles null and undefined values', () => {
    const csv = toCsv([{ id: 1, name: null as unknown as undefined, email: undefined }]);
    expect(csv).toContain('1,,');
  });

  test('handles nested objects via JSON stringify', () => {
    const csv = toCsv([{ id: 1, meta: { tags: ['a'] } }]);
    expect(csv).toContain('"{""tags"":[""a""]}"');
  });

  test('returns empty string for empty records', () => {
    expect(toCsv([])).toBe('');
  });
});

describe('toJson', () => {
  test('formats records as pretty JSON', () => {
    const json = toJson([{ id: 1, name: 'Alice', active: true }]);
    const parsed = JSON.parse(json);
    expect(parsed).toEqual([{ id: 1, name: 'Alice', active: true }]);
  });

  test('handles nested objects', () => {
    const json = toJson([{ id: 1, meta: { tags: ['a', 'b'] } }]);
    const parsed = JSON.parse(json);
    expect(parsed[0].meta.tags).toEqual(['a', 'b']);
  });

  test('handles empty array', () => {
    expect(JSON.parse(toJson([]))).toEqual([]);
  });
});

describe('toXlsx (SpreadsheetML)', () => {
  test('generates valid XML with headers', () => {
    const xml = toXlsx([{ id: 1, name: 'Alice' }]);
    expect(xml).toContain('<?xml version="1.0"?>');
    expect(xml).toContain('<Workbook');
    expect(xml).toContain('id');
    expect(xml).toContain('Alice');
    expect(xml).toContain('ss:Type="Number"');
  });

  test('numbers use Number type', () => {
    const xml = toXlsx([{ count: 42 }]);
    expect(xml).toContain('ss:Type="Number"');
    expect(xml).toContain('>42<');
  });

  test('booleans use Boolean type', () => {
    const xml = toXlsx([{ active: true }]);
    expect(xml).toContain('ss:Type="Boolean"');
  });

  test('returns empty string for empty records', () => {
    expect(toXlsx([])).toBe('');
  });
});

describe('downloadData (browser API integration)', () => {
  test('empty records does nothing without document', () => {
    // Return safely when document is unavailable.
    expect(() => downloadData([], 'users', 'csv')).not.toThrow();
  });

  test('downloads genuine .xlsx and .pdf blobs with proper extensions and MIME types', async () => {
    const origDocument = Object.getOwnPropertyDescriptor(globalThis, 'document');
    const origCreateObjectUrl = Object.getOwnPropertyDescriptor(URL, 'createObjectURL');
    const origRevokeObjectUrl = Object.getOwnPropertyDescriptor(URL, 'revokeObjectURL');
    const downloads: Array<{ filename: string; blob: Blob }> = [];
    let currentBlob: Blob | undefined;

    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        createElement: () => ({
          href: '',
          download: '',
          click() {
            if (currentBlob) {
              downloads.push({ filename: this.download, blob: currentBlob });
            }
          },
        }),
      },
    });
    Object.defineProperty(URL, 'createObjectURL', {
      configurable: true,
      value: (blob: Blob) => {
        currentBlob = blob;
        return 'blob:mock-url';
      },
    });
    Object.defineProperty(URL, 'revokeObjectURL', {
      configurable: true,
      value: () => {},
    });

    try {
      const rows = [{ id: 1, name: 'Ada Lovelace', active: true }];
      downloadData(rows, 'users', 'xlsx');
      downloadData(rows, 'users', 'pdf');

      expect(downloads).toHaveLength(2);
      const xlsxDownload = downloads[0];
      const pdfDownload = downloads[1];
      if (!xlsxDownload || !pdfDownload) throw new Error('Missing expected downloads');
      expect(xlsxDownload.filename).toBe('users_export.xlsx');
      expect(xlsxDownload.blob.type).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
      const xlsxHeader = new Uint8Array(await xlsxDownload.blob.arrayBuffer()).slice(0, 4);
      expect(Array.from(xlsxHeader)).toEqual([0x50, 0x4b, 0x03, 0x04]);

      expect(pdfDownload.filename).toBe('users_export.pdf');
      expect(pdfDownload.blob.type).toBe('application/pdf');
      const pdfPrefix = new TextDecoder().decode(new Uint8Array(await pdfDownload.blob.arrayBuffer()).slice(0, 8));
      expect(pdfPrefix).toBe('%PDF-1.4');
    } finally {
      if (origDocument) Object.defineProperty(globalThis, 'document', origDocument);
      else Reflect.deleteProperty(globalThis, 'document');
      if (origCreateObjectUrl) Object.defineProperty(URL, 'createObjectURL', origCreateObjectUrl);
      if (origRevokeObjectUrl) Object.defineProperty(URL, 'revokeObjectURL', origRevokeObjectUrl);
    }
  });
});

describe('toXlsxBytes (genuine OOXML PKZIP)', () => {
  test('produces a valid OOXML archive containing required entries and round-trips via ExcelJS', async () => {
    const records = [
      { id: 1, name: 'Alice & Bob <Admin>', score: 98.5, active: true, meta: { role: 'owner' } },
      { id: 2, name: '  Spaced  ', score: 42, active: false, meta: null },
    ];
    const bytes = toXlsxBytes(records, { sheetName: 'Users/List*2026' });

    // PKZIP signature & required OOXML filenames
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    const latinText = new TextDecoder('latin1').decode(bytes);
    for (const part of [
      '[Content_Types].xml',
      '_rels/.rels',
      'xl/workbook.xml',
      'xl/_rels/workbook.xml.rels',
      'xl/styles.xml',
      'xl/worksheets/sheet1.xml',
    ]) {
      expect(latinText).toContain(part);
    }

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer as ArrayBuffer);
    const sheet = wb.worksheets[0];
    expect(sheet?.name).toBe('Users_List_2026');
    expect(sheet?.getCell('A1').value).toBe('id');
    expect(sheet?.getCell('B1').value).toBe('name');
    expect(sheet?.getCell('A2').value).toBe(1);
    expect(sheet?.getCell('B2').value).toBe('Alice & Bob <Admin>');
    expect(sheet?.getCell('C2').value).toBe(98.5);
    expect(sheet?.getCell('D2').value).toBe(true);
    expect(sheet?.getCell('E2').value).toBe('{"role":"owner"}');
    expect(sheet?.getCell('B3').value).toBe('  Spaced  ');
    expect(sheet?.getCell('D3').value).toBe(false);
  });

  test('supports empty records and >26 columns (AA, AB)', async () => {
    const emptyBytes = toXlsxBytes([]);
    const emptyWb = new ExcelJS.Workbook();
    await emptyWb.xlsx.load(emptyBytes.slice().buffer as ArrayBuffer);
    expect(emptyWb.worksheets).toHaveLength(1);

    const wideRow: Record<string, unknown> = {};
    for (let i = 0; i < 28; i += 1) {
      wideRow[`col_${i}`] = i;
    }
    const wideBytes = toXlsxBytes([wideRow]);
    const wideWb = new ExcelJS.Workbook();
    await wideWb.xlsx.load(wideBytes.slice().buffer as ArrayBuffer);
    expect(wideWb.worksheets[0]?.getCell('AA2').value).toBe(26);
    expect(wideWb.worksheets[0]?.getCell('AB2').value).toBe(27);
  });
});

describe('toPdfBytes (PDF 1.4)', () => {
  test('generates valid %PDF-1.4 document with xref, escaping, and multi-page pagination', () => {
    const records = Array.from({ length: 65 }, (_, idx) => ({
      id: idx + 1,
      name: `Item (${idx + 1}) \\ test`,
      status: idx % 2 === 0 ? 'Active' : 'Paused',
    }));
    const bytes = toPdfBytes(records, { title: 'Audit (Report) \\ 2026' });
    const pdfText = new TextDecoder('latin1').decode(bytes);

    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdfText.endsWith('%%EOF\n')).toBe(true);
    expect(pdfText).toContain('/Type /Catalog');
    expect(pdfText).toContain('/Type /Pages');
    expect(pdfText).toContain('/Count 2');
    expect(pdfText).toContain('Audit \\(Report\\) \\\\ 2026');
    expect(pdfText).toContain('Item \\(1\\) \\\\ test');
    expect(pdfText).toContain('Page 1 / 2');
    expect(pdfText).toContain('Page 2 / 2');
    expect(pdfText).toContain('xref\n0 ');

    const emptyPdf = new TextDecoder('latin1').decode(toPdfBytes([]));
    expect(emptyPdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(emptyPdf).toContain('No records to export');
  });

  test('renders CJK text with STSong-Light UniGB-UTF16-H <FEFF...> hex strings and derives union of sparse row keys', () => {
    const records: Record<string, unknown>[] = [
      { id: 1, title: '中文报表测试' },
      { id: 2, extraCol: '扩展列长文本用于触发省略号截断验证…' },
    ];
    const bytes = toPdfBytes(records, { title: '季度财务汇总 2026' });
    const pdfText = new TextDecoder('latin1').decode(bytes);

    expect(pdfText.startsWith('%PDF-1.4\n')).toBe(true);
    expect(pdfText).toContain('/STSong-Light');
    expect(pdfText).toContain('/UniGB-UTF16-H');
    // "中文报表测试" UTF-16BE with BOM: FEFF 4E2D 6587 62A5 8868 6D4B 8BD5
    expect(pdfText).toContain('<FEFF4E2D658762A588686D4B8BD5>');
    expect(pdfText).toContain('extraCol');
    expect(pdfText).not.toContain('(??????)');
  });

  test('supports Letter landscape dimensions and encodes WinAnsi € / … without CIDFont overhead', () => {
    const bytes = toPdfBytes([{ id: 1, price: '€12.50…' }], {
      title: 'Summary €2026',
      pageSize: 'Letter',
      orientation: 'landscape',
    });
    const pdfText = new TextDecoder('latin1').decode(bytes);

    expect(pdfText).toContain('/MediaBox [0 0 792.00 612.00]');
    expect(pdfText).not.toContain('/STSong-Light');
    // WHATWG TextDecoder('latin1') maps to windows-1252, decoding raw WinAnsi bytes 0x80 -> € and 0x85 -> ….
    expect(pdfText).toContain('(€12.50…)');
    expect(pdfText).toContain('(Summary €2026)');
    expect(bytes.includes(0x80)).toBe(true);
    expect(bytes.includes(0x85)).toBe(true);
  });
});

describe('Wave 1C CSV & OOXML regressions', () => {
  test('parseCSV strips leading UTF-8 BOM and hardens formula injection while keeping numeric negatives raw', () => {
    expect(parseCSV('\uFEFFid,name\n1,Alice')).toEqual([
      ['id', 'name'],
      ['1', 'Alice'],
    ]);
    expect(escapeCsvField('  =HYPERLINK("http://evil")')).toBe('"\'  =HYPERLINK(""http://evil"")"');
    expect(escapeCsvField('-SUM(A1:A2)')).toBe("'-SUM(A1:A2)");
    expect(escapeCsvField('  +cmd')).toBe("'  +cmd");
    expect(escapeCsvField('\tcmd')).toBe("'\tcmd");

    const csv = toCsv([
      { id: 1, balance: -42.5, formula: '  -1+1' },
      { id: 2, lateKey: 'present' },
    ]);
    expect(parseCSV('\uFEFF' + csv)).toEqual([
      ['id', 'balance', 'formula', 'lateKey'],
      ['1', '-42.5', "'  -1+1", ''],
      ['2', '', '', 'present'],
    ]);
  });

  test('toXlsx and toXlsxBytes preserve Emoji & CJK Extension B surrogate pairs, DEFLATE compress, and union sparse keys', async () => {
    const records: Record<string, unknown>[] = [
      { id: 1, label: 'Launch 🚀 & CJK Ext-B 𠀀' },
      { id: 2, extra: '𪚥🌟' },
    ];
    const xml = toXlsx(records);
    expect(xml).toContain('Launch 🚀 &amp; CJK Ext-B 𠀀');
    expect(xml).toContain('extra');
    expect(xml).toContain('𪚥🌟');

    const bytes = toXlsxBytes(records);
    // PKZIP local file header offset 8 = compression method (8 = DEFLATE)
    const compressionMethod = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(8, true);
    expect(compressionMethod).toBe(8);

    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(bytes.slice().buffer as ArrayBuffer);
    const sheet = wb.worksheets[0];
    expect(sheet?.getCell('A1').value).toBe('id');
    expect(sheet?.getCell('B1').value).toBe('label');
    expect(sheet?.getCell('C1').value).toBe('extra');
    expect(sheet?.getCell('B2').value).toBe('Launch 🚀 & CJK Ext-B 𠀀');
    expect(sheet?.getCell('C3').value).toBe('𪚥🌟');
  });

  test('preserves quoted empty rows in CSV import, rejects stray unquoted quotes, enforces maxRows, and hardens PDF edge cases', () => {
    expect(parseImportRows('col\n""\nfoo', 'a.csv', 'csv')).toEqual([
      { col: '' },
      { col: 'foo' },
    ]);
    expect(parseDelimitedRows('a"b,c', { strictQuotes: true }).hasError).toBe(true);
    expect(() => parseImportRows('col\na"b', 'a.csv', 'csv')).toThrow();
    expect(parseDelimitedRows('a\nb\nc', { maxRows: 2 })).toEqual({
      rows: [['a'], ['b']],
      hasError: false,
      truncated: true,
    });

    const nanPdf = new TextDecoder('latin1').decode(
      toPdfBytes([{ a: 1, c1: '\u0080ok' }], { fontSize: Number.NaN, margin: Number.NaN }),
    );
    expect(nanPdf.startsWith('%PDF-1.4\n')).toBe(true);
    expect(nanPdf).not.toContain('NaN');
    expect(nanPdf).toContain('(a)');
    expect(nanPdf).toContain('(ok)');
    expect(nanPdf).not.toContain('€ok');

    const emptyKeysPdf = new TextDecoder('latin1').decode(
      toPdfBytes(Array.from({ length: 65 }, () => ({}))),
    );
    expect(emptyKeysPdf).toContain('/Count 1');
    expect(emptyKeysPdf).toContain('No records to export');
  });
});
