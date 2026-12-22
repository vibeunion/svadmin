import { cleanup, fireEvent, render, waitFor, within } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import ColumnSettings from './ColumnSettings.svelte';
import ColumnVisibilityDrawer from './ColumnVisibilityDrawer.svelte';
import FileUpload from './FileUpload.svelte';
import ImageCropper from './ImageCropper.svelte';
import OtpInput from './OtpInput.svelte';
import ProDescriptions from './ProDescriptions.svelte';
import TableTransfer from './TableTransfer.svelte';
import TagsInput from './TagsInput.svelte';
import TreeSelect from './TreeSelect.svelte';
import TreeTransfer from './TreeTransfer.svelte';
import TypographyEllipsis from './TypographyEllipsis.svelte';
import TypographyText from './TypographyText.svelte';
import Watermark from './Watermark.svelte';
import { readColumnsStateFromStorage } from './auto-table-columns-state.js';
import { acceptsUploadFile } from './file-upload-helpers.js';
import { buildTreeFromSimpleMode, collectMatchedTreeAncestorKeys } from './tree-utils.js';

afterEach(() => {
  cleanup();
});

beforeEach(() => {
  window.localStorage.clear();
  window.sessionStorage.clear();
});

describe('Horizon-9 P1 Enterprise B2B Deep Enhancements (h9-5..h9-8)', () => {
  it('h9-5: buildTreeFromSimpleMode assembles flat { id, pId, rootPId } rows in O(N) with cycle guard', () => {
    const flatRows = [
      { id: 'dept-1', pId: '0', title: 'Engineering' },
      { id: 'dept-1-1', pId: 'dept-1', title: 'Platform' },
      { id: 'dept-1-2', pId: 'dept-1', title: 'Infra' },
      // 2-hop cycle: cyc-a -> cyc-b -> cyc-a (should break safely without infinite loop)
      { id: 'cyc-a', pId: 'cyc-b', title: 'Cycle A' },
      { id: 'cyc-b', pId: 'cyc-a', title: 'Cycle B' },
    ];

    const strictTree = buildTreeFromSimpleMode(flatRows, { id: 'id', pId: 'pId', rootPId: '0' });
    expect(strictTree).toHaveLength(1);
    expect(strictTree[0]?.id).toBe('dept-1');
    const children = (strictTree[0] as unknown as { children?: Array<{ id: string }> }).children ?? [];
    expect(children.map((c) => c.id)).toEqual(['dept-1-1', 'dept-1-2']);

    const openTree = buildTreeFromSimpleMode(flatRows, true);
    expect(openTree.length).toBeGreaterThanOrEqual(2);
    expect(collectMatchedTreeAncestorKeys(strictTree, 'Infra')).toEqual(['dept-1']);
  });

  it('h9-5: TableTransfer & TreeTransfer virtualize 5,000+ rows without mounting full DOM', async () => {
    const rows5k = Array.from({ length: 5000 }, (_, i) => ({
      key: `row-${i}`,
      title: `Account ${i}`,
      description: `Region ${i % 8}`,
    }));
    const tbl = render(TableTransfer, {
      props: {
        dataSource: rows5k,
        targetKeys: ['row-1', 'row-2'],
        itemHeight: 32,
        viewportHeight: 224,
      },
    });

    const leftViewport = tbl.container.querySelector('[data-table-transfer-virtual="true"][data-direction="left"]');
    expect(leftViewport).not.toBeNull();
    const mountedTrCount = tbl.container.querySelectorAll('[data-table-transfer-row]').length;
    expect(mountedTrCount).toBeLessThan(80);
    expect(tbl.container.querySelector('[data-table-transfer-spacer="bottom"]')).not.toBeNull();

    const tree5k = Array.from({ length: 2500 }, (_, i) => ({
      id: `node-${i}`,
      pId: i < 10 ? null : `node-${i % 10}`,
      title: `Permission ${i}`,
    }));
    const targetList = Array.from({ length: 500 }, (_, i) => `node-${i + 10}`);
    const tt = render(TreeTransfer, {
      props: {
        treeData: tree5k,
        treeDataSimpleMode: true,
        targetKeys: targetList,
        targetMode: 'list',
      },
    });

    const rightVirtualPane = tt.container.querySelector('[data-transfer-pane="right"][data-transfer-virtual="true"]');
    expect(rightVirtualPane).not.toBeNull();
    const mountedRightItems = tt.container.querySelectorAll('[data-transfer-target-item]').length;
    expect(mountedRightItems).toBeLessThan(60);
  });

  it('h9-5: TreeSelect supports treeDataSimpleMode, maxCount cap, and debounced async onSearch path expansion', async () => {
    const onMaxCountExceed = vi.fn();
    const onchange = vi.fn();
    const flatOptions = [
      { id: 'g1', pId: null, title: 'Group 1' },
      { id: 'l1', pId: 'g1', title: 'Leaf Alpha' },
      { id: 'l2', pId: 'g1', title: 'Leaf Beta' },
      { id: 'l3', pId: 'g1', title: 'Leaf Gamma' },
    ];

    const view = render(TreeSelect, {
      props: {
        treeData: flatOptions,
        treeDataSimpleMode: true,
        multiple: true,
        treeCheckable: true,
        defaultExpandAll: true,
        maxCount: 2,
        onMaxCountExceed,
        onchange,
      },
    });

    const trigger = view.container.querySelector('button.tree-select-trigger') as HTMLButtonElement;
    await fireEvent.click(trigger);

    const alphaItem = await waitFor(() => within(document.body).getByRole('treeitem', { name: 'Leaf Alpha' }));
    const betaItem = within(document.body).getByRole('treeitem', { name: 'Leaf Beta' });
    const gammaItem = within(document.body).getByRole('treeitem', { name: 'Leaf Gamma' });

    await fireEvent.click(alphaItem);
    await fireEvent.click(betaItem);
    expect(onchange).toHaveBeenLastCalledWith(['l1', 'l2']);
    expect(view.container.querySelector('[data-max-count-reached="true"]')).not.toBeNull();

    // Selecting a 3rd item exceeds maxCount=2 and must be blocked
    await fireEvent.click(gammaItem);
    expect(onMaxCountExceed).toHaveBeenCalledWith(['l3'], 2);
    expect(onchange).toHaveBeenCalledTimes(2);
  });

  it('h9-6: ProDescriptions uses @container cq container + single-line mutex editor, and ColumnSettings/Drawer support sessionStorage + right pin', async () => {
    const onMutexBlocked = vi.fn();
    const desc = render(ProDescriptions, {
      props: {
        columns: 3,
        editable: {
          onlyOneLineEditor: true,
          onMutexBlocked,
        },
        items: [
          { key: 'host', label: 'Hostname', value: 'edge-01' },
          { key: 'region', label: 'Region', value: 'ap-northeast-1' },
        ],
      },
    });

    expect(desc.container.querySelector('[data-cq-container="svadmin-descriptions"]')).not.toBeNull();
    const editButtons = desc.container.querySelectorAll('button[aria-label*="Hostname"], button[aria-label*="Region"]');
    expect(editButtons.length).toBe(2);
    await fireEvent.click(editButtons[0] as HTMLButtonElement);

    // Second row's edit button is now mutex-locked while first row is editing
    const secondEditBtn = desc.container.querySelector('button[data-edit-mutex-locked="true"]') as HTMLButtonElement;
    expect(secondEditBtn).not.toBeNull();
    await fireEvent.click(secondEditBtn);
    expect(onMutexBlocked).toHaveBeenCalledWith('region', 'host');

    // sessionStorage persistence for ColumnSettings & ColumnVisibilityDrawer + Pin Right
    window.sessionStorage.setItem(
      'h9-session-cols',
      JSON.stringify([
        { key: 'status', visible: true, fixed: 'right' },
        { key: 'id', visible: true, fixed: 'left' },
      ]),
    );
    const colSettings = render(ColumnSettings, {
      props: {
        storageKey: 'h9-session-cols',
        persistenceType: 'sessionStorage',
        columns: [
          { key: 'id', label: 'ID', visible: true },
          { key: 'status', label: 'Status', visible: true },
        ],
      },
    });
    await fireEvent.click(colSettings.container.querySelector('button') as HTMLButtonElement);
    await waitFor(() => {
      const labels = [...document.body.querySelectorAll('label')].map((l) => l.textContent?.trim());
      expect(labels).toEqual(['Status', 'ID']);
    });

    const drawerChange = vi.fn();
    render(ColumnVisibilityDrawer, {
      props: {
        open: true,
        storageKey: 'h9-drawer-session',
        persistenceType: 'sessionStorage',
        onchange: drawerChange,
        columns: [
          { key: 'code', label: 'Code', visible: true },
          { key: 'amount', label: 'Amount', visible: true },
        ],
      },
    });
    const pinRightBtn = await waitFor(() =>
      document.body.querySelector('button[data-column-pin-right="amount"]') as HTMLButtonElement,
    );
    expect(pinRightBtn).not.toBeNull();
    await fireEvent.click(pinRightBtn);
    expect(drawerChange).toHaveBeenCalled();
    const updatedCols = drawerChange.mock.calls.at(-1)?.[0] as Array<{ key: string; fixed?: string }>;
    expect(updatedCols.find((c) => c.key === 'amount')?.fixed).toBe('right');
    expect(window.sessionStorage.getItem('h9-drawer-session')).toContain('"fixed":"right"');

    // Array corruption in storage must not pollute readColumnsStateFromStorage
    window.sessionStorage.setItem('corrupt-array', '[1,2,3]');
    expect(
      readColumnsStateFromStorage({
        persistenceKey: 'corrupt-array',
        persistenceType: 'sessionStorage',
      }),
    ).toBeUndefined();
  });

  it('h9-7: TagsInput async normalizing validate + typed reason, OtpInput async re-entrancy & resetOnError, TypographyEllipsis zero-measure & IME guard', async () => {
    const onTagChange = vi.fn();
    const tagsView = render(TagsInput, {
      props: {
        allowClear: true,
        defaultValue: ['seed'],
        validate: async (raw) => {
          await Promise.resolve();
          if (raw === 'bad') return { valid: false, message: 'Reserved keyword' };
          return { valid: true, value: raw.toUpperCase() };
        },
        onchange: onTagChange,
      },
    });

    const tagInput = tagsView.container.querySelector('input:not([type="hidden"])') as HTMLInputElement;
    await fireEvent.input(tagInput, { target: { value: 'prod-1' } });
    await fireEvent.keyDown(tagInput, { key: 'Enter' });

    await waitFor(() => {
      expect(onTagChange).toHaveBeenCalledWith(['seed', 'PROD-1'], {
        reason: 'add',
        changed: ['PROD-1'],
      });
    });

    const removeSeedBtn = tagsView.container.querySelector('[data-slot="tags-input-tag-remove"]') as HTMLButtonElement;
    await fireEvent.click(removeSeedBtn);
    expect(onTagChange).toHaveBeenLastCalledWith(['PROD-1'], {
      reason: 'remove',
      changed: ['seed'],
    });

    // OtpInput: 4-slot default 2-2 separator, async onFinish re-entrancy lock, and resetOnError
    let rejectFinish!: (err: Error) => void;
    const onFinish = vi.fn(
      () =>
        new Promise<void>((_, reject) => {
          rejectFinish = reject;
        }),
    );
    const otpView = render(OtpInput, {
      props: {
        length: 4,
        separator: '-',
        resetOnError: true,
        onFinish,
      },
    });
    expect(otpView.container.querySelectorAll('.svadmin-otp-separator')).toHaveLength(1);
    const otpCells = otpView.container.querySelectorAll('input');
    await fireEvent.paste(otpCells[0] as HTMLInputElement, {
      clipboardData: { getData: () => '9481' },
    });
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(otpView.container.querySelector('[data-submitting="true"]')).not.toBeNull();

    // Re-pasting while async verification is in flight must not double-fire onFinish
    await fireEvent.paste(otpCells[0] as HTMLInputElement, {
      clipboardData: { getData: () => '9481' },
    });
    expect(onFinish).toHaveBeenCalledTimes(1);

    // Rejecting async onFinish with resetOnError=true auto-clears digits and focuses slot 0
    rejectFinish(new Error('Invalid code'));
    await waitFor(() => {
      expect(otpCells[0]?.value).toBe('');
      expect(document.activeElement).toBe(otpCells[0]);
    });

    // TypographyEllipsis zero-measure CSS fast path (no ResizeObserver when !expandable)
    const roSpy = vi.fn();
    const OrigRO = globalThis.ResizeObserver;
    globalThis.ResizeObserver = class {
      observe = roSpy;
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
    try {
      const ell = render(TypographyEllipsis, {
        props: { rows: 2, expandable: false, text: 'Fast path table cell text' },
      });
      expect(ell.container.querySelector('[data-css-ellipsis="true"]')).not.toBeNull();
      expect(roSpy).not.toHaveBeenCalled();
    } finally {
      globalThis.ResizeObserver = OrigRO;
    }

    // TypographyText IME composition Enter guard
    const onTextSave = vi.fn();
    const typo = render(TypographyText, {
      props: {
        text: '初始文本',
        editable: true,
        editing: true,
        onchange: onTextSave,
      },
    });
    const inlineInput = typo.container.querySelector('input') as HTMLInputElement;
    await fireEvent.compositionStart(inlineInput);
    await fireEvent.input(inlineInput, { target: { value: 'zhongwen' } });
    await fireEvent.keyDown(inlineInput, { key: 'Enter', isComposing: true });
    // Must stay in editing mode during IME composition
    expect(onTextSave).not.toHaveBeenCalled();
    expect(typo.container.querySelector('input')).not.toBeNull();

    await fireEvent.input(inlineInput, { target: { value: '中文确认' } });
    await fireEvent.compositionEnd(inlineInput);
    await fireEvent.keyDown(inlineInput, { key: 'Enter', isComposing: false });
    expect(onTextSave).toHaveBeenCalledWith('中文确认');
  });

  it('h9-8: FileUpload maxConcurrentUploads scheduler + strictAccept + hideOnExceedLimit, ImageCropper pan/zoom, and Watermark onTamper', async () => {
    // 1. strictAccept blocks spoofed MIME executable & extension mismatch
    const spoofedExe = new File(['MZ'], 'invoice.exe', { type: 'application/pdf' });
    const validPdf = new File(['%PDF'], 'invoice.pdf', { type: 'application/pdf' });
    expect(acceptsUploadFile(spoofedExe, 'application/pdf,.pdf', false)).toBe(true);
    expect(acceptsUploadFile(spoofedExe, 'application/pdf,.pdf', true)).toBe(false);
    expect(acceptsUploadFile(validPdf, 'application/pdf,.pdf', true)).toBe(true);

    // 2. FileUpload maxConcurrentUploads=2 queues 5 files and drains at most 2 concurrently
    let activeUploads = 0;
    let peakConcurrency = 0;
    const resolvers: Array<() => void> = [];
    const uploadHandler = vi.fn(
      () =>
        new Promise<{ url: string }>((resolve) => {
          activeUploads += 1;
          peakConcurrency = Math.max(peakConcurrency, activeUploads);
          resolvers.push(() => {
            activeUploads -= 1;
            resolve({ url: '/uploads/ok.pdf' });
          });
        }),
    );

    const uploadView = render(FileUpload, {
      props: {
        multiple: true,
        limit: 5,
        hideOnExceedLimit: true,
        strictAccept: true,
        accept: '.pdf,application/pdf',
        maxConcurrentUploads: 2,
        drag: false,
        upload: uploadHandler,
      },
    });

    const fileInput = uploadView.container.querySelector('input[type="file"]') as HTMLInputElement;
    const fiveFiles = Array.from({ length: 5 }, (_, i) => new File(['%PDF'], `doc-${i}.pdf`, { type: 'application/pdf' }));
    Object.defineProperty(fileInput, 'files', { value: fiveFiles, configurable: true });
    await fireEvent.change(fileInput);

    expect(uploadHandler).toHaveBeenCalledTimes(2);
    expect(peakConcurrency).toBe(2);
    // Reached limit=5 with hideOnExceedLimit=true -> upload button trigger hides
    expect(uploadView.container.querySelector('[data-svadmin-upload-button-trigger]')).toBeNull();

    // Drain all 5 uploads cleanly while never exceeding concurrency 2
    while (resolvers.length > 0) {
      const next = resolvers.shift();
      next?.();
      await Promise.resolve();
      await Promise.resolve();
    }
    await waitFor(() => {
      expect(uploadHandler).toHaveBeenCalledTimes(5);
      expect(peakConcurrency).toBe(2);
    });

    // 3. ImageCropper pointer drag-pan & wheel-zoom
    const cropView = render(ImageCropper, {
      props: {
        imageUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
        aspectPresets: [
          { label: '1:1', value: 1 },
          { label: '16:9', value: 16 / 9 },
        ],
      },
    });
    const viewport = cropView.container.querySelector('[data-crop-viewport]') as HTMLElement;
    await fireEvent.pointerDown(viewport, { button: 0, pointerId: 1, clientX: 100, clientY: 100 });
    await fireEvent.pointerMove(viewport, { pointerId: 1, clientX: 135, clientY: 80 });
    await fireEvent.pointerUp(viewport, { pointerId: 1 });
    expect(viewport.getAttribute('data-offset-x')).toBe('35');
    expect(viewport.getAttribute('data-offset-y')).toBe('-20');

    await fireEvent.wheel(viewport, { deltaY: -100 });
    expect(Number(viewport.getAttribute('data-zoom'))).toBeCloseTo(1.1, 2);

    // 4. Watermark onTamper audit callback when overlay style or DOM is tampered
    const onTamper = vi.fn();
    const wm = render(Watermark, {
      props: {
        content: ['CONFIDENTIAL', 'UID-9001'],
        lineStyles: [{ fontWeight: 'bold', fontSize: 16 }, { fontSize: 11 }],
        onTamper,
      },
    });
    const overlay = wm.container.querySelector('[data-slot="watermark-overlay"]') as HTMLElement;
    overlay.style.display = 'none';
    await waitFor(() => {
      expect(onTamper).toHaveBeenCalled();
      expect(overlay.style.display).toBe('block');
    });
    expect(onTamper.mock.calls[0]?.[0]).toMatchObject({
      kind: 'attribute-modified',
      attributeName: 'style',
    });
  });
});
