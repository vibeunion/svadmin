import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AccessControlProvider, DataProvider, MenuItem } from '@svadmin/core';
import { defineResource, type ResourceDefinition } from '@svadmin/core';
import { Type } from 'typebox';
import AdminApp from './AdminApp.svelte';
import { resetUiPreferences, uiPreferences } from '../ui-preferences.svelte.js';
import LayoutProModesHarness from '../../test/fixtures/LayoutProModesHarness.svelte';
import ConfigProviderDepthHarness from '../../test/fixtures/ConfigProviderDepthHarness.svelte';
import SpaceCompactHarness from '../../test/fixtures/SpaceCompactHarness.svelte';

const itemSchema = Type.Object({
  id: Type.String(),
  name: Type.String(),
});

const itemsResource: ResourceDefinition = {
  name: 'items',
  label: 'Items',
  contract: defineResource('items', { record: itemSchema }),
  fields: [
    { key: 'id', label: 'ID', type: 'text' },
    { key: 'name', label: 'Name', type: 'text' },
  ],
};

const mockDataProvider: DataProvider = {
  getApiUrl: () => '/api',
  getList: async () => ({ data: [{ id: '1', name: 'Widget' }] as never, total: 1 }),
  getOne: async ({ id }) => ({ data: { id: String(id), name: 'Widget' } as never }),
  getMany: async ({ ids }) => ({ data: ids.map((id) => ({ id: String(id), name: 'Widget' })) as never }),
  create: async ({ variables }) => ({ data: { id: '2', ...(variables as Record<string, unknown>) } as never }),
  update: async ({ id, variables }) => ({ data: { id: String(id), ...(variables as Record<string, unknown>) } as never }),
  deleteOne: async ({ id }) => ({ data: { id: String(id), name: 'Widget' } as never }),
  deleteMany: async () => ({ data: [] }),
  custom: async () => ({ data: {} }),
};

