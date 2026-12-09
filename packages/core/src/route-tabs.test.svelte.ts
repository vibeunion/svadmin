import { describe, expect, it } from 'vitest';
import { createRouteTabs } from './route-tabs.svelte.js';

describe('@svadmin/core createRouteTabs edge cases', () => {
  it('handles mixed synchronous and asynchronous onBeforeClose hooks cleanly across bulk closes', async () => {
    const tabs = createRouteTabs({
      onBeforeClose: (tab) => {
        if (tab.key === '/sync-allow') return true;
        if (tab.key === '/sync-deny') return false;
        if (tab.key === '/async-allow') return Promise.resolve(true);
        if (tab.key === '/async-deny') return Promise.resolve(false);
        if (tab.key === '/async-reject') return Promise.reject(new Error('abort close'));
        return true;
      },
    });

    tabs.open({ path: '/sync-allow', title: 'Sync Allow' });
    tabs.open({ path: '/sync-deny', title: 'Sync Deny' });
    tabs.open({ path: '/async-allow', title: 'Async Allow' });
    tabs.open({ path: '/async-deny', title: 'Async Deny' });
    tabs.open({ path: '/async-reject', title: 'Async Reject' });
    tabs.open({ path: '/target', title: 'Target' });

    const bulkPromise = tabs.closeOthers('/target');

    // Sync-approved tab closes immediately while async checks are still pending
    expect(tabs.tabs.some((t) => t.key === '/sync-allow')).toBe(false);
    expect(tabs.tabs.some((t) => t.key === '/sync-deny')).toBe(true);

    await bulkPromise;

    expect(tabs.tabs.map((t) => t.key)).toEqual([
      '/',
      '/sync-deny',
      '/async-deny',
      '/async-reject',
      '/target',
    ]);
    expect(tabs.activeKey).toBe('/target');

    // Also verify closeAll with mixed hooks preserves fallback active tab cleanly
    await tabs.closeAll();
    expect(tabs.tabs.map((t) => t.key)).toEqual([
      '/',
      '/sync-deny',
      '/async-deny',
      '/async-reject',
    ]);
  });

  it('refreshes active or targeted tab by incrementing revision and clearing dirty state without losing identity', () => {
    const tabs = createRouteTabs();
    tabs.open({ path: '/orders', title: 'Orders', icon: 'list', dirty: true });
    tabs.open({ path: '/users', title: 'Users', icon: 'users', dirty: false });

    expect(tabs.activeKey).toBe('/users');
    expect(tabs.getRevision('/users')).toBe(0);

    const revActive = tabs.refresh();
    expect(revActive).toBe(1);
    expect(tabs.getRevision('/users')).toBe(1);
    expect(tabs.activeKey).toBe('/users');

    const revTarget = tabs.refresh('/orders');
    expect(revTarget).toBe(1);
    const ordersTab = tabs.tabs.find((t) => t.key === '/orders');
    expect(ordersTab?.revision).toBe(1);
    expect(ordersTab?.dirty).toBe(false);
    expect(ordersTab?.title).toBe('Orders');
    expect(ordersTab?.icon).toBe('list');
    expect(tabs.activeKey).toBe('/users');

    expect(tabs.refresh('/missing')).toBe(0);
  });
});
