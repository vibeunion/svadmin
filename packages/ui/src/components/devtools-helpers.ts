import { captureAdminContext, parseQueryKey } from '@svadmin/core';
import type {
  DevtoolsCacheDiagnostics,
  DevtoolsProviderDiagnostic,
  DevtoolsQueryDiagnostic,
} from '../devtools-bridge.js';
import {
  componentSource,
  redactValueSummary,
  type DevtoolsInspectorRow,
} from '../devtools-inspector.js';

export interface DevtoolsHoveredBox {
  x: number;
  y: number;
  width: number;
  height: number;
  component: string;
  resource?: string;
  field?: string;
}

export interface DevtoolsDataProviderSummary {
  name: string;
  resourceCount: number;
  capabilities: string;
}

type AdminContextSnapshot = ReturnType<typeof captureAdminContext>;

export function inspectTargetComponentBox(target: HTMLElement | null): DevtoolsHoveredBox | null {
  if (!target) return null;
  if (target.closest('.svadmin-devtools-container') || target.closest('[data-svadmin-inspector-overlay]')) {
    return null;
  }
  const compEl = target.closest('[data-svadmin-component]') as HTMLElement | null;
  const fieldEl = target.closest('[data-svadmin-field]') as HTMLElement | null;
  if (!compEl && !fieldEl) return null;

  const el = fieldEl ?? compEl;
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  const resource = compEl ? compEl.getAttribute('data-svadmin-resource') : null;
  const field = fieldEl ? fieldEl.getAttribute('data-svadmin-field') : null;
  const box: DevtoolsHoveredBox = {
    x: rect.left,
    y: rect.top,
    width: rect.width,
    height: rect.height,
    component: compEl?.getAttribute('data-svadmin-component') ?? 'Component',
  };
  if (resource !== null) box.resource = resource;
  if (field !== null) box.field = field;
  return box;
}

export function buildDevtoolsWritebackPayload(box: DevtoolsHoveredBox): {
  patchPayload: {
    resource: string | undefined;
    component: string;
    field: string | undefined;
  };
  structuredPrompt: string;
} {
  const prompt = box.field && box.resource
    ? `在 svadmin 中修改资源 '${box.resource}' 的 <${box.component}> 组件：为字段 '${box.field}' 定制显示与交互效果。`
    : box.resource
      ? `在 svadmin 中定制资源 '${box.resource}' 的 <${box.component}> 组件。`
      : `在 svadmin 中定制 <${box.component}> 组件。`;

  const patchPayload = {
    resource: box.resource,
    component: box.component,
    field: box.field,
  };
  const structuredPrompt = `${prompt}\n\n[SVADMIN_WRITEBACK_PATCH]\n${JSON.stringify(patchPayload, null, 2)}`;
  return { patchPayload, structuredPrompt };
}

