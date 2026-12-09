import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import Wave11P0ClosureHarness from '../../test/fixtures/Wave11P0ClosureHarness.svelte';
import { resetUiPreferences } from '../ui-preferences.svelte.js';

describe('Wave 11 P0 closures', () => {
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

  it('OverflowList hides excess items behind trigger and reveals them on click', async () => {
    const view = render(Wave11P0ClosureHarness, { props: { mode: 'overflow' } });
    expect(view.container.querySelector('[data-overflow-pill="Alpha"]')).toBeTruthy();
    expect(view.container.querySelector('[data-overflow-pill="Beta"]')).toBeTruthy();
    expect(view.container.querySelector('[data-overflow-pill="Gamma"]')).toBeNull();

    const trigger = view.container.querySelector<HTMLButtonElement>('[data-svadmin-overflow-trigger]');
    if (!trigger) throw new Error('Expected OverflowList trigger');
    expect(trigger.textContent?.trim()).toBe('+2');
    await fireEvent.click(trigger);

    await waitFor(() => {
      expect(document.querySelector('[data-overflow-pill="Gamma"]')).toBeTruthy();
      expect(document.querySelector('[data-overflow-pill="Delta"]')).toBeTruthy();
    });
  });

  it('LayoutKeepAliveViewport retains route input state across tab switches, remounts on epoch bump, and unmounts closed tabs', async () => {
    const view = render(Wave11P0ClosureHarness, {
      props: { mode: 'keepalive', activePath: '/', activePaths: ['/', '/users'], refreshEpochs: {} },
    });

    const homeInput = view.container.querySelector<HTMLInputElement>('[data-route-input="/"]');
    if (!homeInput) throw new Error('Expected home route input');
    homeInput.value = 'unsaved draft';

    await view.rerender({ mode: 'keepalive', activePath: '/users', activePaths: ['/', '/users'], refreshEpochs: {} });
    expect(view.container.querySelector('[data-svadmin-keep-alive-pane="/"]')?.hasAttribute('hidden')).toBe(true);
    expect(view.container.querySelector('[data-svadmin-keep-alive-pane="/users"]')?.hasAttribute('hidden')).toBe(false);

    await view.rerender({ mode: 'keepalive', activePath: '/', activePaths: ['/', '/users'], refreshEpochs: {} });
    const homeInputAfterSwitch = view.container.querySelector<HTMLInputElement>('[data-route-input="/"]');
    expect(homeInputAfterSwitch?.value).toBe('unsaved draft');

    // Refreshing '/' bumps epoch and resets DOM state inside '/'
    await view.rerender({ mode: 'keepalive', activePath: '/', activePaths: ['/', '/users'], refreshEpochs: { '/': 1 } });
    const refreshedHomeInput = view.container.querySelector<HTMLInputElement>('[data-route-input="/"]');
    expect(refreshedHomeInput?.value).toBe('');

    // Closing '/users' unmounts it
    await view.rerender({ mode: 'keepalive', activePath: '/', activePaths: ['/'], refreshEpochs: { '/': 1 } });
    expect(view.container.querySelector('[data-svadmin-keep-alive-pane="/users"]')).toBeNull();
  });

  it('Layout top navigation collapses excess items into OverflowList', () => {
    const view = render(Wave11P0ClosureHarness, { props: { mode: 'topnav' } });
    const topNav = view.container.querySelector('[data-svadmin-top-nav]');
    expect(topNav).toBeTruthy();
    const visibleLinks = topNav?.querySelectorAll('a.svadmin-top-navigation__item') ?? [];
    expect(visibleLinks.length).toBe(4);
    expect(topNav?.querySelector('[data-svadmin-overflow-trigger]')?.textContent?.trim()).toBe('•••');
  });

  it('ModalForm supports schema-first resourceName with Save & Add Another reset', async () => {
    const onCreate = vi.fn();
    const onFormSuccess = vi.fn();
    render(Wave11P0ClosureHarness, {
      props: { mode: 'schema-modal', onCreate, onFormSuccess },
    });

    await waitFor(() => {
      expect(document.querySelector('input[name="title"]')).toBeTruthy();
    }, { timeout: 15_000 });

    const titleInput = document.querySelector<HTMLInputElement>('input[name="title"]');
    if (!titleInput) throw new Error('Expected schema title input');
    await fireEvent.input(titleInput, { target: { value: 'First Post' } });

    const saveMoreBtn = document.querySelector<HTMLButtonElement>('[data-svadmin-save-and-continue="true"]');
    if (!saveMoreBtn) throw new Error('Expected Save & Add Another button in schema ModalForm');
    await fireEvent.click(saveMoreBtn);

    await waitFor(() => {
      expect(onCreate).toHaveBeenCalledWith(expect.objectContaining({ title: 'First Post' }));
      expect(onFormSuccess).toHaveBeenCalledTimes(1);
    }, { timeout: 15_000 });
    // Stays open for next record creation
    expect(document.querySelector('input[name="title"]')).toBeTruthy();
  });
});
