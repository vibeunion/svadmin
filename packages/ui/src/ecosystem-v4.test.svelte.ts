import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent } from '@testing-library/svelte';
import { tick } from 'svelte';
import { renderWithI18n as render } from '../test/fixtures/render-with-i18n';
import EcosystemV4Harness from '../test/fixtures/EcosystemV4Harness.svelte';
import AutoTable from './components/AutoTable.svelte';
import EditableTable from './components/EditableTable.svelte';
import DateRangePanel from './components/DateRangePanel.svelte';
import Tree from './components/Tree.svelte';
import TagsInput from './components/TagsInput.svelte';
import TokenAnatomyInspector from './components/TokenAnatomyInspector.svelte';
import ComponentPlayground from './components/ComponentPlayground.svelte';
import BlockGalleryShowcase from './components/BlockGalleryShowcase.svelte';
import {
  buildAutoTableColumnWindow,
  buildVirtualGroupHeaderSlots,
} from './components/auto-table-2d-grid.js';
import {
  applyTsvMatrixToEditableRows,
  parseTsvClipboardMatrix,
} from './components/editable-table-helpers.js';
import {
  formatNowInTimeZone,
  getTodayIsoInTimeZone,
} from './components/date-picker-utils.js';
import { buildCssAnchorPositionStyles } from './anchor-positioning.js';
import { startThemeViewTransition } from './view-transition.js';
import { auditDualModeTokenContrast } from './token-anatomy-inspector.js';
import type { FormFieldData } from './components/Form.svelte';

