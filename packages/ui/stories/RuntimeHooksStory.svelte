<script lang="ts">
  import {
    canAccess,
    createRouteTabs,
    provideAccess,
    provideInitialState,
    provideModels,
    useAccess,
    useModel,
    useModelValue,
    usePagination,
    useRequest,
  } from '@svadmin/core';
  import { Badge } from '../src/components/ui/badge/index.js';
  import { Button } from '../src/components/ui/button/index.js';

  let { kind = 'request-pagination' }: { kind?: 'request-pagination' | 'models-access-tabs' } = $props();

  const initialState = provideInitialState(
    () => ({ operator: 'Ada Lovelace', role: 'admin', org: 'Northstar' }),
    { operator: 'Ada Lovelace', role: 'admin', org: 'Northstar' },
  );

  let modelState = $state({ count: 3, env: 'staging' });
  provideModels({
    metrics: () => ({
      get count() { return modelState.count; },
      get env() { return modelState.env; },
      increment() { modelState.count += 1; },
      toggleEnv() { modelState.env = modelState.env === 'staging' ? 'production' : 'staging'; },
    }),
  });

  provideAccess((init: { role?: string } | undefined) => ({
    canPublish: init?.role === 'admin',
    canDeleteProduction: (ctx?: Record<string, unknown>) => ctx?.['env'] !== 'production',
  }));

  const metricsModel = useModel<{ count: number; env: string; increment: () => void; toggleEnv: () => void }>('metrics');
  const countBox = useModelValue<{ count: number }, number>('metrics', (m) => m.count);
  const access = useAccess<{ canPublish: boolean; canDeleteProduction: (ctx?: Record<string, unknown>) => boolean }>();

  const tabs = createRouteTabs({
    homePath: '/',
    homeTitle: 'Overview',
    maxTabs: 6,
  });

  const serviceStatus = useRequest(
    async (cluster: string) => ({
      cluster,
      latencyMs: cluster === 'eu-central' ? 38 : 24,
      healthy: true,
    }),
    {
      defaultParams: ['us-west-2'],
      initialData: { cluster: 'us-west-2', latencyMs: 24, healthy: true },
      manual: true,
    },
  );

  const pagedLogs = usePagination(
    async ({ current, pageSize }) => {
      const total = 12;
      const start = (current - 1) * pageSize;
      const list = Array.from({ length: Math.min(pageSize, Math.max(0, total - start)) }, (_, i) => ({
        id: `EVT-${start + i + 1}`,
        message: `Audit checkpoint #${start + i + 1}`,
      }));
      return { list, total };
    },
    {
      defaultPageSize: 3,
      manual: true,
      initialData: {
        list: [
          { id: 'EVT-1', message: 'Audit checkpoint #1' },
          { id: 'EVT-2', message: 'Audit checkpoint #2' },
          { id: 'EVT-3', message: 'Audit checkpoint #3' },
        ],
        total: 12,
      },
    },
  );
</script>

{#if kind === 'request-pagination'}
  <div class="grid gap-4 md:grid-cols-2" data-story="runtime-request-pagination">
    <section class="rounded-lg border border-border bg-card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">useRequest</h3>
        <Badge variant="outline">{serviceStatus.loading ? 'Loading' : 'Ready'}</Badge>
      </div>
      <div class="text-xs text-muted-foreground">
        Cluster: <strong>{serviceStatus.data?.cluster}</strong> · Latency: <strong>{serviceStatus.data?.latencyMs} ms</strong>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button type="button" size="sm" onclick={() => serviceStatus.run('eu-central')}>
          Probe eu-central
        </Button>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onclick={() => serviceStatus.mutate((prev) => (prev ? { ...prev, latencyMs: 99 } : prev))}
        >
          Optimistic Mutate
        </Button>
        <Button type="button" size="sm" variant="ghost" onclick={() => serviceStatus.rollback()}>
          Rollback
        </Button>
      </div>
    </section>

    <section class="rounded-lg border border-border bg-card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">usePagination</h3>
        <span class="text-xs text-muted-foreground">
          Page {pagedLogs.pagination.current} / {Math.max(1, pagedLogs.pagination.totalPage)}
        </span>
      </div>
      <ul class="space-y-1 text-xs">
        {#each pagedLogs.data?.list ?? [] as row (row.id)}
          <li class="rounded border border-border/60 px-2.5 py-1.5 flex justify-between">
            <span>{row.id}</span>
            <span class="text-muted-foreground">{row.message}</span>
          </li>
        {/each}
      </ul>
      <div class="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={pagedLogs.pagination.current <= 1}
          onclick={() => pagedLogs.pagination.changeCurrent(pagedLogs.pagination.current - 1)}
        >
          Prev
        </Button>
        <Button
          type="button"
          size="sm"
          onclick={() => pagedLogs.pagination.changeCurrent(pagedLogs.pagination.current + 1)}
        >
          Next Page
        </Button>
      </div>
    </section>
  </div>
{:else}
  <div class="grid gap-4 md:grid-cols-2" data-story="runtime-models-access-tabs">
    <section class="rounded-lg border border-border bg-card p-4 space-y-3">
      <h3 class="text-sm font-semibold">InitialState, Models & Access</h3>
      <div class="text-xs space-y-1">
        <div>Operator: <strong>{initialState.initialState?.operator}</strong> ({initialState.initialState?.org})</div>
        <div>Model count: <strong>{countBox.value}</strong> · Env: <strong>{metricsModel.env}</strong></div>
        <div>
          canPublish: <strong>{String(access.canPublish)}</strong> · canDeleteProduction:
          <strong>{String(canAccess(access, 'canDeleteProduction', { env: metricsModel.env }))}</strong>
        </div>
      </div>
      <div class="flex flex-wrap gap-2">
        <Button type="button" size="sm" onclick={() => metricsModel.increment()}>Increment Model</Button>
        <Button type="button" size="sm" variant="outline" onclick={() => metricsModel.toggleEnv()}>Toggle Env</Button>
      </div>
    </section>

    <section class="rounded-lg border border-border bg-card p-4 space-y-3">
      <div class="flex items-center justify-between">
        <h3 class="text-sm font-semibold">createRouteTabs</h3>
        <Badge variant="secondary">{tabs.tabs.length} tabs</Badge>
      </div>
      <div class="flex flex-wrap gap-1.5" role="tablist" aria-label="Route tabs">
        {#each tabs.tabs as tab (tab.key)}
          <div class="inline-flex items-center gap-1 rounded border border-border px-2 py-1 text-xs">
            <button
              type="button"
              role="tab"
              aria-selected={tabs.activeKey === tab.key}
              class="font-medium"
              onclick={() => tabs.setActive(tab.key)}
            >
              {tab.title}
            </button>
            {#if tab.closable !== false}
              <button type="button" aria-label={`Close ${tab.title}`} onclick={() => tabs.close(tab.key)}>×</button>
            {/if}
          </div>
        {/each}
      </div>
      <div class="flex gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onclick={() => tabs.open({ path: `/orders/${tabs.tabs.length}`, title: `Order #${tabs.tabs.length}` })}
        >
          Open Tab
        </Button>
        <Button type="button" size="sm" variant="ghost" onclick={() => { void tabs.closeAll(); }}>
          Close Closable
        </Button>
      </div>
    </section>
  </div>
{/if}