describe('Wave 7 shell closure, Input defaults, and SpaceCompact', () => {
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
    resetUiPreferences();
    localStorage.clear();
    window.location.hash = '#/';
  });

  it('supports LayoutTabBar pinning, refresh control, Keep-Alive marker, and context menu close actions', async () => {
    const { container } = render(LayoutProModesHarness, {
      props: {
        menu: [
          { name: 'items', label: 'Items', href: '/items' },
          { name: 'orders', label: 'Orders', href: '/orders' },
        ],
        pathname: '/items',
        showTabs: true,
        keepAliveTabs: true,
      },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-layout-tabs]')).toBeTruthy();
      expect(container.querySelector('[data-svadmin-keep-alive="true"]')).toBeTruthy();
    });

    const refreshBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-tab-refresh]');
    if (!refreshBtn) throw new Error('Expected tab refresh button');
    await fireEvent.click(refreshBtn);

    const itemTab = container.querySelector<HTMLElement>('[data-tab-path="/items"]');
    if (!itemTab) throw new Error('Expected /items tab');
    await fireEvent.contextMenu(itemTab);

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-tab-context-menu]')).toBeTruthy();
    });

    const menuButtons = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-svadmin-tab-context-menu] button'));
    const pinBtn = menuButtons.find((btn) => /Pin|固定/.test(btn.textContent ?? ''));
    if (!pinBtn) throw new Error('Expected Pin menu button');
    await fireEvent.click(pinBtn);
    expect(itemTab.getAttribute('data-tab-pinned')).toBe('true');

    // Unpin and close all closable tabs
    await fireEvent.contextMenu(itemTab);
    const unpinBtn = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-svadmin-tab-context-menu] button')).find((btn) => /Unpin|取消固定/.test(btn.textContent ?? ''));
    if (!unpinBtn) throw new Error('Expected Unpin menu button');
    await fireEvent.click(unpinBtn);
    expect(itemTab.getAttribute('data-tab-pinned')).toBeNull();

    await fireEvent.contextMenu(itemTab);
    const closeAllBtn = Array.from(container.querySelectorAll<HTMLButtonElement>('[data-svadmin-tab-context-menu] button')).find((btn) => /Close all|关闭全部/.test(btn.textContent ?? ''));
    if (!closeAllBtn) throw new Error('Expected Close all menu button');
    await fireEvent.click(closeAllBtn);
    await waitFor(() => {
      expect(container.querySelector('[data-tab-path="/items"]')).toBeNull();
      expect(container.querySelector('[data-tab-path="/"]')).toBeTruthy();
    });
  });

  it('wires AdminApp initialPreferences, dynamic menuLoader + AccessControl, and header LockScreen toggle', async () => {
    let resolveMenu!: (items: MenuItem[]) => void;
    const menuPromise = new Promise<MenuItem[]>((resolve) => {
      resolveMenu = resolve;
    });

    const accessControlProvider: AccessControlProvider = {
      can: async ({ resource }) => ({ can: resource !== 'secret' }),
    };

    const onUnlock = vi.fn(async (pw: string) => pw === '1234');

    const { container } = render(AdminApp, {
      props: {
        dataProvider: mockDataProvider,
        accessControlProvider,
        resources: [itemsResource],
        initialPreferences: { showTabs: true, sidebarAccordion: true },
        menuLoader: () => menuPromise,
        enableLockScreen: true,
        onUnlock,
      },
    });

    expect(uiPreferences.showTabs).toBe(true);
    expect(uiPreferences.sidebarAccordion).toBe(true);
    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-sidebar-loading="true"]')).toBeTruthy();
    });

    resolveMenu([
      { name: 'items', label: 'Allowed Items', href: '/items', meta: { resource: 'items', action: 'list' } },
      { name: 'secret', label: 'Secret Audit', href: '/secret', meta: { resource: 'secret', action: 'list' } },
    ]);

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-sidebar-loading="true"]')).toBeNull();
      expect(container.textContent).toContain('Allowed Items');
      expect(container.textContent).not.toContain('Secret Audit');
    });

    // Trigger lock screen from header button and unlock
    const lockBtn = container.querySelector<HTMLButtonElement>('header button[aria-label*="Lock" i], header button[aria-label*="锁" i], header button[title*="Lock" i], header button[title*="锁" i]');
    if (!lockBtn) throw new Error('Expected header lock button');
    await fireEvent.click(lockBtn);

    await waitFor(() => {
      expect(container.querySelector('input[type="password"]')).toBeTruthy();
    });

    const pwInput = container.querySelector<HTMLInputElement>('[data-svadmin-component="lock-screen"] input[type="password"]');
    if (!pwInput) throw new Error('Expected unlock password input');
    await fireEvent.input(pwInput, { target: { value: '1234' } });
    const unlockBtn = container.querySelector<HTMLButtonElement>('[data-svadmin-component="lock-screen"] button.w-full');
    if (!unlockBtn) throw new Error('Expected lock screen unlock button');
    await fireEvent.click(unlockBtn);

    await waitFor(() => {
      expect(onUnlock).toHaveBeenCalledWith('1234');
    });
  });

  it('wires ConfigProvider componentDefaults.Input and SpaceCompact grouping', async () => {
    const { container } = render(ConfigProviderDepthHarness, {
      props: {
        componentDefaults: {
          Input: { size: 'sm', allowClear: true },
        },
      },
    });

    await waitFor(() => {
      const inp = container.querySelector<HTMLElement>('[data-testid="defaulted-input"]');
      expect(inp).toBeTruthy();
      expect(inp?.getAttribute('data-size')).toBe('compact');
    });

    const compactView = render(SpaceCompactHarness, {
      props: { direction: 'horizontal', block: true },
    });
    const compactEl = compactView.container.querySelector('[data-svadmin-component="SpaceCompact"]');
    expect(compactEl).toBeTruthy();
    expect(compactEl?.getAttribute('data-direction')).toBe('horizontal');
    expect(compactEl?.getAttribute('data-block')).toBe('true');
  });
});
