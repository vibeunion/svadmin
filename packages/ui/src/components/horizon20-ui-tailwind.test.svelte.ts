import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { tick } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CopyButton from './CopyButton.svelte';
import EmptyState from './EmptyState.svelte';
import Flex from './Flex.svelte';
import FloatButtonBackTop from './FloatButtonBackTop.svelte';
import HighlightText from './HighlightText.svelte';
import ListItem from './ListItem.svelte';
import ListItemMeta from './ListItemMeta.svelte';
import Row from './Row.svelte';
import Space from './Space.svelte';
import Spin from './Spin.svelte';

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

describe('Horizon-20 Lane 1: Pure-Tailwind 0-<style> Feedback, Layout, List & Utility Primitives', () => {
  it('enforces zero <style> blocks across all 11 refactored Horizon-20 @svadmin/ui components', () => {
    for (const rel of [
      './Spin.svelte',
      './EmptyState.svelte',
      './FloatButtonBackTop.svelte',
      './Affix.svelte',
      './Space.svelte',
      './Flex.svelte',
      './Row.svelte',
      './ListItem.svelte',
      './ListItemMeta.svelte',
      './CopyButton.svelte',
      './HighlightText.svelte',
    ]) {
      expect(readFile(rel)).not.toContain('<style');
    }
  });

  it('renders pure-Tailwind Spin 4-dot staggered matrix, progress ring, and EmptyState simple compact variant (h20-1 & h20-2)', () => {
    const dotSpin = render(Spin, {
      dot: true,
      tip: 'Syncing cluster…',
    });
    const dots = mustQuery<HTMLElement>(dotSpin.container, '.svadmin-spin__dots');
    expect(dots.className).toContain('animate-spin');
    expect(dotSpin.container.querySelectorAll('.svadmin-spin__dot-item')).toHaveLength(4);
    expect(dotSpin.container.textContent).toContain('Syncing cluster…');
    cleanup();

    const pctSpin = render(Spin, {
      percent: 65,
    });
    const ring = mustQuery<SVGElement>(pctSpin.container, '.svadmin-spin__progress-ring');
    expect(ring.getAttribute('data-percent')).toBe('65');
    cleanup();

    const emptyView = render(EmptyState, {
      title: 'No matching shards',
      description: 'Adjust filter criteria',
      variant: 'simple',
    });
    const emptyRoot = mustQuery<HTMLElement>(emptyView.container, '.empty-state');
    expect(emptyRoot.getAttribute('data-variant')).toBe('simple');
    expect(emptyRoot.className).toContain('py-4');
    const iconWrap = mustQuery<HTMLElement>(emptyView.container, '.empty-state__icon');
    expect(iconWrap.className).toContain('size-10');
  });

  it('renders pure-Tailwind FloatButtonBackTop scroll progress ring plus Space, Flex, and Row layout primitives (h20-3)', async () => {
    Object.defineProperty(window, 'scrollY', { value: 300, configurable: true });
    const onBackTop = vi.fn();
    const backTopView = render(FloatButtonBackTop, {
      props: {
        visibilityHeight: 100,
        position: 'bottom-left',
        showProgress: true,
        tooltip: '',
        onclick: onBackTop,
      },
    });
    await tick();

    const btn = mustQuery<HTMLButtonElement>(
      backTopView.container,
      '[data-svadmin-component="FloatButtonBackTop"]',
    );
    expect(btn.className).toContain('bottom-6');
    expect(btn.className).toContain('start-6');
    expect(backTopView.getByTestId('backtop-progress-ring')).toBeTruthy();

    await fireEvent.click(btn);
    expect(onBackTop).toHaveBeenCalledTimes(1);
    Object.defineProperty(window, 'scrollY', { value: 0, configurable: true });
    cleanup();

    const spaceView = render(Space, { direction: 'vertical', inline: true });
    const spaceRoot = mustQuery<HTMLElement>(spaceView.container, '.svadmin-space');
    expect(spaceRoot.className).toContain('inline-flex');
    expect(spaceRoot.className).toContain('flex-col');
    cleanup();

    const flexView = render(Flex, { vertical: true, gap: 'sm' });
    expect(mustQuery<HTMLElement>(flexView.container, '.svadmin-flex').className).toContain('min-w-0');
    cleanup();

    const rowView = render(Row, { wrap: false });
    expect(mustQuery<HTMLElement>(rowView.container, '.svadmin-row').className).toContain('overflow-x-auto');
  });

  it('renders pure-Tailwind ListItem hoverable/selected/compact density, ListItemMeta, CopyButton, and HighlightText tones (h20-4 & h20-5)', async () => {
    const listView = render(ListItem, {
      hoverable: true,
      selected: true,
      density: 'compact',
    });
    const li = mustQuery<HTMLLIElement>(listView.container, '.svadmin-list-item');
    expect(li.getAttribute('data-hoverable')).toBe('true');
    expect(li.getAttribute('data-selected')).toBe('true');
    expect(li.getAttribute('data-density')).toBe('compact');
    expect(li.className).toContain('bg-primary/8');
    expect(li.className).toContain('py-2');
    cleanup();

    const metaView = render(ListItemMeta, {
      title: 'Primary Replica',
      description: 'Tokyo ap-northeast-1',
    });
    expect(metaView.container.textContent).toContain('Primary Replica');
    expect(metaView.container.textContent).toContain('Tokyo ap-northeast-1');
    cleanup();

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(globalThis.navigator, 'clipboard', {
      value: { writeText },
      configurable: true,
    });
    const onCopy = vi.fn();
    const copyView = render(CopyButton, {
      value: 'TENANT-2026-TOKYO',
      oncopy: onCopy,
    });
    const copyBtn = mustQuery<HTMLButtonElement>(copyView.container, '[data-svadmin-copy-button]');
    await fireEvent.click(copyBtn);
    await tick();
    expect(writeText).toHaveBeenCalledWith('TENANT-2026-TOKYO');
    expect(onCopy).toHaveBeenCalledWith('TENANT-2026-TOKYO');
    expect(copyBtn.getAttribute('data-state')).toBe('copied');
    cleanup();

    const hlView = render(HighlightText, {
      text: 'Zero-eval Tailwind pipeline ready',
      query: 'Tailwind',
      tone: 'success',
    });
    const mark = mustQuery<HTMLElement>(hlView.container, 'mark');
    expect(mark.textContent).toBe('Tailwind');
    expect(mark.className).toContain('bg-emerald-500/22');
  });
});
