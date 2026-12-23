import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import Tree, { type TreeNode } from './Tree.svelte';
import DatePicker from './DatePicker.svelte';
import Transfer from './Transfer.svelte';
import { computeTreeDropPosition, moveTreeNode } from './tree-dnd.js';
import { reorderTransferTargetKeys, resolveTransferDropPosition } from './transfer-dnd.js';
import { resolveDatePresetValue } from './date-picker-utils.js';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('Horizon-16 Lane 1B enterprise interactive enhancements', () => {
  it('moves tree nodes immutably across before, inside, after and prevents ancestor-to-descendant cycles', () => {
    const sample: TreeNode[] = [
      {
        id: 'dept-a',
        label: 'Department A',
        children: [
          { id: 'team-1', label: 'Team 1' },
          { id: 'team-2', label: 'Team 2' },
        ],
      },
      {
        id: 'dept-b',
        label: 'Department B',
        children: [{ id: 'team-3', label: 'Team 3' }],
      },
    ];

    const movedInside = moveTreeNode(sample, 'team-1', 'dept-b', 0);
    expect(movedInside[0]?.children?.map((n) => n.id)).toEqual(['team-2']);
    expect(movedInside[1]?.children?.map((n) => n.id)).toEqual(['team-3', 'team-1']);

    const movedBefore = moveTreeNode(sample, 'dept-b', 'dept-a', -1);
    expect(movedBefore.map((n) => n.id)).toEqual(['dept-b', 'dept-a']);

    const movedAfter = moveTreeNode(sample, 'team-1', 'team-2', 1);
    expect(movedAfter[0]?.children?.map((n) => n.id)).toEqual(['team-2', 'team-1']);

    const cycleAttempt = moveTreeNode(sample, 'dept-a', 'team-1', 'inside');
    expect(cycleAttempt).toBe(sample);

    expect(computeTreeDropPosition(4, 32)).toEqual({ position: 'before', dropPosition: -1 });
    expect(computeTreeDropPosition(16, 32)).toEqual({ position: 'inside', dropPosition: 0 });
    expect(computeTreeDropPosition(28, 32)).toEqual({ position: 'after', dropPosition: 1 });
  });

  it('supports Tree draggable handle config, circle-head drop indicator, 400ms auto-expand, and rich onDrop payload', async () => {
    vi.useFakeTimers();
    const onDrop = vi.fn();
    const onExpand = vi.fn();
    const nodes: TreeNode[] = [
      { id: 'n1', label: 'Root One', children: [{ id: 'n1-1', label: 'Child One' }] },
      { id: 'n2', label: 'Root Two' },
    ];

    const view = render(Tree, {
      nodes,
      draggable: { icon: true, nodeDraggable: (n) => n.id !== 'locked' },
      onDrop,
      onExpand,
    });

    expect(view.container.querySelectorAll('.svadmin-tree__drag-handle')).toHaveLength(2);

    const row1 = view.container.querySelector('[data-tree-node-id="n1"]') as HTMLElement;
    const row2 = view.container.querySelector('[data-tree-node-id="n2"]') as HTMLElement;
    vi.spyOn(row1, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      left: 0,
      right: 200,
      bottom: 32,
      width: 200,
      height: 32,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    vi.spyOn(row2, 'getBoundingClientRect').mockReturnValue({
      top: 32,
      left: 0,
      right: 200,
      bottom: 64,
      width: 200,
      height: 32,
      x: 0,
      y: 32,
      toJSON: () => ({}),
    });

    await fireEvent.dragStart(row2);
    await fireEvent.dragOver(row1, { clientY: 16 });
    expect(onExpand).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(410);
    expect(onExpand).toHaveBeenCalledWith(['n1']);
    vi.useRealTimers();

    const refreshedRow1 = view.container.querySelector('[data-tree-node-id="n1"]') as HTMLElement;
    vi.spyOn(refreshedRow1, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      left: 0,
      right: 200,
      bottom: 32,
      width: 200,
      height: 32,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    refreshedRow1.dispatchEvent(new MouseEvent('dragover', { bubbles: true, cancelable: true, clientY: 2 }));
    await waitFor(() => {
      expect(refreshedRow1.querySelector('.svadmin-tree__drop-indicator')?.getAttribute('data-position')).toBe('before');
    });
    refreshedRow1.dispatchEvent(new MouseEvent('drop', { bubbles: true, cancelable: true, clientY: 2 }));
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onDrop.mock.calls[0]?.[0]).toMatchObject({
      dragId: 'n2',
      dropId: 'n1',
      position: 'before',
      dropPosition: -1,
    });
  });

  it('evaluates lazy function presets and highlights calendar preview cell in DatePicker', async () => {
    const onChange = vi.fn();
    const lazyFn = vi.fn(() => '2026-05-20');
    expect(resolveDatePresetValue({ label: 'Milestone', value: lazyFn })).toBe('2026-05-20');

    render(DatePicker, {
      defaultOpen: true,
      shortcutsPosition: 'left',
      presets: [
        { label: 'Milestone Day', value: () => '2026-05-20' },
      ],
      onChange,
    });

    const presetBtn = await waitFor(() => {
      const btn = document.querySelector<HTMLButtonElement>('[data-date-preset="0"]');
      if (!btn) throw new Error('Preset button not mounted yet');
      return btn;
    });

    await fireEvent.mouseEnter(presetBtn);
    await waitFor(() => {
      const previewCell = document.querySelector<HTMLElement>('button[data-iso="2026-05-20"]');
      expect(previewCell?.classList.contains('is-preset-preview')).toBe(true);
    });

    await fireEvent.click(presetBtn);
    expect(onChange).toHaveBeenCalledWith('2026-05-20');
  });

  it('reorders right-panel targetKeys via drag-and-drop when Transfer targetSortable is enabled', async () => {
    expect(reorderTransferTargetKeys(['a', 'b', 'c'], 'c', 'a', 'before')).toEqual(['c', 'a', 'b']);
    expect(reorderTransferTargetKeys(['a', 'b', 'c'], 'a', 'b', 'after')).toEqual(['b', 'a', 'c']);
    expect(resolveTransferDropPosition(10, 0, 32)).toBe('before');
    expect(resolveTransferDropPosition(26, 0, 32)).toBe('after');

    const onChange = vi.fn();
    const onTargetReorder = vi.fn();
    const view = render(Transfer, {
      dataSource: [
        { key: 'k1', title: 'Alpha' },
        { key: 'k2', title: 'Beta' },
        { key: 'k3', title: 'Gamma' },
      ],
      targetKeys: ['k1', 'k2', 'k3'],
      targetSortable: true,
      onChange,
      onTargetReorder,
    });

    const rightPanel = view.container.querySelector('[data-transfer-side="right"]') as HTMLElement;
    expect(rightPanel.getAttribute('data-transfer-sortable')).toBe('true');
    expect(rightPanel.querySelectorAll('[data-transfer-drag-handle="true"]')).toHaveLength(3);

    const rowK3 = rightPanel.querySelector('[data-transfer-row="k3"]') as HTMLElement;
    const rowK1 = rightPanel.querySelector('[data-transfer-row="k1"]') as HTMLElement;
    vi.spyOn(rowK1, 'getBoundingClientRect').mockReturnValue({
      top: 0,
      left: 0,
      right: 200,
      bottom: 34,
      width: 200,
      height: 34,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });

    await fireEvent.dragStart(rowK3);
    await fireEvent.dragOver(rowK1, { clientY: 5 });
    expect(rowK1.getAttribute('data-drop-position')).toBe('before');
    await fireEvent.drop(rowK1, { clientY: 5 });

    expect(onTargetReorder).toHaveBeenCalledWith(['k3', 'k1', 'k2'], 'k3');
    expect(onChange).toHaveBeenCalledWith(['k3', 'k1', 'k2'], 'right', ['k3']);
  });
});
