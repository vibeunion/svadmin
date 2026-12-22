import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import SplitterTestHost from './horizon2-p2-splitter.test-host.svelte';
import QRCode from './QRCode.svelte';
import Watermark from './Watermark.svelte';
import Tour from './Tour.svelte';

const mounted: Array<{ instance: Record<string, unknown>; host: HTMLElement }> = [];

function mountComponent<T extends Record<string, unknown>>(
  Comp: unknown,
  props: Record<string, unknown>,
): { instance: T; host: HTMLElement } {
  const host = document.createElement('div');
  document.body.appendChild(host);
  const instance = mount(Comp as Parameters<typeof mount>[0], { target: host, props }) as T;
  mounted.push({ instance, host });
  flushSync();
  return { instance, host };
}

afterEach(() => {
  while (mounted.length > 0) {
    const item = mounted.pop();
    if (item) {
      unmount(item.instance);
      item.host.remove();
    }
  }
  localStorage.clear();
  document.documentElement.classList.remove('dark');
});

describe('Horizon-2 P2.1: Enterprise Atoms (Splitter / QRCode / Watermark / Tour)', () => {
  it('Splitter persists panel sizes to storageKey and restores them on remount with semantic slots', () => {
    const storageKey = 'svadmin:test:splitter-v1';
    localStorage.setItem(storageKey, JSON.stringify([35, 65]));

    const { host } = mountComponent(SplitterTestHost, {
      storageKey,
      classNames: {
        root: 'custom-splitter-root',
        panel: 'custom-splitter-panel',
        bar: 'custom-splitter-bar',
        collapseTrigger: 'custom-splitter-collapse',
      },
    });

    const root = host.querySelector('[data-svadmin-component="Splitter"]');
    expect(root?.classList.contains('custom-splitter-root')).toBe(true);
    const panels = host.querySelectorAll<HTMLElement>('[data-slot="splitter-panel"]');
    expect(panels.length).toBe(2);
    expect(panels[0]?.style.flex).toContain('35%');
    expect(panels[1]?.style.flex).toContain('65%');
    expect(panels[0]?.classList.contains('custom-splitter-panel')).toBe(true);

    const collapseBtn = host.querySelector<HTMLElement>('[data-slot="splitter-collapse-trigger"]');
    expect(collapseBtn?.classList.contains('custom-splitter-collapse')).toBe(true);

    const bar = host.querySelector<HTMLElement>('[data-slot="splitter-bar"]');
    expect(bar?.classList.contains('custom-splitter-bar')).toBe(true);
    bar?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    flushSync();

    expect(panels[0]?.style.flex).toContain('40%');
    expect(JSON.parse(localStorage.getItem(storageKey) ?? '[]')).toEqual([40, 60]);
  });

  it('QRCode exports crisp SVG data URI via download() and renders downloadable trigger + semantic slots', () => {
    const onDownload = vi.fn();
    const { instance, host } = mountComponent<{ download: (name?: string) => string }>(QRCode, {
      value: 'SVADMIN-VERIFY-TICKET-42',
      downloadable: true,
      downloadFileName: 'verify-ticket',
      onDownload,
      classNames: {
        root: 'qr-custom-root',
        canvas: 'qr-custom-canvas',
      },
    });

    const fig = host.querySelector('[data-svadmin-component="QRCode"]');
    expect(fig?.classList.contains('qr-custom-root')).toBe(true);
    const svg = host.querySelector('svg.svadmin-qr-code__svg');
    expect(svg?.classList.contains('qr-custom-canvas')).toBe(true);

    const dlBtn = host.querySelector<HTMLButtonElement>('[data-testid="qrcode-download-btn"]');
    expect(dlBtn).not.toBeNull();

    const dataUri = instance.download();
    expect(dataUri.startsWith('data:image/svg+xml;charset=utf-8,')).toBe(true);
    expect(onDownload).toHaveBeenCalledWith(dataUri, 'verify-ticket.svg');
  });

  it('Watermark detects dark surface contrast scheme and applies semantic anatomy classes', () => {
    document.documentElement.classList.add('dark');
    const { host } = mountComponent(Watermark, {
      content: ['INTERNAL', 'CONFIDENTIAL'],
      darkColor: 'rgba(248, 250, 252, 0.9)',
      classNames: {
        root: 'wm-custom-root',
        overlay: 'wm-custom-overlay',
      },
    });

    const root = host.querySelector('[data-slot="watermark-root"]');
    expect(root?.getAttribute('data-watermark-scheme')).toBe('dark');
    expect(root?.classList.contains('wm-custom-root')).toBe(true);

    const overlay = host.querySelector('[data-slot="watermark-overlay"]');
    expect(overlay?.classList.contains('wm-custom-overlay')).toBe(true);
  });

  it('Tour renders clickable step-dot indicators and applies semantic anatomy classes', () => {
    const onChange = vi.fn();
    const { host } = mountComponent(Tour, {
      open: true,
      portal: false,
      onChange,
      classNames: {
        popover: 'tour-custom-popover',
        indicators: 'tour-custom-indicators',
      },
      steps: [
        { title: 'First Step', description: 'Configure data source' },
        { title: 'Second Step', description: 'Inspect schema columns' },
        { title: 'Third Step', description: 'Publish view' },
      ],
    });

    const popover = host.querySelector('[data-slot="tour-popover"]');
    expect(popover?.classList.contains('tour-custom-popover')).toBe(true);

    const indicators = host.querySelector('[data-slot="tour-indicators"]');
    expect(indicators?.classList.contains('tour-custom-indicators')).toBe(true);

    const dots = host.querySelectorAll<HTMLButtonElement>('[data-tour-indicator]');
    expect(dots.length).toBe(3);
    expect(dots[0]?.getAttribute('aria-current')).toBe('step');

    dots[2]?.click();
    flushSync();

    expect(onChange).toHaveBeenCalledWith(2);
    expect(dots[2]?.getAttribute('aria-current')).toBe('step');
    expect(host.querySelector('h2')?.textContent).toBe('Third Step');
  });
});
