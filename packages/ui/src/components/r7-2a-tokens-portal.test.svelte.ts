import { createRawSnippet } from 'svelte';
import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../../test/read-resolved-css.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { resetI18n, resetToast, toast } from '@svadmin/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG_CONTEXT_KEY, DEFAULT_COMPONENT_CONFIG, type ResolvedComponentConfig } from './component-config.js';
import { componentMessageCatalog } from './component-messages.js';
import { WATERMARK_CONTEXT_KEY, type WatermarkContextGetter } from './watermark-context.js';
import ConfigProvider from './ConfigProvider.svelte';
import Trigger from './Trigger.svelte';
import ContextMenu, { type ContextMenuItem } from './ContextMenu.svelte';
import Toast from './Toast.svelte';
import Popconfirm from './Popconfirm.svelte';
import Breadcrumbs from './Breadcrumbs.svelte';
import ConfirmDialog from './ConfirmDialog.svelte';
import * as DropdownMenu from './ui/dropdown-menu/index.js';
import * as Tabs from './ui/tabs/index.js';
import * as ContextMenuUi from './ui/context-menu/index.js';
import { Checkbox } from './ui/checkbox/index.js';
import * as Pagination from './ui/pagination/index.js';
import * as Breadcrumb from './ui/breadcrumb/index.js';
import { Textarea } from './ui/textarea/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readUiFile = (rel: string) =>
  rel.startsWith('styles/')
    ? readResolvedCssFile(join(currentDir, '..', rel))
    : readFileSync(join(currentDir, '..', rel), 'utf8');

const tabsCtxOverride = vi.hoisted(() => ({
  value: null as null | {
    value: string;
    select: (v: string) => void;
    triggerId: (v: string) => string;
    contentId: (v: string) => string;
  },
}));

vi.mock('./ui/tabs/tabs-context.svelte.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./ui/tabs/tabs-context.svelte.js')>();
  return {
    ...actual,
    getTabsContext: () => tabsCtxOverride.value ?? actual.getTabsContext(),
  };
});

const textSnippet = (text: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));

const htmlSnippet = (html: string) =>
  createRawSnippet(() => ({
    render: () => html,
  }));

function makeConfigContext(overrides: Partial<ResolvedComponentConfig> = {}): Map<unknown, unknown> {
  const value: ResolvedComponentConfig = {
    ...DEFAULT_COMPONENT_CONFIG,
    ...overrides,
  };
  return new Map<unknown, unknown>([[CONFIG_CONTEXT_KEY, value]]);
}

