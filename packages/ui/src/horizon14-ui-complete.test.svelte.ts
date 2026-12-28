import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import {
  applyMatrixPasteToEditableRows,
  parseClipboardMatrixTSV,
  waitForTourStepTarget,
} from './horizon14-exports.js';
import CheckCard from './components/CheckCard.svelte';
import KpiCard from './components/KpiCard.svelte';
import Countdown from './components/Countdown.svelte';
import Modal from './components/Modal.svelte';
import AutoTableColumnHead from './components/AutoTableColumnHead.svelte';
import NumberInput from './components/NumberInput.svelte';
import RichSelect from './components/RichSelect.svelte';
import DescriptionList from './components/content/DescriptionList.svelte';
import EditableTable from './components/EditableTable.svelte';
import Watermark from './components/Watermark.svelte';
import Tour from './components/Tour.svelte';

afterEach(() => cleanup());

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const resolvedCss = [
  'src/styles/tokens.css',
  'src/styles/base.css',
  'src/styles/component-tokens.css',
  'src/styles/anatomy.css',
  'src/styles/aliases.css',
]
  .map((file) => readResolvedCssFile(resolve(uiRoot, file)))
  .join('\n');

describe('Horizon-14 h14-1: semantic anatomy closure and Modal blur classNames merge', () => {
  it('wires CheckCard, KpiCard, and Countdown anatomy classes/styles', () => {
    const check = render(CheckCard, {
      props: {
        title: 'Plan',
        description: 'Enterprise',
        checked: true,
        classNames: {
          root: 'h14-check-root',
          header: 'h14-check-header',
          title: 'h14-check-title',
          description: 'h14-check-desc',
          indicator: 'h14-check-indicator',
        },
        styles: { root: '--h14-check: 1' },
      },
    });
    expect(check.container.querySelector('.h14-check-root')).toBeTruthy();
    expect(check.container.querySelector('.h14-check-header')).toBeTruthy();
    expect(check.container.querySelector('.h14-check-title')).toBeTruthy();
    expect(check.container.querySelector('.h14-check-desc')).toBeTruthy();
    expect(check.container.querySelector('.h14-check-indicator')).toBeTruthy();
    expect(check.container.querySelector('[data-svadmin-component="CheckCard"]')?.getAttribute('style')).toContain('--h14-check: 1');

    const kpi = render(KpiCard, {
      props: {
        title: 'Revenue',
        value: 100,
        subtitle: '30d',
        prevValue: 90,
        sparklineData: [1, 2, 3],
        classNames: {
          root: 'h14-kpi-root',
          header: 'h14-kpi-header',
          title: 'h14-kpi-title',
          value: 'h14-kpi-value',
          trend: 'h14-kpi-trend',
          sparkline: 'h14-kpi-sparkline',
        },
        styles: { title: 'color: rgb(1, 2, 3)' },
      },
    });
    for (const cls of ['root', 'header', 'title', 'value', 'trend', 'sparkline']) {
      expect(kpi.container.querySelector(`.h14-kpi-${cls}`), cls).toBeTruthy();
    }
    expect(kpi.container.querySelector('.h14-kpi-title')?.getAttribute('style')).toContain('rgb(1, 2, 3)');

    const cd = render(Countdown, {
      props: {
        value: Date.now() + 60000,
        now: Date.now(),
        start: false,
        title: 'Ends in',
        suffix: 'sec',
        classNames: { root: 'h14-cd-root', label: 'h14-cd-label', value: 'h14-cd-value', suffix: 'h14-cd-suffix' },
        styles: { value: 'font-weight: 700' },
      },
    });
    expect(cd.container.querySelector('.h14-cd-root')).toBeTruthy();
    expect(cd.container.querySelector('.h14-cd-label')).toBeTruthy();
    expect(cd.container.querySelector('.h14-cd-value')).toBeTruthy();
    expect(cd.container.querySelector('.h14-cd-suffix')).toBeTruthy();
    expect(cd.container.querySelector('.h14-cd-value')?.getAttribute('style')).toContain('font-weight: 700');
  });

  it('merges caller object and function classNames when Modal mask blur is enabled', async () => {
    const objView = render(Modal, {
      props: {
        open: true,
        title: 'Blur Modal',
        mask: { blur: true },
        classNames: {
          overlay: 'h14-caller-overlay',
          header: 'h14-caller-header',
          body: 'h14-caller-body',
          footer: 'h14-caller-footer',
        },
        children: createRawSnippet(() => ({ render: () => '<span>body</span>' })),
      } as never,
    });
    await waitFor(() => expect(document.body.querySelector('[data-svadmin-component="Modal"]')).toBeTruthy());
    const header = document.body.querySelector('.h14-caller-header');
    const body = document.body.querySelector('.h14-caller-body');
    const footer = document.body.querySelector('.h14-caller-footer');
    const overlay = document.body.querySelector('.h14-caller-overlay');
    expect(header).toBeTruthy();
    expect(body).toBeTruthy();
    expect(footer).toBeTruthy();
    expect(overlay?.className).toContain('backdrop-blur-xs');

    objView.unmount();
    document.body.innerHTML = '';

    render(Modal, {
      props: {
        open: true,
        title: 'Fn Modal',
        mask: { blur: true },
        classNames: ({ props }: { props: Readonly<Record<string, unknown>> }) => ({
          header: props['title'] ? 'h14-fn-header' : '',
          body: 'h14-fn-body',
        }),
        children: createRawSnippet(() => ({ render: () => '<span>hello</span>' })),
      } as never,
    });
    await waitFor(() => expect(document.body.querySelector('.h14-fn-header')).toBeTruthy());
    expect(document.body.querySelector('.h14-fn-body')).toBeTruthy();
    expect(document.body.querySelector('[data-svadmin-component="Modal"]')).toBeTruthy();
  });
});

