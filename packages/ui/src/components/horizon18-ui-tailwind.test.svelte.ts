import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AutoComplete from './AutoComplete.svelte';
import Horizon18SplitterHost from './horizon18-splitter.test-host.svelte';
import InputSearch from './InputSearch.svelte';
import MentionsInput from './MentionsInput.svelte';
import OtpInput from './OtpInput.svelte';
import PasswordInput from './PasswordInput.svelte';
import SegmentedControl from './SegmentedControl.svelte';
import Tag from './Tag.svelte';
import { PRESET_TAG_COLOR_CLASSES } from './tag-styles.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');

function mustQuery<E extends Element>(root: ParentNode, selector: string): E {
  const found = root.querySelector<E>(selector);
  if (!found) throw new Error(`Expected element matching ${selector}`);
  return found;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-18 Lane 1A & 1B: Pure-Tailwind 0-<style> Controls & Enhanced Splitter', () => {
  it('verifies zero <style> blocks across refactored AutoComplete, MentionsInput, SegmentedControl, InputSearch, PasswordInput, OtpInput, Tag, and Splitter', () => {
    for (const rel of [
      './AutoComplete.svelte',
      './MentionsInput.svelte',
      './SegmentedControl.svelte',
      './InputSearch.svelte',
      './PasswordInput.svelte',
      './OtpInput.svelte',
      './Tag.svelte',
      './Splitter.svelte',
      './SplitterPanel.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('aligns AutoComplete and MentionsInput flat fill-2 -> bg-card single-border surface, flat error fills, and 36px option rows (h18-1)', async () => {
    const onSelect = vi.fn();
    const acView = render(AutoComplete, {
      options: [
        { value: 'tokyo', label: 'Tokyo Cluster' },
        { value: 'osaka', label: 'Osaka Failover' },
      ],
      status: 'error',
      onSelect,
    });

    const acInput = acView.getByRole('combobox') as HTMLInputElement;
    expect(acInput.className).toContain('rounded-[2px]');
    expect(acInput.className).toContain('bg-[var(--danger-light-1)]');

    await fireEvent.focus(acInput);
    expect(acInput.getAttribute('aria-expanded')).toBe('true');

    const firstOption = document.querySelector<HTMLButtonElement>('.autocomplete-option');
    expect(firstOption).not.toBeNull();
    if (firstOption) {
      expect(firstOption.className).toContain('h-9');
      await fireEvent.click(firstOption);
      expect(onSelect).toHaveBeenCalledWith('tokyo');
    }

    const mentionsView = render(MentionsInput, {
      value: '@',
      status: 'warning',
      options: [{ value: 'alice', label: 'Alice Ops' }],
    });
    const mentionsTextarea = mustQuery<HTMLTextAreaElement>(mentionsView.container, 'textarea');
    expect(mentionsTextarea.className).toContain('rounded-[2px]');
    expect(mentionsTextarea.className).toContain('bg-[var(--warning-light-1)]');
    expect(mentionsTextarea.className).not.toContain('focus-visible:ring-1');
  });

  it('renders zero-<style> borderless SegmentedControl track/thumb and unified flat InputSearch with inline icon or enterButton (h18-2)', async () => {
    const onSegChange = vi.fn();
    const segView = render(SegmentedControl, {
      options: [
        { value: 'day', label: 'Daily' },
        { value: 'week', label: 'Weekly' },
        { value: 'month', label: 'Monthly' },
      ],
      value: 'day',
      onChange: onSegChange,
    });

    const segRoot = mustQuery<HTMLElement>(segView.container, '[data-slot="segmented-control-root"]');
    expect(segRoot.className).toContain('bg-[var(--svadmin-fill-2)]');
    expect(segRoot.className).toContain('border-0');
    expect(segRoot.className).toContain('rounded-[2px]');

    const weekBtn = mustQuery<HTMLButtonElement>(segView.container, '[data-svadmin-segment-value="week"]');
    await fireEvent.click(weekBtn);
    expect(onSegChange).toHaveBeenCalledWith('week');

    const onSearch = vi.fn();
    const searchView = render(InputSearch, {
      value: 'order-8841',
      allowClear: true,
      enterButton: 'Search Orders',
      onsearch: onSearch,
    });

    const root = mustQuery<HTMLElement>(searchView.container, '[data-svadmin-component="InputSearch"]');
    expect(root.getAttribute('data-enter-button')).toBe('true');

    const submitBtn = searchView.getByRole('button', { name: 'Search Orders' });
    await fireEvent.click(submitBtn);
    expect(onSearch).toHaveBeenCalledWith('order-8841');

    const clearBtn = searchView.getByRole('button', { name: /clear|清除/iu });
    await fireEvent.click(clearBtn);
    expect(onSearch).toHaveBeenLastCalledWith('');
  });

  it('surfaces real-time CapsLock badge, visibility toggle, and strength meter in PasswordInput + ringless OtpInput cells (h18-3)', async () => {
    const pwdView = render(PasswordInput, {
      id: 'pwd-h18',
      value: 'Str0ng!Pass2026',
      showStrength: true,
      showCapsLockWarning: true,
    });

    const pwdField = mustQuery<HTMLElement>(pwdView.container, '[data-svadmin-password-field]');
    expect(pwdField.className).toContain('bg-[var(--svadmin-fill-2)]');
    expect(pwdField.className).toContain('rounded-[2px]');
    expect(pwdView.container.querySelector('[data-svadmin-password-capslock]')).toBeNull();

    const control = mustQuery<HTMLInputElement>(pwdView.container, '[data-svadmin-password-control]');
    const capsEvent = new KeyboardEvent('keydown', { key: 'A', bubbles: true });
    Object.defineProperty(capsEvent, 'getModifierState', {
      value: (mod: string) => mod === 'CapsLock',
    });
    control.dispatchEvent(capsEvent);
    await tick();

    const capsBadge = mustQuery<HTMLElement>(pwdView.container, '[data-svadmin-password-capslock]');
    expect(capsBadge.textContent?.trim().length).toBeGreaterThan(0);

    const toggleBtn = mustQuery<HTMLButtonElement>(pwdView.container, '[data-svadmin-password-toggle]');
    await fireEvent.click(toggleBtn);
    expect(control.type).toBe('text');

    const strengthFill = mustQuery<HTMLElement>(pwdView.container, '.svadmin-password-input__strength-fill');
    expect(strengthFill.getAttribute('data-tone')).toBe('success');

    const otpView = render(OtpInput, {
      length: 4,
      value: '42',
      status: 'error',
    });
    const firstOtpCell = mustQuery<HTMLInputElement>(otpView.container, 'input');
    expect(firstOtpCell.className).toContain('bg-[var(--danger-light-1)]');
    expect(firstOtpCell.className).not.toContain('focus:ring-2');
  });

  it('defaults Tag to borderless light fill across 14 preset palettes, supports explicit bordered={true}, and toggles checkable state (h18-4)', async () => {
    expect(Object.keys(PRESET_TAG_COLOR_CLASSES).length).toBeGreaterThanOrEqual(14);

    const defaultTag = render(Tag, { color: 'blue' });
    const tagNode = mustQuery<HTMLElement>(defaultTag.container, '[data-slot="tag"]');
    expect(tagNode.getAttribute('data-bordered')).toBe('false');
    expect(tagNode.className).toContain('border-transparent');
    expect(tagNode.className).toContain('rounded-[2px]');

    cleanup();

    const borderedTag = render(Tag, { color: 'green', bordered: true });
    const borderedNode = mustQuery<HTMLElement>(borderedTag.container, '[data-slot="tag"]');
    expect(borderedNode.getAttribute('data-bordered')).toBeNull();
    expect(borderedNode.className).not.toContain('border-transparent');

    cleanup();

    const onCheckChange = vi.fn();
    const checkableTag = render(Tag, {
      checkable: true,
      defaultChecked: false,
      onChange: onCheckChange,
    });
    const checkRoot = mustQuery<HTMLElement>(checkableTag.container, '[data-slot="tag"]');
    expect(checkRoot.getAttribute('data-checked')).toBe('false');
    const btn = mustQuery<HTMLButtonElement>(checkableTag.container, '.svadmin-tag__control');
    await fireEvent.click(btn);
    expect(onCheckChange).toHaveBeenCalledWith(true);
    expect(checkRoot.getAttribute('data-checked')).toBe('true');
  });

  it('supports Splitter double-click divider reset, resetSizes(), auto collapsible icon visibility, and snapCollapse callback (h18-5)', async () => {
    const onResize = vi.fn();
    const onCollapse = vi.fn();

    const view = render(Horizon18SplitterHost, {
      leftDefaultSize: 30,
      rightDefaultSize: 70,
      leftMin: 20,
      leftCollapsible: { start: true, showCollapsibleIcon: 'auto' },
      snapCollapse: true,
      snapThreshold: 4,
      onResize,
      onCollapse,
    });

    const bar = mustQuery<HTMLElement>(view.container, '[data-slot="splitter-bar"]');
    expect(bar.tabIndex).toBe(0);

    const collapseBtn = mustQuery<HTMLButtonElement>(view.container, '[data-slot="splitter-collapse-trigger"]');
    expect(collapseBtn.className).toContain('opacity-0');
    expect(collapseBtn.className).toContain('group-hover/splitter-bar:opacity-100');

    await fireEvent.keyDown(bar, { key: 'ArrowRight', shiftKey: true });
    const leftPanel = mustQuery<HTMLElement>(view.container, '[data-svadmin-splitter-panel="0"]');
    expect(leftPanel.getAttribute('style')).toContain('45%');

    await fireEvent.dblClick(bar, { shiftKey: true });
    expect(leftPanel.getAttribute('style')).toContain('30%');

    await fireEvent.click(collapseBtn);
    expect(onCollapse).toHaveBeenCalled();
    expect(leftPanel.getAttribute('data-collapsed')).toBe('true');

    const restored = view.component.triggerReset();
    await tick();
    expect(restored).toEqual([30, 70]);
    expect(leftPanel.getAttribute('data-collapsed')).toBeNull();
  });
});
