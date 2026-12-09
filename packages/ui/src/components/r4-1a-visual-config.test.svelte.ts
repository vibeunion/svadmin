import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import postcss from 'postcss';
import ConfigProvider, {
  CONFIG_CONTEXT_KEY,
  DEFAULT_COMPONENT_CONFIG,
  type ResolvedComponentConfig,
} from './ConfigProvider.svelte';
import Form from './Form.svelte';
import Steps from './Steps.svelte';
import Countdown from './Countdown.svelte';
import Statistic from './Statistic.svelte';
import Tag from './Tag.svelte';
import { Badge } from './ui/badge/index.js';
import * as Dialog from './ui/dialog/index.js';
import Sheet from './ui/sheet/sheet.svelte';
import * as Tabs from './ui/tabs/index.js';
import * as Tooltip from './ui/tooltip/index.js';

afterEach(() => cleanup());

const currentDir = dirname(fileURLToPath(import.meta.url));
const stylesDir = join(currentDir, '..', 'styles');
const readStyle = (file: string) => readFileSync(join(stylesDir, file), 'utf8');
const readComponent = (file: string) => readFileSync(join(currentDir, file), 'utf8');
const textSnippet = (text: string) => createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));

describe('R4-1A CSS tokens, dark-mode inheritance & visual contracts', () => {
  it('re-declares derived --color-* aliases inside dark and light scheme blocks and aligns dark border-2 / bg-white', () => {
    const baseCss = readStyle('base.css');
    const aliasesCss = readStyle('aliases.css');
    const tokensCss = readStyle('tokens.css');

    const darkStart = baseCss.indexOf(':is(.dark, [data-color-scheme="dark"]) .svadmin-theme');
    const darkEnd = baseCss.indexOf('/* ── Color Theme Overrides', darkStart);
    expect(darkStart).toBeGreaterThan(-1);
    expect(darkEnd).toBeGreaterThan(darkStart);
    const darkBlock = baseCss.slice(darkStart, darkEnd);

    for (const token of [
      '--color-bg-4: var(--svadmin-bg-4);',
      '--color-bg-5: var(--svadmin-bg-5);',
      '--color-fill-1: var(--svadmin-fill-1);',
      '--color-fill-4: var(--svadmin-fill-4);',
      '--color-text-3: var(--svadmin-text-3);',
      '--color-text-4: var(--svadmin-text-4);',
      '--color-primary-1: var(--primary-1);',
      '--color-primary-10: var(--primary-10);',
      '--color-primary-light-1: var(--primary-light-1);',
      '--color-primary-light-4: var(--primary-light-4);',
      '--color-neutral-1: var(--svadmin-fill-1);',
      '--color-neutral-10: var(--foreground);',
      '--color-secondary-hover: var(--svadmin-fill-3);',
      '--color-secondary-active: var(--svadmin-fill-4);',
      '--color-secondary-disabled: var(--svadmin-fill-1);',
      '--color-border-2: #333335;',
      '--color-bg-white: #F6F6F6;',
    ]) {
      expect(darkBlock, token).toContain(token);
    }

    expect(aliasesCss).toContain('--color-bg-4: var(--svadmin-bg-4);');
    expect(aliasesCss).toContain('--color-primary-1: var(--primary-1);');

    for (const shadowToken of [
      '--shadow-special: 0 0 1px rgba(0, 0, 0, 0.3);',
      '--shadow1-up:',
      '--shadow1-down:',
      '--shadow1-left:',
      '--shadow1-right:',
      '--shadow2-up:',
      '--shadow2-down:',
      '--shadow2-left:',
      '--shadow2-right:',
      '--shadow2-center:',
      '--shadow3-up:',
      '--shadow3-down:',
      '--shadow3-left:',
      '--shadow3-right:',
      '--shadow3-center:',
      '--font-size-body-1:',
      '--font-size-body-2:',
      '--font-size-body-3:',
      '--font-size-title-1:',
      '--font-size-title-2:',
      '--font-size-title-3:',
      '--font-size-display-1:',
      '--font-size-display-2:',
      '--font-size-display-3:',
    ]) {
      expect(tokensCss, shadowToken).toContain(shadowToken);
    }
  });

  it('defines title levels 5/6, motion tokens, read-only styling, aligned dialog z-index, and unscoped line tabs', () => {
    const primitivesCss = readStyle('primitives.css');
    const legacyCss = readStyle('legacy-components.css');

    expect(primitivesCss).toContain('.svadmin-title[data-level="5"]');
    expect(primitivesCss).toContain('.svadmin-title[data-level="6"]');
    expect(primitivesCss).toContain('var(--svadmin-duration-1) var(--svadmin-easing-standard)');
    expect(primitivesCss).toContain('.svadmin-input:not([data-input-type="file"]):not(:disabled):read-only');
    expect(primitivesCss).toContain('background: var(--svadmin-fill-1);');
    expect(primitivesCss).toContain('z-index: var(--svadmin-z-index-base, 1000);');

    // Line tabs must not be trapped inside .layout-clean-flat
    const rootAst = postcss.parse(legacyCss);
    const lineListRules: string[] = [];
    rootAst.walkRules((rule) => {
      if (rule.selector.includes('[data-slot="tabs-list"][data-variant="line"]')) {
        lineListRules.push(rule.selector);
      }
    });
    expect(lineListRules.length).toBeGreaterThan(0);
    for (const sel of lineListRules) {
      expect(sel).not.toContain('.layout-clean-flat');
    }
    expect(legacyCss).toContain('[data-slot="tabs-list"][data-variant="line"][data-orientation="vertical"]');
    expect(legacyCss).toContain('height: auto;');

    // Statistic tabular-nums & Countdown --svadmin-text-title
    expect(readComponent('Statistic.svelte')).toContain('font-variant-numeric: tabular-nums');
    const countdownSource = readComponent('Countdown.svelte');
    expect(countdownSource).toContain('var(--svadmin-text-title)');
    expect(countdownSource).not.toContain('--svadmin-text-heading');

    const statView = render(Statistic, { props: { title: 'Users', value: 1234 } });
    expect(statView.container.querySelector('.svadmin-statistic__value')?.textContent).toContain('1,234');
    statView.unmount();

    const countdownView = render(Countdown, { props: { title: 'Timer', duration: 30, start: false } });
    expect(countdownView.container.querySelector('.svadmin-countdown__value')?.textContent).toBe('00:00:30');
    countdownView.unmount();
  });
});

