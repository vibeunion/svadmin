/**
 * Enterprise `AutoTable` Deep Ergonomics (`@svadmin/ui` — Horizon-8 `h8-5`):
 * 1. Cursor Pagination Stack (`createCursorPaginationController`) with filter/sort reset guard;
 * 2. Zero-Reflow Offscreen `<canvas>` Column Auto-Fit (`autoMeasureColumnWidths`);
 * 3. Multi-Level Group Subtotal + Grand Total Row Flattener (`buildGroupedSubtotalRows` with Kahan sum);
 * 4. Native `CompressionStream('deflate-raw')` Shareable View Permalinks (`encodeCompressedTableViewPermalink` / `decodeCompressedTableViewPermalink`).
 */

export interface CursorPaginationSnapshot {
  readonly currentCursor: string | null;
  readonly nextCursor: string | null;
  readonly historyStack: readonly (string | null)[];
  readonly pageIndex: number;
  readonly canGoPrevious: boolean;
  readonly canGoNext: boolean;
}

export interface CursorPaginationController {
  getSnapshot(): CursorPaginationSnapshot;
  setNextCursor(nextToken: string | null | undefined): CursorPaginationSnapshot;
  goNext(): CursorPaginationSnapshot;
  goPrevious(): CursorPaginationSnapshot;
  /** Resets cursor history stack whenever filter, search, or sort query signature changes. */
  syncQuerySignature(signature: string): boolean;
  reset(): CursorPaginationSnapshot;
}

export function createCursorPaginationController(initialQuerySignature = ''): CursorPaginationController {
  let currentCursor: string | null = null;
  let nextCursor: string | null = null;
  let historyStack: Array<string | null> = [];
  let lastSignature = initialQuerySignature;

  function snapshot(): CursorPaginationSnapshot {
    return {
      currentCursor,
      nextCursor,
      historyStack: [...historyStack],
      pageIndex: historyStack.length + 1,
      canGoPrevious: historyStack.length > 0,
      canGoNext: typeof nextCursor === 'string' && nextCursor.length > 0,
    };
  }

  function reset(): CursorPaginationSnapshot {
    currentCursor = null;
    nextCursor = null;
    historyStack = [];
    return snapshot();
  }

  return {
    getSnapshot: snapshot,
    setNextCursor(nextToken: string | null | undefined): CursorPaginationSnapshot {
      nextCursor = typeof nextToken === 'string' && nextToken.trim().length > 0 ? nextToken.trim() : null;
      return snapshot();
    },
    goNext(): CursorPaginationSnapshot {
      if (!nextCursor) return snapshot();
      historyStack.push(currentCursor);
      currentCursor = nextCursor;
      nextCursor = null;
      return snapshot();
    },
    goPrevious(): CursorPaginationSnapshot {
      if (historyStack.length === 0) return snapshot();
      const prev = historyStack.pop() ?? null;
      nextCursor = currentCursor;
      currentCursor = prev;
      return snapshot();
    },
    syncQuerySignature(signature: string): boolean {
      if (signature === lastSignature) return false;
      lastSignature = signature;
      reset();
      return true;
    },
    reset,
  };
}

export interface AutoMeasureColumnSpec {
  readonly key: string;
  readonly label: string;
  readonly minWidth?: number;
  readonly maxWidth?: number;
  readonly hasSortOrFilterIcon?: boolean;
  readonly formatValue?: (raw: unknown, row: Readonly<Record<string, unknown>>) => string;
}

export interface AutoMeasureColumnWidthsOptions {
  readonly font?: string;
  readonly headerFont?: string;
  readonly sampleLimit?: number;
  readonly horizontalPaddingPx?: number;
  readonly iconAllowancePx?: number;
  readonly defaultMinWidth?: number;
  readonly defaultMaxWidth?: number;
}

function estimateTextWidthFallback(text: string, isBold = false): number {
  let width = 0;
  for (const ch of text) {
    const code = ch.codePointAt(0) ?? 0;
    // CJK Unified Ideographs & full-width glyphs occupy ~13.5px at 13px sans-serif
    const isWide =
      (code >= 0x2e80 && code <= 0x9fff) ||
      (code >= 0xac00 && code <= 0xd7af) ||
      (code >= 0xff00 && code <= 0xffef);
    width += isWide ? 13.5 : 7.4;
  }
  return Math.ceil(width * (isBold ? 1.06 : 1));
}

