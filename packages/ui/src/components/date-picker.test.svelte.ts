import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import DatePicker from './DatePicker.svelte';
import DateRangePicker from './DateRangePicker.svelte';
import DateTimePicker from './DateTimePicker.svelte';
import { buildCalendarDays, weekdayLabelsFromStart } from './date-picker-utils.js';

afterEach(() => {
  cleanup();
});

describe('date picker entry points', () => {
  it('renders rich trigger by default and keeps native input contract when panel={false}', () => {
    const rich = render(DatePicker, { value: '2026-09-20', name: 'dueDate' });
    expect(rich.container.querySelector('.svadmin-date-picker__trigger')).toBeTruthy();
    const hidden = rich.container.querySelector<HTMLInputElement>('input[type="hidden"][name="dueDate"]');
    expect(hidden?.value).toBe('2026-09-20');
    cleanup();

    const view = render(DatePicker, { value: '2026-09-20', panel: false });
    const input = view.container.querySelector('input');
    expect(input?.type).toBe('date');
    expect(input?.value).toBe('2026-09-20');
  });

  it('resyncs draftDate and draftTime when external value changes with showTime={true}', async () => {
    const onchange = vi.fn();
    const view = render(DatePicker, {
      value: '2026-09-20T08:15',
      showTime: true,
      onchange,
    });
    await view.rerender({
      value: '2026-10-05T16:45',
      showTime: true,
      onchange,
    });
    await fireEvent.click(view.getByRole('button'));
    const dayCell = await waitFor(() => {
      const el = document.querySelector<HTMLButtonElement>('button[data-iso="2026-10-05"]');
      if (!el) throw new Error('Expected 2026-10-05 day button');
      return el;
    });
    expect(dayCell.classList.contains('is-selected')).toBe(true);
    const confirmBtn = await view.findByRole('button', { name: 'Confirm' });
    await fireEvent.click(confirmBtn);
    expect(onchange).toHaveBeenLastCalledWith('2026-10-05T16:45');
  });

  it('renders a calendar panel and switches month/year views', async () => {
    const onchange = vi.fn();
    const view = render(DatePicker, { value: '2026-09-20', panel: true, onchange });
    await fireEvent.click(view.getByRole('button'));
    const selected = await view.findByRole('button', { name: '20' });
    expect(selected.getAttribute('aria-pressed')).toBe('true');

    await fireEvent.click(view.getByText('2026-09'));
    const monthCells = await waitFor(() => {
      const cells = [...document.querySelectorAll<HTMLButtonElement>('.svadmin-date-picker__cell.h-14')];
      expect(cells).toHaveLength(12);
      return cells;
    });
    await fireEvent.click(monthCells[11] as HTMLButtonElement);
    await fireEvent.click(view.getByText('2026-12'));
    await fireEvent.click(view.getByText('2026'));
    const yearCells = await waitFor(() => {
      const cells = [...document.querySelectorAll<HTMLButtonElement>('.svadmin-date-picker__cell.h-11')];
      expect(cells).toHaveLength(12);
      return cells;
    });
    await fireEvent.click(yearCells.find((cell) => cell.textContent === '2027') as HTMLButtonElement);
    expect(view.getByText('2027')).toBeTruthy();
  });

  it('supports month, year, and quarter picker values', async () => {
    const onchange = vi.fn();
    const month = render(DatePicker, { panel: true, picker: 'month', value: '2026-09', onchange });
    await fireEvent.click(month.getByRole('button'));
    const monthCells = await waitFor(() => {
      const cells = [...document.querySelectorAll<HTMLButtonElement>('.svadmin-date-picker__cell.h-14')];
      expect(cells).toHaveLength(12);
      return cells;
    });
    await fireEvent.click(monthCells[11] as HTMLButtonElement);
    expect(onchange).toHaveBeenLastCalledWith('2026-12');
    cleanup();

    const year = render(DatePicker, { panel: true, picker: 'year', value: '2026', onchange });
    await fireEvent.click(year.getByRole('button'));
    const yearCells = await waitFor(() => {
      const cells = [...document.querySelectorAll<HTMLButtonElement>('.svadmin-date-picker__cell.h-11')];
      expect(cells).toHaveLength(12);
      return cells;
    });
    await fireEvent.click(yearCells.find((cell) => cell.textContent === '2027') as HTMLButtonElement);
    expect(onchange).toHaveBeenLastCalledWith('2027');
    cleanup();

    const quarter = render(DatePicker, { panel: true, picker: 'quarter', value: '2026-Q3', onchange });
    await fireEvent.click(quarter.getByRole('button'));
    await fireEvent.click(await quarter.findByRole('button', { name: 'Q4' }));
    expect(onchange).toHaveBeenLastCalledWith('2026-Q4');
  });

  it('provides a date-only range picker with rich panel default and panel={false} native fallback', () => {
    const rich = render(DateRangePicker, {
      value: { start: '2026-09-01', end: '2026-09-20' },
      startName: 'start_at',
      endName: 'end_at',
    });
    expect(rich.container.querySelector('.svadmin-date-range-trigger')).toBeTruthy();
    const hiddenInputs = [...rich.container.querySelectorAll<HTMLInputElement>('input[type="hidden"]')];
    expect(hiddenInputs.map(i => i.value)).toEqual(['2026-09-01', '2026-09-20']);
    cleanup();

    render(DateRangePicker, {
      panel: false,
      value: { start: '2026-09-01', end: '2026-09-20' },
    });
    const inputs = [...document.querySelectorAll('input')];
    expect(inputs.map(input => input.value)).toEqual(['2026-09-01', '2026-09-20']);
    expect(inputs[0]?.max).toBe('2026-09-20');
    expect(inputs[1]?.min).toBe('2026-09-01');
  });

  it('supports Saturday week start (dayStartOfWeek=6) and ar-EG default in DatePicker and DateTimePicker', async () => {
    expect(weekdayLabelsFromStart('en-US', 6)).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    const days = buildCalendarDays(2026, 8, { weekStartsOn: 6 });
    expect(days[0]?.iso).toBe('2026-08-29');
    expect(days[3]?.iso).toBe('2026-09-01');

    const dp = render(DatePicker, {
      panel: true,
      locale: 'en-US',
      dayStartOfWeek: 6,
      value: '2026-09-20',
    });
    await fireEvent.click(dp.getByRole('button'));
    const dpHeaders = await waitFor(() => {
      const spans = [...document.querySelectorAll('.svadmin-date-picker__weekdays span')];
      expect(spans).toHaveLength(7);
      return spans.map((el) => el.textContent?.trim());
    });
    expect(dpHeaders).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    const dpFirstCell = document.querySelector<HTMLButtonElement>('.svadmin-date-picker__days button');
    expect(dpFirstCell?.getAttribute('data-iso')).toBe('2026-08-29');
    cleanup();

    const arDp = render(DatePicker, {
      panel: true,
      locale: 'ar-EG',
      value: '2026-09-20',
    });
    await fireEvent.click(arDp.getByRole('button'));
    const arHeaders = await waitFor(() => {
      const spans = [...document.querySelectorAll('.svadmin-date-picker__weekdays span')];
      expect(spans).toHaveLength(7);
      return spans.map((el) => el.textContent?.trim());
    });
    expect(arHeaders[0]).toBe(weekdayLabelsFromStart('ar-EG', 6)[0]);
    const arFirstCell = document.querySelector<HTMLButtonElement>('.svadmin-date-picker__days button');
    expect(arFirstCell?.getAttribute('data-iso')).toBe('2026-08-29');
    cleanup();

    const dtp = render(DateTimePicker, {
      panel: true,
      locale: 'en-US',
      dayStartOfWeek: 6,
      value: '2026-09-20T10:30',
    });
    const dtpInput = dtp.container.querySelector('input');
    if (!dtpInput) throw new Error('Expected DateTimePicker input');
    await fireEvent.focus(dtpInput);
    const dtpHeaders = await waitFor(() => {
      const spans = [...document.querySelectorAll('.svadmin-date-picker__weekdays span')];
      expect(spans).toHaveLength(7);
      return spans.map((el) => el.textContent?.trim());
    });
    expect(dtpHeaders).toEqual(['Sat', 'Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
  });
});
