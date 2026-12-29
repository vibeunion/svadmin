import { strFromU8, unzipSync } from 'fflate';
import {
  buildStyledMultiSheetXlsxBytes,
  createAutoRowSpanResolver,
  createBusinessDateRangePresets,
  parseBatchPastedSelectTokens,
  utcIsoToZonedDateTime,
  type AutoTableCellSpanContext,
} from '@svadmin/ui';

/**
 * Horizon-5 P1 企业级组件实验台（V8）数据模型：
 * 多表样式化 .xlsx 导出、声明式层级 autoRowSpan、批量粘贴分词与跨时区业务区间预设。
 */
export const V8_ORDER_ROWS: ReadonlyArray<Record<string, unknown>> = [
  { id: 'row-1', region: 'APAC', team: 'Platform', sku: 'SKU-CORE-01', revenue: 1850.5, margin: 38.5 },
  { id: 'row-2', region: 'APAC', team: 'Platform', sku: 'SKU-EDGE-02', revenue: 920.25, margin: 31.2 },
  { id: 'row-3', region: 'APAC', team: 'Data', sku: 'SKU-HUB-03', revenue: 1240, margin: 42.1 },
  { id: 'row-4', region: 'EMEA', team: 'Platform', sku: 'SKU-CORE-01', revenue: 760.4, margin: 28.7 },
];

export const V8_EXPORT_FIELDS = [
  { key: 'region', label: 'Region', type: 'text' },
  { key: 'team', label: 'Team', type: 'text' },
  { key: 'sku', label: 'SKU', type: 'text' },
  { key: 'revenue', label: 'Revenue', type: 'currency' },
  { key: 'margin', label: 'Margin', type: 'percent' },
] as const;

export interface V8XlsxArtifact {
  readonly bytes: Uint8Array;
  readonly byteLength: number;
  readonly magicHex: string;
  readonly sheetNames: readonly string[];
  readonly mergeRanges: readonly string[];
  readonly formulas: readonly string[];
}

function toHexByte(value: number): string {
  return value.toString(16).padStart(2, '0').toUpperCase();
}

export function buildV8XlsxArtifact(): V8XlsxArtifact {
  const rowSpanResolver = createAutoRowSpanResolver(['region', 'team']);
  const bytes = buildStyledMultiSheetXlsxBytes({
    sheets: [
      {
        sheetName: 'Revenue Ledger',
        rows: V8_ORDER_ROWS,
        fields: V8_EXPORT_FIELDS,
        cellSpan: rowSpanResolver,
        summaryColumns: [
          { key: 'revenue', type: 'sum' },
          { key: 'margin', type: 'avg', precision: 2 },
        ],
      },
      {
        sheetName: 'Region Notes',
        rows: [
          { region: 'APAC', note: 'Priority fulfillment hub' },
          { region: 'EMEA', note: 'Pending warehouse audit' },
        ],
        fields: [
          { key: 'region', label: 'Region', type: 'text' },
          { key: 'note', label: 'Note', type: 'text' },
        ],
      },
    ],
  });
  const archiveText = Object.values(unzipSync(bytes))
    .map((entry) => strFromU8(entry))
    .join('\n');
  const magicHex = [bytes[0] ?? 0, bytes[1] ?? 0, bytes[2] ?? 0, bytes[3] ?? 0]
    .map((byte) => `0x${toHexByte(byte)}`)
    .join(' ');
  const sheetNames = [...archiveText.matchAll(/<sheet name="([^"]+)"/gu)].map((match) => match[1] ?? '');
  const mergeRanges = [...archiveText.matchAll(/<mergeCell ref="([^"]+)"\/>/gu)].map((match) => match[1] ?? '');
  const formulas = [...archiveText.matchAll(/<f>([^<]+)<\/f>/gu)].map((match) => match[1] ?? '');
  return {
    bytes,
    byteLength: bytes.byteLength,
    magicHex,
    sheetNames,
    mergeRanges,
    formulas,
  };
}

