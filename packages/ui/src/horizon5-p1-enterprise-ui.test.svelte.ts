import { describe, expect, it, vi } from 'vitest';
import { flushSync, mount, unmount } from 'svelte';
import { strFromU8, unzipSync } from 'fflate';
import type { FieldDefinition } from '@svadmin/core';
import RichSelect from './components/RichSelect.svelte';
import ProForm from './components/pro-form/ProForm.svelte';
import ProFormList from './components/pro-form/ProFormList.svelte';
import ProFormDependency from './components/pro-form/ProFormDependency.svelte';
import { computeCellSpanMatrix } from './components/auto-table-enhancements.js';
import {
  buildCollapsibleRowGroups,
  buildStyledMultiSheetXlsxBytes,
  computeOverlayPlacement,
  createAutoRowSpanResolver,
  createBusinessDateRangePresets,
  getTimeZoneOffsetMinutes,
  observeDualOverlayGeometry,
  parseBatchPastedSelectTokens,
  resolveShadowAwarePopupContainer,
  serializeTableExportXlsx,
  utcIsoToZonedDateTime,
  zonedDateTimeToUtcIso,
} from './v6-exports.js';

describe('Horizon-5 P1 enterprise UI capabilities', () => {
  it('generates styled multi-sheet OOXML .xlsx bytes with frozen grouped headers, merged cells, number formats, formulas, and formula-injection protection', () => {
    const rowSpanResolver = createAutoRowSpanResolver(['region', 'dept']);
    const rows = [
      { region: 'APAC', dept: 'Platform', owner: '=CMD()', revenue: 1200.5, margin: 35.5, closedAt: '2026-05-10' },
      { region: 'APAC', dept: 'Platform', owner: 'Alice', revenue: 800.25, margin: 40, closedAt: '2026-05-12' },
      { region: 'EMEA', dept: 'Platform', owner: 'Bob', revenue: 500, margin: 25, closedAt: '2026-05-15' },
    ];
    const fields = [
      { key: 'region', label: 'Region', type: 'text' },
      { key: 'dept', label: 'Department', type: 'text' },
      { key: 'owner', label: 'Owner', type: 'text' },
      { key: 'revenue', label: 'Revenue', type: 'currency' },
      { key: 'margin', label: 'Margin', type: 'percent' },
      { key: 'closedAt', label: 'Closed Date', type: 'date' },
    ];

    const bytes = buildStyledMultiSheetXlsxBytes({
      sheets: [
        {
          sheetName: 'Q2 Revenue',
          rows,
          fields,
          columnGroups: [
            { id: 'org', label: 'Organization', children: ['region', 'dept'] },
            { id: 'fin', label: 'Financials', children: ['revenue', 'margin'] },
          ],
          cellSpan: rowSpanResolver,
          summaryColumns: [
            { key: 'revenue', type: 'sum' },
            { key: 'margin', type: 'avg', precision: 2 },
          ],
        },
        {
          sheetName: 'Q2 Revenue', // duplicate name auto-deduplicated to Q2 Revenue_2
          rows: [{ note: 'Audit trail clean 🚀 𠮷' }],
          fields: [{ key: 'note', label: 'Audit Note', type: 'text' }],
        },
      ],
    });

    // PKZIP local header magic signature: 0x50 0x4b 0x03 0x04
    expect(bytes[0]).toBe(0x50);
    expect(bytes[1]).toBe(0x4b);
    expect(bytes[2]).toBe(0x03);
    expect(bytes[3]).toBe(0x04);

    // Decompress DEFLATE PKZIP archive via fflate to inspect OOXML parts
    const entries = unzipSync(bytes);
    const archiveText = Object.values(entries)
      .map((part) => strFromU8(part))
      .join('\n');
    expect(archiveText).toContain('Audit trail clean 🚀 𠮷');
    expect(archiveText).toContain('name="Q2 Revenue" sheetId="1"');
    expect(archiveText).toContain('name="Q2 Revenue_2" sheetId="2"');
    expect(archiveText).toContain('formatCode="#,##0.00"');
    expect(archiveText).toContain('formatCode="0.00%"');
    expect(archiveText).toContain('formatCode="yyyy-mm-dd"');
    // 2-row grouped header frozen pane
    expect(archiveText).toContain('<pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/>');
    // Header group merge A1:B1 and hierarchical body rowSpan merges A3:A4, B3:B4 (Row 5 EMEA Platform must NOT merge into APAC Platform!)
    expect(archiveText).toContain('<mergeCell ref="A1:B1"/>');
    expect(archiveText).toContain('<mergeCell ref="A3:A4"/>');
    expect(archiveText).toContain('<mergeCell ref="B3:B4"/>');
    expect(archiveText).not.toContain('B3:B5');
    // Summary formulas with pre-computed <v>
    expect(archiveText).toContain('<f>SUM(D3:D5)</f><v>2500.75</v>');
    expect(archiveText).toContain('<f>AVERAGE(E3:E5)</f><v>33.5</v>');
    // Formula injection neutralized with leading apostrophe
    expect(archiveText).toContain('&apos;=CMD()');

    const singleBytes = serializeTableExportXlsx({ rows, fields });
    expect(singleBytes.byteLength).toBeGreaterThan(500);
  });

  it('prevents cross-parent bleeding in hierarchical autoRowSpan and builds collapsible row groups with subtotals', () => {
    const data = [
      { id: '1', region: 'North', team: 'Core', amount: 100 },
      { id: '2', region: 'North', team: 'Core', amount: 150 },
      { id: '3', region: 'South', team: 'Core', amount: 200 },
      { id: '4', region: 'South', team: 'Infra', amount: 50 },
    ];
    const fieldsByKey = new Map<string, FieldDefinition>([
      ['region', { key: 'region', label: 'Region', type: 'text' }],
      ['team', { key: 'team', label: 'Team', type: 'text' }],
      ['amount', { key: 'amount', label: 'Amount', type: 'number' }],
    ]);
    const matrix = computeCellSpanMatrix(
      data,
      ['region', 'team', 'amount'],
      fieldsByKey,
      createAutoRowSpanResolver(['region', 'team']),
    );

    expect(matrix.get('0:region')).toEqual({ rowSpan: 2, colSpan: 1, covered: false });
    expect(matrix.get('1:region')?.covered).toBe(true);
    // Even though row 1 and row 2 both have team === 'Core', row 2 belongs to 'South' so team span stops at 2!
    expect(matrix.get('0:team')).toEqual({ rowSpan: 2, colSpan: 1, covered: false });
    expect(matrix.get('2:team')).toBeUndefined();

    const grouped = buildCollapsibleRowGroups(data, {
      groupBy: 'region',
      aggregations: [{ field: 'amount', op: 'sum' }],
      collapsedGroupKeys: ['region:South'],
    });

    // North: 1 header + 2 data rows + 1 subtotal = 4 rows; South (collapsed): 1 header = 1 row -> 5 rows total
    expect(grouped.rows).toHaveLength(5);
    expect(grouped.rows[0]?.__groupMeta?.kind).toBe('group-header');
    expect(grouped.rows[0]?.__groupMeta?.aggregates['amount']).toBe(250);
    expect(grouped.rows[3]?.__groupMeta?.kind).toBe('group-subtotal');
    expect(grouped.rows[4]?.__groupMeta?.collapsed).toBe(true);
    expect(grouped.rows[4]?.__groupMeta?.aggregates['amount']).toBe(250);
  });

  it('splits batch-pasted multi-line / delimited text in RichSelect against existing options and maxCount', () => {
    const options = [
      { label: 'Singapore Core', value: 'sg-core' },
      { label: 'Tokyo Edge', value: 'tyo-edge' },
      { label: 'Frankfurt Hub', value: 'fra-hub' },
      { label: 'Disabled Node', value: 'disabled-node', disabled: true },
    ];

    const parsed = parseBatchPastedSelectTokens({
      rawText: 'singapore core\ntyo-edge, Disabled Node; custom-branch\nsg-core',
      existingOptions: options,
      selectedValues: [],
      isMultiple: true,
      allowCreate: true,
      maxCount: 3,
    });

    expect(parsed).not.toBeNull();
    expect(parsed?.matchedValues).toEqual(['sg-core', 'tyo-edge', 'sg-core']);
    expect(parsed?.added.map((a) => a.value)).toEqual(['custom-branch']);
    expect(parsed?.nextSelected).toEqual(['sg-core', 'tyo-edge', 'custom-branch']);

    const host = document.createElement('div');
    document.body.appendChild(host);
    let latestValue: unknown = [];
    const onBatchPaste = vi.fn();

    const instance = mount(RichSelect, {
      target: host,
      props: {
        mode: 'multiple',
        options,
        value: [],
        onChange: (next: unknown) => {
          latestValue = next;
        },
        onBatchPaste,
      },
    });
    flushSync();

    const trigger = host.querySelector<HTMLElement>('.svadmin-rich-select__trigger');
    expect(trigger).not.toBeNull();

    const pasteEvt = new Event('paste', { bubbles: true, cancelable: true }) as ClipboardEvent;
    Object.defineProperty(pasteEvt, 'clipboardData', {
      value: {
        getData: (type: string) => (type === 'text/plain' ? 'Tokyo Edge\nFRA-HUB' : ''),
      },
    });
    trigger?.dispatchEvent(pasteEvt);
    flushSync();

    expect(pasteEvt.defaultPrevented).toBe(true);
    expect(latestValue).toEqual(['tyo-edge', 'fra-hub']);
    expect(onBatchPaste).toHaveBeenCalledWith({
      matchedValues: ['tyo-edge', 'fra-hub'],
      addedValues: [],
      unmatchedTokens: [],
    });

    void unmount(instance);
    host.remove();
  });

  it('converts explicit IANA timeZone timestamps across DST boundaries and generates fiscal date range presets', () => {
    // Winter EST (-05:00) vs Summer EDT (-04:00)
    expect(getTimeZoneOffsetMinutes(Date.parse('2026-01-15T12:00:00Z'), 'America/New_York')).toBe(-300);
    expect(getTimeZoneOffsetMinutes(Date.parse('2026-07-15T12:00:00Z'), 'America/New_York')).toBe(-240);

    const shanghaiWall = utcIsoToZonedDateTime('2026-06-15T18:30:00.000Z', 'Asia/Shanghai', {
      includeOffset: true,
    });
    expect(shanghaiWall).toBe('2026-06-16T02:30:00+08:00');

    const backToUtc = zonedDateTimeToUtcIso('2026-06-16T02:30:00', 'Asia/Shanghai');
    expect(backToUtc).toBe('2026-06-15T18:30:00.000Z');

    // Fiscal year starting April 1st: May 20, 2026 is in FQ1 (2026-04-01 .. 2026-05-20), previous FQ is 2026-01-01 .. 2026-03-31
    const presets = createBusinessDateRangePresets({
      referenceDate: '2026-05-20T08:00:00Z',
      timeZone: 'Asia/Singapore',
      fiscalYearStartMonth: 4,
      locale: 'en',
    });

    const fqtd = presets.find((p) => p.label.includes('FQ1'));
    expect(fqtd?.value).toEqual({ start: '2026-04-01', end: '2026-05-20' });
    const prevFq = presets.find((p) => p.label.includes('Previous Fiscal Quarter'));
    expect(prevFq?.value).toEqual({ start: '2026-01-01', end: '2026-03-31' });
    const fytd = presets.find((p) => p.label.includes('FYTD'));
    expect(fytd?.value).toEqual({ start: '2026-04-01', end: '2026-05-20' });
  });

  it('synchronizes dual-ResizeObserver overlay placement on dynamic popup height changes and resolves ShadowRoot portal containers', () => {
    // Anchor near bottom of 600px viewport -> flips to 'top'
    const initial = computeOverlayPlacement({
      anchorRect: { top: 520, left: 100, width: 180, height: 32 },
      popupSize: { width: 180, height: 240 },
      viewportSize: { width: 1024, height: 600 },
      side: 'bottom',
      sideOffset: 4,
      autoAlignPopupWidth: true,
    });
    expect(initial.resolvedSide).toBe('top');
    expect(initial.flipped).toBe(true);
    expect(initial.top).toBe(276); // 520 - 240 - 4
    expect(initial.width).toBe(180);

    // Async search shrinks popup height from 240px -> 90px while flipped on top: top shifts immediately to 426 so it stays glued to anchor!
    const shrunk = computeOverlayPlacement({
      anchorRect: { top: 520, left: 100, width: 180, height: 32 },
      popupSize: { width: 180, height: 90 },
      viewportSize: { width: 1024, height: 600 },
      side: 'bottom',
      sideOffset: 4,
      autoAlignPopupWidth: true,
    });
    expect(shrunk.resolvedSide).toBe('top');
    expect(shrunk.top).toBe(426); // 520 - 90 - 4

    // Nested scroll container clipping detection
    const clipped = computeOverlayPlacement({
      anchorRect: { top: 40, left: 100, width: 120, height: 28 },
      popupSize: { width: 160, height: 120 },
      viewportSize: { width: 1024, height: 768 },
      clipBounds: [{ top: 100, left: 0, width: 500, height: 300 }],
      boundaryDistance: 4,
    });
    expect(clipped.referenceHidden).toBe(true);

    // Mouse alignPoint mode
    const contextMenu = computeOverlayPlacement({
      anchorRect: { top: 0, left: 0, width: 0, height: 0 },
      popupSize: { width: 150, height: 100 },
      viewportSize: { width: 800, height: 600 },
      alignPoint: { clientX: 320, clientY: 210 },
      sideOffset: 2,
    });
    expect(contextMenu.left).toBe(320);
    expect(contextMenu.top).toBe(212);

    // Live observeDualOverlayGeometry + ShadowRoot portal container test
    const hostEl = document.createElement('div');
    document.body.appendChild(hostEl);
    const shadow = hostEl.attachShadow({ mode: 'open' });
    const triggerInShadow = document.createElement('button');
    const popupInShadow = document.createElement('div');
    shadow.appendChild(triggerInShadow);

    const portalContainer = resolveShadowAwarePopupContainer(triggerInShadow);
    expect(portalContainer).toBeDefined();
    expect(portalContainer?.getRootNode()).toBe(shadow);
    expect(portalContainer?.getAttribute('data-svadmin-shadow-portal-host')).toBe('true');

    const updates: number[] = [];
    const observer = observeDualOverlayGeometry({
      getAnchor: () => triggerInShadow,
      getPopup: () => popupInShadow,
      onUpdate: (p) => updates.push(p.top),
    });
    expect(updates.length).toBeGreaterThanOrEqual(1);
    observer.destroy();
    hostEl.remove();

    // Ensure ProForm + ProFormList + ProFormDependency imports compile and are valid Svelte components
    expect(typeof ProForm).toBe('function');
    expect(typeof ProFormList).toBe('function');
    expect(typeof ProFormDependency).toBe('function');
  });
});