function createTextWidthMeasurer(font: string, isBold: boolean): (text: string) => number {
  if (typeof document !== 'undefined') {
    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = font;
        return (text: string) => Math.ceil(ctx.measureText(text).width);
      }
    } catch {
      // Fall back to deterministic character width estimator in non-Canvas environments
    }
  }
  return (text: string) => estimateTextWidthFallback(text, isBold);
}

/**
 * Computes optimal pixel column widths across sampled dataset rows using offscreen Canvas
 * `measureText()` (zero synchronous DOM `scrollWidth` layout reflow).
 */
export function autoMeasureColumnWidths(
  columns: readonly AutoMeasureColumnSpec[],
  rows: readonly Readonly<Record<string, unknown>>[],
  options: AutoMeasureColumnWidthsOptions = {},
): Record<string, number> {
  const font = options.font ?? '400 13px system-ui, -apple-system, sans-serif';
  const headerFont = options.headerFont ?? '600 12px system-ui, -apple-system, sans-serif';
  const sampleLimit = Math.max(1, options.sampleLimit ?? 1000);
  const padPx = options.horizontalPaddingPx ?? 28;
  const iconPx = options.iconAllowancePx ?? 22;
  const defaultMin = options.defaultMinWidth ?? 64;
  const defaultMax = options.defaultMaxWidth ?? 520;

  const measureCell = createTextWidthMeasurer(font, false);
  const measureHeader = createTextWidthMeasurer(headerFont, true);
  const sampled = rows.length > sampleLimit ? rows.slice(0, sampleLimit) : rows;
  const result: Record<string, number> = {};

  for (const col of columns) {
    const minW = Math.max(36, col.minWidth ?? defaultMin);
    const maxW = Math.max(minW, col.maxWidth ?? defaultMax);
    let widest = measureHeader(col.label) + padPx + (col.hasSortOrFilterIcon ? iconPx : 0);

    for (const row of sampled) {
      const raw = row[col.key];
      const str = col.formatValue
        ? col.formatValue(raw, row)
        : raw === null || raw === undefined
          ? ''
          : String(raw);
      if (!str) continue;
      const candidate = measureCell(str.length > 160 ? str.slice(0, 160) : str) + padPx;
      if (candidate > widest) {
        widest = candidate;
        if (widest >= maxW) break;
      }
    }
    result[col.key] = Math.min(maxW, Math.max(minW, Math.ceil(widest)));
  }

  return result;
}

export type GroupedTableVirtualRow<TRecord extends Readonly<Record<string, unknown>> = Readonly<Record<string, unknown>>> =
  | {
      readonly kind: 'group-header';
      readonly key: string;
      readonly level: number;
      readonly groupField: string;
      readonly groupValue: string;
      readonly count: number;
    }
  | {
      readonly kind: 'data-row';
      readonly key: string;
      readonly level: number;
      readonly rowIndex: number;
      readonly record: TRecord;
    }
  | {
      readonly kind: 'group-subtotal';
      readonly key: string;
      readonly level: number;
      readonly groupField: string;
      readonly groupValue: string;
      readonly count: number;
      readonly totals: Readonly<Record<string, number>>;
    }
  | {
      readonly kind: 'grand-total';
      readonly key: string;
      readonly count: number;
      readonly totals: Readonly<Record<string, number>>;
    };

function kahanSumColumn(rows: readonly Readonly<Record<string, unknown>>[], field: string): number {
  let sum = 0;
  let c = 0;
  for (const r of rows) {
    const raw = r[field];
    const num = typeof raw === 'number' ? raw : typeof raw === 'string' && raw.trim() !== '' ? Number(raw) : NaN;
    if (!Number.isFinite(num)) continue;
    const y = num - c;
    const t = sum + y;
    c = t - sum - y;
    sum = t;
  }
  return Number(sum.toFixed(6));
}

function computeTotalsMap(
  rows: readonly Readonly<Record<string, unknown>>[],
  numericFields: readonly string[],
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const field of numericFields) {
    out[field] = kahanSumColumn(rows, field);
  }
  return out;
}