export interface V8HierarchySpanInfo {
  readonly rowIndex: number;
  readonly regionRowSpan: number;
  readonly teamRowSpan: number;
  readonly teamCovered: boolean;
}

export function computeV8HierarchySpans(): readonly V8HierarchySpanInfo[] {
  const resolver = createAutoRowSpanResolver(['region', 'team']);
  const data = V8_ORDER_ROWS.map((row) => ({ ...row }));
  const fieldDef = { key: 'region', label: 'Region', type: 'text' as const };
  return data.map((record, rowIndex) => {
    const baseCtx: AutoTableCellSpanContext = { field: fieldDef, record, rowIndex, data };
    const regionSpan = resolver({ ...baseCtx, field: fieldDef });
    const teamSpan = resolver({ ...baseCtx, field: { ...fieldDef, key: 'team', label: 'Team' } });
    return {
      rowIndex,
      regionRowSpan: regionSpan?.rowSpan ?? 1,
      teamRowSpan: teamSpan?.rowSpan ?? 1,
      teamCovered: teamSpan?.rowSpan === 0,
    };
  });
}

export const V8_SKU_OPTIONS = [
  { label: 'Singapore Core', value: 'sg-core' },
  { label: 'Tokyo Edge', value: 'tyo-edge' },
  { label: 'Frankfurt Hub', value: 'fra-hub' },
  { label: 'Disabled Node', value: 'disabled-node', disabled: true },
] as const;

export const V8_PASTE_SAMPLE_TEXT = 'Singapore Core\ntyo-edge; Disabled Node\tcustom-branch\nsg-core';

export interface V8BatchPastePreview {
  readonly matchedValues: readonly (string | number)[];
  readonly addedValues: readonly (string | number)[];
  readonly unmatchedTokens: readonly string[];
  readonly nextSelected: readonly (string | number)[];
}

export function previewV8BatchPaste(rawText: string, selectedValues: readonly (string | number)[]): V8BatchPastePreview {
  const parsed = parseBatchPastedSelectTokens({
    rawText,
    existingOptions: V8_SKU_OPTIONS,
    selectedValues,
    isMultiple: true,
    allowCreate: true,
    maxCount: 4,
  });
  if (!parsed) {
    return { matchedValues: [], addedValues: [], unmatchedTokens: [], nextSelected: selectedValues };
  }
  return {
    matchedValues: parsed.matchedValues,
    addedValues: parsed.added.map((item) => item.value),
    unmatchedTokens: parsed.unmatched,
    nextSelected: parsed.nextSelected,
  };
}

export const V8_TIMEZONES = ['Asia/Shanghai', 'America/New_York', 'UTC'] as const;
export type V8TimezoneId = (typeof V8_TIMEZONES)[number];

export const V8_FISCAL_START_MONTHS = [
  { label: 'January (1月)', value: 1 },
  { label: 'April (4月)', value: 4 },
  { label: 'July (7月)', value: 7 },
  { label: 'October (10月)', value: 10 },
] as const;

export const V8_REFERENCE_UTC = '2026-05-20T08:00:00Z';

export type V8FiscalStartMonth = (typeof V8_FISCAL_START_MONTHS)[number]['value'];

export function resolveV8ZonedWallClock(timeZone: V8TimezoneId): string {
  return utcIsoToZonedDateTime(V8_REFERENCE_UTC, timeZone, { includeOffset: true }) ?? V8_REFERENCE_UTC;
}

export function resolveV8BusinessRangePresets(
  timeZone: V8TimezoneId,
  fiscalYearStartMonth: V8FiscalStartMonth,
  locale: 'en' | 'zh',
): ReadonlyArray<{ readonly label: string; readonly start: string; readonly end: string }> {
  const presets = createBusinessDateRangePresets({
    referenceDate: V8_REFERENCE_UTC,
    timeZone,
    fiscalYearStartMonth,
    locale,
  });
  return presets.map((preset) => ({
    label: preset.label,
    start: preset.value.start,
    end: preset.value.end,
  }));
}
