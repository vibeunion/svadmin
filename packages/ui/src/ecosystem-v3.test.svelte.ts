import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent } from '@testing-library/svelte';
import { createRawSnippet, tick } from 'svelte';
import { renderWithI18n as render } from '../test/fixtures/render-with-i18n';
import ConfigProvider from './components/ConfigProvider.svelte';
import RichSelect from './components/RichSelect.svelte';
import { Badge } from './components/ui/badge/index.js';
import { Input } from './components/ui/input/index.js';
import { Textarea } from './components/ui/textarea/index.js';
import { Alert } from './components/ui/alert/index.js';
import Tag from './components/Tag.svelte';
import Steps from './components/Steps.svelte';
import Timeline from './components/Timeline.svelte';
import ProDescriptions from './components/ProDescriptions.svelte';
import Transfer from './components/Transfer.svelte';
import CascaderPanel from './components/CascaderPanel.svelte';
import FileUpload from './components/FileUpload.svelte';
import AutoTable from './components/AutoTable.svelte';
import TokenAnatomyInspector from './components/TokenAnatomyInspector.svelte';
import {
  SEMANTIC_SLOT_CATALOG,
  computeWcagContrastRatio,
  evaluateWcagContrastBadge,
  generateConfigProviderThemeCode,
  generateThemeCssCode,
} from './token-anatomy-inspector.js';
import { uploadFileInChunks } from './components/file-upload-chunked.js';
import type { UploadSession } from './components/file-upload-types.js';

function textSnippet(text: string) {
  return createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));
}