describe('Horizon-14 h14-2: official flat micro-pixels, palette, sticky shadows, icon stroke & steppers', () => {
  it('updates modal/alert/sheet footers, palette tokens, tag rules, checkbox, sticky shadows, icon stroke, steppers and tag geometry', () => {
    const dialogHeaderSrc = readFileSync(resolve(uiRoot, 'src/components/ui/dialog/dialog-header.svelte'), 'utf8');
    const dialogFooterSrc = readFileSync(resolve(uiRoot, 'src/components/ui/dialog/dialog-footer.svelte'), 'utf8');
    const alertFooterSrc = readFileSync(resolve(uiRoot, 'src/components/ui/alert-dialog/alert-dialog-footer.svelte'), 'utf8');
    const sheetFooterSrc = readFileSync(resolve(uiRoot, 'src/components/ui/sheet/sheet-footer.svelte'), 'utf8');
    expect(dialogHeaderSrc).toContain('[text-align:var(--svadmin-modal-header-align,start)]');
    expect(dialogFooterSrc).toContain('svadmin-dialog-footer m-0 flex shrink-0 flex-row items-center justify-end gap-2');
    expect(alertFooterSrc).toContain('svadmin-alert-dialog-footer flex flex-row items-center justify-end gap-2');
    expect(sheetFooterSrc).toContain('svadmin-sheet-footer mt-auto flex shrink-0 flex-row items-center justify-end gap-2');
    const paletteSrc = readFileSync(resolve(uiRoot, 'src/components/palette-color-classes.ts'), 'utf8');
    const tagSrc = readFileSync(resolve(uiRoot, 'src/components/Tag.svelte'), 'utf8');
    const checkboxSrc = readFileSync(resolve(uiRoot, 'src/components/ui/checkbox/checkbox.svelte'), 'utf8');
    const numericInputSrc = readFileSync(resolve(uiRoot, 'src/components/NumericInput.svelte'), 'utf8');
    expect(paletteSrc).toContain('data-[color=magenta]:[--_sv-bg:var(--svadmin-palette-magenta-1)]');
    expect(paletteSrc).toContain('data-[color=gray]:[--_sv-bg:var(--svadmin-palette-gray-1)]');
    expect(tagSrc).toContain('data-bordered={bordered ? undefined : \'false\'}');
    expect(tagSrc).toContain('!bordered && \'border-transparent\'');
    expect(checkboxSrc).toContain('[&>svg]:size-2.5');
    expect(readFileSync(resolve(uiRoot, 'src/components/SidebarItem.svelte'), 'utf8')).toContain(
      '[&_svg.lucide]:stroke-[length:var(--svadmin-icon-stroke-width,1.6)]',
    );
    expect(numericInputSrc).toContain('data-controls-mode={showControls ? effectiveControlsMode : undefined}');
    expect(numericInputSrc).toContain('svadmin-numeric-steppers flex w-[22px]');

    const tokensCss = readFileSync(resolve(uiRoot, 'src/styles/tokens.css'), 'utf8');
    expect(tokensCss).toContain('--color-magenta-1: #FFE8F1;');
    expect(tokensCss).toContain('--color-magenta-3: #FB9DC7;');
    expect(tokensCss).toContain('--color-magenta-6: #F5319D;');
    expect(tokensCss).toContain('--color-gray-1: #F7F8FA;');
    expect(tokensCss).toContain('--color-gray-3: #E5E6EB;');
    expect(tokensCss).toContain('--color-gray-6: #86909C;');
    expect(tokensCss).toContain('--svadmin-icon-stroke-width: 1.6;');

    const inputsCss = readResolvedCssFile(resolve(uiRoot, 'src/styles/anatomy/inputs-and-dialogs.css'));
    expect(inputsCss).toContain('box-shadow: none;');
    const autoTableDesktopSrc = readFileSync(resolve(uiRoot, 'src/components/AutoTableDesktopView.svelte'), 'utf8');
    expect(autoTableDesktopSrc).toContain(
      'data-[scroll-start=true]:[&_[data-sticky-edge=left]]:shadow-[6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),1px_0_0_var(--border)]',
    );
    expect(autoTableDesktopSrc).toContain(
      'data-[scroll-end=true]:[&_[data-sticky-edge=right]]:shadow-[-6px_0_12px_-6px_color-mix(in_oklch,var(--foreground)_18%,transparent),-1px_0_0_var(--border)]',
    );
    expect(resolvedCss).toContain('--svadmin-icon-stroke-width: 1.6;');
  });

  it('renders dual stacked sort carets with active primary highlight', () => {
    const asc = render(AutoTableColumnHead, {
      props: { columnId: 'name', canSort: true, sortDirection: 'asc', onToggleSort: vi.fn() },
    });
    const carets = asc.container.querySelector('[data-slot="table-sort-carets"]');
    expect(carets).toBeTruthy();
    expect(carets?.getAttribute('data-sort-direction')).toBe('asc');
    expect(asc.container.querySelector('[data-sort-caret="up"]')?.getAttribute('style')).toContain('var(--primary)');
    expect(asc.container.querySelector('[data-sort-caret="down"]')?.getAttribute('style')).toBeNull();

    const desc = render(AutoTableColumnHead, {
      props: { columnId: 'name', canSort: true, sortDirection: 'desc', onToggleSort: vi.fn() },
    });
    expect(desc.container.querySelector('[data-sort-caret="down"]')?.getAttribute('style')).toContain('var(--primary)');
  });

  it('supports NumberInput mode embed/button and compact multi-select tag geometry', async () => {
    const btn = render(NumberInput, { props: { value: 5, mode: 'button' } });
    expect(btn.container.querySelector('[data-controls-mode="button"]')).toBeTruthy();
    expect(btn.container.querySelectorAll('[data-numeric-step]').length).toBe(2);
    expect(btn.container.querySelector('[data-numeric-step="down"]')?.className).toContain('bg-[var(--svadmin-fill-2)]');

    const embed = render(NumberInput, { props: { value: 5, mode: 'embed' } });
    expect(embed.container.querySelector('[data-controls-mode="embed"]')).toBeTruthy();
    expect(embed.container.querySelector('[data-slot="numeric-stepper"]')).toBeTruthy();

    const multi = render(RichSelect, {
      props: {
        multiple: true,
        value: ['a', 'b'],
        options: [
          { label: 'Alpha', value: 'a' },
          { label: 'Beta', value: 'b' },
        ],
      } as never,
    });
    const tag = multi.container.querySelector('.svadmin-rich-select__tag');
    expect(tag?.className).toContain('h-6');
    expect(tag?.className).toContain('rounded-[2px]');
  });
});

