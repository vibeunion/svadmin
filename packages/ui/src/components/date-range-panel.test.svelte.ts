import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DatePicker from './DatePicker.svelte';
import DateRangePicker from './DateRangePicker.svelte';
import DateTimeRangePicker from './DateTimeRangePicker.svelte';

afterEach(() => {
  cleanup();
});

describe('DatePicker week mode and DateRangePicker dual-month panel', () => {
  it('supports week picker selection in DatePicker panel', async () => {
    const onchange = vi.fn();
    const view = render(DatePicker, {
      panel: true,
      picker: 'week',
      value: '2026-W38',
      onchange,
    });

    await fireEvent.click(view.getByRole('button'));
    const grid = await waitFor(() => {
      const el = document.querySelector('[role="grid"]');
      if (!el) throw new Error('Expected date picker grid');
      return el;
    });

    const weekRows = [...grid.querySelectorAll('.svadmin-date-picker__week-row')];
    expect(weekRows.length).toBe(6);
    const targetRow = weekRows.find((r) => r.getAttribute('data-week') === '2026-W39');
    if (!targetRow) throw new Error('Expected week row 2026-W39');

    const dayBtn = targetRow.querySelector('.svadmin-date-picker__day') as HTMLButtonElement;
    await fireEvent.click(dayBtn);
    expect(onchange).toHaveBeenCalledWith('2026-W39');
  });

  it('supports dual-month range selection with hover preview, presets, and disabled bounds', async () => {
    const onchange = vi.fn();
    const view = render(DateRangePicker, {
      panel: true,
      value: { start: '2026-09-05', end: '2026-09-10' },
      min: '2026-09-02',
      max: '2026-10-25',
      disabledDate: (iso: string) => iso === '2026-09-15',
      presets: [
        { label: 'Mid Sep', value: { start: '2026-09-10', end: '2026-09-20' } },
      ],
      onchange,
    });

    const trigger = view.container.querySelector('.svadmin-date-range-trigger') as HTMLButtonElement;
    await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.querySelector('[data-pane="left"]')).not.toBeNull();
      expect(document.querySelector('[data-pane="right"]')).not.toBeNull();
    });

    const disabledBtn = document.querySelector('[data-pane="left"] [data-iso="2026-09-15"]') as HTMLButtonElement;
    expect(disabledBtn.disabled).toBe(true);

    // Click end first (2026-10-08), hover 2026-09-18, then click 2026-09-18 -> sorted range!
    const oct8 = document.querySelector('[data-pane="right"] [data-iso="2026-10-08"]') as HTMLButtonElement;
    await fireEvent.click(oct8);

    const sep18 = document.querySelector('[data-pane="left"] [data-iso="2026-09-18"]') as HTMLButtonElement;
    await fireEvent.mouseEnter(sep18);
    expect(document.querySelector('[data-pane="left"] [data-iso="2026-09-22"]')?.getAttribute('data-in-range')).toBe('true');

    await fireEvent.click(sep18);
    expect(onchange).toHaveBeenCalledWith({ start: '2026-09-18', end: '2026-10-08' });

    // Re-open and pick sidebar preset
    await fireEvent.click(trigger);
    const presetBtn = await waitFor(() => {
      const btn = document.querySelector('.svadmin-date-range-panel__preset') as HTMLButtonElement | null;
      if (!btn) throw new Error('Expected preset button');
      return btn;
    });
    await fireEvent.click(presetBtn);
    expect(onchange).toHaveBeenLastCalledWith({ start: '2026-09-10', end: '2026-09-20' });
  });

  it('supports DateTimeRangePicker with time inputs and confirm button', async () => {
    const onchange = vi.fn();
    const view = render(DateTimeRangePicker, {
      panel: true,
      value: { start: '2026-09-01T08:00', end: '2026-09-02T18:00' },
      onchange,
    });

    const trigger = view.container.querySelector('.svadmin-date-range-trigger') as HTMLButtonElement;
    await fireEvent.click(trigger);

    const timeInputs = await waitFor(() => {
      const inputs = [...document.querySelectorAll<HTMLInputElement>('.svadmin-date-range-panel__time-input')];
      expect(inputs).toHaveLength(2);
      return inputs;
    });

    if (!timeInputs[0] || !timeInputs[1]) throw new Error('Expected two time inputs');
    await fireEvent.input(timeInputs[0], { target: { value: '09:30' } });
    await fireEvent.input(timeInputs[1], { target: { value: '17:45' } });
    const confirmBtn = document.querySelector('.svadmin-date-range-panel__actions button:last-child') as HTMLButtonElement;
    await fireEvent.click(confirmBtn);
    expect(onchange).toHaveBeenCalledWith({ start: '2026-09-01T09:30', end: '2026-09-02T17:45' });
  });
});
