import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../../test/read-resolved-css.js';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, type Snippet } from 'svelte';
import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  CONFIG_CONTEXT_KEY,
  DEFAULT_COMPONENT_CONFIG,
  type ComponentPropDefaults,
  type ResolvedComponentConfig,
} from './component-config.js';
import ConfigProvider from './ConfigProvider.svelte';
import ThemeProvider from './ThemeProvider.svelte';
import {
  acquireBodyScrollLock,
  getBodyScrollLockDepth,
  getOverlayEscapeStackDepth,
  isTopmostOverlayLayer,
  pushOverlayEscapeLayer,
} from './scroll-lock.js';
import PopupPortal from './ui/popup-portal.svelte';
import Sheet from './ui/sheet/sheet.svelte';
import * as Popover from './ui/popover/index.js';
import * as DropdownMenu from './ui/dropdown-menu/index.js';
import ModalConfirmHost from './ModalConfirmHost.svelte';
import { createModalController } from './modal-confirm.svelte.js';
import Tour from './Tour.svelte';
import Modal from './Modal.svelte';
import ContextMenu, { type ContextMenuItem } from './ContextMenu.svelte';
import { WATERMARK_CONTEXT_KEY, type WatermarkContextGetter } from './watermark-context.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readUiFile = (rel: string) =>
  rel.startsWith('styles/')
    ? readResolvedCssFile(join(currentDir, '..', rel))
    : readFileSync(join(currentDir, '..', rel), 'utf8');

const textSnippet = (text: string) =>
  createRawSnippet(() => ({
    render: () => `<span>${text}</span>`,
  }));

function makeContext(overrides: Partial<ResolvedComponentConfig> = {}): Map<unknown, unknown> {
  return new Map<unknown, unknown>([
    [
      CONFIG_CONTEXT_KEY,
      {
        ...DEFAULT_COMPONENT_CONFIG,
        ...overrides,
      },
    ],
  ]);
}

