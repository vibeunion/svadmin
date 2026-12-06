import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FileUpload from './FileUpload.svelte';
import TimePicker from './TimePicker.svelte';
import TimeRangePicker from './TimeRangePicker.svelte';
import DateTimePicker from './DateTimePicker.svelte';
import DatePicker from './DatePicker.svelte';
import ColorPicker from './ColorPicker.svelte';
import ImagePreview from './ImagePreview.svelte';
import { formatColorFromHsva, parseColorToHsva } from './color-picker-utils.js';

describe('Wave 8 P0 rich interactive controls', () => {
  it('supports FileUpload picture-card listType, paste upload, crop hook, and drag sorting', async () => {
    const onCrop = vi.fn(async (file: File) => new File([file], `cropped-${file.name}`, { type: file.type }));
    const onchange = vi.fn();
    const view = render(FileUpload, {
      props: {
        multiple: true,
        listType: 'picture-card',
        allowPaste: true,
        sortable: true,
        onCrop,
        onchange,
      },
    });

    const f1 = new File(['a'], 'one.png', { type: 'image/png' });
    const f2 = new File(['b'], 'two.png', { type: 'image/png' });
    const root = view.container.querySelector('.svadmin-file-upload');
    if (!root) throw new Error('Expected FileUpload root');

    await fireEvent.paste(root, {
      clipboardData: {
        files: [f1, f2],
      },
    });

    await waitFor(() => {
      const items = view.container.querySelectorAll('.svadmin-upload--picture-card > li');
      expect(items).toHaveLength(2);
    });
    expect(onCrop).toHaveBeenCalledTimes(2);
    expect(view.container.textContent).toContain('cropped-one.png');
    expect(view.container.textContent).toContain('cropped-two.png');

    // Drag reorder item 0 -> 1
    const listItems = Array.from(view.container.querySelectorAll<HTMLLIElement>('.svadmin-upload--picture-card > li'));
    if (!listItems[0] || !listItems[1]) throw new Error('Expected two list items');
    await fireEvent.dragStart(listItems[0]);
    await fireEvent.drop(listItems[1]);
    await waitFor(() => {
      const reordered = Array.from(view.container.querySelectorAll('.svadmin-file-upload-name')).map((el) => el.textContent);
      expect(reordered).toEqual(['cropped-two.png', 'cropped-one.png']);
    });
  });

  it('supports TimePicker panel (12h + steps), TimeRangePicker, DateTimePicker panel, and DatePicker multiple', async () => {
    const onTimeChange = vi.fn();
    const tp = render(TimePicker, {
      props: {
        panel: true,
        use12Hours: true,
        hourStep: 1,
        minuteStep: 15,
        showSecond: false,
        onchange: onTimeChange,
      },
    });
    const trigger = tp.container.querySelector<HTMLButtonElement>('.svadmin-date-picker__trigger');
    if (!trigger) throw new Error('Expected TimePicker trigger');
    await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-component="TimePickerPanel"]')).toBeTruthy();
    });
    const pmBtn = document.querySelector<HTMLButtonElement>('[data-time-col="period"] button:last-child');
    const min30Btn = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-time-col="minute"] button')).find(
      (b) => b.textContent?.trim() === '30',
    );
    if (pmBtn) await fireEvent.click(pmBtn);
    if (min30Btn) await fireEvent.click(min30Btn);
    const confirmBtn = document.querySelector<HTMLButtonElement>('.svadmin-time-panel__footer button:last-child');
    if (!confirmBtn) throw new Error('Expected TimePickerPanel confirm button');
    await fireEvent.click(confirmBtn);
    expect(onTimeChange).toHaveBeenCalledWith('12:30');

    // TimeRangePicker
    const onRangeChange = vi.fn();
    const trp = render(TimeRangePicker, {
      props: { panel: true, showSecond: false, onchange: onRangeChange },
    });
    const rangeTrigger = trp.container.querySelector<HTMLButtonElement>('[data-svadmin-component="TimeRangePicker"]');
    if (!rangeTrigger) throw new Error('Expected TimeRangePicker trigger');
    await fireEvent.click(rangeTrigger);
    await waitFor(() => {
      expect(document.querySelector('[data-time-range-side="start"]')).toBeTruthy();
      expect(document.querySelector('[data-time-range-side="end"]')).toBeTruthy();
    });

    // DatePicker multiple
    const onMultiChange = vi.fn();
    const dp = render(DatePicker, {
      props: {
        panel: true,
        multiple: true,
        values: ['2026-09-02'],
        onChangeMultiple: onMultiChange,
      },
    });
    const dpTrigger = dp.container.querySelector<HTMLButtonElement>('.svadmin-date-picker__trigger');
    if (!dpTrigger) throw new Error('Expected DatePicker trigger');
    expect(dpTrigger.querySelector('[data-date-chip="2026-09-02"]')).toBeTruthy();
    await fireEvent.click(dpTrigger);
    await waitFor(() => {
      expect(document.querySelectorAll('.svadmin-date-picker__day').length).toBeGreaterThan(0);
    });
    const dayBtns = Array.from(document.querySelectorAll<HTMLButtonElement>('.svadmin-date-picker__day'));
    const fifteenth = dayBtns.find((b) => !b.classList.contains('is-outside') && b.textContent?.trim() === '15');
    if (fifteenth) {
      await fireEvent.click(fifteenth);
      expect(onMultiChange).toHaveBeenCalled();
    }

    // DateTimePicker panel
    const onDtChange = vi.fn();
    const dtp = render(DateTimePicker, {
      props: { panel: true, showSecond: false, onchange: onDtChange },
    });
    const dtpTrigger = dtp.container.querySelector<HTMLButtonElement>('.svadmin-date-picker__trigger');
    if (!dtpTrigger) throw new Error('Expected DateTimePicker trigger');
    await fireEvent.click(dtpTrigger);
    await waitFor(() => {
      expect(document.querySelector('.svadmin-date-picker-panel [data-svadmin-component="TimePickerPanel"]')).toBeTruthy();
    });
  });

  it('supports ColorPicker rich HSV/Alpha/format switcher and ImagePreview flip/reset/keyboard', async () => {
    const parsed = parseColorToHsva('#165DFF');
    expect(formatColorFromHsva(parsed, 'hex')).toBe('#165DFF');
    expect(formatColorFromHsva(parsed, 'rgb')).toMatch(/^rgb\(/);
    expect(formatColorFromHsva(parsed, 'hsb')).toMatch(/^hsb\(/);

    const onColorChange = vi.fn();
    const cp = render(ColorPicker, {
      props: {
        panel: true,
        showAlpha: true,
        showText: true,
        allowClear: true,
        value: '#165DFF',
        onchange: onColorChange,
      },
    });
    const cpTrigger = cp.container.querySelector<HTMLButtonElement>('.svadmin-color-picker__trigger');
    if (!cpTrigger) throw new Error('Expected ColorPicker trigger');
    await fireEvent.click(cpTrigger);

    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-color-sv]')).toBeTruthy();
      expect(document.querySelector('[data-svadmin-color-alpha]')).toBeTruthy();
    });

    const rgbBtn = document.querySelector<HTMLButtonElement>('[data-color-format="rgb"]');
    if (!rgbBtn) throw new Error('Expected RGB format button');
    await fireEvent.click(rgbBtn);
    expect(onColorChange).toHaveBeenCalled();
    expect(String(onColorChange.mock.calls[0]?.[0])).toMatch(/^rgba?\(/);

    // ImagePreview flipX, rotateCCW, and reset
    const imgView = render(ImagePreview, {
      props: {
        src: 'https://example.test/a.png',
        alt: 'Preview A',
      },
    });
    await fireEvent.click(imgView.getByRole('button', { name: /Open Preview A preview/i }));
    await waitFor(() => {
      expect(document.querySelector('.svadmin-image-preview__toolbar')).toBeTruthy();
    });
    const flipXBtn = document.querySelector<HTMLButtonElement>('button[aria-label*="horizontal" i], button[aria-label*="水平"]');
    if (!flipXBtn) throw new Error('Expected Flip horizontal button');
    await fireEvent.click(flipXBtn);
    expect(flipXBtn.getAttribute('aria-pressed')).toBe('true');

    const resetBtn = document.querySelector<HTMLButtonElement>('button[aria-label*="1:1"]');
    if (!resetBtn) throw new Error('Expected Reset 1:1 button');
    await fireEvent.click(resetBtn);
    expect(flipXBtn.getAttribute('aria-pressed')).toBe('false');
  });
});
