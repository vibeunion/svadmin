import { fireEvent, render } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import {
  applyTsvMatrixToEditableRows,
  buildCssAnchorPositionStyles,
  computeFormDirtyDiff,
  dispatchInvokerCommandFallback,
  FormDirtyDiffModal,
  NativeCustomizableSelect,
  parseTsvClipboardMatrix,
  revealAndFocusFirstInvalidField,
  serializeEditableRangeToTsv,
  ThemeStudio,
} from './index.js';

describe('SVAdmin V6 @svadmin/ui ThemeStudio, Open UI 2026, Excel Clipboard & Form Governance', () => {
  it('renders ThemeStudio with OKLCH 10-step scales, WCAG AA auto-healing on bright amber, and DTCG/Tailwind v4 switching', async () => {
    const { getByTestId } = render(ThemeStudio, {
      props: {
        initialSeedColor: '#FFD60A',
        initialName: 'amber-enterprise',
        locale: 'en-US',
      },
    });

    expect(getByTestId('theme-studio-wcag-summary').textContent).toContain('WCAG AA Verified');
    expect(getByTestId('theme-studio-brand-scale').children.length).toBe(10);
    expect(getByTestId('theme-studio-neutral-scale').children.length).toBe(10);
    expect(getByTestId('theme-studio-export-code').textContent).toContain('@theme inline');

    await fireEvent.click(getByTestId('theme-export-tab-dtcg'));
    expect(getByTestId('theme-studio-export-code').textContent).toContain('"$type": "color"');
  });

  it('supports W3C CSS Anchor position-try-fallbacks, NativeCustomizableSelect (<selectedcontent>), and Invoker Commands', async () => {
    const anchor = buildCssAnchorPositionStyles('filter-pop', 'bottom', 8, {
      flipFallbacks: true,
      hideOnOverflow: true,
    });
    expect(anchor.triggerStyle).toContain('anchor-name: --svadmin-anchor-filter-pop;');
    expect(anchor.popupStyle).toContain('position-try-fallbacks: flip-block, flip-inline, flip-block flip-inline;');
    expect(anchor.popupStyle).toContain('position-visibility: no-overflow;');

    const onSelectChange = vi.fn();
    const { container } = render(NativeCustomizableSelect, {
      props: {
        ariaLabel: 'Deployment Tier',
        value: 'prod',
        options: [
          { value: 'staging', label: 'Staging', badge: 'Canary', dotColor: '#FF7D00' },
          { value: 'prod', label: 'Production', badge: 'SLA 99.99%', dotColor: '#00B42A' },
        ],
        onchange: onSelectChange,
      },
    });

    const selectEl = container.querySelector('select[data-slot="native-customizable-select"]') as HTMLSelectElement;
    expect(selectEl).toBeTruthy();
    expect(selectEl.querySelector('selectedcontent')).toBeTruthy();
    await fireEvent.change(selectEl, { target: { value: 'staging' } });
    expect(onSelectChange).toHaveBeenCalledWith('staging');

    const targetDiv = document.createElement('div');
    targetDiv.id = 'test-invoker-target';
    let receivedCmd = '';
    targetDiv.addEventListener('svadmin:invoker-command', (ev) => {
      receivedCmd = (ev as CustomEvent<{ command: string }>).detail.command;
    });
    document.body.appendChild(targetDiv);
    try {
      expect(dispatchInvokerCommandFallback('test-invoker-target', 'show-modal')).toBe(true);
      expect(receivedCmd).toBe('show-modal');
    } finally {
      targetDiv.remove();
    }
  });

  it('parses RFC-4180 quoted multiline Excel TSV, auto-appends overflow rows, and serializes rectangular ranges', () => {
    const excelTsv = '"SKU-101\\nBatch A"\t"$1,250.50"\t"是"\nSKU-102\t890\tfalse\nSKU-103\t420\ttrue\n';
    const realTsv = excelTsv.replace('\\n', '\n');
    const matrix = parseTsvClipboardMatrix(realTsv);
    expect(matrix).toHaveLength(3);
    expect(matrix[0]?.[0]).toBe('SKU-101\nBatch A');

    const columns = [
      { key: 'sku', label: 'SKU', type: 'text' as const },
      { key: 'price', label: 'Price', type: 'number' as const },
      { key: 'active', label: 'Active', type: 'boolean' as const },
    ];
    const initialRows = [{ id: 'row-1', sku: 'OLD', price: 0, active: false }];

    const applied = applyTsvMatrixToEditableRows({
      rows: initialRows,
      columns,
      startRowIndex: 0,
      startColIndex: 0,
      matrix,
      autoAppendRows: true,
    });

    expect(applied.appendedRowCount).toBe(2);
    expect(applied.nextRows).toHaveLength(3);
    expect(applied.nextRows[0]).toMatchObject({ sku: 'SKU-101\nBatch A', price: 1250.5, active: true });
    expect(applied.nextRows[2]).toMatchObject({ sku: 'SKU-103', price: 420, active: true });

    const serialized = serializeEditableRangeToTsv(applied.nextRows, columns, {
      start: { rowIndex: 1, colIndex: 0 },
      end: { rowIndex: 2, colIndex: 1 },
    });
    expect(serialized).toBe('SKU-102\t890\nSKU-103\t420');
  });

  it('computes FormDirtyDiff and supports per-field revert in FormDirtyDiffModal', async () => {
    const diffs = computeFormDirtyDiff(
      { title: 'Gateway V1', replicas: 2, notes: '' },
      { title: 'Gateway V2', replicas: 2, notes: 'Scale for peak' },
      { fieldLabels: { title: 'Service Name', notes: 'Release Notes' } },
    );
    expect(diffs).toHaveLength(2);
    expect(diffs[0]).toMatchObject({
      field: 'title',
      label: 'Service Name',
      kind: 'modified',
      formattedBefore: 'Gateway V1',
      formattedAfter: 'Gateway V2',
    });
    expect(diffs[1]).toMatchObject({ field: 'notes', kind: 'added' });

    const onRevert = vi.fn();
    const { getByTestId, unmount } = render(FormDirtyDiffModal, {
      props: {
        open: true,
        changes: diffs,
        locale: 'en-US',
        onRevertField: onRevert,
      },
    });
    await fireEvent.click(getByTestId('dirty-diff-revert-title'));
    expect(onRevert).toHaveBeenCalledWith('title', 'Gateway V1');
    unmount();
  });

  it('reveals and focuses the first invalid control across closed Tabs and collapsed Details containers', () => {
    const host = document.createElement('div');
    let tabClicked = false;
    host.innerHTML = `
      <div role="tablist">
        <button id="tab-adv" role="tab" aria-controls="panel-adv" aria-selected="false">Advanced</button>
      </div>
      <div id="panel-adv" role="tabpanel" hidden data-state="inactive">
        <details id="sec-limits">
          <summary>Quota Limits</summary>
          <input id="quota-input" aria-invalid="true" value="-5" />
        </details>
      </div>
    `;
    document.body.appendChild(host);
    const tabBtn = host.querySelector('#tab-adv') as HTMLButtonElement;
    const panel = host.querySelector('#panel-adv') as HTMLElement;
    const details = host.querySelector('#sec-limits') as HTMLDetailsElement;
    tabBtn.addEventListener('click', () => {
      tabClicked = true;
      panel.hidden = false;
      panel.setAttribute('data-state', 'active');
    });

    try {
      const result = revealAndFocusFirstInvalidField(host);
      expect(tabClicked).toBe(true);
      expect(details.open).toBe(true);
      expect(result.revealedContainers).toBe(2);
      expect(result.target?.id).toBe('quota-input');
      expect(document.activeElement?.id).toBe('quota-input');
    } finally {
      host.remove();
    }
  });
});
