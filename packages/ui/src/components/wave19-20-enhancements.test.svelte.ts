import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast, getToastQueue } from '@svadmin/core';
import Wave1920Harness from '../../test/fixtures/Wave1920Harness.svelte';
import type { AdminFeedback } from '../admin-feedback.svelte.js';
import {
  resetUiPreferences,
  uiPreferences,
} from '../ui-preferences.svelte.js';
import {
  exportUiPreferencesSnapshot,
  importUiPreferencesSnapshot,
} from '../ui-preferences-snapshot.js';

describe('Waves 19-20 Pro enhancements', () => {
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
    resetToast();
    localStorage.clear();
    resetUiPreferences();
  });

  it('supports AutoTable stickyHeader, column align/ellipsis/copyable/tooltip, and toolbarTabs filtering', async () => {
    const { container } = render(Wave1920Harness, { props: { mode: 'auto-table' } });

    await waitFor(() => {
      expect(container.querySelectorAll('tbody tr').length).toBe(3);
    });

    expect(container.querySelector('[data-sticky-header="true"]')).not.toBeNull();
    expect(container.querySelector('[data-column-tooltip="name"]')).not.toBeNull();
    expect(container.querySelector('[data-cell-align="right"]')).not.toBeNull();
    expect(container.querySelector('[data-cell-ellipsis="true"]')).not.toBeNull();
    expect(container.querySelector('[data-cell-copy="name"]')).not.toBeNull();

    const archivedTab = container.querySelector<HTMLButtonElement>('[data-svadmin-toolbar-tab="archived"]');
    expect(archivedTab).not.toBeNull();
    if (archivedTab) await fireEvent.click(archivedTab);

    await waitFor(() => {
      expect(container.querySelectorAll('tbody tr').length).toBe(1);
    });
  });

  it('enforces SchemaForm disabledWhen, requiredWhen, and multiply computed derivation', async () => {
    const onSchemaSubmit = vi.fn();
    const { container } = render(Wave1920Harness, { props: { mode: 'schema-form', onSchemaSubmit } });

    const noteInput = container.querySelector<HTMLInputElement>('input[name="note"]');
    const totalInput = container.querySelector<HTMLInputElement>('input[name="total"]');
    const qtyInput = container.querySelector<HTMLInputElement>('input[name="qty"]');
    const tierSelect = container.querySelector<HTMLSelectElement>('select[name="tier"]');

    expect(noteInput?.disabled).toBe(true);
    expect(totalInput?.value).toBe('100');

    if (tierSelect) {
      await fireEvent.change(tierSelect, { target: { value: '__json_enum_1' } });
    }
    if (qtyInput) {
      await fireEvent.input(qtyInput, { target: { value: '12' } });
    }

    await waitFor(() => {
      expect(container.querySelector<HTMLInputElement>('input[name="note"]')?.disabled).toBe(false);
      expect(container.querySelector<HTMLInputElement>('input[name="approvalCode"]')?.required).toBe(true);
      expect(container.querySelector<HTMLInputElement>('input[name="total"]')?.value).toBe('600');
    });

    const form = container.querySelector<HTMLFormElement>('form[data-testid="json-schema-form"]');
    if (form) await fireEvent.submit(form);

    await waitFor(() => {
      expect(container.querySelector('[data-testid="schema-form-errors"]')).not.toBeNull();
    });
    expect(onSchemaSubmit).not.toHaveBeenCalled();
  });

  it('supports NumberInput controls, formatter/parser, prefix/suffix, and stringMode precision', async () => {
    const { container } = render(Wave1920Harness, { props: { mode: 'number-input' } });

    const embedInput = container.querySelector<HTMLInputElement>('[data-embed-wrap] input');
    const stepUp = container.querySelector<HTMLButtonElement>('[data-embed-wrap] [data-numeric-step="up"]');
    expect(embedInput?.value).toBe('$ 12');
    expect(container.querySelector('[data-slot="numeric-prefix"]')?.textContent).toBe('$');
    expect(container.querySelector('[data-slot="numeric-suffix"]')?.textContent).toBe('USD');

    if (stepUp) await fireEvent.click(stepUp);
    await waitFor(() => {
      expect(container.querySelector('[data-embed-readout]')?.textContent).toBe('14');
    });

    const strInput = container.querySelector<HTMLInputElement>('[data-button-wrap] input[type="text"]');
    expect(strInput?.value).toBe('9007199254740993.123456');
    if (strInput) {
      await fireEvent.input(strInput, { target: { value: '9007199254740999.987654321' } });
    }
    await waitFor(() => {
      expect(container.querySelector('[data-string-readout]')?.textContent).toBe('9007199254740999.987654321');
    });
  });

  it('supports ColorPicker gradient mode with angle & stop editing and solid switch', async () => {
    const { container } = render(Wave1920Harness, { props: { mode: 'color-picker' } });

    const trigger = container.querySelector<HTMLButtonElement>('.svadmin-color-picker__trigger');
    expect(trigger).not.toBeNull();
    if (trigger) await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.querySelector('[data-svadmin-gradient-panel]')).not.toBeNull();
    });

    const angleSlider = document.querySelector<HTMLInputElement>('[data-svadmin-gradient-angle]');
    if (angleSlider) {
      await fireEvent.input(angleSlider, { target: { value: '135' } });
    }
    await waitFor(() => {
      expect(container.querySelector('[data-color-readout]')?.textContent).toContain('linear-gradient(135deg');
    });

    const singleBtn = document.querySelector<HTMLButtonElement>('[data-color-mode="single"]');
    if (singleBtn) await fireEvent.click(singleBtn);
    await waitFor(() => {
      expect(container.querySelector('[data-color-readout]')?.textContent).toBe('#165DFF');
    });
  });

  it('provides useAdminFeedback() context facade and handles theme JSON/DTCG import + densityPreset', async () => {
    let capturedFeedback: AdminFeedback | undefined;
    const { container } = render(Wave1920Harness, {
      props: {
        mode: 'feedback',
        onFeedbackReady: (fb) => { capturedFeedback = fb; },
      },
    });

    expect(capturedFeedback?.message).toBeDefined();
    expect(capturedFeedback?.notification).toBeDefined();
    expect(capturedFeedback?.confirm).toBeDefined();
    expect(capturedFeedback?.prompt).toBeTypeOf('function');
    expect(capturedFeedback?.confirm.prompt).toBeTypeOf('function');
    expect(capturedFeedback?.confirm.choice).toBeTypeOf('function');
    const trigger = container.querySelector<HTMLButtonElement>('[data-trigger-message]');
    if (trigger) await fireEvent.click(trigger);
    expect(getToastQueue().some((item) => item.message === 'Saved via hook')).toBe(true);

    const exportedDtcg = exportUiPreferencesSnapshot('dtcg');
    expect(exportedDtcg).toContain('"spacing"');

    const dtcgPayload = JSON.stringify({
      color: { primary: { $type: 'color', $value: '#00B42A' } },
      radius: { base: { $type: 'dimension', $value: '8px' } },
      spacing: { density: { $type: 'string', $value: 'comfortable' } },
    });
    const imported = importUiPreferencesSnapshot(dtcgPayload);
    expect(imported.ok).toBe(true);
    expect(uiPreferences.customBrandColor).toBe('#00B42A');
    expect(uiPreferences.borderRadiusPx).toBe(8);
    expect(uiPreferences.densityPreset).toBe('comfortable');
    expect(document.documentElement.classList.contains('svadmin-comfortable-density')).toBe(true);
    expect(importUiPreferencesSnapshot('not json').ok).toBe(false);
  });

  it('allows importing theme config directly inside ThemeSettingsDrawer', async () => {
    render(Wave1920Harness, { props: { mode: 'theme-drawer' } });

    const densitySelect = document.querySelector<HTMLSelectElement>('[data-theme-density-preset]');
    expect(densitySelect).not.toBeNull();
    if (densitySelect) {
      await fireEvent.change(densitySelect, { target: { value: 'comfortable' } });
    }
    expect(uiPreferences.densityPreset).toBe('comfortable');

    const input = document.querySelector<HTMLTextAreaElement>('[data-theme-import-input]');
    const applyBtn = document.querySelector<HTMLButtonElement>('[data-theme-import-apply]');
    if (input && applyBtn) {
      await fireEvent.input(input, { target: { value: '{"customBrandColor":"#722ED1","densityPreset":"compact"}' } });
      await fireEvent.click(applyBtn);
    }

    await waitFor(() => {
      expect(document.querySelector('[data-theme-import-status="success"]')).not.toBeNull();
    });
    expect(uiPreferences.customBrandColor).toBe('#722ED1');
    expect(uiPreferences.compactDensity).toBe(true);
  });
});
