import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import ContextMenu from './ContextMenu.svelte';
import DescriptionList from './content/DescriptionList.svelte';
import FileListRow from './content/FileListRow.svelte';
import PageSection from './content/PageSection.svelte';
import NotificationDrawer from './NotificationDrawer.svelte';
import Transfer from './Transfer.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-23 Lane 1: Custom CSS Cleanup & Pure-Tailwind Migration Across 14 @svadmin/ui Components', () => {
  it('enforces zero <style> blocks and zero hardcoded color literals across all 14 migrated @svadmin/ui components', () => {
    for (const rel of [
      './Transfer.svelte',
      './ContextMenu.svelte',
      './Header.svelte',
      './NotificationDrawer.svelte',
      './content/DescriptionList.svelte',
      './ResourceOverview.svelte',
      './ResourceOverviewCard.svelte',
      './RowActions.svelte',
      './BoundRecordDetailDrawer.svelte',
      './FileUploadField.svelte',
      './FilterCollectionInput.svelte',
      './content/FileListRow.svelte',
      './content/DashboardPage.svelte',
      './content/PageSection.svelte',
    ]) {
      const src = readFile(rel);
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
    }
  });

  it('renders pure-Tailwind Transfer flat 4px panels, 2px rows with drop-position shadow variants, and moves selected items (h23-1)', async () => {
    const onChange = vi.fn();
    const view = render(Transfer, {
      dataSource: [
        { key: 'n-1', title: 'pg-primary-01' },
        { key: 'n-2', title: 'pg-replica-02' },
      ],
      targetKeys: [],
      targetSortable: true,
      onChange,
    });

    const panel = view.container.querySelector('.svadmin-transfer-panel');
    expect(panel?.className).toContain('rounded-[4px]');
    const row = view.container.querySelector('[data-transfer-row="n-1"]');
    expect(row?.className).toContain('rounded-[2px]');
    expect(row?.className).toContain('data-[drop-position=before]:shadow-[inset_0_2px_0_0_var(--primary)]');

    const rowButton = row?.querySelector<HTMLElement>('[role="button"]');
    if (!rowButton) throw new Error('Expected transfer item button');
    await fireEvent.click(rowButton);

    const moveRightBtn = view.container.querySelector<HTMLButtonElement>('[data-transfer-action="move-right"]');
    if (!moveRightBtn) throw new Error('Expected move-right button');
    await fireEvent.click(moveRightBtn);
    expect(onChange).toHaveBeenCalledWith(['n-1'], 'right', ['n-1']);
  });

  it('renders pure-Tailwind DescriptionList flat fill-2 inline editor and ContextMenu viewport flip classes (h23-2 & h23-3)', async () => {
    const onSave = vi.fn().mockResolvedValue(true);
    const descView = render(DescriptionList, {
      title: 'Cluster Details',
      bordered: true,
      columns: 2,
      editable: { onSave },
      items: [
        { key: 'region', label: 'Region', value: 'ap-east-1', editable: true },
        { key: 'tier', label: 'Tier', value: 'Dedicated' },
      ],
    });

    const editTrigger = descView.container.querySelector<HTMLButtonElement>('[data-slot="descriptions-edit-trigger"]');
    if (!editTrigger) throw new Error('Expected inline edit trigger');
    await fireEvent.click(editTrigger);

    const input = descView.container.querySelector<HTMLInputElement>('[data-slot="descriptions-inline-input"]');
    if (!input) throw new Error('Expected flat inline input');
    expect(input.className).toContain('rounded-[2px]');
    expect(input.className).toContain('bg-[var(--svadmin-fill-2,var(--muted))]');

    await fireEvent.input(input, { target: { value: 'eu-central-1' } });
    const saveBtn = descView.container.querySelector<HTMLButtonElement>('[data-slot="descriptions-inline-save"]');
    if (!saveBtn) throw new Error('Expected inline save button');
    await fireEvent.click(saveBtn);
    expect(onSave).toHaveBeenCalledWith('region', 'eu-central-1', expect.any(Object));
    cleanup();

    const onSelect = vi.fn();
    const menuView = render(ContextMenu, {
      portal: false,
      openDelay: 0,
      items: [
        {
          key: 'export',
          label: 'Export',
          children: [{ key: 'csv', label: 'CSV' }],
        },
      ],
      onselect: onSelect,
    });
    const triggerRegion = menuView.container.querySelector<HTMLElement>('[data-svadmin-component="ContextMenu"]');
    if (!triggerRegion) throw new Error('Expected context menu trigger');
    await fireEvent.contextMenu(triggerRegion, { clientX: 40, clientY: 40 });

    const parentItem = menuView.container.querySelector<HTMLButtonElement>('[data-context-menu-key="export"]');
    if (!parentItem) throw new Error('Expected export menuitem');
    await fireEvent.click(parentItem);

    const submenu = menuView.container.querySelector<HTMLElement>('[data-svadmin-context-menu-submenu="true"]');
    expect(submenu?.className).toContain('data-[flip-x=true]:end-full');
    expect(submenu?.className).toContain('data-[flip-y=true]:bottom-0');
  });

  it('renders pure-Tailwind NotificationDrawer unread filter/DND and FileListRow/PageSection tokens (h23-4 & h23-5)', async () => {
    const onToggleDnd = vi.fn();
    render(NotificationDrawer, {
      open: true,
      onToggleDnd,
      items: [
        { id: '1', title: 'Replica lag alert', category: 'SECURITY', read: false, tone: 'danger' },
        { id: '2', title: 'Backup finished', category: 'SYSTEM', read: true, tone: 'success' },
      ],
    });

    const dndBtn = document.querySelector<HTMLButtonElement>('.notification-dnd');
    if (!dndBtn) throw new Error('Expected DND toggle button');
    await fireEvent.click(dndBtn);
    expect(onToggleDnd).toHaveBeenCalledWith(true);

    const unreadToggle = document.querySelector<HTMLButtonElement>('[data-notification-unread-only]');
    if (!unreadToggle) throw new Error('Expected unread-only toggle');
    await fireEvent.click(unreadToggle);
    expect(document.querySelectorAll('.notification-item')).toHaveLength(1);
    cleanup();

    const onDownload = vi.fn();
    const rowView = render(FileListRow, {
      file: { id: 'f-1', name: 'audit-2026.csv', size: '128 KB' },
      ondownload: onDownload,
    });
    const btns = rowView.getAllByRole('button');
    const firstBtn = btns[0];
    if (!firstBtn) throw new Error('Expected download button');
    await fireEvent.click(firstBtn);
    expect(onDownload).toHaveBeenCalledTimes(1);
    cleanup();

    const secView = render(PageSection, {
      title: 'Topology Overview',
      children: (() => {}) as never,
    });
    expect(
      secView.container.querySelector('[data-svadmin-page-section]')?.className,
    ).toContain('gap-[var(--svadmin-space-4)]');
  });
});
