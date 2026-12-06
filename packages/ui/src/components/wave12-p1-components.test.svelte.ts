import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Wave12P1ComponentsHarness from '../../test/fixtures/Wave12P1ComponentsHarness.svelte';
import AutoTableProHarness from '../../test/fixtures/AutoTableProHarness.svelte';
import { exportThemeTokens } from '../theme-token-export.js';
import { resetUiPreferences, uiPreferences } from '../ui-preferences.svelte.js';

describe('Wave 12 P1 composable Pro components, primitives & design lab', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({
      finished: Promise.resolve({} as Animation),
      cancel: () => {},
      finish: () => {},
      play: () => {},
      pause: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onfinish: null,
      oncancel: null,
      onremove: null,
      effect: null,
      id: '',
      pending: false,
      playState: 'finished',
      replaceState: 'active',
      startTime: 0,
      currentTime: 0,
      playbackRate: 1,
      timeline: null,
    }) as unknown as Animation);
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    localStorage.clear();
    resetUiPreferences();
  });

  it('CheckCardGroup supports options array, slotted CheckCard context, and StatisticCardGroup layout', async () => {
    const onCheckCardChange = vi.fn();
    const { container } = render(Wave12P1ComponentsHarness, {
      props: { mode: 'pro-cards', multiple: true, onCheckCardChange },
    });

    const proOption = container.querySelector<HTMLElement>('[data-value="pro"]');
    const starterOption = container.querySelector<HTMLElement>('[data-value="starter"]');
    if (!proOption || !starterOption) throw new Error('Expected CheckCard options');

    await fireEvent.click(starterOption);
    await fireEvent.click(proOption);
    expect(onCheckCardChange).toHaveBeenLastCalledWith(['starter', 'pro']);

    const slotA = container.querySelector<HTMLElement>('[data-value="a"]');
    if (!slotA) throw new Error('Expected slotted CheckCard');
    await fireEvent.click(slotA);
    expect(slotA.getAttribute('aria-checked')).toBe('true');

    const group = container.querySelector<HTMLElement>('[data-svadmin-component="StatisticCardGroup"]');
    expect(group?.getAttribute('data-direction')).toBe('row');
    expect(group?.className).toContain('svadmin-statistic-card-group--divided');
    expect(group?.textContent).toContain('Revenue Overview');
  });

  it('Splitter + SplitterPanel and Masonry render panels, collapse toggle, and distribute items', async () => {
    const onSplitterResize = vi.fn();
    const { container } = render(Wave12P1ComponentsHarness, {
      props: { mode: 'splitter-masonry', onSplitterResize },
    });

    expect(container.querySelector('[data-svadmin-component="Splitter"]')).toBeTruthy();
    expect(container.querySelector('[data-pane-left]')).toBeTruthy();
    expect(container.querySelector('[data-pane-right]')).toBeTruthy();

    const collapseBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-splitter-collapse]');
    if (!collapseBtn) throw new Error('Expected Splitter collapse toggle');
    await fireEvent.click(collapseBtn);
    expect(onSplitterResize).toHaveBeenCalled();

    const masonry = container.querySelector('[data-svadmin-component="Masonry"]');
    expect(masonry).toBeTruthy();
    expect(container.querySelectorAll('[data-masonry-item]').length).toBe(4);
  });

  it('MentionsInput queries async onSearch with debounce and shows empty/notFoundContent state', async () => {
    const onSearchMentions = vi.fn(async (query: string) => {
      if (query === 'al') return [{ id: 'alice', label: 'Alice', subtitle: 'Admin' }];
      return [];
    });
    const { container } = render(Wave12P1ComponentsHarness, {
      props: { mode: 'mentions', onSearchMentions },
    });

    const textarea = container.querySelector<HTMLTextAreaElement>('textarea');
    if (!textarea) throw new Error('Expected MentionsInput textarea');

    textarea.value = '@al';
    textarea.selectionStart = 3;
    textarea.selectionEnd = 3;
    await fireEvent.input(textarea);

    await waitFor(() => {
      expect(onSearchMentions).toHaveBeenCalledWith('al', '@');
      expect(container.textContent).toContain('Alice');
    });

    textarea.value = '@zzz';
    textarea.selectionStart = 4;
    textarea.selectionEnd = 4;
    await fireEvent.input(textarea);

    await waitFor(() => {
      expect(container.textContent).toContain('No matching teammates');
    });
  });

  it('propagates ConfigProvider.componentDefaults across Select, Card, Badge, Alert, DatePicker, Modal and Drawer', async () => {
    const { container } = render(Wave12P1ComponentsHarness, {
      props: {
        mode: 'config-defaults',
        modalOpen: true,
        drawerOpen: false,
        componentDefaults: {
          Select: { size: 'small' },
          Card: { size: 'sm', bordered: false, hoverable: true },
          Badge: { overflowCount: 50 },
          Alert: { showIcon: true, closable: true },
          DatePicker: { allowClear: false, size: 'small' },
          Modal: { size: 'lg', maskClosable: true },
          Drawer: { side: 'left', maskClosable: false },
        },
      },
    });

    expect(container.querySelector('[data-slot="select"]')?.getAttribute('data-size')).toBe('small');
    const card = container.querySelector('[data-slot="card"]');
    expect(card?.getAttribute('data-size')).toBe('sm');
    expect(card?.className).toContain('border-0');
    expect(container.querySelector('[data-svadmin-component="badge"]')?.textContent).toContain('50+');
    const alert = container.querySelector('[data-slot="alert"]');
    expect(alert?.querySelector('svg')).toBeTruthy();
    expect(alert?.querySelector('button[aria-label="Dismiss alert"]')).toBeTruthy();
    expect(container.querySelector('.svadmin-date-picker__trigger')?.getAttribute('data-size')).toBe('small');
    await waitFor(() => {
      const dialog = document.querySelector<HTMLElement>('[data-slot="dialog-content"]');
      expect(dialog?.getAttribute('data-dialog-size')).toBe('lg');
      expect(dialog?.getAttribute('data-close-on-overlay')).toBe('true');
    });
  });

  it('exports CSS/Tailwind/DTCG theme tokens and updates ThemeSettingsDrawer preferences', async () => {
    const sample = {
      customBrandColor: '#165DFF',
      borderRadiusPx: 6,
      fontSizePx: 15,
      fontFamilyPreset: 'sans' as const,
      semanticSuccessColor: '#16A34A',
    };
    expect(exportThemeTokens(sample, 'css')).toContain(':root {');
    expect(exportThemeTokens(sample, 'css')).toContain('--primary: #165DFF;');
    expect(exportThemeTokens(sample, 'tailwind')).toContain('@theme {');
    expect(exportThemeTokens(sample, 'dtcg')).toContain('"$type": "color"');
    expect(exportThemeTokens(sample, 'json')).toContain('"fontFamilyPreset": "sans"');

    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(Wave12P1ComponentsHarness, {
      props: { mode: 'theme-drawer', themeOpen: true },
    });

    await waitFor(() => {
      expect(document.querySelector('[data-theme-font-family]')).toBeTruthy();
    });

    const fontSelect = document.querySelector<HTMLSelectElement>('[data-theme-font-family]');
    const formatSelect = document.querySelector<HTMLSelectElement>('[data-theme-export-format]');
    if (!fontSelect || !formatSelect) throw new Error('Expected theme font and export selectors');

    fontSelect.value = 'mono';
    await fireEvent.change(fontSelect);
    expect(uiPreferences.fontFamilyPreset).toBe('mono');

    formatSelect.value = 'tailwind';
    await fireEvent.change(formatSelect);
    const copyBtn = document.body.querySelector<HTMLButtonElement>('button[class*="w-full"]');
    if (!copyBtn) throw new Error('Expected copy config button');
    await fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining('@theme {'));
    });
  });

  it('AutoTable draggableRows renders drag handles and invokes onRowReorder on HTML5 drop', async () => {
    const onRowReorder = vi.fn();
    const { container } = render(AutoTableProHarness, {
      props: { draggableRows: true, onRowReorder },
    });

    await waitFor(() => {
      expect(container.querySelectorAll('[data-svadmin-row-drag-handle]').length).toBeGreaterThanOrEqual(2);
    });

    const rows = Array.from(container.querySelectorAll<HTMLTableRowElement>('tbody tr'));
    const sourceRow = rows[0];
    const targetRow = rows[1];
    if (!sourceRow || !targetRow) throw new Error('Expected draggable rows');

    await fireEvent.dragStart(sourceRow);
    await fireEvent.dragOver(targetRow);
    await fireEvent.drop(targetRow);

    expect(onRowReorder).toHaveBeenCalledTimes(1);
    const call = onRowReorder.mock.calls[0];
    if (!call) throw new Error('Expected a reorder call');
    const [fromIndex, toIndex, reordered] = call;
    expect(fromIndex).toBe(0);
    expect(toIndex).toBe(1);
    expect(reordered[0]?.name).toBe('Bob');
    expect(reordered[1]?.name).toBe('Alice');
  });
});
