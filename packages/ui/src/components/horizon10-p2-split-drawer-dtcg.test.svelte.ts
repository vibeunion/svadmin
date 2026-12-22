import { flushSync, mount, tick, unmount } from 'svelte';
import { describe, expect, it, vi } from 'vitest';
import Drawer from './Drawer.svelte';
import SplitGroup from './SplitGroup.svelte';
import ThemeDesignLabPanel from './ThemeDesignLabPanel.svelte';
import {
  deriveDarkSafeChartCategoricalPalette,
  exportW3cDtcgTokens,
  importW3cDtcgTokens,
} from '../horizon9-exports.js';

describe('Horizon-10 P2: SplitGroup lazy/collapsible, DrawerStack depth scale & W3C DTCG tokens (h10-10)', () => {
  it('supports SplitGroup lazy ghost-divider drag preview (0 mid-drag ratio mutations) and collapsible toggle buttons', () => {
    const host = document.createElement('div');
    Object.defineProperty(host, 'clientWidth', { configurable: true, value: 800 });
    document.body.appendChild(host);

    const changeSpy = vi.fn();
    const resizeEndSpy = vi.fn();

    const inst = mount(SplitGroup, {
      target: host,
      props: {
        lazy: true,
        collapsible: true,
        panes: [
          { id: 'nav', defaultRatio: 0.3, minRatio: 0.05 },
          { id: 'canvas', defaultRatio: 0.7, minRatio: 0.2 },
        ],
        onChange: changeSpy,
        onResizeEnd: resizeEndSpy,
      },
    });
    flushSync();

    const root = host.querySelector<HTMLElement>('[data-svadmin-component="SplitGroup"]');
    if (root) {
      Object.defineProperty(root, 'clientWidth', { configurable: true, value: 1000 });
    }
    const gutter = host.querySelector<HTMLElement>('[data-split-gutter="0"]');
    expect(gutter).not.toBeNull();

    // Start pointer drag at X=300, move to X=500 (+0.20 ratio): in lazy mode, onChange MUST NOT fire until pointerup!
    gutter?.dispatchEvent(new PointerEvent('pointerdown', { button: 0, clientX: 300, bubbles: true }));
    flushSync();
    expect(host.querySelector('[data-split-ghost-divider]')).not.toBeNull();

    window.dispatchEvent(new PointerEvent('pointermove', { clientX: 500 }));
    flushSync();
    expect(changeSpy).not.toHaveBeenCalled();
    const ghost = host.querySelector('[data-split-ghost-divider]');
    expect(Number(ghost?.getAttribute('data-ghost-percent'))).toBeCloseTo(50, 1);

    // Release pointerup: commits 0.5 / 0.5 once and removes ghost divider
    window.dispatchEvent(new PointerEvent('pointerup', { clientX: 500 }));
    flushSync();
    expect(host.querySelector('[data-split-ghost-divider]')).toBeNull();
    expect(changeSpy).toHaveBeenCalledTimes(1);
    expect(changeSpy.mock.calls[0]?.[0]?.[0]).toBeCloseTo(0.5, 3);
    expect(resizeEndSpy).toHaveBeenCalledTimes(1);

    // Collapsible start chevron collapses pane 0 down to minRatio (0.05), clicking again restores 0.5!
    const collapseStartBtn = host.querySelector<HTMLButtonElement>('[data-split-collapse="start"]');
    collapseStartBtn?.click();
    flushSync();
    expect(Number(host.querySelector('[data-split-pane="nav"]')?.getAttribute('data-pane-ratio'))).toBeCloseTo(0.05, 3);

    collapseStartBtn?.click();
    flushSync();
    expect(Number(host.querySelector('[data-split-pane="nav"]')?.getAttribute('data-pane-ratio'))).toBeCloseTo(0.5, 3);

    void unmount(inst);
    host.remove();
  });

  it('applies layered translateX + scale depth recession on parent Drawer when child Drawer opens in DrawerStack', async () => {
    const host = document.createElement('div');
    document.body.appendChild(host);

    const parentDrawer = mount(Drawer, {
      target: host,
      props: {
        open: true,
        title: 'Parent Order Drawer',
        placement: 'right',
        push: { distance: 160, scaleStep: 0.02 },
        getContainer: host,
      },
    });
    flushSync();
    await tick();

    const childDrawer = mount(Drawer, {
      target: host,
      props: {
        open: true,
        title: 'Nested Line-Item Drawer',
        placement: 'right',
        getContainer: host,
      },
    });
    flushSync();
    await tick();
    await Promise.resolve();
    flushSync();

    const dialogs = host.querySelectorAll<HTMLElement>('[data-slot="sheet"]');
    expect(dialogs.length).toBe(2);
    const parentEl = dialogs[0];
    expect(parentEl?.getAttribute('data-push-depth')).toBe('1');
    expect(parentEl?.getAttribute('data-push-scale')).toBe('0.98');
    expect(parentEl?.getAttribute('style')).toContain('translateX(-160px) scale(0.98)');

    void unmount(childDrawer);
    void unmount(parentDrawer);
    host.remove();
  });

  it('round-trips W3C DTCG 2025.10 tokens.json with alias resolution and verifies dark-mode chart APCA Lc >= 55', () => {
    const exported = exportW3cDtcgTokens(
      {
        customBrandColor: '#7c3aed',
        borderRadiusPx: 10,
        fontSizePx: 15,
        semanticSuccessColor: '#15803d',
      },
      { darkMode: true, collectionName: 'Nebula Brand' },
    );

    expect(exported.$version).toBe('2025.10');
    const imported = importW3cDtcgTokens(JSON.stringify(exported));
    expect(imported.themeInput.customBrandColor).toBe('#7c3aed');
    expect(imported.themeInput.borderRadiusPx).toBe(10);
    expect(imported.themeInput.fontSizePx).toBe(15);
    expect(imported.themeInput.semanticSuccessColor).toBe('#15803d');
    // Alias {color.brand.primary} resolved accurately
    expect(imported.flatTokens['color.action.primary']).toBe('#7c3aed');
    expect(imported.chartPalette.dark.length).toBe(8);

    // Cycle guard rejects cyclic DTCG aliases
    expect(() =>
      importW3cDtcgTokens({
        color: {
          a: { $type: 'color', $value: '{color.b}' },
          b: { $type: 'color', $value: '{color.a}' },
        },
      }),
    ).toThrow(/Cyclic W3C DTCG token alias/u);

    const chartPal = deriveDarkSafeChartCategoricalPalette('#1e3a8a', 8, { minApcaLc: 55 });
    expect(chartPal.audits.length).toBe(8);
    for (const item of chartPal.audits) {
      expect(Math.abs(item.darkApcaLc)).toBeGreaterThanOrEqual(55);
    }

    // Mount ThemeDesignLabPanel and verify W3C DTCG export button & APCA chart strip render
    const labHost = document.createElement('div');
    document.body.appendChild(labHost);
    const labInst = mount(ThemeDesignLabPanel, {
      target: labHost,
      props: { brandColor: '#7c3aed', darkMode: true },
    });
    flushSync();

    expect(labHost.querySelector('[data-testid="dtcg-tokens-export"]')).not.toBeNull();
    expect(labHost.querySelector('[data-testid="designlab-chart-apca-strip"]')).not.toBeNull();

    void unmount(labInst);
    labHost.remove();
  });
});