export function collectDevtoolsCacheSnapshot(options: {
  queries: readonly {
    queryKey: readonly unknown[];
    queryHash: string;
    isStale(): boolean;
    state: {
      fetchStatus: string;
      status: string;
      fetchFailureCount: number;
      dataUpdatedAt: number;
      isInvalidated: boolean;
      data: unknown;
    };
  }[];
  mutations: readonly unknown[];
  queryTimings: ReadonlyMap<string, { startedAt?: number; duration?: number }>;
  triggers: ReadonlyMap<string, string>;
  now?: number;
}): {
  cacheDiagnostics: DevtoolsCacheDiagnostics;
  safeQueryDiagnostics: DevtoolsQueryDiagnostic[];
  inspectorRows: DevtoolsInspectorRow[];
} {
  const { queries, mutations, queryTimings, triggers, now = Date.now() } = options;
  const cacheDiagnostics: DevtoolsCacheDiagnostics = {
    queries: {
      total: queries.length,
      fetching: queries.filter((query) => query.state.fetchStatus === 'fetching').length,
      stale: queries.filter((query) => query.isStale()).length,
      errors: queries.filter((query) => query.state.status === 'error').length,
    },
    mutations: {
      total: mutations.length,
      pending: mutations.filter((mutation) => (mutation as { state: { status: string } }).state.status === 'pending').length,
      paused: mutations.filter((mutation) => (mutation as { state: { isPaused: boolean } }).state.isPaused).length,
      errors: mutations.filter((mutation) => (mutation as { state: { status: string } }).state.status === 'error').length,
    },
  };

  const safeQueryDiagnostics = queries.flatMap((query) => {
    const descriptor = parseQueryKey(query.queryKey);
    if (!descriptor) return [];
    const duration = queryTimings.get(query.queryHash)?.duration;
    return [{
      provider: descriptor.provider,
      resource: descriptor.kind === 'custom' ? '[custom]' : (descriptor.resource ?? '—'),
      operation: `${descriptor.kind}:${descriptor.action ?? 'call'}`,
      status: query.state.fetchStatus === 'fetching' ? 'fetching' : query.state.status,
      retries: query.state.fetchFailureCount,
      duration: duration === undefined ? '—' : `${duration}ms`,
      cacheAge: query.state.dataUpdatedAt > 0
        ? `${Math.max(0, Math.floor((now - query.state.dataUpdatedAt) / 1000))}s`
        : '—',
      invalidation: query.state.isInvalidated ? 'cache invalidation' : '—',
    }];
  });

  const queryRows: DevtoolsInspectorRow[] = queries.flatMap((query) => {
    const descriptor = parseQueryKey(query.queryKey);
    if (!descriptor) return [];
    const loose = query as typeof query & {
      meta?: unknown;
      options?: { meta?: unknown };
      observers?: readonly unknown[];
    };
    const attribution = componentSource(loose.meta ?? loose.options?.meta, loose.observers?.length ?? 0);
    const resource = descriptor.kind === 'custom' ? '[custom]' : (descriptor.resource ?? '—');
    const operation = `${descriptor.kind}:${descriptor.action ?? 'call'}`;
    return [{
      id: query.queryHash,
      kind: 'query' as const,
      provider: descriptor.provider,
      resource,
      operation,
      status: query.state.fetchStatus === 'fetching' ? 'fetching' : query.state.status,
      component: attribution.component,
      trigger: triggers.get(query.queryHash) ?? 'cache',
      source: attribution.source,
      requestSummary: redactValueSummary({ operation, resource }),
      responseSummary: redactValueSummary(query.state.data),
    }];
  });

  const mutationRows: DevtoolsInspectorRow[] = mutations.map((mutation, index) => {
    const loose = mutation as {
      mutationId?: number;
      options?: { meta?: unknown };
      state: { status: string; variables?: unknown; data?: unknown };
    };
    const attribution = componentSource(loose.options?.meta, 0);
    const id = `mutation:${loose.mutationId ?? index}`;
    return {
      id,
      kind: 'mutation' as const,
      provider: 'mutation',
      resource: '[mutation]',
      operation: 'mutation',
      status: loose.state.status,
      component: attribution.component,
      trigger: triggers.get(id) ?? 'mutation',
      source: attribution.source,
      requestSummary: redactValueSummary(loose.state.variables),
      responseSummary: redactValueSummary(loose.state.data),
    };
  });

  return {
    cacheDiagnostics,
    safeQueryDiagnostics,
    inspectorRows: [...queryRows, ...mutationRows],
  };
}

export function buildDataProviderSummaries(adminContext: AdminContextSnapshot): DevtoolsDataProviderSummary[] {
  const resources = adminContext.resources;
  try {
    return adminContext.getDataProviderNames().map((name) => {
      const provider = adminContext.getDataProvider(name);
      const capabilities = [
        provider.getMany || provider.createMany || provider.updateMany || provider.deleteMany ? 'bulk' : undefined,
        provider.custom ? 'custom' : undefined,
      ].filter((capability): capability is string => Boolean(capability));
      const resourceCount = resources.filter((resource) =>
        (resource.provider?.dataProviderName ?? resource.meta?.dataProviderName ?? 'default') === name,
      ).length;
      return {
        name,
        resourceCount,
        capabilities: capabilities.length > 0 ? capabilities.join(', ') : 'CRUD',
      };
    });
  } catch {
    return [];
  }
}

