import { createRawSnippet } from 'svelte';
import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../../test/read-resolved-css.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { resetI18n, resetToast, toast } from '@svadmin/core';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG_CONTEXT_KEY, DEFAULT_COMPONENT_CONFIG, type ResolvedComponentConfig } from './component-config.js';
import ConfigProvider from './ConfigProvider.svelte';
import PopupPortal from './ui/popup-portal.svelte';
import * as DropdownMenu from './ui/dropdown-menu/index.js';
import * as Tabs from './ui/tabs/index.js';
import * as Pagination from './ui/pagination/index.js';
import * as Breadcrumb from './ui/breadcrumb/index.js';
import * as Alert from './ui/alert/index.js';
import * as Command from './ui/command/index.js';
import { Root as Sheet } from './ui/sheet/index.js';
import { Button } from './ui/button/index.js';
import { Input } from './ui/input/index.js';
import { Textarea } from './ui/textarea/index.js';
import { Select } from './ui/select/index.js';
import { Checkbox } from './ui/checkbox/index.js';
import { Switch } from './ui/switch/index.js';
import { Avatar } from './ui/avatar/index.js';
import { ScrollArea } from './ui/scroll-area/index.js';
import Modal from './Modal.svelte';
import Drawer from './Drawer.svelte';
import ConfirmDialog from './ConfirmDialog.svelte';
import Form, { type FormInstance } from './Form.svelte';
import FormItem from './FormItem.svelte';
import Spin from './Spin.svelte';
import Toast from './Toast.svelte';
import Countdown from './Countdown.svelte';
import PresenceAvatarGroup from './PresenceAvatarGroup.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readUiFile = (rel: string) =>
  rel.startsWith('styles/')
    ? readResolvedCssFile(join(currentDir, '..', rel))
    : readFileSync(join(currentDir, '..', rel), 'utf8');

const textSnippet = (text: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));

function makeConfigContext(overrides: Partial<ResolvedComponentConfig> = {}): Map<symbol, ResolvedComponentConfig> {
  const value: ResolvedComponentConfig = {
    ...DEFAULT_COMPONENT_CONFIG,
    ...overrides,
  };
  return new Map([[CONFIG_CONTEXT_KEY, value]]);
}