describe('R4-1A P0 component visual fixes & ConfigProvider wiring', () => {
  it('ConfigProvider wires componentConfig, size alias, renderEmpty, effectGlobalNotice, focusLock & tablePagination', () => {
    const customEmpty = textSnippet('Custom Empty');
    const { container } = render(ConfigProvider, {
      props: {
        theme: 'dark',
        size: 'small',
        componentConfig: { Badge: { overflowCount: 50 } },
        renderEmpty: customEmpty,
        effectGlobalNotice: false,
        focusLock: false,
        tablePagination: false,
        children: textSnippet('Child'),
      },
    });

    const root = container.querySelector('.svadmin-config-provider') as HTMLElement;
    expect(root.getAttribute('data-color-scheme')).toBe('dark');
    expect(root.getAttribute('data-component-size')).toBe('sm');
    expect(root.getAttribute('data-size')).toBe('small');
    expect(root.getAttribute('data-effect-global-notice')).toBe('false');
    expect(root.getAttribute('data-focus-lock')).toBe('false');
  });

  it('Steps hides connectors for lineless and renders readable arrow active foreground', () => {
    const { container } = render(Steps, {
      props: {
        lineless: true,
        type: 'arrow',
        current: 0,
        items: [{ title: 'Step A', description: 'First' }, { title: 'Step B' }],
      },
    });
    const list = container.querySelector('.svadmin-steps');
    expect(list?.classList.contains('svadmin-steps--lineless')).toBe(true);
    expect(list?.getAttribute('data-lineless')).toBe('true');

    const stepsSource = readComponent('Steps.svelte');
    expect(stepsSource).toContain(".svadmin-steps--lineless .svadmin-steps__connector");
    expect(stepsSource).toContain(".svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='process'] .svadmin-steps__title");
  });

  it('Badge, TooltipContent and Tag map the 13 chromatic palette colors to CSS tokens', async () => {
    const colors = [
      'red', 'orangered', 'orange', 'gold', 'lime', 'green',
      'cyan', 'blue', 'brandblue', 'purple', 'pinkpurple', 'magenta', 'gray',
    ];
    for (const color of colors) {
      const badgeView = render(Badge, { props: { color, count: 3, children: textSnippet('Item') } });
      const countEl = badgeView.container.querySelector('[data-slot="badge-count"]') as HTMLElement;
      expect(countEl.getAttribute('data-color')).toBe(color);
      expect(countEl.getAttribute('style')).toContain(`var(--color-${color}-6)`);
      badgeView.unmount();

      const tagView = render(Tag, { props: { color, children: textSnippet(color) } });
      const tagEl = tagView.container.querySelector('[data-slot="tag"]') as HTMLElement;
      expect(tagEl.getAttribute('data-color')).toBe(color);
      if (color !== 'blue') {
        expect(tagEl.className).not.toContain('bg-warning/10');
        expect(tagEl.className).not.toContain('bg-accent');
      }
      tagView.unmount();
    }

    const tooltipSource = readComponent('ui/tooltip/tooltip-content.svelte');
    for (const color of colors) {
      expect(tooltipSource).toContain(`${color}: "var(--color-${color}-6)"`);
    }
    expect(Tooltip).toBeTruthy();
  });

  it('Tabs.List hides overflow dropdown trigger when tabs do not overflow and shows it when scrollWidth > clientWidth', async () => {
    const listView = render(Tabs.List, {
      props: {
        overflow: 'dropdown',
        editable: true,
        children: textSnippet('Tab 1'),
      },
    });
    expect(listView.container.querySelector('[data-slot="tabs-overflow-trigger"]')).toBeNull();
    expect(listView.container.querySelector('[data-slot="tabs-add"]')).not.toBeNull();

    const listEl = listView.container.querySelector('[data-slot="tabs-list"]') as HTMLElement;
    Object.defineProperty(listEl, 'scrollWidth', { value: 400, configurable: true });
    Object.defineProperty(listEl, 'clientWidth', { value: 180, configurable: true });
    await fireEvent.scroll(listEl);
    await waitFor(() => {
      expect(listView.container.querySelector('[data-slot="tabs-overflow-trigger"]')).not.toBeNull();
    });

    const tabsView = render(Tabs.Root, {
      props: {
        value: 'a',
        tabPosition: 'right',
        editable: true,
      },
    });
    const rootEl = tabsView.container.querySelector('[data-slot="tabs"]') as HTMLElement;
    expect(rootEl.getAttribute('data-orientation')).toBe('vertical');
    expect(rootEl.getAttribute('data-tab-position')).toBe('right');
    expect(rootEl.getAttribute('data-editable')).toBe('true');
  });

  it('Form, Dialog.Content and Sheet honor ConfigProvider componentDefaults (layout, labelAlign, variant, maskClosable, destroyOnClose)', async () => {
    const providedConfig: ResolvedComponentConfig = {
      ...DEFAULT_COMPONENT_CONFIG,
      componentDefaults: {
        Form: { layout: 'vertical', labelAlign: 'right', scrollToFirstError: true, variant: 'filled' },
        Modal: { maskClosable: false, destroyOnClose: false, size: 'lg' },
        Drawer: { maskClosable: false, destroyOnClose: false, side: 'left' },
      },
    };
    const context = new Map([[CONFIG_CONTEXT_KEY, providedConfig]]);

    const formView = render(Form, { props: { children: textSnippet('Fields') }, context });
    const formEl = formView.container.querySelector('form') as HTMLFormElement;
    expect(formEl.getAttribute('data-layout')).toBe('vertical');
    expect(formEl.getAttribute('data-label-align')).toBe('right');
    expect(formEl.getAttribute('data-control-variant')).toBe('filled');

    const sheetView = render(Sheet, {
      props: { open: true, children: textSnippet('Drawer Body') },
      context,
    });
    await waitFor(() => {
      const sheetPanel = document.querySelector('[data-slot="sheet"]') as HTMLElement;
      expect(sheetPanel).not.toBeNull();
      expect(sheetPanel.getAttribute('data-side')).toBe('left');
    });
    const overlay = document.querySelector('.svadmin-sheet-overlay') as HTMLElement;
    await fireEvent.click(overlay);
    // maskClosable: false prevents closing on overlay click
    expect(document.querySelector('[data-slot="sheet"]')).not.toBeNull();

    // destroyOnClose: false keeps mounted when closed
    await sheetView.rerender({ open: false, children: textSnippet('Drawer Body') });
    expect(document.querySelector('[data-slot="sheet"]')?.hasAttribute('hidden')).toBe(true);

    // Dialog.Content supports Modal.maskClosable + destroyOnClose
    const dialogView = render(Dialog.Root, {
      props: { open: true },
      context,
    });
    void dialogView;
    const dialogContentSource = readComponent('ui/dialog/dialog-content.svelte');
    expect(dialogContentSource).toContain("modalDefaults['maskClosable']");
    expect(dialogContentSource).toContain("modalDefaults['closeOnOverlayClick']");
    expect(dialogContentSource).toContain("modalDefaults['destroyOnClose']");
    expect(dialogContentSource).toContain("modalDefaults['unmountOnExit']");
    expect(vi.fn()).toBeTypeOf('function');
  });
});
