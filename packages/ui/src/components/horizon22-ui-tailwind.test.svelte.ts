import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AppFooter from './AppFooter.svelte';
import CollapseItem from './CollapseItem.svelte';
import DataState from './content/DataState.svelte';
import GridCell from './GridCell.svelte';
import LayoutPrimitive from './LayoutPrimitive.svelte';
import TypographyText from './TypographyText.svelte';
import Alert from './ui/alert/alert.svelte';
import Badge from './ui/badge/badge.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

afterEach(() => {
  cleanup();
});

describe('Horizon-22 Lane 1: Custom CSS Cleanup & Pure-Tailwind Migration Across 12 @svadmin/ui Components', () => {
  it('enforces zero <style> blocks across all 12 migrated @svadmin/ui components', () => {
    for (const rel of [
      './TypographyText.svelte',
      './CollapseItem.svelte',
      './DateRangePanelFooter.svelte',
      './ui/alert/alert.svelte',
      './ui/badge/badge.svelte',
      './AppFooter.svelte',
      './ConfirmDialog.svelte',
      './LayoutSider.svelte',
      './LayoutTopNav.svelte',
      './GridCell.svelte',
      './LayoutPrimitive.svelte',
      './content/DataState.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders pure-Tailwind TypographyText flat fill-2 inline editor, keyboard kbd, code/mark, and standalone CollapseItem disclosure (h22-1 & h22-2)', async () => {
    const onTextChange = vi.fn();
    const editView = render(TypographyText, {
      text: 'ap-northeast-1',
      editable: true,
      code: true,
      onchange: onTextChange,
    });
    expect(editView.container.textContent).toContain('ap-northeast-1');
    const editBtn = editView.getByRole('button');
    await fireEvent.click(editBtn);
    const input = editView.container.querySelector<HTMLInputElement>('input');
    if (!input) throw new Error('Expected flat inline editor input');
    expect(input.className).toContain('rounded-[2px]');
    await fireEvent.input(input, { target: { value: 'ap-southeast-1' } });
    await fireEvent.keyDown(input, { key: 'Enter' });
    expect(onTextChange).toHaveBeenCalledWith('ap-southeast-1');
    cleanup();

    const onCollapseChange = vi.fn();
    const collapseView = render(CollapseItem, {
      title: 'Replica Health Details',
      description: 'Read-only standby metrics',
      defaultOpen: false,
      onchange: onCollapseChange,
    });
    const trigger = collapseView.getByRole('button');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    await fireEvent.click(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(onCollapseChange).toHaveBeenCalledWith(true);
  });

  it('renders pure-Tailwind Alert closable/center, Badge status/count, AppFooter, LayoutPrimitive, GridCell, and DataState (h22-4 & h22-5)', async () => {
    const onAlertClose = vi.fn();
    const alertView = render(Alert, {
      type: 'warning',
      title: 'Maintenance Window',
      description: 'Scheduled shard rebalance at 02:00 UTC',
      closable: true,
      center: true,
      onClose: onAlertClose,
    });
    const alertEl = alertView.getByRole('alert');
    expect(alertEl.getAttribute('data-center')).toBe('true');
    const closeBtn = alertView.container.querySelector<HTMLButtonElement>('[data-slot="alert-close"]');
    if (!closeBtn) throw new Error('Expected alert close button');
    await fireEvent.click(closeBtn);
    expect(onAlertClose).toHaveBeenCalledTimes(1);
    cleanup();

    const badgeView = render(Badge, {
      status: 'processing',
      text: 'Replicating',
    });
    expect(badgeView.container.textContent).toContain('Replicating');
    cleanup();

    const onFooterClick = vi.fn();
    const footerView = render(AppFooter, {
      copyright: '2026 Control Plane',
      links: [{ label: 'Status', onclick: onFooterClick }],
    });
    await fireEvent.click(footerView.getByRole('button', { name: 'Status' }));
    expect(onFooterClick).toHaveBeenCalledTimes(1);
    cleanup();

    const layoutView = render(LayoutPrimitive, { hasSider: true });
    expect(
      layoutView.container.querySelector('[data-svadmin-component="LayoutPrimitive"]')?.className,
    ).toContain('flex-row');
    cleanup();

    const cellView = render(GridCell, { span: 2 });
    expect(
      cellView.container.querySelector('[data-svadmin-component="GridCell"]')?.className,
    ).toContain('min-w-0');
    cleanup();

    const stateView = render(DataState, {
      state: 'filtered-empty',
      title: 'Zero matched nodes',
    });
    expect(stateView.container.textContent).toContain('Zero matched nodes');
  });
});
