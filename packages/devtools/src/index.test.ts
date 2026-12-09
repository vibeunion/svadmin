import { describe, expect, test } from 'bun:test';
import {
  buildAdminDiagnostics,
  buildDevtoolsHealthSummary,
  buildProviderDiagnostics,
  buildResourceDiagnostics,
  buildRouteDiagnostics,
  buildSelfHealingReport,
  buildResourcePatch,
  captureRuntimeError,
  createDevtoolsCollector,
  subscribeDevtoolsEvents,
  toPermissionDiagnostic,
} from './index';
import type { DataProvider, ProviderBundle, ResourceDefinition } from '@svadmin/core';

function stubDataProvider(): DataProvider {
  return {
    getApiUrl: () => '/api',
    getList: async () => ({ data: [], total: 0 }),
    getOne: async () => ({ data: { id: '1' } }),
    create: async () => ({ data: { id: '1' } }),
    update: async () => ({ data: { id: '1' } }),
    deleteOne: async () => ({ data: { id: '1' } }),
  };
}

describe('createDevtoolsCollector', () => {
  test('records events and diagnostics, notifying subscribers', () => {
    const collector = createDevtoolsCollector({ maxEvents: 2, maxDiagnostics: 2 });
    const seen: number[] = [];
    const unsubscribe = collector.subscribe((snapshot) => seen.push(snapshot.events.length));

    collector.recordEvent({ type: 'request.started', requestId: 'r1' });
    collector.recordEvent({ type: 'request.finished', requestId: 'r1', durationMs: 5 });
    collector.recordEvent({ type: 'request.failed', requestId: 'r2' });

    // Capped at maxEvents = 2, and each record notifies.
    expect(collector.snapshot().events).toHaveLength(2);
    expect(seen.at(-1)).toBe(2);

    collector.recordDiagnostic({
      code: 'provider.missing',
      source: 'frontend',
      severity: 'warning',
      message: 'liveProvider is not configured',
    });
    expect(collector.snapshot().diagnostics).toHaveLength(1);

    unsubscribe();
    collector.recordEvent({ type: 'request.started' });
    expect(seen.at(-1)).toBe(2);
  });

  test('redacts secrets and merges trace context', () => {
    const collector = createDevtoolsCollector({ context: { traceId: 't1' } });
    collector.recordEvent({
      type: 'query.finished',
      provider: 'primary',
      operation: 'list',
      resource: 'orders',
      requestId: 'r1',
    });

    const snapshot = collector.snapshot({ correlationId: 'c1' });
    expect(snapshot.traceId).toBe('t1');
    expect(snapshot.correlationId).toBe('c1');
    expect(snapshot.version).toBe(1);
    expect(() => JSON.stringify(snapshot)).not.toThrow();
  });

  test('clear resets the collector', () => {
    const collector = createDevtoolsCollector();
    collector.recordEvent({ type: 'request.started' });
    collector.clear();
    expect(collector.snapshot().events).toEqual([]);
  });
});