describe('R8-2A: Tokens, ThemeProvider, Scroll-Lock & Overlays', () => {
  beforeEach(() => {
    cleanup();
    document.body.innerHTML = '';
    document.body.style.overflow = '';
    document.documentElement.removeAttribute('dir');
  });

  afterEach(() => {
    cleanup();
    document.body.innerHTML = '';
    document.body.style.overflow = '';
    document.documentElement.removeAttribute('dir');
    vi.restoreAllMocks();
  });

  it('aligns --radius-sm/md/lg, unified light --color-bg-3, reduced motion CSS, and logical rules', () => {
    for (const styleFile of ['tailwind.css', 'styles/tokens.css']) {
      const css = readUiFile(styleFile);
      expect(css, styleFile).toMatch(/--radius-sm:\s*max\(2px, calc\(var\(--radius\) - 2px\)\);/);
      expect(css, styleFile).toMatch(/--radius-md:\s*var\(--radius\);/);
      expect(css, styleFile).toMatch(/--radius-lg:\s*calc\(var\(--radius\) \+ 2px\);/);
    }
    const aliasesCss = readUiFile('styles/aliases.css');
    expect(aliasesCss, 'styles/aliases.css').not.toContain('--radius-sm:');

    const baseCss = readUiFile('styles/base.css');
    expect(baseCss).not.toContain('--color-bg-3: var(--background);');
    expect(baseCss.match(/--color-bg-3:\s*#FFFFFF;/g)?.length).toBe(1);

    const tokensCss = readUiFile('styles/tokens.css');
    expect(tokensCss).toContain("[data-motion='reduced']");
    expect(tokensCss).toMatch(/--svadmin-duration-1:\s*0s;/);

    const primitivesCss = readUiFile('styles/anatomy.css');
    const recipesSrc = readUiFile('recipes.ts');
    expect(readUiFile('components/Slider.svelte')).toContain('rtl:translate-x-1/2');
    expect(readUiFile('components/RangeSlider.svelte')).toContain('rtl:translate-x-1/2');
    expect(recipesSrc).toContain('data-[align-center=false]:not-data-[fullscreen=true]:top-[var(--svadmin-modal-top,100px)]');
    expect(primitivesCss).not.toContain('.svadmin-sidebar-content-expanded {\n    margin-left:');

    const componentsCss = readUiFile('components.css');
    expect(componentsCss).toContain('margin-inline-start: 252px;');
    expect(componentsCss).toContain('.svadmin-dropdown-align-start {\n    inset-inline-start: 0;\n  }');
    expect(componentsCss).toContain('.svadmin-activity-feed__timeline');
    expect(componentsCss).toContain('padding-inline-start: 1rem;');
    expect(componentsCss).toContain('border-inline-end: 1px solid var(--border);');
    expect(componentsCss).not.toContain(
      '.svadmin-batch-action-bar--floating .svadmin-batch-action-bar__selection {\n  border-right:',
    );

    const notifSrc = readUiFile('components/NotificationDrawer.svelte');
    expect(notifSrc).toContain('py-4 ps-4 pe-12');
    expect(notifSrc).toContain('me-auto');

    const tourSrc = readUiFile('components/Tour.svelte');
    expect(tourSrc).toContain('border-s border-t border-border');
    expect(tourSrc).not.toContain('border-left: 1px solid var(--border);');

    const triggerSrc = readUiFile('components/Trigger.svelte');
    expect(triggerSrc).toContain('border-s border-t border-border');
    expect(triggerSrc).not.toContain('border-left: 1px solid var(--border);');
  });

  it('ConfigProvider resolves theme="system" via matchMedia, supports motion={false}, expands TOKEN_VAR_ALIASES & componentDefaults, and wraps ThemeProvider', async () => {
    let mqMatches = true;
    const listeners = new Set<(event: MediaQueryListEvent) => void>();
    vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({
      matches: query.includes('dark') ? mqMatches : false,
      media: query,
      onchange: null,
      addEventListener: (_type: string, cb: EventListenerOrEventListenerObject) => {
        if (typeof cb === 'function') listeners.add(cb as (event: MediaQueryListEvent) => void);
      },
      removeEventListener: (_type: string, cb: EventListenerOrEventListenerObject) => {
        if (typeof cb === 'function') listeners.delete(cb as (event: MediaQueryListEvent) => void);
      },
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(() => true),
    }));

    const portalTarget = document.createElement('div');
    document.body.appendChild(portalTarget);

    const view = render(ThemeProvider, {
      props: {
        theme: 'system',
        motion: false,
        colorPreset: 'blue',
        getPopupContainer: () => portalTarget,
        token: {
          colorBgLayout: '#F0F2F5',
          colorTextSecondary: '#555555',
          colorFill: '#EAECEF',
          colorFillSecondary: '#F4F5F7',
          fontSize: '15',
          fontSizeSM: '12px',
          fontSizeLG: '18px',
          controlHeight: '36',
          controlHeightSM: '28',
          controlHeightLG: '42',
          motionDurationFast: '100ms',
          motionDurationMid: '220ms',
          boxShadow: '0 2px 8px rgb(0 0 0 / 0.08)',
          boxShadowSecondary: '0 12px 32px rgb(0 0 0 / 0.16)',
        },
        children: createRawSnippet(() => ({
          render: () => '<div data-testid="tp-inner">Theme Body</div>',
        })),
      },
    });

    const providerRoot = view.container.querySelector<HTMLElement>('.svadmin-config-provider');
    expect(providerRoot).not.toBeNull();
    expect(providerRoot?.getAttribute('data-color-scheme')).toBe('dark');
    expect(providerRoot?.getAttribute('data-theme-mode')).toBe('dark');
    expect(providerRoot?.getAttribute('data-motion')).toBe('reduced');

    expect(providerRoot?.style.getPropertyValue('--background')).toBe('#F0F2F5');
    expect(providerRoot?.style.getPropertyValue('--muted-foreground')).toBe('#555555');
    expect(providerRoot?.style.getPropertyValue('--svadmin-fill-3')).toBe('#EAECEF');
    expect(providerRoot?.style.getPropertyValue('--svadmin-fill-2')).toBe('#F4F5F7');
    expect(providerRoot?.style.getPropertyValue('--svadmin-text-body')).toBe('15px');
    expect(providerRoot?.style.getPropertyValue('--svadmin-text-caption')).toBe('12px');
    expect(providerRoot?.style.getPropertyValue('--svadmin-text-section')).toBe('18px');
    expect(providerRoot?.style.getPropertyValue('--svadmin-control-h')).toBe('36px');
    expect(providerRoot?.style.getPropertyValue('--svadmin-control-h-sm')).toBe('28px');
    expect(providerRoot?.style.getPropertyValue('--svadmin-control-h-lg')).toBe('42px');
    expect(providerRoot?.style.getPropertyValue('--svadmin-motion-fast')).toBe('100ms');
    expect(providerRoot?.style.getPropertyValue('--svadmin-motion-standard')).toBe('220ms');
    expect(providerRoot?.style.getPropertyValue('--svadmin-shadow-surface')).toBe('0 2px 8px rgb(0 0 0 / 0.08)');
    expect(providerRoot?.style.getPropertyValue('--svadmin-shadow-overlay')).toBe('0 12px 32px rgb(0 0 0 / 0.16)');

    // React to system theme change from dark -> light
    mqMatches = false;
    for (const listener of listeners) {
      listener({ matches: false, media: '(prefers-color-scheme: dark)' } as MediaQueryListEvent);
    }
    await waitFor(() => {
      expect(providerRoot?.getAttribute('data-color-scheme')).toBe('light');
      expect(providerRoot?.getAttribute('data-theme-mode')).toBe('light');
    });

    // PopupPortal inherits resolvedScheme & reduced motion
    const portalView = render(PopupPortal, {
      props: { children: textSnippet('Portal Child') },
      context: makeContext({
        resolvedScheme: 'dark',
        motion: false,
        getPopupContainer: () => portalTarget,
      }),
    });
    await waitFor(() => {
      const scope = portalTarget.querySelector<HTMLElement>('.svadmin-popup-scope');
      expect(scope?.getAttribute('data-color-scheme')).toBe('dark');
      expect(scope?.getAttribute('data-theme-mode')).toBe('dark');
      expect(scope?.getAttribute('data-motion')).toBe('reduced');
    });
    portalView.unmount();

    // Verify 35 component keys in ComponentPropDefaults compile and pass into ConfigProvider
    const allDefaults: ComponentPropDefaults = {
      Button: { variant: 'outline' },
      Input: { allowClear: true },
      Select: { borderless: true },
      DatePicker: { allowClear: true },
      Card: { hoverable: true },
      Badge: { overflowCount: 99 },
      Alert: { closable: true },
      Modal: { maskClosable: false },
      Drawer: { side: 'left' },
      Table: { density: 'compact' },
      Form: { layout: 'vertical' },
      Empty: { title: 'None' },
      Pagination: { showJumper: true },
      Tag: { closable: true },
      Tabs: { type: 'line' },
      Steps: { lineless: true },
      Switch: { type: 'round' },
      Checkbox: { size: 'small' },
      Radio: { type: 'button' },
      Slider: { showTicks: true },
      Transfer: { showSearch: true },
      Tree: { blockNode: true },
      TreeSelect: { allowClear: true },
      Cascader: { expandTrigger: 'hover' },
      TimePicker: { use12Hours: true },
      ColorPicker: { showText: true },
      Collapse: { accordion: true },
      Tooltip: { mini: true },
      Popover: { showArrow: true },
      Dropdown: { trigger: 'hover' },
      Upload: { multiple: true },
      Mentions: { split: ' ' },
      Segmented: { block: true },
      Skeleton: { animation: true },
      Space: { wrap: true },
    };
    expect(Object.keys(allDefaults).length).toBeGreaterThanOrEqual(35);
    const defaultsView = render(ConfigProvider, {
      props: { componentDefaults: allDefaults, children: textSnippet('Defaults') },
    });
    expect(defaultsView.container.textContent).toContain('Defaults');
  });

  it('keeps popup-portal SSR portalReady gate predictable without bypassing readiness', () => {
    const portalSource = readUiFile('components/ui/popup-portal.svelte');
    expect(portalSource).toContain("typeof document !== 'undefined' && (to !== undefined || popupNode !== undefined)");
    expect(portalSource).not.toContain("|| typeof document === 'undefined'");
  });

  it('scroll-lock.ts ref-counts body overflow and coordinates Tour + Sheet + Dialog Escape stack', async () => {
    document.body.style.overflow = 'clip';
    const releaseA = acquireBodyScrollLock();
    const releaseB = acquireBodyScrollLock();
    expect(document.body.style.overflow).toBe('hidden');
    expect(getBodyScrollLockDepth()).toBe(2);

    releaseA();
    releaseA(); // idempotent
    expect(document.body.style.overflow).toBe('hidden');
    expect(getBodyScrollLockDepth()).toBe(1);

    releaseB();
    expect(document.body.style.overflow).toBe('clip');
    expect(getBodyScrollLockDepth()).toBe(0);

    const layer1 = Symbol('l1');
    const layer2 = Symbol('l2');
    const pop1 = pushOverlayEscapeLayer(layer1);
    const pop2 = pushOverlayEscapeLayer(layer2);
    expect(getOverlayEscapeStackDepth()).toBe(2);
    expect(isTopmostOverlayLayer(layer1)).toBe(false);
    expect(isTopmostOverlayLayer(layer2)).toBe(true);
    pop2();
    expect(isTopmostOverlayLayer(layer1)).toBe(true);
    pop1();
    expect(getOverlayEscapeStackDepth()).toBe(0);

    // Stacked Sheet -> Tour: closing Tour keeps Sheet's scroll lock intact and Escape only closes Tour first
    let sheetOpen = true;
    let tourOpen = true;
    const sheetView = render(Sheet, {
      props: {
        open: true,
        onClose: () => {
          sheetOpen = false;
        },
        children: textSnippet('Sheet Body'),
      },
    });
    await waitFor(() => {
      expect(document.querySelector('[data-slot="sheet"]')).not.toBeNull();
      expect(document.body.style.overflow).toBe('hidden');
    });

    const tourView = render(Tour, {
      props: {
        open: true,
        steps: [{ title: 'Tour Step 1' }],
        onClose: () => {
          tourOpen = false;
        },
      },
    });
    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-component="TourGuide"]')).not.toBeNull();
      expect(document.body.style.overflow).toBe('hidden');
    });

    // First Escape closes ONLY Tour, keeping Sheet open & body locked
    await fireEvent.keyDown(document, { key: 'Escape' });
    await tourView.rerender({ open: tourOpen, steps: [{ title: 'Tour Step 1' }] });
    await waitFor(() => {
      expect(tourOpen).toBe(false);
      expect(sheetOpen).toBe(true);
      expect(document.querySelector('[data-svadmin-component="TourGuide"]')).toBeNull();
      expect(document.querySelector('[data-slot="sheet"]')).not.toBeNull();
      expect(document.body.style.overflow).toBe('hidden');
    });

    // Second Escape closes Sheet and restores original body overflow ('clip')
    await fireEvent.keyDown(document, { key: 'Escape' });
    await sheetView.rerender({ open: sheetOpen, children: textSnippet('Sheet Body') });
    await waitFor(() => {
      expect(sheetOpen).toBe(false);
      expect(document.body.style.overflow).toBe('clip');
    });

    // Stacked Dialog (via Modal) -> Tour: closing Tour does not clobber Dialog lock, and Escape closes Tour first
    document.body.style.overflow = 'auto';
    let modalOpen = true;
    let tourOverModalOpen = true;
    const modalView = render(Modal, {
      props: {
        open: true,
        centered: false,
        title: 'Stacked Modal',
        onCancel: () => {
          modalOpen = false;
        },
        children: textSnippet('Modal Body'),
      },
    });
    await waitFor(() => {
      const dialogEl = document.querySelector<HTMLElement>('[data-slot="dialog-content"]');
      expect(dialogEl).not.toBeNull();
      expect(dialogEl?.getAttribute('data-align-center')).toBe('false');
      expect(dialogEl?.getAttribute('style') ?? '').not.toContain('transform: translate(-50%, 0)');
      expect(document.body.style.overflow).toBe('hidden');
    });

    const tourOverModal = render(Tour, {
      props: {
        open: true,
        steps: [{ title: 'Tour Over Modal' }],
        onClose: () => {
          tourOverModalOpen = false;
        },
      },
    });
    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-component="TourGuide"]')).not.toBeNull();
      expect(document.body.style.overflow).toBe('hidden');
    });

    await fireEvent.keyDown(document, { key: 'Escape' });
    await tourOverModal.rerender({ open: tourOverModalOpen, steps: [{ title: 'Tour Over Modal' }] });
    await waitFor(() => {
      expect(tourOverModalOpen).toBe(false);
      expect(modalOpen).toBe(true);
      expect(document.querySelector('[data-slot="dialog-content"]')).not.toBeNull();
      expect(document.body.style.overflow).toBe('hidden');
    });

    await fireEvent.keyDown(document, { key: 'Escape' });
    await modalView.rerender({
      open: modalOpen,
      centered: false,
      title: 'Stacked Modal',
      children: textSnippet('Modal Body'),
    });
    await waitFor(() => {
      expect(modalOpen).toBe(false);
      expect(document.body.style.overflow).toBe('auto');
    });
  });

  it('portals DropdownMenu.Content by default and preserves clicks inside portaled DropdownMenu.SubContent with watermark inheritance', async () => {
    const portalTarget = document.createElement('div');
    document.body.appendChild(portalTarget);

    const wmGetter: WatermarkContextGetter = () => ({
      inherit: true,
      image: 'data:image/svg+xml;utf8,<svg></svg>',
      size: '120px 80px',
      position: '0 0',
      zIndex: 8,
    });

    const ctx = makeContext({
      resolvedScheme: 'dark',
      colorPreset: 'blue',
      getPopupContainer: () => portalTarget,
    });
    ctx.set(WATERMARK_CONTEXT_KEY, wmGetter);

    const onOpenChange = vi.fn();
    const contentSource = readUiFile('components/ui/dropdown-menu/dropdown-menu-content.svelte');
    expect(contentSource).toContain('portal = true');

    // Render DropdownMenu.Root with real child DropdownMenu.Sub + portaled DropdownMenu.SubContent
    const subClickSpy = vi.fn();
    let menuOpen = true;
    const rootChildren = ((anchor: Comment) => {
      DropdownMenu.Trigger(anchor as never, { children: textSnippet('Menu Trigger') } as never);
      DropdownMenu.Content(
        anchor as never,
        {
          children: ((contentAnchor: Comment) => {
            DropdownMenu.Sub(
              contentAnchor as never,
              {
                open: true,
                children: ((subAnchor: Comment) => {
                  DropdownMenu.SubTrigger(subAnchor as never, { children: textSnippet('More') } as never);
                  DropdownMenu.SubContent(
                    subAnchor as never,
                    {
                      portal: true,
                      children: createRawSnippet(() => ({
                        render: () => '<button type="button" data-testid="sub-btn">Sub Action</button>',
                      })),
                    } as never,
                  );
                }) as unknown as Snippet,
              } as never,
            );
          }) as unknown as Snippet,
        } as never,
      );
    }) as unknown as Snippet;

    render(DropdownMenu.Root, {
      props: {
        open: true,
        onOpenChange: (next: boolean) => {
          menuOpen = next;
          onOpenChange(next);
        },
        children: rootChildren,
      },
      context: ctx,
    });

    const subEl = await waitFor(() => {
      expect(portalTarget.querySelector('[data-slot="dropdown-menu-content"]')).not.toBeNull();
      const el = portalTarget.querySelector<HTMLElement>('[data-slot="dropdown-menu-sub-content"]');
      expect(el).not.toBeNull();
      expect(el?.closest('.svadmin-popup-scope')?.getAttribute('data-watermark-inherit')).toBe('true');
      expect(el?.querySelector('[data-svadmin-watermark-overlay="true"]')).not.toBeNull();
      if (!el) throw new Error('Expected sub-content element');
      return el;
    });

    subEl.addEventListener('click', subClickSpy);
    const subBtn = portalTarget.querySelector<HTMLElement>('[data-testid="sub-btn"]');
    if (!subBtn) throw new Error('Expected sub-btn');
    await fireEvent.click(subBtn);
    expect(subClickSpy).toHaveBeenCalledTimes(1);
    expect(menuOpen).toBe(true);
    expect(onOpenChange).not.toHaveBeenCalledWith(false);
  });

  it('stacks ModalConfirmHost confirms with incremental zIndex and supports update(okType/escToClose/zIndex/afterClose)', async () => {
    const controller = createModalController();
    const afterCloseOne = vi.fn();
    const afterCloseTwo = vi.fn();

    const hostView = render(ModalConfirmHost, {
      props: { controller },
      context: makeContext({ zIndex: 1200 }),
    });
    void hostView;

    const h1 = controller.confirm({
      title: 'First Confirm',
      content: 'First body',
      okType: 'primary',
      escToClose: false,
    });
    const h2 = controller.confirm({
      title: 'Second Confirm',
      content: 'Second body',
    });

    await waitFor(() => {
      const dialogs = document.querySelectorAll<HTMLElement>('[role="alertdialog"]');
      expect(dialogs.length).toBe(2);
      expect(dialogs[0]?.style.zIndex).toBe('1200');
      expect(dialogs[1]?.style.zIndex).toBe('1210');
    });

    h1.update({
      title: 'Updated First',
      okType: 'danger',
      escToClose: true,
      zIndex: 1350,
      afterClose: afterCloseOne,
    });
    h2.update({
      afterClose: afterCloseTwo,
    });

    await waitFor(() => {
      const dialogs = document.querySelectorAll<HTMLElement>('[role="alertdialog"]');
      expect(dialogs[0]?.textContent).toContain('Updated First');
      expect(dialogs[0]?.style.zIndex).toBe('1350');
      const okBtn = Array.from(dialogs[0]?.querySelectorAll('button') ?? []).find((b) =>
        b.textContent?.includes('Confirm'),
      );
      expect(okBtn?.getAttribute('data-variant')).toBe('destructive');
    });

    h2.close();
    await expect(h2.promise).resolves.toBe(false);
    expect(afterCloseTwo).toHaveBeenCalledTimes(1);

    h1.close();
    await expect(h1.promise).resolves.toBe(false);
    expect(afterCloseOne).toHaveBeenCalledTimes(1);
  });

  it('Dialog.Content uses data-align-center CSS positioning, Popover.Content forwards portalProps & Arrow, and ContextMenu measures bounds, flips submenus & preserves internal scroll', async () => {
    const dialogSrc = readUiFile('components/ui/dialog/dialog-content.svelte');
    expect(dialogSrc).toContain("data-align-center={effectiveAlignCenter ? 'true' : 'false'}");
    expect(dialogSrc).not.toContain('transform: translate(-50%, 0)');

    // Popover.Content portalProps forwarding + Arrow
    const customTarget = document.createElement('div');
    customTarget.dataset['testid'] = 'popover-custom-target';
    document.body.appendChild(customTarget);

    render(Popover.Root, {
      props: {
        open: true,
        children: ((anchor: Comment) => {
          Popover.Content(
            anchor as never,
            {
              portalProps: { to: customTarget },
              showArrow: true,
              children: textSnippet('Popover Portal Body'),
            } as never,
          );
        }) as unknown as Snippet,
      },
    });
    await waitFor(() => {
      const popEl = customTarget.querySelector<HTMLElement>('[data-popover-content]');
      expect(popEl).not.toBeNull();
      expect(popEl?.textContent).toContain('Popover Portal Body');
      expect(popEl?.querySelector('[data-popover-arrow], [data-arrow]')).not.toBeNull();
    });

    // ContextMenu measured bounds, submenu edge flip & internal scroll preservation
    const origGetRect = HTMLElement.prototype.getBoundingClientRect;
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.dataset['svadminContextMenuPopup'] === 'true') {
        return {
          left: 900,
          right: 1120,
          top: 700,
          bottom: 840,
          width: 220,
          height: 140,
          x: 900,
          y: 700,
          toJSON: () => ({}),
        };
      }
      if (this.dataset['svadminContextMenuSubmenu'] === 'true') {
        return {
          left: 920,
          right: 1080,
          top: 710,
          bottom: 810,
          width: 160,
          height: 100,
          x: 920,
          y: 710,
          toJSON: () => ({}),
        };
      }
      if (this.parentElement?.dataset['svadminContextMenuPopup'] === 'true' || this.getAttribute('role') === 'none') {
        return {
          left: 880,
          right: 1000,
          top: 700,
          bottom: 732,
          width: 120,
          height: 32,
          x: 880,
          y: 700,
          toJSON: () => ({}),
        };
      }
      return origGetRect.call(this);
    });

    const cmItems: ContextMenuItem[] = [
      {
        key: 'more',
        label: 'More',
        children: [{ key: 'nested', label: 'Nested Item' }],
      },
    ];
    const cmView = render(ContextMenu, {
      props: {
        items: cmItems,
        openDelay: 0,
        children: textSnippet('Target Zone'),
      },
    });
    const zone = cmView.container.querySelector<HTMLElement>('[data-svadmin-component="ContextMenu"]');
    if (!zone) throw new Error('Expected ContextMenu zone');
    await fireEvent.contextMenu(zone, { clientX: 980, clientY: 720 });

    const popup = await waitFor(() => {
      const el = document.body.querySelector<HTMLElement>('[data-svadmin-context-menu-popup="true"]');
      expect(el).not.toBeNull();
      if (!el) throw new Error('Expected ContextMenu popup');
      // Flipped left/up from clientX=980, clientY=720 using measured width=220, height=140 on 1024x768
      expect(Number.parseFloat(el.style.left)).toBeLessThan(980);
      expect(Number.parseFloat(el.style.top)).toBeLessThan(720);
      return el;
    });

    // Open submenu and check edge flip attributes
    const moreBtn = popup.querySelector<HTMLElement>('[data-context-menu-key="more"]');
    if (!moreBtn) throw new Error('Expected more button');
    await fireEvent.click(moreBtn);
    await waitFor(() => {
      const sub = popup.querySelector<HTMLElement>('[data-svadmin-context-menu-submenu="true"]');
      expect(sub).not.toBeNull();
      expect(sub?.dataset['flipX']).toBe('true');
      expect(sub?.dataset['flipY']).toBe('true');
    });

    // Scrolling inside menu keeps it open; scrolling window closes it
    await fireEvent.scroll(popup);
    expect(document.body.querySelector('[data-svadmin-context-menu-popup="true"]')).not.toBeNull();

    await fireEvent.scroll(document);
    await waitFor(() => {
      expect(document.body.querySelector('[data-svadmin-context-menu-popup="true"]')).toBeNull();
    });
  });
});