export function buildFrameworkProviderDiagnostics(adminContext: AdminContextSnapshot): DevtoolsProviderDiagnostic[] {
  const access = adminContext.accessControlProvider;
  const audit = adminContext.auditLogProvider;
  const notification = adminContext.notificationProvider;
  const chat = adminContext.chatProvider;
  const agent = adminContext.agentProvider;
  const live = adminContext.liveProvider;
  const task = adminContext.taskProvider;
  const auth = adminContext.authProvider;

  return [
    {
      name: 'Auth',
      configured: Boolean(auth),
      capabilities: auth
        ? [auth.getPermissions ? 'permissions' : undefined, auth.getRoles ? 'roles' : undefined]
            .filter((capability): capability is string => Boolean(capability))
            .join(', ') || 'identity'
        : 'not configured',
    },
    {
      name: 'Access control',
      configured: Boolean(access),
      capabilities: access?.options?.buttons?.enableAccessControl ? 'button checks enabled' : access ? 'policy checks' : 'not configured',
    },
    {
      name: 'Live',
      configured: Boolean(live),
      capabilities: live
        ? ['subscribe', live.publish ? 'publish' : undefined, live.unsubscribe ? 'unsubscribe' : undefined]
            .filter((capability): capability is string => Boolean(capability))
            .join(', ')
        : 'not configured',
    },
    {
      name: 'Audit',
      configured: Boolean(audit),
      capabilities: audit ? 'create, get' : 'not configured',
    },
    {
      name: 'Notification',
      configured: Boolean(notification),
      capabilities: notification ? 'open, close' : 'built-in toast fallback',
    },
    {
      name: 'Chat',
      configured: Boolean(chat),
      capabilities: chat ? 'message stream' : 'not configured',
    },
    {
      name: 'Agent',
      configured: Boolean(agent),
      capabilities: agent ? `${agent.tools?.length ?? 0} tools (names hidden)` : 'not configured',
    },
    {
      name: 'Task',
      configured: Boolean(task),
      capabilities: task
        ? [task.list ? 'list' : undefined, task.subscribe ? 'subscribe' : undefined, task.retry ? 'retry' : undefined, task.cancel ? 'cancel' : undefined]
            .filter((capability): capability is string => Boolean(capability))
            .join(', ') || 'submit, get'
        : 'not configured',
    },
    {
      name: 'Tenant',
      configured: Boolean(adminContext.tenant),
      capabilities: adminContext.tenant ? 'tree scoped (identifier hidden)' : 'not configured',
    },
  ];
}

export interface DevtoolsLiveWritebackRequest {
  file: string;
  target: string;
  replacement: string;
  dryRun?: boolean;
  patch?: Record<string, unknown>;
  agentPrompt?: string;
}

export interface DevtoolsLiveWritebackResponse {
  ok: boolean;
  applied: boolean;
  dryRun: boolean;
  changed: boolean;
  file?: string;
  preview?: string;
  error?: string;
  fallbackToClipboard?: boolean;
}

export async function sendDevtoolsWriteback(
  request: DevtoolsLiveWritebackRequest,
  fetchImpl: typeof fetch | undefined = typeof fetch === 'function' ? fetch : undefined,
): Promise<DevtoolsLiveWritebackResponse> {
  if (!fetchImpl) {
    return { ok: false, applied: false, dryRun: Boolean(request.dryRun), changed: false, fallbackToClipboard: true, error: 'Fetch unavailable' };
  }
  try {
    const res = await fetchImpl('/__svadmin_devtools/writeback', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        marker: '[SVADMIN_WRITEBACK_PATCH]',
        file: request.file,
        target: request.target,
        replacement: request.replacement,
        dryRun: Boolean(request.dryRun),
        ...(request.patch ? { patch: JSON.stringify(request.patch) } : {}),
        ...(request.agentPrompt ? { agentPrompt: request.agentPrompt } : {}),
      }),
    });
    const data = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (!res.ok) {
      return {
        ok: false,
        applied: false,
        dryRun: Boolean(request.dryRun),
        changed: false,
        fallbackToClipboard: res.status === 404,
        error: typeof data?.['error'] === 'string' ? data['error'] : `HTTP ${res.status}`,
      };
    }
    return {
      ok: true,
      applied: Boolean(data?.['applied']),
      dryRun: Boolean(data?.['dryRun'] ?? request.dryRun),
      changed: Boolean(data?.['changed']),
      ...(typeof data?.['file'] === 'string' ? { file: data['file'] } : {}),
      ...(typeof data?.['preview'] === 'string' ? { preview: data['preview'] } : {}),
    };
  } catch (err) {
    return {
      ok: false,
      applied: false,
      dryRun: Boolean(request.dryRun),
      changed: false,
      fallbackToClipboard: true,
      error: err instanceof Error ? err.message : 'Writeback failed',
    };
  }
}