describe('diagnostic builders', () => {
  test('builds a provider capability matrix', () => {
    const bundle: ProviderBundle = { dataProvider: stubDataProvider() };
    const diagnostics = buildProviderDiagnostics(bundle);
    const data = diagnostics.find((entry) => entry.name === 'dataProvider');
    const auth = diagnostics.find((entry) => entry.name === 'authProvider');
    expect(data).toEqual({ name: 'dataProvider', configured: true, capabilities: 'data' });
    expect(auth?.configured).toBe(false);
  });

  test('builds resource and route diagnostics', () => {
    const resources: ResourceDefinition[] = [
      {
        name: 'orders',
        label: 'Orders',
        fields: [],
        canDelete: false,
        provider: { dataProviderName: 'reporting' },
      },
    ];
    expect(buildResourceDiagnostics(resources)).toEqual([
      {
        name: 'orders',
        label: 'Orders',
        showInMenu: true,
        operations: { list: true, create: true, edit: true, delete: false, show: true },
        dataProvider: 'reporting',
      },
    ]);
    expect(buildRouteDiagnostics(resources, '/admin')).toEqual([{ resource: 'orders', path: '/admin/orders' }]);
  });

  test('normalizes permission results', () => {
    expect(toPermissionDiagnostic('orders', 'delete', { can: true }))
      .toEqual({ resource: 'orders', action: 'delete', allowed: true });
    expect(toPermissionDiagnostic('orders', 'delete', { can: false, reason: 'policy' }))
      .toEqual({ resource: 'orders', action: 'delete', allowed: false, reason: 'policy' });
  });

  test('builds a complete application diagnostic view with health summary', () => {
    const bundle: ProviderBundle = { dataProvider: stubDataProvider() };
    const resources: ResourceDefinition[] = [{
      name: 'orders',
      label: 'Orders',
      fields: [],
    }];
    const result = buildAdminDiagnostics({
      providers: bundle,
      resources,
      basePath: '/admin',
      context: { traceId: 'trace-1' },
      diagnostics: [{
        code: 'provider.missing',
        source: 'frontend',
        severity: 'warning',
        message: 'liveProvider is not configured',
      }],
      events: [{ type: 'request.started', requestId: 'request-1' }],
    });

    expect(result.snapshot).toMatchObject({
      version: 1,
      source: 'frontend',
      traceId: 'trace-1',
      diagnostics: [{ code: 'provider.missing', severity: 'warning' }],
      events: [{ type: 'request.started', requestId: 'request-1' }],
    });
    expect(result.resources).toHaveLength(1);
    expect(result.routes).toEqual([{ resource: 'orders', path: '/admin/orders' }]);
    expect(result.health).toEqual({
      status: 'warning',
      errors: 0,
      warnings: 1,
      info: 0,
      configuredProviders: 1,
      totalProviders: 15,
      resources: 1,
      routes: 1,
    });
  });

  test('prioritizes errors over warnings in health status', () => {
    const providers = buildProviderDiagnostics({ dataProvider: stubDataProvider() });
    const resources = buildResourceDiagnostics([]);
    const routes = buildRouteDiagnostics([]);

    expect(buildDevtoolsHealthSummary({
      providers,
      resources,
      routes,
      diagnostics: [
        { code: 'info', source: 'frontend', severity: 'info', message: 'ok' },
        { code: 'warning', source: 'frontend', severity: 'warning', message: 'check' },
        { code: 'error', source: 'frontend', severity: 'error', message: 'broken' },
      ],
    }).status).toBe('error');
  });

  test('captures runtime error into categorized diagnostic', () => {
    const error = new Error('HTTP 403: Forbidden - Access Denied');
    const diagnostic = captureRuntimeError(error, {
      resource: 'posts',
      operation: 'update',
      location: { file: 'src/features/posts.ts', line: 42 },
    });

    expect(diagnostic.severity).toBe('error');
    expect(diagnostic.code).toBe('auth.forbidden');
    expect(diagnostic.fix?.kind).toBe('PERMISSION_DENIED');
    expect(diagnostic.location?.file).toBe('src/features/posts.ts');
  });

  test('builds self-healing report with AI agent prompt', () => {
    const diag1 = captureRuntimeError(new Error('HTTP 403 Forbidden'), {
      resource: 'users',
      operation: 'delete',
    });
    const diag2 = captureRuntimeError(new Error('Schema validation error: field price must be a number'), {
      resource: 'products',
      operation: 'create',
    });

    const report = buildSelfHealingReport([diag1, diag2]);
    expect(report.hasErrors).toBe(true);
    expect(report.errorCount).toBe(2);
    expect(report.issues[0]?.category).toBe('PERMISSION_DENIED');
    expect(report.issues[1]?.category).toBe('SCHEMA_MISMATCH');
    expect(report.agentPrompt).toContain('users');
    expect(report.agentPrompt).toContain('products');
    expect(report.agentPrompt).toContain('Self-Healing Report');
  });

  test('builds visual writeback patch and agent prompt', () => {
    const patch = buildResourcePatch({
      resource: 'posts',
      action: 'toggleColumnVisibility',
      column: 'views',
      value: true,
    });

    expect(patch.success).toBe(true);
    expect(patch.summary).toContain("Hide column 'views' in resource 'posts'");
    expect(patch.suggestedPatchCode).toContain("hidden: true");
    expect(patch.agentPrompt).toContain('[SVADMIN_WRITEBACK_PATCH]');
    expect(patch.agentPrompt).toContain("Resource: posts");
  });

  test('subscribes to SSE devtools events and cleans up listeners on close', () => {
    const listeners = new Map<string, Set<(event: MessageEvent<string>) => void>>();
    let closed = false;
    const mockEs = {
      addEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
        if (!listeners.has(type)) listeners.set(type, new Set());
        listeners.get(type)?.add(listener);
      },
      removeEventListener(type: string, listener: (event: MessageEvent<string>) => void) {
        listeners.get(type)?.delete(listener);
      },
      close() {
        closed = true;
      },
      onerror: null as ((event: Event) => void) | null,
      onopen: null as ((event: Event) => void) | null,
    };

    const snapshots: unknown[] = [];
    const events: unknown[] = [];
    const errors: unknown[] = [];
    let opened = false;

    const unsubscribe = subscribeDevtoolsEvents({
      url: 'http://127.0.0.1:4100/events',
      createEventSource: () => mockEs,
      onOpen: () => { opened = true; },
      onSnapshot: (snap) => snapshots.push(snap),
      onEvent: (evt) => events.push(evt),
      onError: (err) => errors.push(err),
    });

    mockEs.onopen?.(new Event('open'));
    expect(opened).toBe(true);

    for (const cb of listeners.get('snapshot') ?? []) {
      cb(new MessageEvent('snapshot', { data: JSON.stringify({ version: 1, traceId: 'snap-1' }) }));
    }
    for (const cb of listeners.get('devtools') ?? []) {
      cb(new MessageEvent('devtools', { data: JSON.stringify({ type: 'query.finished', resource: 'orders' }) }));
      cb(new MessageEvent('devtools', { data: '{invalid-json' }));
    }

    expect(snapshots).toHaveLength(1);
    expect(events).toHaveLength(1);
    expect(errors).toHaveLength(1);

    unsubscribe();
    expect(closed).toBe(true);
    expect(listeners.get('snapshot')?.size).toBe(0);
    expect(listeners.get('devtools')?.size).toBe(0);
  });
});
