import { describe, expect, test } from 'bun:test';
import {
  getMicroApps,
  matchMicroApp,
  mountMicroApp,
  registerMicroApp,
  resetMicroApps,
  syncMicroAppRoute,
  unmountMicroApp,
  updateMicroAppProps,
} from './micro-app';

describe('@svadmin/core micro-app runtime', () => {
  test('manages registration, route matching, props update, route sync, and lifecycle errors', async () => {
    resetMicroApps();
    const events: string[] = [];

    registerMicroApp({
      name: 'bi-portal',
      entry: 'https://bi.example.test/entry.js',
      activeRule: '/bi',
      defaultProps: { theme: 'light' },
      bootstrap: () => { events.push('bootstrap'); },
      mount: (ctx) => { events.push(`mount:${String(ctx.props['theme'])}`); },
      update: (ctx) => { events.push(`update:${String(ctx.props['theme'])}`); },
      onRouteSync: (route) => { events.push(`route:${route}`); },
      unmount: () => { events.push('unmount'); },
    });

    expect(getMicroApps()).toHaveLength(1);
    expect(matchMicroApp('/bi/reports')?.name).toBe('bi-portal');

    const mounted = await mountMicroApp('bi-portal', null, { theme: 'dark' });
    expect(mounted.status).toBe('mounted');
    expect(mounted.bootstrapped).toBe(true);

    await updateMicroAppProps('bi-portal', { theme: 'contrast' });
    await syncMicroAppRoute('bi-portal', '/bi/reports/q4');
    const unmounted = await unmountMicroApp('bi-portal');
    expect(unmounted?.status).toBe('unmounted');
    expect(events).toEqual([
      'bootstrap',
      'mount:dark',
      'update:contrast',
      'route:/bi/reports/q4',
      'unmount',
    ]);

    registerMicroApp({
      name: 'broken-app',
      entry: 'https://broken.example.test/app.js',
      activeRule: '/broken',
      mount: () => { throw new Error('ChunkLoadError'); },
    });
    const failed = await mountMicroApp('broken-app', null);
    expect(failed.status).toBe('error');
    expect(failed.lastError?.message).toBe('ChunkLoadError');
  });
});