describe('UI Ecosystem Gap Closure V4 (FormProvider, Multi-Header 2D Virtual Grid, TSV Block Paste, Top-Layer & ViewTransition, TimeZone/Anchor DatePicker, Dual-Mode Contrast & Playground/Gallery)', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
    });
  });

  afterEach(() => {
    cleanup();
    document.documentElement.classList.remove('dark', 'svadmin-reduced-motion');
    vi.useRealTimers();
  });

  it('coordinates named forms via FormProvider and runs debounced parallel field validation', async () => {
    vi.useFakeTimers();
    const onProviderChange = vi.fn();
    const onProviderFinish = vi.fn();
    const parallelHistory: FormFieldData[][] = [];

    const view = render(EcosystemV4Harness, {
      onProviderChange,
      onProviderFinish,
      onParallelFieldsChange: (changed) => parallelHistory.push(changed),
    });

    const qtyInput = view.getByTestId('order-qty-input') as HTMLInputElement;
    await fireEvent.input(qtyInput, { target: { value: '4' } });
    await tick();

    expect(onProviderChange).toHaveBeenCalled();
    expect(view.getByTestId('summary-total-output').textContent).toBe('400');

    await fireEvent.click(view.getByTestId('order-submit-btn'));
    await vi.runAllTimersAsync();
    await tick();
    expect(onProviderFinish).toHaveBeenCalledTimes(1);
    const finishCall = onProviderFinish.mock.calls[0];
    expect(finishCall?.[0]).toBe('orderForm');
    expect(finishCall?.[1]?.forms['summaryForm']?.getFieldValue('total')).toBe(400);

    // Debounced + parallel validation collects BOTH errors after 40ms debounce
    const codeInput = view.getByTestId('parallel-code-input') as HTMLInputElement;
    await fireEvent.input(codeInput, { target: { value: 'ab1' } });
    // Before 40ms debounce fires, async validators haven't settled
    vi.advanceTimersByTime(15);
    expect(parallelHistory.some((batch) => (batch[0]?.errors.length ?? 0) >= 2)).toBe(false);

    await vi.advanceTimersByTimeAsync(50);
    await tick();
    const latestWithErrors = [...parallelHistory].reverse().find((b) => (b[0]?.errors.length ?? 0) > 0);
    expect(latestWithErrors?.[0]?.errors).toEqual(['Too short', 'Uppercase only']);

    expect(view.container.querySelector('.svadmin-space-compact')).not.toBeNull();
  });

  it('projects multi-header columnGroups colSpan under horizontal virtualization and applies 2D TSV paste on EditableTable', async () => {
    const plan = buildAutoTableColumnWindow({
      columns: [
        { key: 'id', fixed: 'left', widthPx: 100 },
        ...Array.from({ length: 20 }, (_, idx) => ({ key: `m_${idx}`, widthPx: 140 })),
        { key: 'actions', fixed: 'right', widthPx: 120 },
      ],
      scrollLeft: 0,
      viewportWidth: 620,
      enabled: true,
      overscan: 1,
    });
    expect(plan.isVirtualized).toBe(true);

    const groupHeaders = [
      {
        id: 'grp_id',
        colSpan: 1,
        isPlaceholder: false,
        subHeaders: [{ id: 'id' }],
        column: { id: 'grp_id', getLeafColumns: () => [{ id: 'id' }] },
      },
      {
        id: 'grp_metrics',
        colSpan: 20,
        isPlaceholder: false,
        subHeaders: Array.from({ length: 20 }, (_, i) => ({ id: `m_${i}` })),
        column: {
          id: 'grp_metrics',
          getLeafColumns: () => Array.from({ length: 20 }, (_, i) => ({ id: `m_${i}` })),
        },
      },
      {
        id: 'grp_actions',
        colSpan: 1,
        isPlaceholder: false,
        subHeaders: [{ id: 'actions' }],
        column: { id: 'grp_actions', getLeafColumns: () => [{ id: 'actions' }] },
      },
    ];
    const groupSlots = buildVirtualGroupHeaderSlots(groupHeaders, plan, () => true);
    const metricGroupSlot = groupSlots.find((s) => s.kind === 'column' && s.id === 'grp_metrics');
    expect(metricGroupSlot && metricGroupSlot.kind === 'column' ? metricGroupSlot.colSpan : 0).toBe(
      plan.visibleCenterKeys.size,
    );
    expect(groupSlots.some((s) => s.kind === 'spacer' && s.side === 'right')).toBe(true);

    // Mount real AutoTable with columnGroups + columnVirtualization
    const fieldDefs = [
      { key: 'id', label: 'ID', type: 'text' as const },
      ...Array.from({ length: 24 }, (_, idx) => ({
        key: `q_${idx}`,
        label: `Q${idx}`,
        type: 'number' as const,
      })),
    ];
    const autoView = render(AutoTable, {
      resourceName: 'grouped_virtual_matrix',
      syncWithLocation: false,
      selectable: false,
      pagination: false,
      fieldDefs,
      dataSource: [{ id: 'R1', q_0: 10, q_1: 20, q_2: 30 }],
      defaultColumnPinning: { left: ['id'], right: [] },
      columnVirtualization: true,
      columnOverscan: 1,
      columnGroups: [
        {
          id: 'quarter_bundle',
          label: 'Quarter Bundle',
          children: Array.from({ length: 24 }, (_, idx) => `q_${idx}`),
        },
      ],
    });
    await tick();
    const desktop = autoView.container.querySelector<HTMLElement>('.svadmin-auto-table__desktop');
    expect(desktop?.getAttribute('data-svadmin-col-virtual')).toBe('true');
    expect(desktop?.querySelectorAll('thead tr').length).toBeGreaterThanOrEqual(2);
    cleanup();

    // 2D TSV clipboard matrix parsing & EditableTable paste writeback
    const matrix = parseTsvClipboardMatrix('Alpha\t1,250.5\ttrue\r\nBeta\t980\tfalse\r\n');
    expect(matrix).toEqual([
      ['Alpha', '1,250.5', 'true'],
      ['Beta', '980', 'false'],
    ]);

    const columns = [
      { key: 'code', label: 'Code', readonly: true },
      { key: 'title', label: 'Title', type: 'text' as const },
      { key: 'amount', label: 'Amount', type: 'number' as const },
      { key: 'active', label: 'Active', type: 'boolean' as const },
    ];
    const initialRows = [
      { id: 1, code: 'LOCKED-1', title: 'Old 1', amount: 0, active: false },
      { id: 2, code: 'LOCKED-2', title: 'Old 2', amount: 0, active: true },
    ];
    const applied = applyTsvMatrixToEditableRows({
      rows: initialRows,
      columns,
      startRowIndex: 0,
      startColIndex: 1,
      matrix,
    });
    expect(applied.nextRows).toEqual([
      { id: 1, code: 'LOCKED-1', title: 'Alpha', amount: 1250.5, active: true },
      { id: 2, code: 'LOCKED-2', title: 'Beta', amount: 980, active: false },
    ]);

    // Live DOM paste inside EditableTable editing rows
    const onchange = vi.fn();
    const editableView = render(EditableTable, {
      columns,
      data: initialRows,
      rowKey: 'id',
      editableKeys: [1, 2],
      editableMode: 'multiple',
      onchange,
    });
    await tick();
    const titleInput = editableView.container.querySelector<HTMLInputElement>('tbody tr td input:not([type="checkbox"])');
    expect(titleInput).not.toBeNull();
    if (titleInput) {
      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: {
          getData: (mime: string) => (mime === 'text/plain' || mime === 'text' ? 'Gamma\t3200\tyes\nDelta\t4100\tno' : ''),
        },
      });
      titleInput.dispatchEvent(pasteEvent);
      await tick();
      expect(onchange).toHaveBeenCalled();
      const latestRows = onchange.mock.calls.at(-1)?.[0] as Array<Record<string, unknown>>;
      expect(latestRows[0]).toMatchObject({ code: 'LOCKED-1', title: 'Gamma', amount: 3200, active: true });
      expect(latestRows[1]).toMatchObject({ code: 'LOCKED-2', title: 'Delta', amount: 4100, active: false });
    }
  });

  it('activates W3C Open UI Top-Layer popover, CSS Anchor Positioning styles, and View Transitions theme wrapper', async () => {
    const anchorCss = buildCssAnchorPositionStyles('menu:1', 'bl', 8);
    expect(anchorCss.anchorName).toBe('--svadmin-anchor-menu-1');
    expect(anchorCss.triggerStyle).toContain('anchor-name: --svadmin-anchor-menu-1;');
    expect(anchorCss.popupStyle).toContain('position-anchor: --svadmin-anchor-menu-1;');

    const harness = render(EcosystemV4Harness, {});
    const triggerBtn = harness.getByTestId('v4-trigger-btn');
    const triggerWrap = triggerBtn.closest<HTMLElement>('[data-svadmin-component="Trigger"]');
    expect(triggerWrap?.getAttribute('data-css-anchor')).toContain('--svadmin-anchor-');

    await fireEvent.click(triggerBtn);
    await tick();

    const popupEl = document.body.querySelector<HTMLElement>('[data-svadmin-popup="Trigger"]');
    expect(popupEl).not.toBeNull();
    expect(popupEl?.getAttribute('popover')).toBe('manual');
    expect(popupEl?.getAttribute('data-top-layer')).toBe('true');

    // View Transitions wrapper executes startViewTransition when available and skips when reduced-motion is set
    let appliedCount = 0;
    const startSpy = vi.fn((cb: () => void | Promise<void>) => {
      void cb();
      return { ready: Promise.resolve(), finished: Promise.resolve() };
    });
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      writable: true,
      value: startSpy,
    });

    await startThemeViewTransition(() => {
      appliedCount += 1;
    }, { origin: { clientX: 120, clientY: 40 } });
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(appliedCount).toBe(1);

    document.documentElement.classList.add('svadmin-reduced-motion');
    await startThemeViewTransition(() => {
      appliedCount += 1;
    });
    expect(startSpy).toHaveBeenCalledTimes(1);
    expect(appliedCount).toBe(2);
    Reflect.deleteProperty(document, 'startViewTransition');
  });

  it('resolves explicit IANA timezone dates, anchor-aware DateRangePanel disabledDate, Tree virtual aliases, and TagsInput batch paste', async () => {
    // 2026-05-31T23:30:00Z is already 2026-06-01 in Pacific/Auckland (+12) while still 2026-05-31 in UTC
    const boundaryInstant = new Date('2026-05-31T23:30:00.000Z');
    expect(getTodayIsoInTimeZone('UTC', boundaryInstant)).toBe('2026-05-31');
    expect(getTodayIsoInTimeZone('Pacific/Auckland', boundaryInstant)).toBe('2026-06-01');
    expect(formatNowInTimeZone('Asia/Shanghai', true, boundaryInstant)).toEqual({
      dateIso: '2026-06-01',
      timeStr: '07:30:00',
    });

    // Anchor-aware DateRangePanel disabledDate({ from }) locks dates > 5 days after selected start date
    const seenContexts: Array<string | null | undefined> = [];
    const rangeView = render(DateRangePanel, {
      value: { start: '2026-06-10', end: null },
      mode: 'date',
      valueMode: 'civil',
      locale: 'en',
      presetAllowed: () => true,
      onapply: () => {},
      onclear: () => {},
      timeZone: 'Asia/Singapore',
      disabledDate: (iso, info) => {
        if (info?.from) {
          seenContexts.push(info.from);
          return iso > '2026-06-15';
        }
        return false;
      },
    });
    await tick();
    // Click start date 2026-06-10 to enter pendingStart anchor selection
    const startBtn = rangeView.container.querySelector<HTMLButtonElement>('button[data-iso="2026-06-10"]:not([data-outside="true"])');
    expect(startBtn).not.toBeNull();
    if (startBtn) {
      await fireEvent.click(startBtn);
      await tick();
      expect(seenContexts).toContain('2026-06-10');
      const farBtn = rangeView.container.querySelector<HTMLButtonElement>('button[data-iso="2026-06-20"]:not([data-outside="true"])');
      expect(farBtn?.disabled).toBe(true);
    }
    cleanup();

    // Tree virtual & virtualHeight aliases mount O(viewport) rows over 600 nodes
    const treeNodes = Array.from({ length: 600 }, (_, i) => ({
      key: `n-${i}`,
      title: `Node ${i}`,
    }));
    const treeView = render(Tree, {
      treeData: treeNodes,
      virtual: true,
      virtualHeight: 240,
      draggable: true,
    });
    const renderedTreeItems = treeView.container.querySelectorAll('[role="treeitem"]');
    expect(renderedTreeItems.length).toBeGreaterThan(2);
    expect(renderedTreeItems.length).toBeLessThan(35);
    cleanup();

    // TagsInput multi-delimiter paste splits newlines, tabs, semicolons, and Chinese commas with deduplication
    const onTagsChange = vi.fn();
    const tagsView = render(TagsInput, {
      defaultValue: ['alpha'],
      onchange: onTagsChange,
    });
    const tagInput = tagsView.container.querySelector<HTMLInputElement>('.svadmin-tags-input input:not([type="hidden"])');
    expect(tagInput).not.toBeNull();
    if (tagInput) {
      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: {
          getData: () => 'alpha\nbeta;gamma；delta\tepsilon，beta',
        },
      });
      tagInput.dispatchEvent(pasteEvent);
      await tick();
      expect(onTagsChange).toHaveBeenCalledWith(['alpha', 'beta', 'gamma', 'delta', 'epsilon'], { reason: 'add', changed: ['beta', 'gamma', 'delta', 'epsilon'] });
    }
  });

  it('audits dual-mode light/dark WCAG token contrast and renders interactive ComponentPlayground & BlockGalleryShowcase', async () => {
    const goodReport = auditDualModeTokenContrast({ brandColor: '#165DFF' });
    expect(goodReport.lightRamp.length).toBe(10);
    expect(goodReport.darkRamp.length).toBe(10);
    expect(goodReport.failedCount).toBe(0);
    expect(goodReport.passRatePct).toBe(100);

    const badReport = auditDualModeTokenContrast({
      brandColor: '#165DFF',
      overrides: {
        Button: { primaryBg: '#eeeeee', primaryColor: '#ffffff' },
      },
    });
    expect(badReport.failedCount).toBeGreaterThan(0);

    const inspectorView = render(TokenAnatomyInspector, { locale: 'en' });
    expect(inspectorView.getByTestId('token-inspector-dual-audit')).not.toBeNull();
    expect(inspectorView.getByTestId('token-inspector-tonal-ramp')).not.toBeNull();
    cleanup();

    const playgroundView = render(ComponentPlayground, {
      title: 'Button Live Playground',
      componentName: 'Button',
      locale: 'en',
      defaultExpandedCode: true,
      dials: [
        {
          name: 'variant',
          label: 'Variant',
          kind: 'select',
          defaultValue: 'default',
          options: [
            { label: 'Default', value: 'default' },
            { label: 'Outline', value: 'outline' },
          ],
        },
        { name: 'disabled', label: 'Disabled', kind: 'boolean', defaultValue: false },
      ],
    });
    expect(playgroundView.getByTestId('component-playground')).not.toBeNull();
    expect(playgroundView.getByTestId('playground-source-code').textContent).toContain('<Button variant="default" disabled={false} />');

    const variantSelect = playgroundView.container.querySelector<HTMLSelectElement>('select[data-playground-dial="variant"]');
    if (variantSelect) {
      await fireEvent.change(variantSelect, { target: { value: 'outline' } });
      await tick();
      expect(playgroundView.getByTestId('playground-source-code').textContent).toContain('variant="outline"');
    }
    await fireEvent.click(playgroundView.getByTestId('playground-theme-toggle'));
    expect(playgroundView.getByTestId('playground-stage').getAttribute('data-preview-theme')).toBe('dark');
    cleanup();

    const galleryView = render(BlockGalleryShowcase, { locale: 'en' });
    expect(galleryView.getByTestId('block-gallery-showcase')).not.toBeNull();
    const mobileBtn = galleryView.container.querySelector<HTMLButtonElement>('button[data-viewport-btn="mobile"]');
    if (mobileBtn) {
      await fireEvent.click(mobileBtn);
      expect(galleryView.getByTestId('block-gallery-viewport').getAttribute('data-viewport')).toBe('mobile');
    }
    const aiCatBtn = galleryView.container.querySelector<HTMLButtonElement>('button[data-block-cat="ai"]');
    if (aiCatBtn) {
      await fireEvent.click(aiCatBtn);
      expect(galleryView.container.textContent).toContain('generative-copilot');
      expect(galleryView.container.textContent).toContain('analysis-dashboard');
    }
  });
});
