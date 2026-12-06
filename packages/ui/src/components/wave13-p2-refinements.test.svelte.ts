import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import ProDescriptions from './ProDescriptions.svelte';
import DynamicFormList from './DynamicFormList.svelte';
import DateRangePanel from './DateRangePanel.svelte';
import DateRangeInput from './DateRangeInput.svelte';
import { isTimeStringDisabled } from './time-picker-utils.js';

describe('Wave 13 P2 refinements', () => {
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

  it('ProDescriptions supports responsive column breakpoints object with CSS variable cascade', () => {
    const { container } = render(ProDescriptions, {
      props: {
        title: 'Cluster Summary',
        column: { xs: 1, sm: 2, lg: 4 },
        items: [
          { key: 'region', label: 'Region', value: 'us-east-1' },
          { key: 'tier', label: 'Tier', value: 'Production' },
          { key: 'nodes', label: 'Nodes', value: 12 },
          { key: 'owner', label: 'Owner', value: 'SRE', span: 4 },
        ],
      },
    });

    const grid = container.querySelector<HTMLElement>('[data-responsive-columns="true"]');
    expect(grid).toBeTruthy();
    expect(grid?.className).toContain('svadmin-descriptions-grid');
    expect(grid?.getAttribute('style')).toContain('--svadmin-desc-cols-xs: 1');
    expect(grid?.getAttribute('style')).toContain('--svadmin-desc-cols-sm: 2');
    expect(grid?.getAttribute('style')).toContain('--svadmin-desc-cols-md: 2');
    expect(grid?.getAttribute('style')).toContain('--svadmin-desc-cols-lg: 4');
    expect(grid?.getAttribute('style')).toContain('--svadmin-desc-cols-xl: 4');
  });

  it('DynamicFormList supports inline variant and HTML5 drag-and-drop row reordering', async () => {
    const onchange = vi.fn();
    const { container } = render(DynamicFormList, {
      props: {
        items: [{ label: 'Alpha' }, { label: 'Beta' }, { label: 'Gamma' }],
        draggable: true,
        variant: 'inline',
        onchange,
      },
    });

    const handles = container.querySelectorAll('[data-drag-handle]');
    expect(handles.length).toBe(3);

    const rows = Array.from(container.querySelectorAll<HTMLElement>('[data-dynamic-list-row]'));
    const firstRow = rows[0];
    const thirdRow = rows[2];
    expect(firstRow?.getAttribute('data-variant')).toBe('inline');
    expect(firstRow?.getAttribute('draggable')).toBe('true');
    if (!firstRow || !thirdRow) throw new Error('Expected dynamic list rows');

    await fireEvent.dragStart(firstRow);
    await fireEvent.dragOver(thirdRow);
    expect(thirdRow.getAttribute('data-drag-over')).toBe('true');
    await fireEvent.drop(thirdRow);

    expect(onchange).toHaveBeenCalledTimes(1);
    const reordered = onchange.mock.calls[0]?.[0];
    expect(reordered?.map((i: { label: string }) => i.label)).toEqual(['Beta', 'Gamma', 'Alpha']);
  });

  it('DateRangePanel renders hover preview attributes on mouseenter/focus and validates disabledTime', async () => {
    expect(isTimeStringDisabled('08:30', { disabledHours: () => [8, 9] })).toBe(true);
    expect(isTimeStringDisabled('10:30', { disabledHours: () => [8, 9] })).toBe(false);

    const onapply = vi.fn();
    const { container } = render(DateRangePanel, {
      props: {
        value: { start: '2026-05-10T10:00', end: '2026-05-12T11:00' },
        mode: 'datetime',
        valueMode: 'civil',
        showTime: true,
        locale: 'en',
        presetAllowed: () => true,
        disabledTime: (which) =>
          which === 'start'
            ? { disabledHours: () => [8] }
            : { disabledHours: () => [23] },
        onapply,
        onclear: () => {},
      },
    });

    // Click first date to begin range selection, then hover/focus second date
    const day10 = container.querySelector<HTMLButtonElement>('button[data-iso="2026-05-10"]');
    const day14 = container.querySelector<HTMLButtonElement>('button[data-iso="2026-05-14"]');
    if (!day10 || !day14) throw new Error('Expected calendar day buttons');

    await fireEvent.click(day10);
    await fireEvent.focus(day14);

    const day12 = container.querySelector<HTMLButtonElement>('button[data-iso="2026-05-12"]');
    expect(day12?.getAttribute('data-hover-preview')).toBe('true');
    expect(day12?.className).toContain('is-in-hover-range');

    await fireEvent.click(day14);

    const startTimeInput = container.querySelector<HTMLInputElement>('input[data-range-time="start"]');
    if (!startTimeInput) throw new Error('Expected start time input');

    await fireEvent.input(startTimeInput, { target: { value: '08:15' } });
    expect(startTimeInput.getAttribute('data-time-disabled')).toBe('true');
    expect(startTimeInput.getAttribute('aria-invalid')).toBe('true');

    const confirmBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.trim().toLowerCase() === 'ok' || b.textContent?.trim().toLowerCase() === 'confirm',
    );
    expect(confirmBtn?.disabled).toBe(true);

    // Restoring allowed time unlocks confirm and emits value
    await fireEvent.input(startTimeInput, { target: { value: '10:15' } });
    expect(startTimeInput.getAttribute('data-time-disabled')).toBeNull();
    if (confirmBtn) {
      await fireEvent.click(confirmBtn);
      expect(onapply).toHaveBeenCalledTimes(1);
    }
  });

  it('DateRangeInput forwards disabledTime into DateRangePanel popover', async () => {
    const { container } = render(DateRangeInput, {
      props: {
        panel: true,
        showTime: true,
        value: { start: '2026-05-10T08:00', end: '2026-05-12T12:00' },
        disabledTime: (which) => (which === 'start' ? { disabledHours: () => [8] } : {}),
      },
    });

    const trigger = container.querySelector<HTMLButtonElement>('.svadmin-date-range-trigger');
    if (!trigger) throw new Error('Expected DateRangeInput trigger');
    await fireEvent.click(trigger);

    await waitFor(() => {
      const startInput = document.querySelector<HTMLInputElement>('input[data-range-time="start"]');
      expect(startInput?.getAttribute('data-time-disabled')).toBe('true');
    });
  });
});