describe('R6-2A: Tokens, PopupPortal/ConfigProvider, RTL, componentDisabled, Modal/Drawer defaults & A11y localization', () => {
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
    document.documentElement.removeAttribute('dir');
  });

  it('defines distinct --chart-6..10 tokens in base.css for light and dark themes', () => {
    const baseCss = readUiFile('styles/base.css');
    for (let i = 6; i <= 10; i += 1) {
      const re = new RegExp(`--chart-${i}:\\s*#[0-9A-Fa-f]{6};`, 'g');
      const matches = baseCss.match(re) ?? [];
      expect(matches.length).toBeGreaterThanOrEqual(3);
    }
    expect(baseCss).toContain('--chart-6: #3491FA;');
    expect(baseCss).toContain('--chart-10: #D91AD9;');
    expect(baseCss).toContain('--chart-6: #57A9FB;');
    expect(baseCss).toContain('--chart-10: #E13EDB;');
  });

  it('uses logical alignment and RTL select arrow rules in primitives.css', () => {
    const primitivesCss = readUiFile('styles/anatomy.css');
    const dropdownContent = readUiFile('components/ui/dropdown-menu/dropdown-menu-content.svelte');
    expect(dropdownContent).toContain('svadmin-dropdown-align-start start-0');
    expect(dropdownContent).toContain('svadmin-dropdown-align-end end-0');
    expect(primitivesCss).toMatch(/\[dir="rtl"\]\s+\.svadmin-select\s*\{\s*background-position:\s*left 0\.625rem center;\s*\}/);
    expect(primitivesCss).toContain('padding-inline-start: 0.75rem;');
    expect(primitivesCss).toContain('padding-inline-end: 2rem;');
  });

  it('PopupPortal wraps children with ConfigProvider attributes and merged inlineCssOverrides', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);

    const context = makeConfigContext({
      direction: 'rtl',
      locale: 'ar-EG',
      resolvedScheme: 'dark',
      colorPreset: 'stripe',
      density: 'compact',
      componentSize: 'sm',
      size: 'small',
      variant: 'filled',
      inlineCssOverrides: '--primary:oklch(0.7 0.2 290);--svadmin-z-index-popup:1250',
      getPopupContainer: () => target,
    });

    render(PopupPortal, {
      props: { children: textSnippet('Scoped Portal Body') },
      context,
    });

    await waitFor(() => {
      const scope = target.querySelector<HTMLElement>('.svadmin-popup-scope.svadmin-theme.contents');
      expect(scope).not.toBeNull();
      expect(scope?.getAttribute('dir')).toBe('rtl');
      expect(scope?.getAttribute('lang')).toBe('ar-EG');
      expect(scope?.getAttribute('data-color-scheme')).toBe('dark');
      expect(scope?.getAttribute('data-theme')).toBe('stripe');
      expect(scope?.getAttribute('data-theme-mode')).toBe('dark');
      expect(scope?.getAttribute('data-svadmin-density')).toBe('compact');
      expect(scope?.getAttribute('data-component-size')).toBe('sm');
      expect(scope?.getAttribute('data-size')).toBe('small');
      expect(scope?.getAttribute('data-control-variant')).toBe('filled');
      expect(scope?.getAttribute('style')).toContain('--primary: oklch(0.7 0.2 290)');
    });
  });

  it('AlertDialog.Content mounts through AlertDialogPortal honoring getPopupContainer', async () => {
    const target = document.createElement('div');
    document.body.appendChild(target);
    const context = makeConfigContext({
      direction: 'rtl',
      locale: 'zh-CN',
      colorPreset: 'blue',
      getPopupContainer: () => target,
    });

    render(ConfirmDialog, {
      props: { open: true, title: 'Confirm Delete', message: 'Proceed?', onconfirm: vi.fn(), oncancel: vi.fn() },
      context,
    });

    await waitFor(() => {
      const scope = target.querySelector<HTMLElement>('.svadmin-popup-scope');
      expect(scope).not.toBeNull();
      expect(scope?.getAttribute('dir')).toBe('rtl');
      expect(scope?.getAttribute('data-theme')).toBe('blue');
      expect(target.querySelector('[role="alertdialog"]')).not.toBeNull();
    });

    const alertDialogContentSrc = readUiFile('components/ui/alert-dialog/alert-dialog-content.svelte');
    expect(alertDialogContentSrc).toContain('AlertDialogPortal');
    expect(alertDialogContentSrc).not.toContain('AlertDialogPrimitive.Portal');
  });

  it('DropdownMenu.SubContent mounts into getPopupContainer with ConfigProvider attrs when portal=true and fixes RTL flipLeft', async () => {
    const target = document.createElement('div');
    target.dataset['testid'] = 'custom-sub-portal';
    document.body.appendChild(target);

    const parentEl = document.createElement('div');
    parentEl.setAttribute('dir', 'rtl');
    vi.spyOn(parentEl, 'getBoundingClientRect').mockReturnValue({
      left: 400,
      right: 540,
      top: 100,
      bottom: 132,
      width: 140,
      height: 32,
      x: 400,
      y: 100,
      toJSON: () => ({}),
    });
    document.body.appendChild(parentEl);

    const context = makeConfigContext({
      direction: 'rtl',
      locale: 'ar-EG',
      resolvedScheme: 'dark',
      colorPreset: 'blue',
      density: 'compact',
      componentSize: 'sm',
      size: 'small',
      variant: 'filled',
      inlineCssOverrides: '--primary:#3C7EFF',
      getPopupContainer: () => target,
    });
    context.set('svadmin-dropdown-sub' as unknown as symbol, {} as unknown as ResolvedComponentConfig);

    // Render using string-keyed Map for sub-menu context
    const subCtx = new Map<unknown, unknown>([
      [CONFIG_CONTEXT_KEY, context.get(CONFIG_CONTEXT_KEY)],
      ['svadmin-dropdown-sub', { open: true, setOpen: vi.fn(), getSubElement: () => parentEl }],
    ]);

    render(DropdownMenu.SubContent, {
      props: { portal: true, children: textSnippet('Sub Item') },
      context: subCtx,
    });

    await waitFor(() => {
      const subEl = target.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
      expect(subEl).not.toBeNull();
      expect(subEl?.getAttribute('dir')).toBe('rtl');
      expect(subEl?.getAttribute('lang')).toBe('ar-EG');
      expect(subEl?.getAttribute('data-theme')).toBe('blue');
      expect(subEl?.getAttribute('data-color-scheme')).toBe('dark');
      expect(subEl?.style.getPropertyValue('--primary')).toBe('#3C7EFF');
    });

    // Non-portal RTL: plenty of room on left (rect.left >= 8) should NOT flipLeft
    const origGetRect = HTMLElement.prototype.getBoundingClientRect;
    let mockSubRect = {
      left: 240,
      right: 400,
      top: 100,
      bottom: 180,
      width: 160,
      height: 80,
      x: 240,
      y: 100,
      toJSON: () => ({}),
    };
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.dataset['slot'] === 'dropdown-menu-sub-content') {
        return mockSubRect;
      }
      return origGetRect.call(this);
    });
    const rtlNormalView = render(DropdownMenu.SubContent, {
      props: { portal: false, children: textSnippet('Sub RTL Fit') },
      context: subCtx,
    });
    const rtlFitMenu = rtlNormalView.container.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
    expect(rtlFitMenu?.className).toContain('start-full');
    expect(rtlFitMenu?.className).not.toContain('end-full');

    // Non-portal RTL: overflowing left edge (rect.left < 8) SHOULD flipLeft -> end-full
    mockSubRect = {
      left: -40,
      right: 120,
      top: 100,
      bottom: 180,
      width: 160,
      height: 80,
      x: -40,
      y: 100,
      toJSON: () => ({}),
    };
    const rtlOverflowView = render(DropdownMenu.SubContent, {
      props: { portal: false, children: textSnippet('Sub RTL Flip') },
      context: subCtx,
    });
    await waitFor(() => {
      const flipped = rtlOverflowView.container.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
      expect(flipped?.className).toContain('end-full');
    });
    vi.restoreAllMocks();
  });

  it('Tabs.List handles RTL negative and zero-origin scrollLeft and rotates pagination/breadcrumb chevrons', async () => {
    const rtlCtx = makeConfigContext({ direction: 'rtl', locale: 'zh-CN' });
    const tabsView = render(Tabs.List, {
      props: { scrollable: true, editable: true, children: textSnippet('Tabs') },
      context: rtlCtx,
    });

    const tablistEl = tabsView.container.querySelector<HTMLElement>('[role="tablist"]');
    expect(tablistEl).not.toBeNull();
    if (!tablistEl) return;
    const tablist = tablistEl;
    Object.defineProperty(tablist, 'scrollWidth', { configurable: true, value: 600 });
    Object.defineProperty(tablist, 'clientWidth', { configurable: true, value: 200 });
    tablist.scrollLeft = 0;
    // HappyDOM smooth scrollBy is a no-op synchronously; stub scrollBy to apply delta immediately.
    tablist.scrollBy = ((opts?: ScrollToOptions | number) => {
      const dx = typeof opts === 'object' && opts ? (opts.left ?? 0) : 0;
      tablist.scrollLeft += dx;
    }) as typeof tablist.scrollBy;
    tablist.dispatchEvent(new Event('scroll'));

    await waitFor(() => {
      const prevBtn = tabsView.container.querySelector<HTMLButtonElement>('[data-slot="tabs-scroll-prev"]');
      const nextBtn = tabsView.container.querySelector<HTMLButtonElement>('[data-slot="tabs-scroll-next"]');
      expect(prevBtn?.disabled).toBe(true);
      expect(nextBtn?.disabled).toBe(false);
      expect(prevBtn?.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');
      expect(nextBtn?.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');
      expect(tabsView.container.querySelector('[data-slot="tabs-add"]')?.textContent).toContain('新增标签页');
    });

    // Negative RTL scroll model: clicking next scrolls negative (-160)
    const nextTabBtn = tabsView.container.querySelector('[data-slot="tabs-scroll-next"]');
    expect(nextTabBtn).not.toBeNull();
    if (nextTabBtn) await fireEvent.click(nextTabBtn);
    expect(tablist.scrollLeft).toBe(-160);
    await waitFor(() => {
      const prevBtn = tabsView.container.querySelector<HTMLButtonElement>('[data-slot="tabs-scroll-prev"]');
      expect(prevBtn?.disabled).toBe(false);
    });
    const prevTabBtn = tabsView.container.querySelector('[data-slot="tabs-scroll-prev"]');
    expect(prevTabBtn).not.toBeNull();
    if (prevTabBtn) await fireEvent.click(prevTabBtn);
    expect(tablist.scrollLeft).toBe(0);

    // Zero-origin RTL scroll model (negative clamped to 0)
    let clampedScroll = 0;
    Object.defineProperty(tablist, 'scrollLeft', {
      configurable: true,
      get: () => clampedScroll,
      set: (v: number) => {
        clampedScroll = Math.max(0, v);
      },
    });
    tablist.scrollBy = ((opts?: ScrollToOptions | number, y?: number) => {
      void y;
      const dx = typeof opts === 'object' && opts ? (opts.left ?? 0) : 0;
      clampedScroll = Math.max(0, clampedScroll + dx);
    }) as typeof tablist.scrollBy;

    const zeroOriginView = render(Tabs.List, {
      props: { scrollable: true, children: textSnippet('Tabs Zero') },
      context: rtlCtx,
    });
    const zeroListEl = zeroOriginView.container.querySelector<HTMLElement>('[role="tablist"]');
    expect(zeroListEl).not.toBeNull();
    if (!zeroListEl) return;
    const zeroList = zeroListEl;
    let zeroPos = 0;
    Object.defineProperty(zeroList, 'scrollWidth', { configurable: true, value: 600 });
    Object.defineProperty(zeroList, 'clientWidth', { configurable: true, value: 200 });
    Object.defineProperty(zeroList, 'scrollLeft', {
      configurable: true,
      get: () => zeroPos,
      set: (v: number) => {
        zeroPos = Math.max(0, v);
      },
    });
    zeroList.scrollBy = ((opts?: ScrollToOptions | number) => {
      const dx = typeof opts === 'object' && opts ? (opts.left ?? 0) : 0;
      zeroPos = Math.max(0, zeroPos + dx);
    }) as typeof zeroList.scrollBy;
    zeroList.dispatchEvent(new Event('scroll'));

    await waitFor(() => {
      expect(zeroOriginView.container.querySelector('[data-slot="tabs-scroll-next"]')).not.toBeNull();
    });
    const zeroNext = zeroOriginView.container.querySelector('[data-slot="tabs-scroll-next"]');
    if (zeroNext) await fireEvent.click(zeroNext);
    expect(zeroPos).toBe(160);
    const zeroPrev = zeroOriginView.container.querySelector('[data-slot="tabs-scroll-prev"]');
    if (zeroPrev) await fireEvent.click(zeroPrev);
    expect(zeroPos).toBe(0);

    // Pagination & Breadcrumb chevrons
    const prevPage = render(Pagination.Previous, { context: rtlCtx });
    expect(prevPage.container.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');
    expect(prevPage.container.querySelector('button')?.getAttribute('aria-label')).toBe('上一页');

    const nextPage = render(Pagination.Next, { context: rtlCtx });
    expect(nextPage.container.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');
    expect(nextPage.container.querySelector('button')?.getAttribute('aria-label')).toBe('下一页');

    const bcSep = render(Breadcrumb.Separator, { props: { separator: 'arrow' } });
    expect(bcSep.container.querySelector('svg')?.getAttribute('class')).toContain('rtl:rotate-180');
  });

  it('propagates config.componentDisabled to Button, Input, Textarea, Select, Checkbox, and Switch', () => {
    const disabledCtx = makeConfigContext({ componentDisabled: true });

    const btn = render(Button, { props: { children: textSnippet('Save') }, context: disabledCtx });
    expect((btn.container.querySelector('button') as HTMLButtonElement).disabled).toBe(true);
    const btnOverride = render(Button, {
      props: { disabled: false, children: textSnippet('Edit') },
      context: disabledCtx,
    });
    expect((btnOverride.container.querySelector('button') as HTMLButtonElement).disabled).toBe(false);

    const inp = render(Input, { props: { value: 'hello' }, context: disabledCtx });
    expect((inp.container.querySelector('input') as HTMLInputElement).disabled).toBe(true);
    const inpOverride = render(Input, { props: { disabled: false, value: 'hello' }, context: disabledCtx });
    expect((inpOverride.container.querySelector('input') as HTMLInputElement).disabled).toBe(false);

    const ta = render(Textarea, { props: { value: 'note' }, context: disabledCtx });
    expect((ta.container.querySelector('textarea') as HTMLTextAreaElement).disabled).toBe(true);

    const sel = render(Select, { props: { children: textSnippet('Opt') }, context: disabledCtx });
    expect((sel.container.querySelector('select') as HTMLSelectElement).disabled).toBe(true);

    const cb = render(Checkbox, { context: disabledCtx });
    expect(cb.container.querySelector('[data-slot="checkbox"]')?.hasAttribute('data-disabled')).toBe(true);

    const sw = render(Switch, { context: disabledCtx });
    expect((sw.container.querySelector('[role="switch"]') as HTMLButtonElement).disabled).toBe(true);
  });

  it('honors Modal & Drawer componentDefaults and resolves scoped/dynamic ConfigProvider locale', async () => {
    const defaultsCtx = makeConfigContext({
      locale: 'zh-CN',
      componentDefaults: {
        Modal: { mask: false, closable: false, maskClosable: false, escToClose: false, fullscreenable: true },
        Drawer: { mask: false, closable: false, maskClosable: false, escToClose: false, resizable: true, side: 'left' },
      },
    });

    render(Modal, {
      props: { open: true, title: 'M', fullscreenable: true, children: textSnippet('Modal defaults body') },
      context: defaultsCtx,
    });
    await waitFor(() => {
      const dialogEl = document.querySelector('[data-slot="dialog-content"]');
      expect(dialogEl).not.toBeNull();
      expect(document.querySelector('[data-slot="dialog-overlay"]')).toBeNull();
      expect(document.querySelector('[data-slot="dialog-close"]')).toBeNull();
      expect(dialogEl?.getAttribute('data-close-on-overlay')).toBe('false');
      expect(document.querySelector('[data-dialog-fullscreen-toggle]')?.getAttribute('aria-label')).toBe('全屏');
    });

    render(Drawer, {
      props: { open: true, title: 'D', children: textSnippet('Drawer defaults body') },
      context: defaultsCtx,
    });
    await waitFor(() => {
      const sheetEl = document.querySelector('[data-slot="sheet"]');
      expect(sheetEl).not.toBeNull();
      expect(sheetEl?.getAttribute('data-side')).toBe('left');
      expect(document.querySelector('.svadmin-sheet-overlay')).toBeNull();
      expect(document.querySelector('.svadmin-sheet-close')).toBeNull();
      expect(document.querySelector('[data-sheet-resize-handle]')?.getAttribute('aria-label')).toBe('调整抽屉尺寸');
    });
    // escToClose: false keeps drawer open on Escape
    await fireEvent.keyDown(document, { key: 'Escape' });
    expect(document.querySelector('[data-slot="sheet"]')).not.toBeNull();

    // Form built-in messages resolve config.locale even when global i18n is 'en'
    const formCtx = makeConfigContext({ locale: 'zh-CN' });
    const formView = render(Form, {
      props: {
        rules: { age: [{ min: 10 }] },
        model: { age: 3 },
        children: createRawSnippet(() => ({ render: () => '<div data-form-slot></div>' })),
      },
      context: formCtx,
    });
    const formApi = formView.component as unknown as FormInstance;
    const validation = await formApi.validateFields(['age']);
    expect(validation.errors['age']).toContain('最小值为 10');

    // Dynamic ConfigProvider locale changes update lang and dir
    const providerView = render(ConfigProvider, { props: {} });
    expect(providerView.container.querySelector('.svadmin-config-provider')?.getAttribute('lang')).toBe('en');
    await providerView.rerender({ locale: 'zh-CN' });
    expect(providerView.container.querySelector('.svadmin-config-provider')?.getAttribute('lang')).toBe('zh-CN');
    await providerView.rerender({ locale: 'ar-EG' });
    expect(providerView.container.querySelector('.svadmin-config-provider')?.getAttribute('dir')).toBe('rtl');
  });

  it('raises Spin fullscreen z-index, flips Toast bottom-right in RTL when sheet open, and localizes A11y labels', async () => {
    const zhRtlCtx = makeConfigContext({ direction: 'rtl', locale: 'zh-CN' });

    const spinView = render(Spin, { props: { fullscreen: true, loading: true }, context: zhRtlCtx });
    void spinView;
    await waitFor(() => {
      const overlay = document.querySelector<HTMLElement>('.svadmin-spin--fullscreen');
      expect(overlay).not.toBeNull();
      expect(overlay?.className).toContain('z-[calc(var(--svadmin-z-index-popup,1050)+50)]');
    });

    // Toast in RTL with an open sheet panel
    const sheetRender = render(Sheet, {
      props: { open: true, children: textSnippet('Open Sheet') },
      context: zhRtlCtx,
    });
    void sheetRender;
    const toastView = render(Toast, { context: zhRtlCtx });
    void toastView;
    toast.info('RTL sheet notice');
    await waitFor(() => {
      const toaster = document.querySelector<HTMLElement>('[data-sonner-toaster]');
      expect(toaster).not.toBeNull();
      expect(toaster?.getAttribute('data-y-position')).toBe('bottom');
      expect(toaster?.getAttribute('data-x-position')).toBe('right');
    });

    const avatarView = render(Avatar, {
      props: { fallback: 'A', triggerIcon: textSnippet('+') },
      context: zhRtlCtx,
    });
    expect(avatarView.container.querySelector('[data-slot="avatar-trigger"]')?.getAttribute('aria-label')).toBe(
      '头像操作',
    );

    const alertView = render(Alert.Root, {
      props: { closable: true, title: 'Hi' },
      context: zhRtlCtx,
    });
    expect(alertView.container.querySelector('.svadmin-alert__close')?.getAttribute('aria-label')).toBe('关闭提示');

    const inputView = render(Input, {
      props: { allowClear: true, value: 'abc' },
      context: zhRtlCtx,
    });
    expect(inputView.container.querySelector('.svadmin-input-clear')?.getAttribute('aria-label')).toBe('清空输入');

    const countdownView = render(Countdown, {
      props: { duration: 0 },
      context: zhRtlCtx,
    });
    expect(countdownView.container.querySelector('.svadmin-countdown__sr')?.textContent).toBe('倒计时结束');

    const presenceView = render(PresenceAvatarGroup, {
      props: {
        maxCount: 1,
        users: [
          { id: '1', name: 'Alice', status: 'editing' },
          { id: '2', name: 'Bob', status: 'online' },
        ],
      },
      context: zhRtlCtx,
    });
    expect(
      presenceView.container.querySelector('[data-svadmin-presence-user="1"]')?.getAttribute('aria-label'),
    ).toContain('编辑中');
    expect(
      presenceView.container.querySelector('[data-svadmin-presence-overflow="1"]')?.getAttribute('aria-label'),
    ).toBe('还有 1 位用户');

    const formItemView = render(FormItem, {
      props: { label: 'Field', tooltip: textSnippet('Tip'), children: textSnippet('Ctrl') },
      context: zhRtlCtx,
    });
    expect(
      formItemView.container.querySelector('[data-slot="form-item-tooltip-trigger"]')?.getAttribute('aria-label'),
    ).toBe('帮助说明');

    const cmdView = render(Command.Dialog, {
      props: { open: true, children: textSnippet('Cmds') },
      context: zhRtlCtx,
    });
    void cmdView;
    await waitFor(() => {
      const cmdDialog = document.querySelector('[data-cmdk-dialog]');
      expect(cmdDialog?.textContent).toContain('命令菜单');
      expect(cmdDialog?.textContent).toContain('搜索要执行的命令。');
    });

    const scrollView = render(ScrollArea, {
      props: { orientation: 'both', children: textSnippet('Scrollable') },
      context: zhRtlCtx,
    });
    const viewport = scrollView.container.querySelector<HTMLElement>('[data-slot="scroll-area-viewport"]');
    expect(viewport).not.toBeNull();
    if (!viewport) return;
    Object.defineProperty(viewport, 'clientHeight', { configurable: true, value: 100 });
    Object.defineProperty(viewport, 'scrollHeight', { configurable: true, value: 300 });
    Object.defineProperty(viewport, 'clientWidth', { configurable: true, value: 100 });
    Object.defineProperty(viewport, 'scrollWidth', { configurable: true, value: 300 });
    const scrollAreaRoot = scrollView.container.querySelector('[data-slot="scroll-area"]');
    expect(scrollAreaRoot).not.toBeNull();
    if (scrollAreaRoot) await fireEvent.pointerEnter(scrollAreaRoot);
    await waitFor(() => {
      expect(scrollView.container.querySelector('[data-scrollbar="vertical"]')?.getAttribute('aria-label')).toBe(
        '垂直滚动条',
      );
      expect(scrollView.container.querySelector('[data-scrollbar="horizontal"]')?.getAttribute('aria-label')).toBe(
        '水平滚动条',
      );
    });
  });
});