/**
 * Flattens multi-level grouped dataset records into a discriminated virtual row stream
 * containing `group-header`, `data-row`, `group-subtotal` (per group level), and `grand-total`.
 */
export function buildGroupedSubtotalRows<TRecord extends Readonly<Record<string, unknown>>>(
  rows: readonly TRecord[],
  options: {
    readonly groupBy: readonly string[];
    readonly numericFields: readonly string[];
    readonly rowKeyField?: string;
    readonly collapsedGroupKeys?: ReadonlySet<string>;
    readonly includeGrandTotal?: boolean;
  },
): readonly GroupedTableVirtualRow<TRecord>[] {
  const { groupBy, numericFields, rowKeyField = 'id', collapsedGroupKeys, includeGrandTotal = true } = options;
  if (groupBy.length === 0) {
    const flat: GroupedTableVirtualRow<TRecord>[] = rows.map((record, idx) => ({
      kind: 'data-row',
      key: `row:${String(record[rowKeyField] ?? idx)}`,
      level: 0,
      rowIndex: idx,
      record,
    }));
    if (includeGrandTotal && rows.length > 0) {
      flat.push({
        kind: 'grand-total',
        key: 'grand-total',
        count: rows.length,
        totals: computeTotalsMap(rows, numericFields),
      });
    }
    return flat;
  }

  const out: GroupedTableVirtualRow<TRecord>[] = [];
  let runningIndex = 0;

  function emitLevel(subset: readonly TRecord[], depth: number, prefixKey: string): void {
    const field = groupBy[depth];
    if (!field) {
      for (const rec of subset) {
        const idx = runningIndex++;
        out.push({
          kind: 'data-row',
          key: `row:${String(rec[rowKeyField] ?? idx)}`,
          level: depth,
          rowIndex: idx,
          record: rec,
        });
      }
      return;
    }

    const buckets = new Map<string, TRecord[]>();
    for (const rec of subset) {
      const gVal = String(rec[field] ?? '—');
      const arr = buckets.get(gVal);
      if (arr) arr.push(rec);
      else buckets.set(gVal, [rec]);
    }

    for (const [gVal, bucketRows] of buckets.entries()) {
      const groupKey = `${prefixKey}${field}=${gVal}`;
      out.push({
        kind: 'group-header',
        key: `hdr:${groupKey}`,
        level: depth,
        groupField: field,
        groupValue: gVal,
        count: bucketRows.length,
      });
      if (!collapsedGroupKeys?.has(groupKey)) {
        emitLevel(bucketRows, depth + 1, `${groupKey}/`);
        out.push({
          kind: 'group-subtotal',
          key: `sub:${groupKey}`,
          level: depth,
          groupField: field,
          groupValue: gVal,
          count: bucketRows.length,
          totals: computeTotalsMap(bucketRows, numericFields),
        });
      }
    }
  }

  emitLevel(rows, 0, '');
  if (includeGrandTotal && rows.length > 0) {
    out.push({
      kind: 'grand-total',
      key: 'grand-total',
      count: rows.length,
      totals: computeTotalsMap(rows, numericFields),
    });
  }
  return out;
}

export interface ShareableTableViewState {
  readonly filters?: Readonly<Record<string, unknown>>;
  readonly sorters?: readonly { readonly field: string; readonly order: 'asc' | 'desc' }[];
  readonly columnOrder?: readonly string[];
  readonly columnWidths?: Readonly<Record<string, number>>;
  readonly density?: 'compact' | 'default' | 'comfortable';
  readonly groupBy?: readonly string[];
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/gu, '-').replace(/\//gu, '_').replace(/=+$/u, '');
}

function base64UrlToBytes(token: string): Uint8Array<ArrayBuffer> {
  const padded = token.replace(/-/gu, '+').replace(/_/gu, '/') + '==='.slice((token.length + 3) % 4);
  const binary = atob(padded);
  const out = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function collectStreamBytes(stream: ReadableStream<Uint8Array>): Promise<Uint8Array> {
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      total += value.byteLength;
    }
  }
  const merged = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return merged;
}

/**
 * Compresses a table view snapshot (`filters`, `sorters`, `columnOrder`, `columnWidths`, `density`, `groupBy`)
 * into a URL-safe `v1.<codec>.<base64url>` permalink token using native `CompressionStream('deflate-raw')`.
 */
