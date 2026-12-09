import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { resetContext, type AuthProvider, type CheckResult, type MenuItem } from '@svadmin/core';
import { requireValue } from '../../../../scripts/test-assertions';
import { renderWithI18n } from '../../test/fixtures/render-with-i18n';
import Batch3R4bHost from './batch3-r4b.test-host.svelte';
import SidebarItem from './SidebarItem.svelte';
import LayoutKeepAliveViewport from './LayoutKeepAliveViewport.svelte';
import { filterAccessibleMenuTree } from './admin-menu-loader.js';
import { resolveCustomRouteAccess } from './custom-route-access.js';

beforeEach(() => {
  window.location.hash = '#/';
  resetContext();
  Object.defineProperty(Element.prototype, 'animate', {
    configurable: true,
    value: () => ({ cancel: () => {}, finished: Promise.resolve() }),
  });
});

afterEach(() => {
  cleanup();
  resetContext();
  window.location.hash = '#/';
  window.sessionStorage.clear();
});

describe('Batch R3-4b runtime shell & ProLayout parity', () => {
  it('filters menu trees and resolves custom routes using useAccess() access keys', async () => {
    const menu: MenuItem[] = [
      { name: 'public', label: 'Public', href: '/public' },
      { name: 'admin', label: 'Admin Console', href: '/admin', meta: { access: 'canAdmin' } as NonNullable<MenuItem['meta']> },
    ];
    const denied = await filterAccessibleMenuTree(menu, null, { canAdmin: false });
    expect(denied.map((m) => m.name)).toEqual(['public']);

    const allowed = await filterAccessibleMenuTree(menu, null, { canAdmin: true });
    expect(allowed.map((m) => m.name)).toEqual(['public', 'admin']);

    expect(resolveCustomRouteAccess({ access: 'canAdmin' }, '/admin', menu)).toEqual({ access: 'canAdmin' });
    expect(resolveCustomRouteAccess({}, '/admin', menu)).toEqual({ access: 'canAdmin' });
  });

  it('enforces useAccess() in RouteAccessGuard and Sidebar guest collapse toggle', async () => {
    const deniedView = render(Batch3R4bHost, { props: { mode: 'route-guard', canAdmin: false } });
    expect(screen.queryByTestId('guarded-content')).toBeNull();
    deniedView.unmount();

    const allowedView = render(Batch3R4bHost, { props: { mode: 'route-guard', canAdmin: true } });
    expect(screen.getByTestId('guarded-content').textContent).toContain('Secret Admin Panel');
    allowedView.unmount();

    const toggleSpy = vi.fn();
    window.addEventListener('svadmin:guest-toggle', toggleSpy);
    try {
      const guestMenu: MenuItem[] = [
        { name: 'home', label: 'Home', href: '/' },
        { name: 'admin', label: 'Admin Only', href: '/admin', meta: { access: 'canAdmin' } as NonNullable<MenuItem['meta']> },
      ];
      render(Batch3R4bHost, { props: { mode: 'sidebar-guest', canAdmin: false, menu: guestMenu } });
      await waitFor(() => expect(screen.getByText('Home')).toBeTruthy());
      expect(screen.queryByText('Admin Only')).toBeNull();

      const toggleBtn = screen.getByRole('button', { name: /Toggle sidebar|切换侧边栏/i });
      await fireEvent.click(toggleBtn);
      expect(toggleSpy).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener('svadmin:guest-toggle', toggleSpy);
    }
  });

  it('keeps LayoutKeepAliveViewport mounted behind authRechecking overlay on AdminApp re-check', async () => {
    let resolveRecheck!: (result: CheckResult) => void;
    let recheckCall = 0;
    const check = vi.fn<AuthProvider['check']>().mockImplementation(() => {
      recheckCall += 1;
      if (recheckCall === 2) {
        return new Promise<CheckResult>((resolve) => { resolveRecheck = resolve; });
      }
      return Promise.resolve({ authenticated: true });
    });

    const authProvider: AuthProvider = {
      login: async () => ({ success: true }),
      logout: async () => ({ success: true }),
      check,
      getIdentity: async () => ({ id: '1', name: 'Operator' }),
    };

    const { container } = render(Batch3R4bHost, {
      props: {
        mode: 'admin-keepalive',
        authProvider,
      },
    });

    const input = await waitFor(() => screen.getByTestId('keepalive-input') as HTMLInputElement);
    input.value = 'unsaved-draft';

    const ordersLink = await waitFor(() => screen.getByRole('link', { name: 'Orders' }));
    await fireEvent.click(ordersLink);
    await waitFor(() => expect(check).toHaveBeenCalledTimes(2));

    expect(container.querySelector('[data-svadmin-auth-rechecking]')).toBeTruthy();
    expect(screen.getByTestId('keepalive-input')).toBe(input);
    expect(input.value).toBe('unsaved-draft');

    resolveRecheck({ authenticated: true });
    await waitFor(() => expect(container.querySelector('[data-svadmin-auth-rechecking]')).toBeNull());
    expect((screen.getByTestId('keepalive-input') as HTMLInputElement).value).toBe('unsaved-draft');
  });

  it('evicts scrollCache entries in LayoutKeepAliveViewport when maxCached is exceeded', async () => {
    const view = render(LayoutKeepAliveViewport, {
      props: {
        keepAlive: true,
        activePath: '/a',
        activePaths: ['/a', '/b', '/c'],
        maxCached: 2,
        renderRoute: createRawSnippet(() => ({ render: () => '<div>Pane</div>' })),
        children: createRawSnippet(() => ({ render: () => '<div>Child</div>' })),
      },
    });
    const main = view.container.querySelector('main') as HTMLElement;
    main.scrollTop = 180;

    await view.rerender({ activePath: '/b', activePaths: ['/a', '/b', '/c'] });
    await new Promise((r) => setTimeout(r, 0));
    main.scrollTop = 90;

    await view.rerender({ activePath: '/c', activePaths: ['/a', '/b', '/c'] });
    await new Promise((r) => setTimeout(r, 0));

    // /a was evicted from maxCached=2, so revisiting /a resets scrollTop to 0
    await view.rerender({ activePath: '/a', activePaths: ['/a', '/b', '/c'] });
    await new Promise((r) => setTimeout(r, 0));
    expect(main.scrollTop).toBe(0);
  });

  it('renders multi-level flyout submenus in collapsed SidebarItem and intercepts SPA clicks', async () => {
    const nestedMenu: MenuItem = {
      name: 'templates',
      label: 'Templates',
      children: [
        {
          name: 'dashboard-group',
          label: 'Dashboards',
          children: [
            { name: 'workplace', label: 'Workplace', href: '/templates/workplace' },
          ],
        },
      ],
    };
    const { container } = render(SidebarItem, {
      props: { item: nestedMenu, currentPath: '/', collapsed: true, depth: 0 },
    });

    const host = requireValue(container.querySelector('.svadmin-sidebar-flyout-host'));
    await fireEvent.mouseEnter(host);
    const dashBtn = await screen.findByRole('menuitem', { name: 'Dashboards' });
    await fireEvent.mouseEnter(requireValue(dashBtn.parentElement));
    const leafLink = await screen.findByRole('menuitem', { name: 'Workplace' });
    expect(leafLink.getAttribute('href')).toContain('/templates/workplace');
    await fireEvent.click(leafLink);
    expect(container.querySelector('[data-svadmin-sidebar-flyout]')).toBeNull();
  });

  it('syncs NotificationCenter and NotificationDrawer through sharedInbox and localizes drawer', async () => {
    renderWithI18n(Batch3R4bHost, { props: { mode: 'notifications-sync' } }, 'zh-CN');
    const trigger = screen.getByRole('button', { name: /1 条未读/ });
    await fireEvent.click(trigger);

    expect(await screen.findByText('Unified Task')).toBeTruthy();
    expect(screen.getByText('Inspect')).toBeTruthy();

    const openDrawer = screen.getByRole('button', { name: /查看全部通知/ });
    await fireEvent.click(openDrawer);

    const drawer = await screen.findByRole('dialog', { name: '通知中心抽屉' });
    expect(drawer).toBeTruthy();
    await fireEvent.click(screen.getByRole('button', { name: '全部标为已读' }));
    await waitFor(() => expect(screen.getByText('0 条未读通知')).toBeTruthy());
  });

  it('supports Layout ProLayout props: siderMenuType="group", flatMenu, layout=false, waterMarkProps, and render slots', async () => {
    const nestedMenu: MenuItem[] = [
      {
        name: 'ops',
        label: 'Operations',
        children: [
          { name: 'orders', label: 'Order Queue', href: '/orders' },
        ],
      },
    ];
    const proView = render(Batch3R4bHost, {
      props: {
        mode: 'layout-pro',
        menu: nestedMenu,
        layoutProps: {
          siderMenuType: 'group',
          flatMenu: true,
          avatarProps: { fallback: 'AC', title: 'Avery Chen' },
          waterMarkProps: { content: 'CONFIDENTIAL-PRO' },
        },
      },
    });
    await waitFor(() => expect(screen.getByText('Order Queue')).toBeTruthy());
    expect(screen.getByTestId('menu-extra').textContent).toBe('Extra:open');
    expect(screen.getByTestId('custom-collapse-btn').textContent).toBe('Collapse:no');
    expect(screen.getByTestId('header-title-custom').textContent).toBe('Brand:ProShell');
    expect(screen.getByTestId('header-content-custom').textContent).toBe('CenterSlot');
    expect(screen.getByTestId('page-title-custom').textContent).toContain('ProShell@');
    expect(proView.container.querySelector('[data-svadmin-watermark]')).toBeTruthy();
    proView.unmount();

    const bareView = render(Batch3R4bHost, {
      props: {
        mode: 'layout-pro',
        layoutProps: { layout: false },
      },
    });
    expect(bareView.container.querySelector('[data-svadmin-layout-mode="bare"]')).toBeTruthy();
    expect(bareView.container.querySelector('[data-svadmin-sidebar]')).toBeNull();
    expect(bareView.container.querySelector('[data-svadmin-topbar]')).toBeNull();
  });
});
