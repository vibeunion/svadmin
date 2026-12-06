import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineResource, resetToast, type DataProvider, type MenuItem, type ResourceDefinition, type RouterProvider } from '@svadmin/core';
import { Type } from 'typebox';
import { resetUiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';

// Render Sidebar inside a lightweight snippet wrapper using LayoutProModesHarness
import LayoutProModesHarness from '../../test/fixtures/LayoutProModesHarness.svelte';

describe('Sidebar enhancements', () => {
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

  const accordionMenu: MenuItem[] = [
    {
      name: 'group-a',
      label: 'Group Alpha',
      badge: 'A',
      children: [{ name: 'item-a1', label: 'Item A1', href: '/a1' }],
    },
    {
      name: 'group-b',
      label: 'Group Beta',
      badge: 9,
      children: [{ name: 'item-b1', label: 'Item B1', href: '/b1' }],
    },
  ];

  it('enforces single-expanded top group in accordion mode and reflects compactDensity preference', async () => {
    void Type;
    void defineResource;
    void ({} as DataProvider);
    void ({} as ResourceDefinition);
    void ({} as RouterProvider);

    updateUiPreferences({ sidebarAccordion: true, compactDensity: true });

    const { container } = render(LayoutProModesHarness, {
      props: { menu: accordionMenu, searchableSidebar: true },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-sidebar-density="compact"]')).toBeTruthy();
      expect(container.querySelector('button[title="Group Alpha"]')).toBeTruthy();
      expect(container.querySelector('button[title="Group Beta"]')).toBeTruthy();
    });

    const groupATrigger = container.querySelector<HTMLButtonElement>('button[title="Group Alpha"]');
    const groupBTrigger = container.querySelector<HTMLButtonElement>('button[title="Group Beta"]');
    if (!groupATrigger || !groupBTrigger) throw new Error('Expected accordion group triggers');

    await fireEvent.click(groupATrigger);
    await waitFor(() => {
      expect(container.textContent).toContain('Item A1');
    });

    await fireEvent.click(groupBTrigger);
    await waitFor(() => {
      expect(container.textContent).toContain('Item B1');
      // Group Alpha collapsed automatically by accordion
      expect(groupATrigger.getAttribute('aria-expanded')).toBe('false');
    });
  });
});
