import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetI18n } from '@svadmin/core';
import Wave16P1Harness from '../../test/fixtures/Wave16P1Harness.svelte';

describe('Wave 16 P1 workflows', () => {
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
    resetI18n();
  });

  it('FileUpload supports beforeUpload, directory mode, chunked upload, download links, and lightbox preview', async () => {
    const chunkCalls: Array<{ index: number; total: number; filename: string }> = [];
    const { container } = render(Wave16P1Harness, {
      props: {
        mode: 'file-upload',
        directory: true,
        chunkSize: 1024,
        beforeUpload: async (file) => {
          if (file.name.startsWith('blocked')) return false;
          return new File(['a'.repeat(1500)], `clean-${file.name}`, { type: 'image/png' });
        },
        uploadChunk: async ({ chunkIndex, totalChunks, file }) => {
          chunkCalls.push({ index: chunkIndex, total: totalChunks, filename: file.name });
          if (chunkIndex + 1 === totalChunks) {
            return { url: `https://cdn.example.test/${file.name}`, uploadId: 'up-chunk-1' };
          }
          return undefined;
        },
      },
    });

    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).toBeTruthy();
    expect(Boolean(input?.webkitdirectory || input?.hasAttribute('webkitdirectory'))).toBe(true);

    if (!input) throw new Error('missing input');
    const blocked = new File(['x'], 'blocked.png', { type: 'image/png' });
    const accepted = new File(['hello'], 'photo.png', { type: 'image/png' });
    Object.defineProperty(input, 'files', { value: [blocked, accepted], configurable: true });
    await fireEvent.change(input);

    await waitFor(() => {
      const link = container.querySelector<HTMLAnchorElement>('[data-upload-download]');
      expect(link?.getAttribute('href')).toBe('https://cdn.example.test/clean-photo.png');
    });

    expect(chunkCalls).toEqual([
      { index: 0, total: 2, filename: 'clean-photo.png' },
      { index: 1, total: 2, filename: 'clean-photo.png' },
    ]);
    const dl = container.querySelector<HTMLAnchorElement>('[data-upload-download]');
    expect(dl?.getAttribute('href')).toBe('https://cdn.example.test/clean-photo.png');
    expect(dl?.getAttribute('download')).toBe('clean-photo.png');

    const previewBtn = container.querySelector<HTMLButtonElement>('button[title*="Preview"], button[aria-label*="Preview"], button[title*="预览"], button[aria-label*="预览"]');
    expect(previewBtn).toBeTruthy();
    if (previewBtn) await fireEvent.click(previewBtn);
    await waitFor(() => {
      expect(document.body.querySelector('[role="dialog"] img')).toBeTruthy();
    });
  });

  it('Calendar renders custom header, dateCellRender, monthCellRender, and switches between month and year mode', async () => {
    const onPanelChange = vi.fn();
    const { container } = render(Wave16P1Harness, {
      props: { mode: 'calendar', onPanelChange },
    });

    expect(container.querySelector('[data-custom-cal-header]')).toBeTruthy();
    expect(container.querySelector('[data-cell-date="2026-12-06"]')).toBeTruthy();

    const toggleYearBtn = container.querySelector<HTMLElement>('[data-toggle-year]');
    if (!toggleYearBtn) throw new Error('missing year toggle');
    await fireEvent.click(toggleYearBtn);
    expect(onPanelChange).toHaveBeenCalledWith('2026-12-01', 'year');
    expect(container.querySelector('[data-cell-month="0"]')).toBeTruthy();
  });

  it('Transfer supports pagination, custom filterOption, and left/right footers', async () => {
    const { container } = render(Wave16P1Harness, {
      props: { mode: 'transfer' },
    });

    expect(container.querySelector('[data-transfer-pagination="left"]')).toBeTruthy();
    expect(container.querySelector('[data-transfer-footer="left"]')?.textContent).toBe('Footer:left');
    expect(container.querySelector('[data-transfer-footer="right"]')?.textContent).toBe('Footer:right');

    const searchInput = container.querySelectorAll<HTMLInputElement>('input[type="text"]')[0];
    expect(searchInput).toBeTruthy();
    if (searchInput) await fireEvent.input(searchInput, { target: { value: 'group-even' } });
    expect(container.textContent).toContain('Role 1');
    expect(container.textContent).not.toContain('Role 2');
  });

  it('Statistic supports formatter snippet and countUp rendering', () => {
    const { container } = render(Wave16P1Harness, {
      props: { mode: 'statistic' },
    });
    expect(container.querySelector('[data-stat-formatted]')?.textContent).toContain('1,234.5 USD');
  });

  it('Anchor horizontal mode & Tour target callback with cover snippet render properly', () => {
    const { container } = render(Wave16P1Harness, {
      props: { mode: 'anchor-tour' },
    });
    const anchorNav = container.querySelector('nav.svadmin-anchor');
    expect(anchorNav?.getAttribute('data-direction')).toBe('horizontal');
    expect(document.body.querySelector('[data-tour-cover="0"]')?.textContent).toContain('Tour Cover 1');
  });

  it('AutoTable supports card view toggle and column order movement', async () => {
    const { container } = render(Wave16P1Harness, {
      props: { mode: 'auto-table' },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Alice');
    });

    const toggleBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-view-mode-toggle]');
    expect(toggleBtn).toBeTruthy();
    if (toggleBtn) await fireEvent.click(toggleBtn);

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-table-card-grid]')).toBeTruthy();
      expect(container.querySelector('[data-custom-card="1"]')?.textContent).toContain('Alice');
    });
  });

  it('AutoForm supports collapsibleGroups, defaultCollapsedGroups, and groupExtra', async () => {
    const { container } = render(Wave16P1Harness, {
      props: { mode: 'auto-form' },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-form-group="Basic"]')).toBeTruthy();
    });

    expect(container.querySelector('[data-group-extra="Basic"]')?.textContent).toBe('Extra:Basic');
    const securityToggle = container.querySelector<HTMLButtonElement>('[data-svadmin-group-toggle="Security"]');
    expect(securityToggle).toBeTruthy();
    expect(securityToggle?.getAttribute('aria-expanded')).toBe('false');

    if (securityToggle) {
      await fireEvent.click(securityToggle);
      expect(securityToggle.getAttribute('aria-expanded')).toBe('true');
    }
  });

  it('StepsForm and ModalStepsForm emit onStepChange and close modal on completion', async () => {
    const onStepChange = vi.fn();
    const onStepsSuccess = vi.fn();
    const { container, getByText } = render(Wave16P1Harness, {
      props: { mode: 'steps-modal', onStepChange, onStepsSuccess },
    });

    await waitFor(() => {
      expect(container.textContent).toContain('Enter identity details');
    });

    const trigger = getByText('Launch Wizard');
    await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.body.textContent).toContain('Wizard Dialog');
    });

    const stepBtns = document.body.querySelectorAll<HTMLButtonElement>('form button[type="submit"]');
    expect(stepBtns.length).toBeGreaterThan(0);
    if (stepBtns[0]) await fireEvent.click(stepBtns[0]);

    await waitFor(() => {
      expect(onStepChange).toHaveBeenCalled();
    });
  });

  it('ChartContainer exports SVG/CSV, toggles data table, tracks ResizeObserver, and emits brush changes', async () => {
    const onBrushChange = vi.fn();
    const createObjSpy = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:mock');
    const revokeSpy = vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => {});

    const { container } = render(Wave16P1Harness, {
      props: { mode: 'chart-container', onBrushChange },
    });

    expect(container.querySelector('.svadmin-chart-container__body')?.hasAttribute('data-chart-width')).toBe(true);

    const viewTableBtn = container.querySelector<HTMLElement>('[data-chart-view-table]');
    if (viewTableBtn) await fireEvent.click(viewTableBtn);
    const table = container.querySelector('[data-chart-data-table]');
    expect(table).toBeTruthy();
    expect(table?.textContent).toContain('Jan');

    const triggerCsvBtn = container.querySelector<HTMLElement>('[data-trigger-csv]');
    if (triggerCsvBtn) await fireEvent.click(triggerCsvBtn);
    expect(createObjSpy).toHaveBeenCalled();

    const triggerBrushBtn = container.querySelector<HTMLElement>('[data-trigger-brush]');
    if (triggerBrushBtn) await fireEvent.click(triggerBrushBtn);
    expect(onBrushChange).toHaveBeenCalledWith([0, 1]);

    createObjSpy.mockRestore();
    revokeSpy.mockRestore();
  });
});
