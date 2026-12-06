import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getColorTheme, registerColorTheme, resetTheme } from '@svadmin/core';
import ThemeSettingsDrawer from './ThemeSettingsDrawer.svelte';
import { resetUiPreferences, uiPreferences } from '../ui-preferences.svelte.js';

describe('ThemeSettingsDrawer enhancements', () => {
  beforeEach(() => {
    localStorage.clear();
    resetTheme();
    resetUiPreferences();
  });

  afterEach(() => {
    resetTheme();
    resetUiPreferences();
  });

  it('reactively displays dynamically registered color presets, applies custom brand hex, copies config JSON, and resets all', async () => {
    registerColorTheme({ name: 'teal-brand', label: 'Teal Brand', color: '#0d9488' });
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    render(ThemeSettingsDrawer, {
      props: { open: true, showTrigger: false },
    });

    await waitFor(() => {
      expect(document.body.querySelector('button[aria-label="Teal Brand"]')).toBeTruthy();
    });

    // Custom brand color text input
    const textInput = document.body.querySelector<HTMLInputElement>('input[type="text"]');
    if (!textInput) throw new Error('Expected custom brand color text input');
    await fireEvent.change(textInput, { target: { value: '#10b981' } });
    expect(uiPreferences.customBrandColor).toBe('#10b981');
    expect(getColorTheme()).toBe('custom');

    // Toggle Show Tabs & Sidebar Accordion switches
    const switches = Array.from(document.body.querySelectorAll<HTMLElement>('[role="switch"]'));
    expect(switches.length).toBeGreaterThanOrEqual(8);
    const lastSwitch = switches[switches.length - 1];
    if (!lastSwitch) throw new Error('Expected accordion switch');
    await fireEvent.click(lastSwitch);
    expect(uiPreferences.sidebarAccordion).toBe(true);

    // Copy Config button
    const copyBtn = document.body.querySelector<HTMLButtonElement>('button[class*="w-full"]');
    if (!copyBtn) throw new Error('Expected copy config button');
    await fireEvent.click(copyBtn);
    await waitFor(() => {
      expect(writeText).toHaveBeenCalledTimes(1);
    });
    const copiedJson = JSON.parse(String(writeText.mock.calls[0]?.[0]));
    expect(copiedJson).toMatchObject({
      colorTheme: 'custom',
      customBrandColor: '#10b981',
      sidebarAccordion: true,
    });
    expect(copyBtn.getAttribute('data-copied')).toBe('true');

    // Reset button restores defaults & resets color theme
    const resetBtn = Array.from(document.body.querySelectorAll<HTMLButtonElement>('button')).find(
      (btn) => /Reset|重置/i.test(btn.textContent ?? ''),
    );
    if (!resetBtn) throw new Error('Expected reset button');
    await fireEvent.click(resetBtn);
    expect(uiPreferences.customBrandColor).toBe('');
    expect(uiPreferences.sidebarAccordion).toBe(false);
    expect(getColorTheme()).toBe('default');
  });
});
