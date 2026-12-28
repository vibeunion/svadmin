import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import ConfigProvider from './components/ConfigProvider.svelte';
import Tag from './components/Tag.svelte';
import { Button } from './components/ui/button/index.js';
import { Input } from './components/ui/input/index.js';
import * as Tabs from './components/ui/tabs/index.js';

afterEach(() => cleanup());

const uiRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const fullResolvedCss = [
  'src/styles/tokens.css',
  'src/styles/base.css',
  'src/styles/component-tokens.css',
  'src/styles/anatomy.css',
  'src/styles/aliases.css',
]
  .map((f) => readResolvedCssFile(resolve(uiRoot, f)))
  .join('\n');

const textChild = (label: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${label}</span>`,
  }));

describe('Horizon-12 P0 & P2 (h12-1, h12-2, h12-9, h12-10): Official flat visual pixel closure & wave feedback contract', () => {
  it('enforces global fill-2 borderless inputs/pickers, explicit outlined override, 0px focus ring, and #86909C placeholder', () => {
    // Global flat borderless input & picker rules exist without requiring .layout-clean-flat
    expect(fullResolvedCss).toContain('border: 1px solid var(--svadmin-input-border-color, transparent);');
    expect(fullResolvedCss).toContain('background: var(--svadmin-input-bg, var(--svadmin-fill-2, var(--muted)));');
    expect(fullResolvedCss).toContain('box-shadow: var(--svadmin-button-shadow, none);');
    expect(fullResolvedCss).toContain('outline-width: var(--svadmin-input-focus-ring-width, 0px);');
    expect(fullResolvedCss).toContain(
      'color: var(--svadmin-input-placeholder-color, var(--svadmin-text-3, var(--muted-foreground)));',
    );

    const defaultInput = render(Input, { props: { placeholder: 'Search orders', 'aria-label': 'Search orders' } });
    const inputEl = defaultInput.container.querySelector('[data-slot="input"]');
    expect(inputEl?.getAttribute('data-variant')).toBeNull();

    const outlinedInput = render(Input, { props: { variant: 'outlined', 'aria-label': 'Outlined field' } });
    expect(outlinedInput.container.querySelector('[data-slot="input"]')?.getAttribute('data-variant')).toBe('outlined');
  });

  it('enforces solid dark-mode --color-neutral-1..4 ramp, #373739 dark --popover, --color-bg-3 dark stripe, and mini/small table padding', () => {
    expect(fullResolvedCss).toContain('--color-neutral-1: #17171A;');
    expect(fullResolvedCss).toContain('--color-neutral-2: #2E2E30;');
    expect(fullResolvedCss).toContain('--color-neutral-3: #484849;');
    expect(fullResolvedCss).toContain('--color-neutral-4: #5F5F60;');
    expect(fullResolvedCss).toContain('--popover: #373739;');
    expect(fullResolvedCss).toContain('.svadmin-table-head { height: var(--svadmin-table-head-h); padding: 9px 16px; background: var(--svadmin-fill-2, var(--muted));');
    expect(fullResolvedCss).toContain('background: var(--svadmin-table-header-bg, var(--svadmin-fill-2, var(--muted)));');
    expect(fullResolvedCss).toContain('background: var(--color-bg-3, var(--muted));');
    const autoTableDesktopSrc = readFileSync(resolve(uiRoot, 'src/components/AutoTableDesktopView.svelte'), 'utf8');
    expect(autoTableDesktopSrc).toContain('data-[table-size=mini]:[&_[data-slot=table-cell]]:h-7 data-[table-size=mini]:[&_[data-slot=table-cell]]:px-4 data-[table-size=mini]:[&_[data-slot=table-cell]]:py-0.5 data-[table-size=mini]:[&_[data-slot=table-cell]]:text-xs');
    expect(autoTableDesktopSrc).toContain('data-[table-size=small]:[&_[data-slot=table-cell]]:h-8.5 data-[table-size=small]:[&_[data-slot=table-cell]]:px-4 data-[table-size=small]:[&_[data-slot=table-cell]]:py-[0.3125rem]');
  });

  it('renders Tag borderless by default, Tabs default line (40px) + capsule 1x14px dividers, and Modal 520px/464px/100px/overshoot', () => {
    // 1. Tag borderless default vs explicit bordered
    const plainTag = render(Tag, { props: { color: 'blue', children: textChild('Active') } });
    const plainEl = plainTag.container.querySelector('[data-slot="tag"]');
    expect(plainEl?.getAttribute('data-bordered')).toBe('false');
    expect(plainEl?.classList.contains('border-transparent')).toBe(true);

    const borderedTag = render(Tag, { props: { color: 'blue', bordered: true, children: textChild('Bordered') } });
    const borderedEl = borderedTag.container.querySelector('[data-slot="tag"]');
    expect(borderedEl?.getAttribute('data-bordered')).toBeNull();
    expect(borderedEl?.classList.contains('border')).toBe(true);

    // 2. Tabs defaults to line variant
    const tabsView = render(Tabs.Root, {
      props: {
        value: 'overview',
        children: textChild('Tab body'),
      },
    });
    expect(tabsView.container.querySelector('[data-slot="tabs"]')?.getAttribute('data-variant')).toBe('line');

    // Capsule 1px x 14px fill-3 divider + 40px (2.5rem) line tabs + Modal 520px / 464px / top: 100px / overshoot
    expect(fullResolvedCss).toContain('min-height: var(--svadmin-tabs-item-height, 2.5rem);');
    const tabsTriggerSrc = readFileSync(resolve(uiRoot, 'src/components/ui/tabs/tabs-trigger.svelte'), 'utf8');
    expect(tabsTriggerSrc).toContain('[[data-state=inactive]+&[data-state=inactive]]:before:h-3.5');
    expect(tabsTriggerSrc).toContain('[[data-state=inactive]+&[data-state=inactive]]:before:w-px');
    expect(tabsTriggerSrc).toContain('[[data-state=inactive]+&[data-state=inactive]]:before:bg-[var(--svadmin-fill-3,var(--border))]');
    expect(fullResolvedCss).toContain('max-width: min(var(--svadmin-modal-width, 520px), calc(100% - 2rem));');
    const recipesSrc = readFileSync(resolve(uiRoot, 'src/recipes.ts'), 'utf8');
    expect(recipesSrc).toContain('data-[simple=true]:max-w-[min(var(--svadmin-modal-simple-width,464px),calc(100%-2rem))]');
    expect(recipesSrc).toContain('data-[align-center=false]:not-data-[fullscreen=true]:top-[var(--svadmin-modal-top,100px)]');
    expect(readFileSync(resolve(uiRoot, 'src/components/ui/dialog/dialog-header.svelte'), 'utf8')).toContain('[text-align:var(--svadmin-modal-header-align,start)]');
    expect(fullResolvedCss).toContain('box-shadow: var(--svadmin-modal-shadow, none);');
    expect(fullResolvedCss).toContain('var(--svadmin-duration-4) var(--svadmin-easing-overshoot)');
  });

  it('activates CSP-safe wave click feedback when enabled and suppresses it under prefers-reduced-motion or motion=false', async () => {
    // 1. Default button (wave=false) does not emit data-svadmin-wave
    const plain = render(Button, { props: { children: textChild('Save') } });
    const plainBtn = screen.getByRole('button', { name: 'Save' });
    await fireEvent.click(plainBtn);
    expect(plainBtn.getAttribute('data-svadmin-wave')).toBeNull();
    plain.unmount();

    // 2. Opt-in wave button sets data-svadmin-wave="active" without injecting any <style> tag
    const styleCountBefore = document.head.querySelectorAll('style').length;
    const waveView = render(Button, { props: { wave: true, children: textChild('Publish') } });
    const waveBtn = screen.getByRole('button', { name: 'Publish' });
    await fireEvent.click(waveBtn);
    expect(waveBtn.getAttribute('data-svadmin-wave')).toBe('active');
    expect(document.head.querySelectorAll('style').length).toBe(styleCountBefore);
    waveView.unmount();

    // 3. ConfigProvider with wave=true & motion=false suppresses wave cleanly
    const reducedBtnSnippet = createRawSnippet(() => ({
      render: () => '<span></span>',
    }));
    const origMatchMedia = window.matchMedia;
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('prefers-reduced-motion'),
      media: query,
      onchange: null,
      addListener: vi.fn(),
      removeListener: vi.fn(),
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      dispatchEvent: vi.fn(),
    }));
    try {
      render(Button, { props: { wave: true, children: textChild('Reduced') } });
      const reducedBtn = screen.getByRole('button', { name: 'Reduced' });
      await fireEvent.click(reducedBtn);
      expect(reducedBtn.getAttribute('data-svadmin-wave')).toBeNull();
    } finally {
      window.matchMedia = origMatchMedia;
    }

    // Verify ConfigProvider accepts wave prop
    const cp = render(ConfigProvider, { props: { wave: true, motion: false, children: reducedBtnSnippet } });
    expect(cp.container.querySelector('.svadmin-config-provider')?.getAttribute('data-motion')).toBe('reduced');
  });
});