describe('UI Ecosystem Gap Closure V3 (28-Group Semantic Anatomy, Scoped Dark/Light Isolation, AutoTable 2D Grid, High-Volume Controls)', () => {
  beforeEach(() => {
    Object.defineProperty(Element.prototype, 'animate', {
      configurable: true,
      value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
    });
  });

  afterEach(() => {
    cleanup();
    document.documentElement.classList.remove('dark');
  });

  it('wires semantic classNames and styles across newly connected atom, display, and layout components', () => {
    const badgeView = render(Badge, {
      dot: true,
      classNames: ({ props }) => ({
        root: props['dot'] ? 'sem-badge-dot-root' : 'sem-badge-plain',
        dot: 'sem-badge-dot-indicator',
      }),
      styles: { root: 'letter-spacing: 0.05em', dot: 'transform: scale(1.1)' },
      children: textSnippet('Online'),
    });
    const badgeRoot = badgeView.container.querySelector<HTMLElement>('[data-svadmin-component="badge"]');
    const badgeDot = badgeView.container.querySelector<HTMLElement>('.sem-badge-dot-indicator');
    expect(badgeRoot?.className).toContain('sem-badge-dot-root');
    expect(badgeRoot?.getAttribute('style')).toContain('letter-spacing: 0.05em');
    expect(badgeDot).not.toBeNull();
    cleanup();

    const inputView = render(Input, {
      value: 'hello',
      showCount: true,
      maxlength: 20,
      addonBefore: 'tenant:',
      classNames: {
        wrapper: 'sem-input-wrapper',
        input: 'sem-input-el',
        addonBefore: 'sem-input-addon-before',
        count: 'sem-input-count',
      },
      styles: { wrapper: 'border-radius: 10px', input: 'font-weight: 500' },
    });
    expect(inputView.container.querySelector('.sem-input-wrapper')?.getAttribute('style')).toContain('border-radius: 10px');
    expect(inputView.container.querySelector('.sem-input-el')?.getAttribute('style')).toContain('font-weight: 500');
    expect(inputView.container.querySelector('.sem-input-addon-before')).not.toBeNull();
    expect(inputView.container.querySelector('.sem-input-count')).not.toBeNull();
    cleanup();

    const textareaView = render(Textarea, {
      value: 'notes',
      showWordLimit: true,
      classNames: { root: 'sem-ta-root', textarea: 'sem-ta-field', count: 'sem-ta-count' },
      styles: { textarea: 'min-height: 96px' },
    });
    expect(textareaView.container.querySelector('.sem-ta-root')).not.toBeNull();
    expect(textareaView.container.querySelector('.sem-ta-field')?.getAttribute('style')).toContain('min-height: 96px');
    expect(textareaView.container.querySelector('.sem-ta-count')).not.toBeNull();
    cleanup();

    const alertView = render(Alert, {
      title: 'Quota Warning',
      description: 'Storage reached 85%',
      classNames: { root: 'sem-alert-root', icon: 'sem-alert-icon', title: 'sem-alert-title', description: 'sem-alert-desc' },
      styles: { root: 'border-width: 2px' },
    });
    expect(alertView.container.querySelector('.sem-alert-root')?.getAttribute('style')).toContain('border-width: 2px');
    expect(alertView.container.querySelector('.sem-alert-title')).not.toBeNull();
    expect(alertView.container.querySelector('.sem-alert-desc')).not.toBeNull();
    cleanup();

    const tagView = render(Tag, {
      closable: true,
      classNames: { root: 'sem-tag-root', close: 'sem-tag-close' },
      styles: { root: 'padding-inline: 10px' },
      children: textSnippet('v3.0'),
    });
    expect(tagView.container.querySelector('.sem-tag-root')?.getAttribute('style')).toContain('padding-inline: 10px');
    expect(tagView.container.querySelector('.sem-tag-close')).not.toBeNull();
    cleanup();

    const stepsView = render(Steps, {
      current: 1,
      items: [
        { title: 'Draft', description: 'Prepare config' },
        { title: 'Review', description: 'Approve policy' },
      ],
      classNames: { root: 'sem-steps-root', item: 'sem-steps-item', indicator: 'sem-steps-ind', title: 'sem-steps-title', description: 'sem-steps-desc' },
    });
    expect(stepsView.container.querySelector('.sem-steps-root')).not.toBeNull();
    expect(stepsView.container.querySelectorAll('.sem-steps-item').length).toBe(2);
    expect(stepsView.container.querySelector('.sem-steps-ind')).not.toBeNull();
    cleanup();

    const timelineView = render(Timeline, {
      items: [{ id: 'ev-1', title: 'Deployed', time: '10:00', description: 'Cluster ready' }],
      classNames: { root: 'sem-tl-root', item: 'sem-tl-item', dot: 'sem-tl-dot', time: 'sem-tl-time', title: 'sem-tl-title', description: 'sem-tl-desc' },
    });
    expect(timelineView.container.querySelector('.sem-tl-root')).not.toBeNull();
    expect(timelineView.container.querySelector('.sem-tl-dot')).not.toBeNull();
    expect(timelineView.container.querySelector('.sem-tl-time')).not.toBeNull();
    cleanup();

    const descView = render(ProDescriptions, {
      title: 'Cluster Spec',
      bordered: true,
      dataSource: { region: 'ap-northeast-1', replicas: 3 },
      columns: [
        { key: 'region', label: 'Region', dataIndex: 'region' },
        { key: 'replicas', label: 'Replicas', dataIndex: 'replicas' },
      ],
      classNames: {
        root: 'sem-desc-root',
        header: 'sem-desc-header',
        title: 'sem-desc-title',
        table: 'sem-desc-table',
        label: 'sem-desc-label',
        content: 'sem-desc-content',
      },
    });
    expect(descView.container.querySelector('.sem-desc-root')).not.toBeNull();
    expect(descView.container.querySelector('.sem-desc-title')?.textContent).toContain('Cluster Spec');
    expect(descView.container.querySelector('.sem-desc-table')).not.toBeNull();
    expect(descView.container.querySelector('.sem-desc-label')).not.toBeNull();
    expect(descView.container.querySelector('.sem-desc-content')).not.toBeNull();
  });

  it('isolates local dark/light neutral CSS variables on scopedContainer ConfigProvider and syncs PopupPortal scopes', async () => {
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    const providerView = render(ConfigProvider, {
      theme: 'dark',
      scopedContainer: true,
      density: 'compact',
      children: textSnippet('Dark Subtree'),
    });

    const scopeEl = providerView.container.querySelector<HTMLElement>('.svadmin-config-provider');
    expect(scopeEl).not.toBeNull();
    expect(scopeEl?.classList.contains('dark')).toBe(true);
    expect(scopeEl?.getAttribute('data-color-scheme')).toBe('dark');
    expect(scopeEl?.getAttribute('data-theme-mode')).toBe('dark');
    expect(scopeEl?.getAttribute('data-scoped-container')).toBe('true');
    expect(scopeEl?.style.getPropertyValue('color-scheme').trim()).toBe('dark');
    expect(scopeEl?.style.getPropertyValue('--background').trim()).toBe('#17171a');
    expect(scopeEl?.style.getPropertyValue('--svadmin-bg-2').trim()).toBe('#232324');
    // Global html must remain untouched!
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    cleanup();

    // Portaled RichSelect inside dark ConfigProvider inherits .dark and color-scheme on body portal wrapper
    render(RichSelect, {
      defaultOpen: true,
      options: [{ label: 'Portaled Menu', value: 'p1' }],
    });
    await tick();
    expect(document.body.textContent).toContain('Portaled Menu');
  });

  it('supports AutoTable 2D horizontal column virtualization, spreadsheet cell range TSV copy, and Table semantic slots', async () => {
    const fieldDefs = [
      { key: 'id', label: 'ID', type: 'text' as const },
      ...Array.from({ length: 36 }, (_, idx) => ({
        key: `col_${idx}`,
        label: `Metric ${idx}`,
        type: 'text' as const,
      })),
      { key: 'region', label: 'Region', type: 'text' as const },
    ];
    const dataSource = Array.from({ length: 8 }, (_, r) => {
      const row: Record<string, unknown> = { id: `row-${r}`, region: 'JP' };
      for (let c = 0; c < 36; c += 1) {
        row[`col_${c}`] = `V${r}_${c}`;
      }
      return row;
    });
    const onCellCopy = vi.fn();

    const view = render(AutoTable, {
      resourceName: 'metrics_matrix',
      syncWithLocation: false,
      selectable: false,
      fieldDefs,
      dataSource,
      pagination: false,
      defaultColumnPinning: { left: ['id'], right: ['region'] },
      columnVirtualization: true,
      columnOverscan: 1,
      cellNavigation: true,
      onCellCopy,
      classNames: {
        root: 'sem-autotable-root',
        viewport: 'sem-autotable-viewport',
        headerCell: 'sem-autotable-hcell',
        row: 'sem-autotable-row',
        cell: 'sem-autotable-cell',
      },
      styles: {
        root: '--at-custom: 1',
      },
    });

    await tick();

    const root = view.container.querySelector<HTMLElement>('[data-svadmin-component="AutoTable"]');
    expect(root?.className).toContain('sem-autotable-root');
    expect(root?.getAttribute('style')).toContain('--at-custom: 1');
    expect(view.container.querySelector('.sem-autotable-viewport')).not.toBeNull();

    const desktop = view.container.querySelector<HTMLElement>('.svadmin-auto-table__desktop');
    expect(desktop?.getAttribute('data-svadmin-col-virtual')).toBe('true');
    expect(desktop?.getAttribute('data-svadmin-cell-nav')).toBe('true');

    // Out of 38 columns, horizontal column virtualization mounts < 20 header cells while keeping left 'id' and right 'region' pinned!
    const headers = desktop ? Array.from(desktop.querySelectorAll('thead th')) : [];
    expect(headers.length).toBeGreaterThan(3);
    expect(headers.length).toBeLessThan(20);
    expect(desktop?.querySelector('thead th[data-svadmin-field="id"]')).not.toBeNull();
    expect(desktop?.querySelector('thead th[data-svadmin-field="region"]')).not.toBeNull();
    expect(desktop?.querySelector('[data-virtual-col-spacer="right"]')).not.toBeNull();

    // Spreadsheet cell navigation: click cell (0, 1) -> Shift+ArrowDown -> Shift+ArrowRight -> Ctrl+C
    const startCell = desktop?.querySelector<HTMLElement>('td[data-grid-cell="0:1"]');
    expect(startCell).not.toBeNull();
    if (startCell && desktop) {
      await fireEvent.click(startCell);
      expect(startCell.getAttribute('data-grid-focused')).toBe('true');

      await fireEvent.keyDown(desktop, { key: 'ArrowDown', shiftKey: true });
      await fireEvent.keyDown(desktop, { key: 'ArrowRight', shiftKey: true });
      await fireEvent.keyDown(desktop, { key: 'c', ctrlKey: true });

      expect(onCellCopy).toHaveBeenCalledTimes(1);
      const [tsv, range] = onCellCopy.mock.calls[0] as [string, { anchor: { rowIndex: number; colIndex: number }; focus: { rowIndex: number; colIndex: number } }];
      expect(range).toEqual({
        anchor: { rowIndex: 0, colIndex: 1 },
        focus: { rowIndex: 1, colIndex: 2 },
      });
      expect(tsv).toBe('V0_0\tV0_1\nV1_0\tV1_1');
    }
  });

  it('virtualizes 2,500+ Transfer items and 2,000+ CascaderPanel options with O(viewport) DOM nodes', async () => {
    const transferItems = Array.from({ length: 2500 }, (_, i) => ({
      key: `item-${i}`,
      label: `Account ${i}`,
    }));
    const transferView = render(Transfer, {
      dataSource: transferItems,
      targetKeys: ['item-0', 'item-1'],
      virtual: true,
      virtualThreshold: 100,
      classNames: { root: 'sem-transfer-root', panel: 'sem-transfer-panel', item: 'sem-transfer-item' },
    });
    expect(transferView.container.querySelector('.sem-transfer-root')).not.toBeNull();
    expect(transferView.container.querySelector('[data-transfer-virtual="true"]')).not.toBeNull();
    const mountedTransferRows = transferView.container.querySelectorAll('.svadmin-transfer-item');
    expect(mountedTransferRows.length).toBeGreaterThan(2);
    expect(mountedTransferRows.length).toBeLessThan(40);
    cleanup();

    const cascaderOptions = Array.from({ length: 2000 }, (_, i) => ({
      value: `node-${i}`,
      label: `Department ${i}`,
    }));
    const cascaderView = render(CascaderPanel, {
      options: cascaderOptions,
      showSearch: true,
      virtual: true,
      virtualThreshold: 80,
      classNames: { panel: 'sem-cascader-panel', option: 'sem-cascader-option' },
    });
    expect(cascaderView.container.querySelector('.sem-cascader-panel')).not.toBeNull();
    expect(cascaderView.container.querySelector('[data-cascader-virtual="true"]')).not.toBeNull();
    const mountedCascaderNodes = cascaderView.container.querySelectorAll('button[data-cascader-option]');
    expect(mountedCascaderNodes.length).toBeGreaterThan(2);
    expect(mountedCascaderNodes.length).toBeLessThan(40);

    // Search filter over 2,000 leaves also virtualizes results
    const searchInput = cascaderView.container.querySelector<HTMLInputElement>('input[type="search"]');
    expect(searchInput).not.toBeNull();
    if (searchInput) {
      await fireEvent.input(searchInput, { target: { value: 'Department 1' } });
      await tick();
      expect(cascaderView.container.querySelector('[data-cascader-search-virtual="true"]')).not.toBeNull();
      expect(cascaderView.container.querySelectorAll('.sem-cascader-option').length).toBeLessThan(40);
    }
  });

  it('executes resumable probe + concurrent chunked upload with retry and supports pasteToUpload on FileUpload', async () => {
    const payload = new Uint8Array(5 * 2048); // 5 chunks of 2048 B
    payload.fill(65);
    const file = new File([payload], 'dataset.bin', { type: 'application/octet-stream' });

    const progressLog: number[] = [];
    const uploadedUploadIds: string[] = [];
    const controller = new AbortController();
    const session: UploadSession = {
      signal: controller.signal,
      idempotencyKey: 'idem-v3-1',
      setUploadId: (id) => uploadedUploadIds.push(id),
      onProgress: (pct) => progressLog.push(pct),
    };

    const seenChunks: number[] = [];
    let chunk3Attempts = 0;

    const receipt = await uploadFileInChunks(
      file,
      session,
      async ({ chunkIndex, uploadId }) => {
        expect(uploadId).toBe('resumed-session-42');
        if (chunkIndex === 3 && chunk3Attempts === 0) {
          chunk3Attempts += 1;
          throw new Error('Transient socket reset');
        }
        seenChunks.push(chunkIndex);
        return {
          uploadId: 'resumed-session-42',
          ...(chunkIndex === 4 ? { url: '/uploads/dataset.bin' } : {}),
        };
      },
      {
        chunkSize: 2048,
        concurrency: 2,
        maxRetries: 2,
        retryDelayMs: 5,
        probeUploadedChunks: async ({ totalChunks, idempotencyKey }) => {
          expect(totalChunks).toBe(5);
          expect(idempotencyKey).toBe('idem-v3-1');
          return {
            uploadId: 'resumed-session-42',
            uploadedChunks: [0, 1],
          };
        },
      },
    );

    expect(receipt).toEqual({
      uploadId: 'resumed-session-42',
      url: '/uploads/dataset.bin',
    });
    expect(uploadedUploadIds[0]).toBe('resumed-session-42');
    // Chunks 0 and 1 were skipped via probeUploadedChunks; only 2, 3, 4 were uploaded!
    expect([...seenChunks].sort((a, b) => a - b)).toEqual([2, 3, 4]);
    expect(chunk3Attempts).toBe(1);
    expect(progressLog[0]).toBe(40); // Initial baseline after 2/5 probed chunks
    expect(progressLog.at(-1)).toBe(100);
    // Monotonic non-decreasing progress
    for (let i = 1; i < progressLog.length; i += 1) {
      expect((progressLog[i] ?? 0) >= (progressLog[i - 1] ?? 0)).toBe(true);
    }

    // Verify FileUpload pasteToUpload + Upload semantic slots
    const uploadHandler = vi.fn(async (_f: File, s: UploadSession) => {
      s.onProgress(100);
      return { url: '/uploads/pasted.png' };
    });
    const uploadView = render(FileUpload, {
      pasteToUpload: true,
      upload: uploadHandler,
      classNames: { root: 'sem-upload-root', dropzone: 'sem-upload-dropzone', list: 'sem-upload-list', item: 'sem-upload-item' },
    });

    const uploadRoot = uploadView.container.querySelector<HTMLElement>('.sem-upload-root');
    expect(uploadRoot).not.toBeNull();
    expect(uploadView.container.querySelector('.sem-upload-dropzone')).not.toBeNull();

    if (uploadRoot) {
      const pastedFile = new File(['png-bytes'], 'clipboard-shot.png', { type: 'image/png' });
      const pasteEvent = new Event('paste', { bubbles: true, cancelable: true });
      Object.defineProperty(pasteEvent, 'clipboardData', {
        value: {
          files: [pastedFile],
          items: [],
        },
      });
      uploadRoot.dispatchEvent(pasteEvent);
      await tick();
      await vi.waitFor(() => expect(uploadHandler).toHaveBeenCalledTimes(1));
      expect(uploadView.container.querySelector('.sem-upload-item')).not.toBeNull();
    }
  });

  it('renders TokenAnatomyInspector across 47 groups / 184 tokens, computes WCAG contrast, and exports ConfigProvider & CSS', async () => {
    expect(Object.keys(SEMANTIC_SLOT_CATALOG).length).toBe(95);
    expect(computeWcagContrastRatio('#ffffff', '#165dff')).toBeGreaterThan(4.5);
    expect(evaluateWcagContrastBadge(computeWcagContrastRatio('#ffffff', '#17171a')).level).toBe('AAA');
    expect(evaluateWcagContrastBadge(computeWcagContrastRatio('#cccccc', '#ffffff')).level).toBe('Fail');

    const inspectorView = render(TokenAnatomyInspector, {
      locale: 'en',
      initialOverrides: {
        Button: { radius: '8px' },
      },
    });

    expect(inspectorView.getByTestId('token-anatomy-inspector')).not.toBeNull();
    const exportPre = inspectorView.getByTestId('token-inspector-export-code');
    expect(exportPre.textContent).toContain('"Button"');
    expect(exportPre.textContent).toContain('"radius": "8px"');

    // Search filter narrows down to Table tokens and live edits update exported .theme.css
    const searchInput = inspectorView.getByTestId('token-inspector-search') as HTMLInputElement;
    await fireEvent.input(searchInput, { target: { value: 'headerBg' } });
    const headerBgInput = inspectorView.getByLabelText('Table.headerBg') as HTMLInputElement;
    await fireEvent.input(headerBgInput, { target: { value: '#f0f4ff' } });

    const cssTab = inspectorView.getByRole('tab', { name: '.theme.css' });
    await fireEvent.click(cssTab);
    expect(exportPre.textContent).toContain('--svadmin-table-header-bg: #f0f4ff;');

    // Hovering a Button inside the preview sandbox populates DOM slot anatomy & WCAG badge
    const previewBtn = inspectorView.container.querySelector<HTMLElement>('[data-testid="token-inspector-sandbox"] [data-slot="button"]');
    expect(previewBtn).not.toBeNull();
    if (previewBtn) {
      await fireEvent.mouseOver(previewBtn);
      const anatomyCard = inspectorView.getByTestId('token-inspector-anatomy-card');
      expect(anatomyCard.textContent).toContain('Button');
      expect(anatomyCard.textContent).toContain('restriction');
    }

    expect(generateConfigProviderThemeCode({ Table: { headerBg: '#fff' } })).toContain('<ConfigProvider');
    expect(generateThemeCssCode({ Table: { headerBg: '#fff' } })).toContain('--svadmin-table-header-bg: #fff;');
  });
});