describe('R7-2A: Styles, Tokens, ConfigProvider, PopupPortal & Primitives', () => {
  beforeEach(() => {
    cleanup();
    resetI18n();
    resetToast();
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('dir');
  });

  afterEach(() => {
    cleanup();
    resetI18n();
    resetToast();
    tabsCtxOverride.value = null;
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('dir');
    vi.restoreAllMocks();
  });

  it('fixes CSS tokens, clean-flat error/warning overrides, dark nav modes, split overlap, and logical margins', () => {
    const tokensCss = readUiFile('styles/tokens.css');
    const tokensLayerBase = tokensCss.slice(tokensCss.indexOf('@layer base'));
    const tailwindCss = readUiFile('tailwind.css');
    for (let i = 6; i <= 10; i += 1) {
      expect(tokensLayerBase).not.toContain(`--color-chart-${i}`);
      expect(tailwindCss).toMatch(new RegExp(`--color-chart-${i}:\\s*var\\(--chart-${i}\\);`));
    }

    const recipeSrc = readUiFile('recipes.ts');
    expect(recipeSrc).toContain('focus-within:data-[input-state=error]:border-destructive');
    expect(recipeSrc).toContain('focus-within:has-[.svadmin-input[aria-invalid=true]]:border-destructive');
    expect(recipeSrc).toContain('focus-within:data-[input-state=warning]:border-[var(--warning)]');
    expect(recipeSrc).toContain('data-[input-state=error]:border-transparent');
    const primitivesCss = readUiFile('styles/base.css');
    expect(primitivesCss).toMatch(
      /(?:margin-inline-start:\s*0;\s*margin-inline-end:\s*0|margin-inline:\s*0)/u,
    );
    expect(primitivesCss).toContain('margin-inline-start: 252px;');
    expect(readUiFile('components/BackTop.svelte')).toContain('z-[var(--svadmin-z-index-base,30)]');

    expect(recipeSrc).toContain('data-[variant=outlined]:border-border');
    expect(recipeSrc).toContain('data-[variant=outlined]:bg-card');
    expect(recipeSrc).toContain('data-[variant=outlined]:aria-invalid:border-destructive');
    const legacyCss = primitivesCss;
    expect(recipeSrc).toContain('var(--warning-light-1)');
    expect(recipeSrc).toContain('data-[status=warning]:focus-visible:border-[var(--warning)]');
    expect(legacyCss).toContain('[data-svadmin-split-rail]');
    expect(legacyCss).toContain('.svadmin-top-navigation');
    expect(legacyCss).toContain("[data-svadmin-navigation-theme='system']");
    expect(legacyCss).toContain('.svadmin-theme-dark');
    const layoutSrc = readUiFile('components/Layout.svelte');
    expect(layoutSrc).toContain(
      'group-data-[svadmin-navigation=split]/layout:group-data-[svadmin-fix-siderbar=false]/layout:[&_[data-svadmin-sidebar]]:ms-16',
    );
    expect(layoutSrc).toContain('calc(var(--svadmin-custom-menu-width,240px)+4rem)');
  });

  it('derives dynamic --primary-1..10, --primary-light-1..4, and --accent in ConfigProvider when colorPrimary has no colorPreset', async () => {
    const view = render(ConfigProvider, {
      props: {
        themeConfig: { token: { colorPrimary: '#722ED1' } },
        children: textSnippet('Dynamic Primary'),
      },
    });
    const scope = view.container.querySelector<HTMLElement>('.svadmin-config-provider');
    expect(scope).not.toBeNull();
    const styleText = scope?.getAttribute('style') ?? '';
    expect(scope?.style.getPropertyValue('--primary')).toBe('#722ED1');
    for (let step = 1; step <= 10; step += 1) {
      expect(styleText).toContain(`--primary-${step}:`);
    }
    for (let step = 1; step <= 4; step += 1) {
      expect(styleText).toContain(`--primary-light-${step}:`);
    }
    expect(styleText).toContain('--accent:');

    await view.rerender({
      theme: 'dark',
      themeConfig: { token: { colorPrimary: '#722ED1' } },
      children: textSnippet('Dynamic Primary Dark'),
    });
    const darkStyle = scope?.getAttribute('style') ?? '';
    expect(darkStyle).toContain('--primary-5:');
    expect(darkStyle).toContain('--primary-7:');

    await view.rerender({
      colorPreset: 'blue',
      themeConfig: { token: { colorPrimary: '#722ED1' } },
      children: textSnippet('Preset Active'),
    });
    const presetStyle = scope?.getAttribute('style') ?? '';
    expect(presetStyle).not.toContain('--primary-5:');
  });

  it('portals DropdownMenu.Content via PopupPortal with ConfigProvider inheritance and trigger node passed to getPopupContainer', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);
    const getPopupContainer = vi.fn((node?: HTMLElement) => {
      void node;
      return target;
    });

    const triggerEl = document.createElement('button');
    triggerEl.dataset['slot'] = 'dropdown-menu-trigger';
    const rootEl = document.createElement('div');
    rootEl.appendChild(triggerEl);
    document.body.appendChild(rootEl);

    const ctx = makeConfigContext({
      direction: 'rtl',
      locale: 'ar-EG',
      resolvedScheme: 'dark',
      colorPreset: 'stripe',
      density: 'compact',
      componentSize: 'sm',
      size: 'small',
      variant: 'filled',
      inlineCssOverrides: '--primary:#165DFF;--svadmin-z-index-popup:1300',
      getPopupContainer,
    });
    ctx.set('svadmin-dropdown-open', () => true);
    ctx.set('svadmin-dropdown-root', () => rootEl);
    ctx.set('svadmin-dropdown-content', { node: null });

    render(DropdownMenu.Content, {
      props: { portal: true, children: textSnippet('Portal Item') },
      context: ctx,
    });

    await waitFor(() => {
      const scope = target.querySelector<HTMLElement>('.svadmin-popup-scope.svadmin-theme');
      expect(scope).not.toBeNull();
      expect(scope?.getAttribute('dir')).toBe('rtl');
      expect(scope?.getAttribute('lang')).toBe('ar-EG');
      expect(scope?.getAttribute('data-color-scheme')).toBe('dark');
      expect(scope?.getAttribute('data-theme')).toBe('stripe');
      expect(scope?.getAttribute('data-svadmin-density')).toBe('compact');
      expect(scope?.getAttribute('data-size')).toBe('small');
      expect(scope?.getAttribute('data-control-variant')).toBe('filled');
      expect(scope?.getAttribute('style')).toContain('--primary: #165DFF');
      expect(target.querySelector('[data-slot="dropdown-menu-content"]')).not.toBeNull();
      expect(getPopupContainer).toHaveBeenCalledWith(triggerEl);
    });
  });

  it('portals Trigger, ContextMenu, and ui/context-menu through PopupPortal and honors componentDisabled', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    const ctx = makeConfigContext({
      direction: 'rtl',
      locale: 'zh-CN',
      resolvedScheme: 'dark',
      colorPreset: 'blue',
      inlineCssOverrides: '--primary:#3C7EFF',
      getPopupContainer: () => target,
    });

    render(Trigger, {
      props: {
        trigger: 'click',
        popup: textSnippet('Trigger Body'),
        children: textSnippet('Open Trigger'),
      },
      context: ctx,
    });

    const triggerBtn = document.querySelector('[data-svadmin-component="Trigger"]');
    expect(triggerBtn).not.toBeNull();
    if (triggerBtn) await fireEvent.click(triggerBtn);

    await waitFor(() => {
      const scope = target.querySelector<HTMLElement>('.svadmin-popup-scope');
      expect(scope?.getAttribute('dir')).toBe('rtl');
      expect(scope?.getAttribute('data-theme')).toBe('blue');
      expect(target.querySelector('[data-svadmin-popup="Trigger"]')).not.toBeNull();
    });

    // componentDisabled blocks Trigger opening unless disabled={false}
    const disabledCtx = makeConfigContext({ componentDisabled: true, getPopupContainer: () => target });
    const disabledTrig = render(Trigger, {
      props: { trigger: 'click', popup: textSnippet('Blocked'), children: textSnippet('Disabled Trigger') },
      context: disabledCtx,
    });
    const disabledSpan = disabledTrig.container.querySelector('[data-svadmin-component="Trigger"]');
    if (disabledSpan) await fireEvent.click(disabledSpan);
    expect(target.textContent).not.toContain('Blocked');

    // Standalone ContextMenu portals through PopupPortal, mirrors RTL arrows & localizes container label
    const cmItems: ContextMenuItem[] = [
      {
        key: 'parent',
        label: 'Parent',
        children: [{ key: 'child', label: 'Child Action' }],
      },
      { key: 'off', label: 'Disabled Action', disabled: true },
    ];
    const cmView = render(ContextMenu, {
      props: { items: cmItems, children: textSnippet('Context Area') },
      context: ctx,
    });
    const cmRegion = cmView.container.querySelector<HTMLElement>('[data-svadmin-component="ContextMenu"]');
    expect(cmRegion?.getAttribute('aria-label')).toBe('右键菜单区域');
    if (cmRegion) await fireEvent.contextMenu(cmRegion, { clientX: 80, clientY: 80 });

    await waitFor(() => {
      const popup = target.querySelector<HTMLElement>('[data-svadmin-context-menu-popup="true"]');
      expect(popup).not.toBeNull();
      expect(popup?.closest('.svadmin-popup-scope')?.getAttribute('dir')).toBe('rtl');
      expect(popup?.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');
      const disabledBtn = Array.from(popup?.querySelectorAll('button') ?? []).find((b) =>
        b.textContent?.includes('Disabled Action'),
      );
      expect(disabledBtn?.className).toContain('svadmin-context-menu-item--disabled');
      expect(disabledBtn?.className).not.toContain('opacity-50');
    });

    // RTL ArrowLeft opens submenu in ContextMenu
    const parentBtn = target.querySelector<HTMLElement>('[data-context-menu-key="parent"]');
    parentBtn?.focus();
    if (parentBtn) {
      await fireEvent.keyDown(parentBtn, { key: 'ArrowLeft' });
    }
    await waitFor(() => {
      expect(target.textContent).toContain('Child Action');
    });

    // ui/context-menu exports Portal wrapper
    expect(ContextMenuUi.Portal).toBeDefined();
    expect(ContextMenuUi.Content).toBeDefined();
    const uiCmSrc = readUiFile('components/ui/context-menu/context-menu-content.svelte');
    expect(uiCmSrc).toContain('ContextMenuPortal');
  });

  it('portals Tabs.List overflow dropdown via PopupPortal with ArrowUp/ArrowDown keyboard nav and mirrors Tabs.Trigger RTL', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);
    const rtlCtx = makeConfigContext({
      direction: 'rtl',
      locale: 'zh-CN',
      getPopupContainer: () => target,
    });

    const listView = render(Tabs.List, {
      props: {
        overflow: 'dropdown',
        children: htmlSnippet(
          '<div class="contents"><button type="button" role="tab" data-value="t1">Tab 1</button><button type="button" role="tab" data-value="t2">Tab 2</button></div>',
        ),
      },
      context: rtlCtx,
    });
    const listEl = listView.container.querySelector<HTMLElement>('[data-slot="tabs-list"]');
    expect(listEl).not.toBeNull();
    if (listEl) {
      Object.defineProperty(listEl, 'scrollWidth', { value: 400, configurable: true });
      Object.defineProperty(listEl, 'clientWidth', { value: 180, configurable: true });
      await fireEvent.scroll(listEl);
    }

    const overflowTrigger = await waitFor(() => {
      const btn = listView.container.querySelector<HTMLButtonElement>('[data-slot="tabs-overflow-trigger"]');
      expect(btn).not.toBeNull();
      return btn;
    });

    if (overflowTrigger) await fireEvent.click(overflowTrigger);

    await waitFor(() => {
      const popover = target.querySelector<HTMLElement>('[data-slot="tabs-overflow-popover"]');
      expect(popover).not.toBeNull();
      expect(popover?.closest('.svadmin-popup-scope')?.getAttribute('dir')).toBe('rtl');
    });

    const menuItems = target.querySelectorAll<HTMLButtonElement>(
      '[data-slot="tabs-overflow-popover"] [role="menuitem"]',
    );
    expect(menuItems.length).toBe(2);
    menuItems[0]?.focus();
    const popoverEl = target.querySelector<HTMLElement>('[data-slot="tabs-overflow-popover"]');
    if (popoverEl) {
      await fireEvent.keyDown(popoverEl, { key: 'ArrowDown' });
      expect(document.activeElement).toBe(menuItems[1]);
      await fireEvent.keyDown(popoverEl, { key: 'ArrowUp' });
      expect(document.activeElement).toBe(menuItems[0]);
      await fireEvent.keyDown(popoverEl, { key: 'Escape' });
    }
    await waitFor(() => {
      expect(target.querySelector('[data-slot="tabs-overflow-popover"]')).toBeNull();
    });

    // Tabs.Trigger RTL ArrowLeft moves forward, ArrowRight moves backward
    const selectMock = vi.fn();
    const tabsCtx = makeConfigContext({ direction: 'rtl' });
    tabsCtxOverride.value = {
      value: 'a',
      select: selectMock,
      triggerId: (v: string) => `tab-${v}`,
      contentId: (v: string) => `panel-${v}`,
    };
    const tablistHost = document.createElement('div');
    tablistHost.setAttribute('role', 'tablist');
    tablistHost.setAttribute('dir', 'rtl');
    document.body.appendChild(tablistHost);
    render(Tabs.Trigger, {
      props: { value: 'a', children: textSnippet('A') },
      target: tablistHost,
      context: tabsCtx,
    });
    render(Tabs.Trigger, {
      props: { value: 'b', children: textSnippet('B') },
      target: tablistHost,
      context: tabsCtx,
    });
    const triggerBtns = tablistHost.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    const btnA = triggerBtns[0];
    const btnB = triggerBtns[1];
    if (btnA) {
      await fireEvent.keyDown(btnA, { key: 'ArrowLeft' });
      expect(selectMock).toHaveBeenCalledWith('b');
    }
    if (btnB) {
      await fireEvent.keyDown(btnB, { key: 'ArrowRight' });
      expect(selectMock).toHaveBeenCalledWith('a');
    }

    const tabsListSrc = readUiFile('components/ui/tabs/tabs-list.svelte');
    expect(tabsListSrc).not.toContain('disabled:opacity-40');
  });

  it('wires config.focusLock and watermark inheritance on AlertDialog.Content, and passes dir to Sonner Toaster', async () => {
    const wmGetter: WatermarkContextGetter = () => ({
      inherit: true,
      image: 'data:image/svg+xml;utf8,<svg></svg>',
      size: '160px 100px',
      position: '0 0',
      zIndex: 9,
    });
    const ctx = makeConfigContext({ focusLock: false });
    ctx.set(WATERMARK_CONTEXT_KEY, wmGetter);

    const adCtx = makeConfigContext({ focusLock: false });
    adCtx.set(WATERMARK_CONTEXT_KEY, wmGetter);
    render(ConfirmDialog, {
      props: { open: true, title: 'Confirm', message: 'Alert Body', onconfirm: vi.fn(), oncancel: vi.fn() },
      context: adCtx,
    });
    await waitFor(() => {
      const dialog = document.body.querySelector<HTMLElement>('.svadmin-alert-dialog-content');
      expect(dialog).not.toBeNull();
      expect(dialog?.getAttribute('data-watermark-inherit')).toBe('true');
      expect(dialog?.querySelector('[data-svadmin-watermark-overlay="true"]')).not.toBeNull();
    });

    const alertDialogSrc = readUiFile('components/ui/alert-dialog/alert-dialog-content.svelte');
    expect(alertDialogSrc).toContain('config.focusLock');
    expect(alertDialogSrc).toContain('data-svadmin-watermark-overlay="true"');

    // Render Toast in RTL and verify Toaster receives dir="rtl"
    const rtlCtx = makeConfigContext({ direction: 'rtl' });
    render(Toast, { context: rtlCtx });
    toast.info('RTL Direction');
    await waitFor(() => {
      const toaster = document.querySelector<HTMLElement>('[data-sonner-toaster]');
      expect(toaster).not.toBeNull();
      expect(toaster?.getAttribute('dir')).toBe('rtl');
    });
  });

  it('wires componentSize/density & flat disabled on Checkbox, Popconfirm light description/showCancel/disabled, and Breadcrumbs A11y', async () => {
    const compactDisabledCtx = makeConfigContext({
      density: 'compact',
      componentDisabled: true,
    });
    const cbView = render(Checkbox, {
      props: { children: textSnippet('Accept') },
      context: compactDisabledCtx,
    });
    const cbRoot = cbView.container.querySelector('[data-slot="checkbox"]');
    const cbLabel = cbView.container.querySelector('.svadmin-checkbox-wrapper');
    expect(cbRoot?.getAttribute('data-size')).toBe('compact');
    expect(cbLabel?.getAttribute('data-disabled')).toBe('true');
    expect(cbLabel?.className).not.toContain('opacity-50');

    // Popconfirm risk="light" respects showCancel={false}, renders description, and honors componentDisabled
    render(Popconfirm, {
      props: {
        visible: true,
        risk: 'light',
        title: 'Confirm light',
        description: 'Detailed light description',
        showCancel: false,
        children: textSnippet('Action'),
      },
    });
    await waitFor(() => {
      expect(document.body.textContent).toContain('Detailed light description');
      const actions = document.body.querySelector('.svadmin-popconfirm__actions');
      expect(actions?.querySelectorAll('button').length).toBe(1);
    });

    const disabledPop = render(Popconfirm, {
      props: { title: 'Disabled Pop', children: textSnippet('Blocked') },
      context: compactDisabledCtx,
    });
    const popTrig = disabledPop.container.querySelector('.svadmin-popconfirm__trigger');
    expect(popTrig?.getAttribute('aria-disabled')).toBe('true');

    // Breadcrumbs dropdown items have no nested <a> inside <button>
    const bcView = render(Breadcrumbs, {
      props: {
        items: [
          {
            label: 'Home',
            href: '/',
            droplist: [{ label: 'Sub One', href: '/sub-1' }],
          },
          { label: 'Current' },
        ],
      },
    });
    const dropBtn = bcView.container.querySelector<HTMLButtonElement>('[data-breadcrumb-droplist] button');
    if (dropBtn) await fireEvent.click(dropBtn);
    await waitFor(() => {
      // 下拉菜单经 portal 渲染到 body
      const menuItem = document.body.querySelector('[data-slot="dropdown-menu-item"]');
      expect(menuItem).not.toBeNull();
      expect(menuItem?.querySelector('a')).toBeNull();
    });
  });

  it('localizes Pagination, PaginationEllipsis, Breadcrumb, Textarea, and adds all R7-2A keys to componentMessageCatalog', () => {
    const zhCtx = makeConfigContext({
      locale: 'zh-CN',
      localeMessages: {
        'textarea.clear': '清除多行输入',
      },
    });

    const pg = render(Pagination.Root, { context: zhCtx });
    expect(pg.container.querySelector('nav')?.getAttribute('aria-label')).toBe('分页导航');

    const pgEllipsis = render(Pagination.Ellipsis, { context: zhCtx });
    expect(pgEllipsis.container.textContent).toContain('更多页码');

    const bc = render(Breadcrumb.Root, { context: zhCtx });
    expect(bc.container.querySelector('nav')?.getAttribute('aria-label')).toBe('面包屑导航');

    const ta = render(Textarea, {
      props: { allowClear: true, value: 'hello' },
      context: zhCtx,
    });
    expect(ta.container.querySelector('.svadmin-textarea-clear')?.getAttribute('aria-label')).toBe('清除多行输入');

    const requiredKeys = [
      'pagination.navLabel',
      'pagination.morePages',
      'breadcrumb.navLabel',
      'contextMenu.containerAria',
      'textarea.clear',
      'steps.ariaLabel',
      'rate.ariaLabel',
      'rate.valueOf',
      'otpInput.groupAria',
      'otpInput.digitOf',
      'checkboxGroup.selectAll',
      'image.unavailable',
      'image.loading',
      'image.preview',
      'chart.rangeBrush',
      'stepsForm.progressAria',
    ] as const;

    for (const key of requiredKeys) {
      expect(componentMessageCatalog[key].en.length).toBeGreaterThan(0);
      expect(componentMessageCatalog[key].zh.length).toBeGreaterThan(0);
    }
  });
});
