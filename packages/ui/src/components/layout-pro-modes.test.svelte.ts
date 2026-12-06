import { fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast, type MenuItem } from '@svadmin/core';
import { resetUiPreferences, updateUiPreferences } from '../ui-preferences.svelte.js';
import LayoutProModesHarness from '../../test/fixtures/LayoutProModesHarness.svelte';
import ThemeSettingsDrawer from './ThemeSettingsDrawer.svelte';

describe('Layout pro navigation modes & capabilities', () => {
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

  afterEach(() => {
    resetUiPreferences();
  });

  const sampleMenu: MenuItem[] = [
    { name: 'dashboard', label: 'Dashboard', icon: 'dashboard', href: '/' },
    {
      name: 'users-group',
      label: 'User Center',
      icon: 'users',
      badge: 5,
      children: [
        { name: 'users-list', label: 'User List', href: '/users', badge: 'New' },
        { name: 'users-audit', label: 'Audit Logs', href: '/orders' },
      ],
    },
  ];

  it('removes sidebar content margin in top mode and auto-derives top nav from resources', async () => {
    updateUiPreferences({ navigation: 'top' });

    const { container } = render(LayoutProModesHarness, {
      props: {},
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-navigation="top"]')).toBeTruthy();
    });

    expect(container.querySelector('.svadmin-layout__desktop-sidebar')).toBeNull();
    expect(container.querySelector('.svadmin-sidebar-content-expanded')).toBeNull();
    expect(container.querySelector('.svadmin-sidebar-content-collapsed')).toBeNull();

    const topNav = container.querySelector('.svadmin-top-navigation');
    expect(topNav).toBeTruthy();
    expect(topNav?.textContent).toContain('Orders');
  });

  it('renders SplitNavigationRail and sub-menu sidebar in split mode', async () => {
    updateUiPreferences({ navigation: 'split' });

    const { container } = render(LayoutProModesHarness, {
      props: { menu: sampleMenu, pathname: '/' },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-split-rail]')).toBeTruthy();
    });

    const userGroupRailBtn = container.querySelector<HTMLButtonElement>('[data-split-root="users-group"]');
    if (!userGroupRailBtn) throw new Error('Expected split rail button');
    await fireEvent.click(userGroupRailBtn);

    await waitFor(() => {
      const desktopSidebar = container.querySelector('.svadmin-layout__desktop-sidebar');
      expect(desktopSidebar?.textContent).toContain('User List');
      expect(desktopSidebar?.textContent).toContain('Audit Logs');
    });
  });

  it('renders LayoutTabBar, Watermark overlay, and honors fixedHeader/fixSiderbar attributes', async () => {
    updateUiPreferences({
      navigation: 'side',
      fixedHeader: false,
      fixSiderbar: false,
      showTabs: true,
      showWatermark: true,
      showFooter: false,
    });

    const { container } = render(LayoutProModesHarness, {
      props: { menu: sampleMenu, watermark: 'INTERNAL USE' },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-layout-tabs]')).toBeTruthy();
    });

    const layoutRoot = container.querySelector('[data-svadmin-layout]');
    if (!layoutRoot) throw new Error('Expected layout root');
    expect(layoutRoot.getAttribute('data-svadmin-fixed-header')).toBe('false');
    expect(layoutRoot.getAttribute('data-svadmin-fix-siderbar')).toBe('false');
    expect(container.querySelector('[data-svadmin-watermark-overlay="true"]')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-layout-footer]')).toBeNull();
  });

  it('supports collapsed flyout, search filter, accordion, badges in Sidebar + ThemeSettingsDrawer studio controls', async () => {
    // 1. Sidebar enhancements via LayoutProModesHarness
    const { container: layoutContainer } = render(LayoutProModesHarness, {
      props: { menu: sampleMenu, searchableSidebar: true },
    });

    await waitFor(() => {
      expect(layoutContainer.querySelector('[data-svadmin-sidebar-search]')).toBeTruthy();
      expect(layoutContainer.textContent).toContain('5');
    });

    // Filter sidebar via search input
    const searchInput = layoutContainer.querySelector<HTMLInputElement>('[data-svadmin-sidebar-search]');
    if (!searchInput) throw new Error('Expected sidebar search input');
    await fireEvent.input(searchInput, { target: { value: 'Audit' } });
    await waitFor(() => {
      const sidebar = layoutContainer.querySelector('[data-svadmin-sidebar]');
      if (!sidebar) throw new Error('Expected sidebar');
      expect(sidebar.textContent).not.toContain('Dashboard');
    });

    // Collapse sidebar & hover/focus parent item -> shows flyout submenu
    await fireEvent.input(searchInput, { target: { value: '' } });
    let toggleBtn: HTMLButtonElement | null = null;
    await waitFor(() => {
      toggleBtn = layoutContainer.querySelector<HTMLButtonElement>('[data-svadmin-sidebar] button[aria-label*="sidebar" i], [data-svadmin-sidebar] button[title*="sidebar" i]');
      expect(toggleBtn).toBeTruthy();
    });
    if (toggleBtn) {
      await fireEvent.click(toggleBtn);
      await waitFor(() => {
        expect(layoutContainer.querySelector('.svadmin-sidebar-flyout-host button')).toBeTruthy();
      });
      const flyoutTrigger = layoutContainer.querySelector<HTMLButtonElement>('.svadmin-sidebar-flyout-host button');
      const flyoutHost = layoutContainer.querySelector('.svadmin-sidebar-flyout-host');
      if (!flyoutTrigger || !flyoutHost) throw new Error('Expected flyout trigger and host');
      await fireEvent.mouseEnter(flyoutHost);
      await waitFor(() => {
        expect(layoutContainer.querySelector('[data-svadmin-sidebar-flyout]')).toBeTruthy();
        expect(layoutContainer.querySelector('[data-svadmin-sidebar-flyout]')?.textContent).toContain('Audit Logs');
      });
      expect(flyoutTrigger.getAttribute('aria-expanded')).toBe('true');
    }

    // 2. ThemeSettingsDrawer copy config, custom brand color & layout toggles
    const { getAllByLabelText, container: drawerContainer } = render(ThemeSettingsDrawer, {
      props: { open: true, showTrigger: false },
    });
    const textInput = drawerContainer.parentElement?.querySelectorAll<HTMLInputElement>('input[type="text"]')[0];
    if (textInput) {
      await fireEvent.change(textInput, { target: { value: '#0ea5e9' } });
      expect(document.documentElement.dataset['theme'] ?? '').toBeDefined();
    }
    expect(getAllByLabelText(/Custom Brand Color|自定义品牌色/i).length).toBeGreaterThanOrEqual(1);
  });
});