export async function encodeCompressedTableViewPermalink(state: ShareableTableViewState): Promise<string> {
  const payloadBytes = new TextEncoder().encode(JSON.stringify({ v: 1, ...state }));
  if (typeof CompressionStream === 'function') {
    const cs = new CompressionStream('deflate-raw');
    const writer = cs.writable.getWriter();
    void writer.write(payloadBytes);
    void writer.close();
    const compressed = await collectStreamBytes(cs.readable);
    return `v1.d.${bytesToBase64Url(compressed)}`;
  }
  return `v1.r.${bytesToBase64Url(payloadBytes)}`;
}

/**
 * Decodes a `v1.<codec>.<base64url>` shareable view permalink and silently prunes unknown/removed
 * column keys against `allowedColumnKeys` so stale links never crash table rendering.
 */
export async function decodeCompressedTableViewPermalink(
  token: string,
  options: { readonly allowedColumnKeys?: ReadonlySet<string> | readonly string[] } = {},
): Promise<ShareableTableViewState | null> {
  try {
    const parts = token.trim().split('.');
    if (parts.length !== 3 || parts[0] !== 'v1' || !parts[2]) return null;
    const codec = parts[1];
    const rawBytes = base64UrlToBytes(parts[2]);
    let jsonBytes: Uint8Array;

    if (codec === 'd') {
      if (typeof DecompressionStream !== 'function') return null;
      const ds = new DecompressionStream('deflate-raw');
      const writer = ds.writable.getWriter();
      void writer.write(rawBytes);
      void writer.close();
      jsonBytes = await collectStreamBytes(ds.readable);
    } else if (codec === 'r') {
      jsonBytes = rawBytes;
    } else {
      return null;
    }

    const parsed: unknown = JSON.parse(new TextDecoder().decode(jsonBytes));
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return null;
    const rec = parsed as Record<string, unknown>;
    if (rec['v'] !== 1) return null;

    const allowed = options.allowedColumnKeys ? new Set(options.allowedColumnKeys) : null;
    const allowKey = (k: string) => (allowed ? allowed.has(k) : true);

    const filters: Record<string, unknown> = {};
    if (rec['filters'] && typeof rec['filters'] === 'object' && !Array.isArray(rec['filters'])) {
      for (const [k, v] of Object.entries(rec['filters'] as Record<string, unknown>)) {
        if (allowKey(k)) filters[k] = v;
      }
    }

    const sorters = Array.isArray(rec['sorters'])
      ? (rec['sorters'] as unknown[])
          .filter(
            (s): s is { field: string; order: 'asc' | 'desc' } =>
              Boolean(s) &&
              typeof s === 'object' &&
              typeof (s as { field?: unknown }).field === 'string' &&
              ((s as { order?: unknown }).order === 'asc' || (s as { order?: unknown }).order === 'desc') &&
              allowKey((s as { field: string }).field),
          )
      : undefined;

    const columnOrder = Array.isArray(rec['columnOrder'])
      ? (rec['columnOrder'] as unknown[]).filter((k): k is string => typeof k === 'string' && allowKey(k))
      : undefined;

    const columnWidths: Record<string, number> = {};
    if (rec['columnWidths'] && typeof rec['columnWidths'] === 'object' && !Array.isArray(rec['columnWidths'])) {
      for (const [k, w] of Object.entries(rec['columnWidths'] as Record<string, unknown>)) {
        if (allowKey(k) && typeof w === 'number' && Number.isFinite(w) && w > 0) {
          columnWidths[k] = w;
        }
      }
    }

    const density =
      rec['density'] === 'compact' || rec['density'] === 'default' || rec['density'] === 'comfortable'
        ? rec['density']
        : undefined;

    const groupBy = Array.isArray(rec['groupBy'])
      ? (rec['groupBy'] as unknown[]).filter((k): k is string => typeof k === 'string' && allowKey(k))
      : undefined;

    return {
      ...(Object.keys(filters).length > 0 ? { filters } : {}),
      ...(sorters ? { sorters } : {}),
      ...(columnOrder ? { columnOrder } : {}),
      ...(Object.keys(columnWidths).length > 0 ? { columnWidths } : {}),
      ...(density ? { density } : {}),
      ...(groupBy ? { groupBy } : {}),
    };
  } catch {
    return null;
  }
}
