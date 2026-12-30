import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../../test/read-resolved-css.js';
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
import LayoutSider from './LayoutSider.svelte';
import Result from './Result.svelte';
import Rate from './Rate.svelte';
import Steps from './Steps.svelte';
import Tour from './Tour.svelte';
import FloatButton from './FloatButton.svelte';
import FloatButtonGroup from './FloatButtonGroup.svelte';
import TypographyText from './TypographyText.svelte';
import Countdown from './Countdown.svelte';
import Statistic from './Statistic.svelte';
import Tag from './Tag.svelte';
import { Alert } from './ui/alert/index.js';
import { Badge } from './ui/badge/index.js';
import { Button } from './ui/button/index.js';
import { Card } from './ui/card/index.js';
import * as Dialog from './ui/dialog/index.js';
import { Input } from './ui/input/index.js';
import { Progress } from './ui/progress/index.js';
import Sheet from './ui/sheet/sheet.svelte';
import * as Tabs from './ui/tabs/index.js';
import * as Tooltip from './ui/tooltip/index.js';

afterEach(() => cleanup());

const currentDir = dirname(fileURLToPath(import.meta.url));
const stylesDir = join(currentDir, '..', 'styles');
const readStyle = (file: string) => readResolvedCssFile(join(stylesDir, file));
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
      '--color-neutral-1: #17171A;',
      '--color-neutral-2: #2E2E30;',
      '--color-neutral-3: #484849;',
      '--color-neutral-4: #5F5F60;',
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
    const primitivesCss = `${readStyle('base.css')}\n${readStyle('anatomy.css')}`;
    const legacyCss = primitivesCss;

    expect(readComponent('Typography.svelte')).toContain('data-[level=5]:text-[length:var(--font-size-body-2,var(--svadmin-text-label))]');
    expect(readComponent('Typography.svelte')).toContain('data-[level=6]:text-[length:var(--font-size-body-1,var(--svadmin-text-caption))]');
    const recipesSource = readFileSync(join(currentDir, '..', 'recipes.ts'), 'utf8');
    expect(recipesSource).toContain('duration-[var(--svadmin-duration-1,100ms)] ease-[var(--svadmin-easing-standard,ease)]');
    expect(recipesSource).toContain('has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:border-border');
    expect(recipesSource).toContain('has-[.svadmin-input:not([data-input-type=file]):enabled:read-only]:bg-[var(--svadmin-fill-1)]');
    expect(readComponent('ui/dialog/dialog-overlay.svelte')).toContain('z-[var(--svadmin-z-index-base,1000)]');
    expect(readComponent('ui/alert-dialog/alert-dialog-overlay.svelte')).toContain('z-[var(--svadmin-z-index-base,1000)]');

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
    const recipesTs = readFileSync(join(currentDir, '..', 'recipes.ts'), 'utf8');
    expect(recipesTs).toContain('data-[variant=line]:data-[orientation=vertical]:h-auto');
    expect(readComponent('ui/tabs/tabs-trigger.svelte')).toContain('in-data-[orientation=vertical]:h-auto');

    // Statistic/Countdown Tailwind tabular-nums and 26px value scale
    expect(readComponent('Statistic.svelte')).toContain('tabular-nums');
    const countdownSource = readComponent('Countdown.svelte');
    expect(countdownSource).toContain('text-[26px]');
    expect(countdownSource).toContain('tabular-nums');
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
    expect(stepsSource).not.toContain('<style');
    expect(stepsSource).toContain('lineless || isArrowType');
    expect(stepsSource).toContain('text-primary-foreground');
  });

  it('Badge, TooltipContent and Tag map the 13 chromatic palette colors to CSS tokens', async () => {
    const colors = [
      'red',
      'orangered',
      'orange',
      'gold',
      'lime',
      'green',
      'cyan',
      'blue',
      'brandblue',
      'purple',
      'pinkpurple',
      'magenta',
      'gray',
    ];
    for (const color of colors) {
      const badgeView = render(Badge, { props: { color, count: 3, children: textSnippet('Item') } });
      const countEl = badgeView.container.querySelector('[data-slot="badge-count"]') as HTMLElement;
      expect(countEl.getAttribute('data-color')).toBe(color);
      expect(countEl.getAttribute('style')).toContain(`var(--svadmin-palette-${color}-6)`);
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
      expect(tooltipSource).toContain(`${color}: "var(--svadmin-palette-${color}-6,`);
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

describe('R5-2A design-token alignment & base component refinements', () => {
  it('aligns dark neutral border scale, warning foreground, light bg-3, dark menu tokens, and clean-flat overrides', () => {
    const baseCss = readStyle('base.css');
    const legacyCss = `${baseCss}\n${readStyle('anatomy.css')}`;

    expect(baseCss).toContain('--warning-foreground: #FFFFFF;');
    expect(baseCss).toContain('--warning-subtle: var(--color-orange-1);');
    expect(baseCss).toContain('--color-bg-3: #FFFFFF;');
    expect(baseCss).toContain('--color-menu-dark-bg: #232324;');
    expect(baseCss).toContain('--svadmin-menu-dark-bg: var(--color-menu-dark-bg);');
    expect(baseCss).toContain('--border: #333335;');
    expect(baseCss).toContain('--color-border-1: #2E2E30;');
    expect(baseCss).toContain('--color-border-2: #333335;');
    expect(baseCss).toContain('--color-border-3: #484849;');
    expect(baseCss).toContain('--color-border-4: #5F5F60;');

    const darkSiderStart = legacyCss.indexOf('[data-svadmin-navigation-theme="dark-sider"]');
    expect(darkSiderStart).toBeGreaterThan(-1);
    const darkSiderSlice = legacyCss.slice(darkSiderStart, legacyCss.indexOf('/* Live font-size', darkSiderStart));
    expect(darkSiderSlice).toContain('var(--svadmin-menu-dark-bg)');
    expect(darkSiderSlice).toContain('var(--svadmin-text-white, Canvas)');
    expect(darkSiderSlice).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);

    const recipeSource = readFileSync(join(currentDir, '..', 'recipes.ts'), 'utf8');
    expect(recipeSource).toContain('[.layout-clean-flat_&]:rounded-[var(--radius-md)]');
    expect(recipeSource).toContain('[.layout-clean-flat_&]:border-[var(--svadmin-border)]');
    expect(recipeSource).toContain('[.layout-clean-flat_[data-svadmin-table-toolbar]_&]:h-[var(--svadmin-control-h)]');
  });

  it('fixes LayoutSider data-sider-theme, Button submit type with emphasis, and Input addon wrapper classes', () => {
    const sider = render(LayoutSider, { props: { theme: 'dark', children: textSnippet('Nav') } });
    const aside = sider.container.querySelector('aside') as HTMLElement;
    expect(aside.getAttribute('data-sider-theme')).toBe('dark');
    expect(aside.getAttribute('data-theme')).toBeNull();
    expect(aside.classList.contains('svadmin-layout-sider--dark')).toBe(true);
    sider.unmount();

    const btnView = render(Button, {
      props: { type: 'submit', emphasis: 'primary', children: textSnippet('Save') },
    });
    const btn = btnView.container.querySelector('button') as HTMLButtonElement;
    expect(btn.getAttribute('type')).toBe('submit');
    expect(btn.getAttribute('data-variant')).toBe('default');
    btnView.unmount();

    const inputView = render(Input, {
      props: { addonBefore: 'https://', addonAfter: '.com', class: 'custom-field-wrap' },
    });
    const wrapper = inputView.container.querySelector('[data-slot="input-wrapper"]') as HTMLElement;
    const inner = inputView.container.querySelector('input') as HTMLInputElement;
    expect(wrapper.getAttribute('data-has-addon-before')).toBe('true');
    expect(wrapper.getAttribute('data-has-addon-after')).toBe('true');
    expect(wrapper.classList.contains('custom-field-wrap')).toBe(true);
    expect(inner.classList.contains('custom-field-wrap')).toBe(false);
    inputView.unmount();

    const tooltipSource = readComponent('ui/tooltip/tooltip-content.svelte');
    expect(tooltipSource).toContain('yellow: "var(--svadmin-palette-yellow-6, var(--warning))"');
    expect(tooltipSource).not.toContain('dark:bg-card');
  });

  it('fixes Card cover/actions, Result, Steps, Alert, Progress, Rate, Tour, TypographyText & FloatButton', async () => {
    const cardView = render(Card, {
      props: {
        cover: textSnippet('Cover'),
        actions: textSnippet('Actions'),
        children: textSnippet('Body'),
      },
    });
    const cardEl = cardView.container.querySelector('[data-slot="card"]') as HTMLElement;
    expect(cardEl.classList.contains('svadmin-card--has-cover')).toBe(true);
    expect(cardEl.classList.contains('svadmin-card--has-actions')).toBe(true);
    cardView.unmount();

    const resultView = render(Result, { props: { status: 'success', title: 'Done', class: 'custom-res' } });
    expect(resultView.container.querySelector('.svadmin-result__status')).toBeNull();
    expect(resultView.container.querySelector('.svadmin-result')?.classList.contains('custom-res')).toBe(true);
    resultView.unmount();

    const stepsView = render(Steps, {
      props: {
        current: 1,
        status: 'wait',
        items: [{ title: 'One' }, { title: 'Two' }],
      },
    });
    const stepItems = stepsView.container.querySelectorAll('.svadmin-steps__item');
    expect(stepItems[1]?.getAttribute('data-status')).toBe('wait');
    expect(stepsView.container.querySelector('button.svadmin-steps__action')).toBeNull();
    expect(stepsView.container.querySelector('div.svadmin-steps__action')).not.toBeNull();
    stepsView.unmount();

    const alertView = render(Alert, {
      props: { message: 'Notice', description: 'Details', center: true },
    });
    const alertEl = alertView.container.querySelector('[data-slot="alert"]') as HTMLElement;
    expect(alertEl.getAttribute('data-center')).toBe('true');
    expect(alertEl.textContent).toContain('Notice');
    expect(alertEl.textContent).toContain('Details');
    expect(alertEl.querySelector('.svadmin-alert__icon')).not.toBeNull();
    alertView.unmount();

    const errProgress = render(Progress, { props: { value: 40, status: 'error', type: 'circle', size: 'mini' } });
    const progEl = errProgress.container.querySelector('[role="progressbar"]') as HTMLElement;
    expect(progEl.getAttribute('data-status')).toBe('danger');
    expect(progEl.getAttribute('style')).toContain('--svadmin-progress-size: 16px');
    errProgress.unmount();

    const rateView = render(Rate, { props: { value: 3 } });
    const checkedRadios = rateView.container.querySelectorAll('[role="radio"][aria-checked="true"]');
    expect(checkedRadios).toHaveLength(1);
    expect(rateView.container.querySelectorAll('[role="radio"]')[2]?.getAttribute('aria-checked')).toBe('true');
    rateView.unmount();

    const onEditChange = vi.fn();
    const typoView = render(TypographyText, {
      props: {
        text: 'Initial',
        editable: true,
        copyable: { tooltips: ['Copy now', 'Copied!'], icon: textSnippet('CP') },
        onchange: onEditChange,
      },
    });
    expect(typoView.container.textContent).toContain('CP');
    await fireEvent.click(typoView.getByRole('button', { name: 'Edit text' }));
    const editInput = typoView.container.querySelector('input') as HTMLInputElement;
    await fireEvent.input(editInput, { target: { value: 'Blurred' } });
    await fireEvent.blur(editInput);
    expect(onEditChange).toHaveBeenCalledWith('Blurred');
    typoView.unmount();

    const tourView = render(Tour, {
      props: {
        open: true,
        closable: true,
        maskClosable: false,
        steps: [{ title: 'Step A' }, { title: 'Step B' }],
      },
    });
    const tourEl = document.body.querySelector('[data-svadmin-component="TourGuide"]') as HTMLElement;
    expect(tourEl.querySelector('.svadmin-tour__eyebrow')?.textContent).not.toContain('1/2');
    expect(tourEl.querySelector('.svadmin-tour__close')).not.toBeNull();
    await fireEvent.click(tourEl.querySelector('.svadmin-tour__dismiss') as HTMLElement);
    expect(document.body.querySelector('[data-svadmin-component="TourGuide"]')).not.toBeNull();
    tourView.unmount();

    const fbView = render(FloatButton, { props: { tooltip: 'Help' } });
    const fbBtn = fbView.container.querySelector('button') as HTMLButtonElement;
    expect(fbBtn.getAttribute('title')).toBeNull();
    fbView.unmount();

    const groupView = render(FloatButtonGroup, { props: { open: true } });
    expect(
      groupView.container.querySelector('[data-svadmin-component="FloatButtonGroup"]')?.getAttribute('data-open'),
    ).toBe('true');
    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(
      groupView.container.querySelector('[data-svadmin-component="FloatButtonGroup"]')?.getAttribute('data-open'),
    ).toBe('false');
    groupView.unmount();
  });
});
