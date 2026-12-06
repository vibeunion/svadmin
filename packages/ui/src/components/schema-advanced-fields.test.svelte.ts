import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import type { FieldDefinition } from '@svadmin/core';
import FieldRenderer from './FieldRenderer.svelte';
import FieldDisplay from './FieldDisplay.svelte';
import ModalDrawerQuickFlowHarness from '../../test/fixtures/ModalDrawerQuickFlowHarness.svelte';

describe('Wave 10.2 schema advanced fields & ModalForm/DrawerForm quick flow', () => {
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

  it('renders and updates digitRange, segmented, slider, and otp fields via FieldRenderer', async () => {
    const onDigitRange = vi.fn();
    const digitField: FieldDefinition = {
      key: 'priceRange',
      label: 'Price Range',
      type: 'digitRange',
      min: 0,
      max: 1000,
    };
    const digitView = render(FieldRenderer, {
      props: { field: digitField, value: [10, 50], onchange: onDigitRange },
    });
    const minInput = digitView.container.querySelector<HTMLInputElement>('[data-slot="digit-range-min"]');
    if (!minInput) throw new Error('Expected digit range min input');
    await fireEvent.input(minInput, { target: { value: '25' } });
    expect(onDigitRange).toHaveBeenCalledWith([25, 50]);

    const onSegmented = vi.fn();
    const segField: FieldDefinition = {
      key: 'tier',
      label: 'Tier',
      type: 'segmented',
      options: [
        { label: 'Free', value: 'free' },
        { label: 'Pro', value: 'pro' },
      ],
    };
    const segView = render(FieldRenderer, {
      props: { field: segField, value: 'free', onchange: onSegmented },
    });
    const proBtn = Array.from(segView.container.querySelectorAll('button')).find((b) => b.textContent?.includes('Pro'));
    if (!proBtn) throw new Error('Expected Pro segmented option');
    await fireEvent.click(proBtn);
    expect(onSegmented).toHaveBeenCalledWith('pro');

    const onSlider = vi.fn();
    const sliderField: FieldDefinition = {
      key: 'quota',
      label: 'Quota',
      type: 'slider',
      min: 0,
      max: 100,
      step: 5,
    };
    const sliderView = render(FieldRenderer, {
      props: { field: sliderField, value: 40, onchange: onSlider },
    });
    const rangeInput = sliderView.container.querySelector<HTMLInputElement>('input[type="range"]');
    if (!rangeInput) throw new Error('Expected range input for slider field');
    await fireEvent.input(rangeInput, { target: { value: '65' } });
    expect(onSlider).toHaveBeenCalledWith(65);

    const onOtp = vi.fn();
    const otpField: FieldDefinition = {
      key: 'code',
      label: 'Verification Code',
      type: 'otp',
      otpLength: 4,
    };
    const otpView = render(FieldRenderer, {
      props: { field: otpField, value: '', onchange: onOtp },
    });
    const otpInputs = otpView.container.querySelectorAll<HTMLInputElement>('input[type="text"], input:not([type="hidden"])');
    expect(otpInputs.length).toBe(4);
    const firstOtpInput = otpInputs[0];
    if (!firstOtpInput) throw new Error('Expected first OTP input');
    await fireEvent.input(firstOtpInput, { target: { value: '7' } });
    expect(onOtp).toHaveBeenCalled();
  });

  it('displays digitRange, segmented, slider, and otp values cleanly via FieldDisplay', () => {
    const d1 = render(FieldDisplay, { props: { type: 'digitRange', value: [100, 500] } });
    expect(d1.container.textContent).toContain('100 ~ 500');

    const d2 = render(FieldDisplay, {
      props: { type: 'segmented', value: 'pro', options: [{ label: 'Pro Plan', value: 'pro' }] },
    });
    expect(d2.container.textContent).toContain('Pro Plan');

    const d3 = render(FieldDisplay, { props: { type: 'slider', value: 75 } });
    expect(d3.container.textContent).toContain('75');

    const d4 = render(FieldDisplay, { props: { type: 'otp', value: '904218' } });
    expect(d4.container.textContent).toContain('904218');
  });

  it('supports ModalForm and DrawerForm save-and-continue without closing, plus resetOnOpen and autoFocusFirst', async () => {
    const onSaveAndContinueModal = vi.fn();
    const onResetModal = vi.fn();
    render(ModalDrawerQuickFlowHarness, {
      props: {
        mode: 'modal',
        open: true,
        showSaveAndContinue: true,
        resetOnOpen: true,
        autoFocusFirst: true,
        onSaveAndContinue: onSaveAndContinueModal,
        onReset: onResetModal,
      },
    });

    await waitFor(() => {
      const firstInput = document.querySelector<HTMLInputElement>('[data-testid="first-modal-input"]');
      expect(document.activeElement).toBe(firstInput);
    });
    expect(onResetModal).toHaveBeenCalledTimes(1);

    const saveMoreModalBtn = document.querySelector<HTMLButtonElement>('[data-svadmin-save-and-continue="true"]');
    if (!saveMoreModalBtn) throw new Error('Expected Save & Add Another button in ModalForm');
    await fireEvent.click(saveMoreModalBtn);

    await waitFor(() => {
      expect(onSaveAndContinueModal).toHaveBeenCalledTimes(1);
      expect(onResetModal).toHaveBeenCalledTimes(2);
    });
    expect(document.querySelector('[data-testid="first-modal-input"]')).toBeTruthy();

    const onSaveAndContinueDrawer = vi.fn();
    const onResetDrawer = vi.fn();
    render(ModalDrawerQuickFlowHarness, {
      props: {
        mode: 'drawer',
        open: true,
        showSaveAndContinue: true,
        resetOnOpen: true,
        autoFocusFirst: true,
        onSaveAndContinue: onSaveAndContinueDrawer,
        onReset: onResetDrawer,
      },
    });

    await waitFor(() => {
      expect(onResetDrawer).toHaveBeenCalledTimes(1);
      const saveBtns = document.querySelectorAll<HTMLButtonElement>('[data-svadmin-save-and-continue="true"]');
      expect(saveBtns.length).toBeGreaterThanOrEqual(2);
    });
    const drawerSaveBtn = Array.from(document.querySelectorAll<HTMLButtonElement>('[data-svadmin-save-and-continue="true"]')).at(-1);
    if (!drawerSaveBtn) throw new Error('Expected DrawerForm Save & Add Another button');
    await fireEvent.click(drawerSaveBtn);

    await waitFor(() => {
      expect(onSaveAndContinueDrawer).toHaveBeenCalledTimes(1);
      expect(onResetDrawer).toHaveBeenCalledTimes(2);
    });
  });
});