describe('Horizon-14 h14-3: advanced B2B pro ergonomics', () => {
  it('supports DescriptionList inline editing with optimistic save, rollback and Escape cancel', async () => {
    const onSave = vi.fn(async (key, nextValue) => {
      if (nextValue === 'bad') throw new Error('rejected by server');
      return true;
    });
    const view = render(DescriptionList, {
      props: {
        bordered: true,
        editable: { onSave },
        items: [
          { key: 'name', label: 'Name', value: 'Ada', valueType: 'text' },
          { key: 'qty', label: 'Qty', value: 2, valueType: 'number' },
        ],
      } as never,
    });
    const trigger = view.container.querySelector('[data-slot="descriptions-edit-trigger"]') as HTMLButtonElement;
    expect(trigger).toBeTruthy();
    await fireEvent.click(trigger);
    const input = view.container.querySelector('[data-slot="descriptions-inline-input"]') as HTMLInputElement;
    expect(input).toBeTruthy();
    await fireEvent.input(input, { target: { value: 'Grace' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    await waitFor(() => expect(onSave).toHaveBeenCalledWith('name', 'Grace', expect.any(Object)));
    await waitFor(() => expect(view.container.textContent).toContain('Grace'));

    // Rollback + inline error when save throws
    const trigger2 = view.container.querySelector('[data-slot="descriptions-edit-trigger"]') as HTMLButtonElement;
    await fireEvent.click(trigger2);
    const input2 = view.container.querySelector('[data-slot="descriptions-inline-input"]') as HTMLInputElement;
    await fireEvent.input(input2, { target: { value: 'bad' } });
    await fireEvent.click(view.container.querySelector('[data-slot="descriptions-inline-save"]') as HTMLButtonElement);
    await waitFor(() => expect(view.container.querySelector('[data-slot="descriptions-inline-error"]')?.textContent).toContain('rejected by server'));
    expect(view.container.textContent).toContain('Grace');

    // Escape cancels
    await fireEvent.click(view.container.querySelector('[data-slot="descriptions-edit-trigger"]') as HTMLButtonElement);
    const input3 = view.container.querySelector('[data-slot="descriptions-inline-input"]') as HTMLInputElement;
    await fireEvent.input(input3, { target: { value: 'Cancelled' } });
    await fireEvent.keyDown(input3, { key: 'Escape' });
    expect(view.container.querySelector('[data-slot="descriptions-inline-input"]')).toBeNull();
    expect(view.container.textContent).not.toContain('Cancelled');
  });

  it('parses TSV/CSV matrices and pastes with append, coercion, select enum and cell errors', () => {
    expect(parseClipboardMatrixTSV('a\tb\nc\td\n')).toEqual([
      ['a', 'b'],
      ['c', 'd'],
    ]);
    expect(parseClipboardMatrixTSV('"x,1",2\n3,4')).toEqual([
      ['x,1', '2'],
      ['3', '4'],
    ]);

    const columns = [
      { key: 'name', label: 'Name', type: 'text' as const },
      { key: 'qty', label: 'Qty', type: 'number' as const },
      { key: 'active', label: 'Active', type: 'boolean' as const },
      { key: 'date', label: 'Date', type: 'date' as const },
      { key: 'status', label: 'Status', type: 'select' as const, options: [{ label: 'Active', value: 'active' }, { label: 'Paused', value: 'paused' }] },
    ];
    const matrix = parseClipboardMatrixTSV('Alpha\t10\tyes\t2026-01-02\tActive\nBeta\tnope\tno\tbad-date\tUnknown');
    const result = applyMatrixPasteToEditableRows({
      rows: [{ id: 'r1', name: 'Old', qty: 0, active: false, date: '', status: '' }],
      columns,
      matrix,
      startRowIndex: 0,
      startColumnKey: 'name',
    });
    expect(result.appendedRowCount).toBe(1);
    expect(result.nextRows).toHaveLength(2);
    expect(result.nextRows[0]).toMatchObject({ name: 'Alpha', qty: 10, active: true, date: '2026-01-02', status: 'active' });
    expect(result.errors.map((e) => `${e.rowIndex}:${e.colKey}`)).toEqual(['1:qty', '1:date', '1:status']);
  });

  it('handles EditableTable DOM matrix paste with enableMatrixPaste', async () => {
    const onchange = vi.fn();
    const view = render(EditableTable, {
      props: {
        rowKey: 'id',
        editableMode: 'always',
        columns: [
          { key: 'name', label: 'Name', type: 'text' },
          { key: 'qty', label: 'Qty', type: 'number' },
        ],
        data: [
          { id: 'r1', name: 'Old 1', qty: 1 },
          { id: 'r2', name: 'Old 2', qty: 2 },
        ],
        onchange,
      } as never,
    });
    await tick();
    const cell = view.container.querySelector('[data-editable-cell="r1:name"]') as HTMLElement;
    const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
    Object.defineProperty(pasteEvent, 'clipboardData', {
      value: { getData: (mime: string) => (mime === 'text/plain' ? 'New 1\t11\nNew 2\t22' : '') },
    });
    cell.dispatchEvent(pasteEvent);
    await tick();
    await waitFor(() => expect(onchange).toHaveBeenCalled());
    const latest = onchange.mock.calls.at(-1)?.[0] as Array<Record<string, unknown>>;
    expect(latest[0]).toMatchObject({ name: 'New 1', qty: 11 });
    expect(latest[1]).toMatchObject({ name: 'New 2', qty: 22 });
  });

  it('self-heals Watermark overlay removal and style tampering under tamperProof', async () => {
    const onTamper = vi.fn();
    const view = render(Watermark, { props: { content: 'CONFIDENTIAL', tamperProof: true, onTamper } });
    const first = view.container.querySelector('[data-svadmin-watermark-overlay="true"]') as HTMLElement;
    expect(first).toBeTruthy();
    first.style.display = 'none';
    await waitFor(() => expect(first.style.display).toBe('block'));
    await waitFor(() => expect(onTamper).toHaveBeenCalled());

    const current = view.container.querySelector('[data-svadmin-watermark-overlay="true"]') as HTMLElement;
    current.remove();
    await waitFor(() => expect(view.container.querySelector('[data-svadmin-watermark-overlay="true"]')).toBeTruthy());
    const fresh = view.container.querySelector('[data-svadmin-watermark-overlay="true"]') as HTMLElement;
    expect(fresh).not.toBe(current);
    expect(fresh.getAttribute('aria-hidden')).toBe('true');
    expect(fresh.style.display).toBe('block');
  });

  it('waits for async Tour target mount and honors async beforeStepChange guard', async () => {
    const late = document.createElement('div');
    late.id = 'h14-late-target';
    setTimeout(() => document.body.appendChild(late), 30);
    const resolvedEl = await waitForTourStepTarget('#h14-late-target', 500);
    expect(resolvedEl).toBe(late);
    late.remove();

    const beforeStepChange = vi.fn(async (next: number) => next === 1 ? false : true);
    render(Tour, {
      props: {
        open: true,
        portal: false,
        beforeStepChange,
        steps: [{ title: 'Step 1' }, { title: 'Step 2' }, { title: 'Step 3' }],
      } as never,
    });
    const nextBtn = () => {
      const buttons = [...document.querySelectorAll('button')];
      return buttons.find((b) => b.textContent?.includes('Next') || b.textContent?.includes('下一步')) as HTMLButtonElement;
    };
    await fireEvent.click(nextBtn());
    await waitFor(() => expect(beforeStepChange).toHaveBeenCalledWith(1));
    expect(document.querySelector('h2')?.textContent).toBe('Step 1');

    beforeStepChange.mockResolvedValueOnce(true);
    await fireEvent.click(nextBtn());
    await waitFor(() => expect(document.querySelector('h2')?.textContent).toBe('Step 2'));
  });
});
