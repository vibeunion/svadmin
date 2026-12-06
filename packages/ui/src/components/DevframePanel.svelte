<script lang="ts">
  import { onMount } from 'svelte';
  import { DEVTOOLS_CHANNEL } from '@vibeunion/devtools-devframe';
  import {
    type DevtoolsCacheMutation,
    type DevtoolsQuerySelector,
    type SvadminDevtoolsSnapshot,
  } from '../devtools-bridge.js';

  interface DevframePanelChannel {
    readonly status: string;
    readonly events: {
      on(event: string, listener: () => void): unknown;
    };
    call(method: 'getSnapshot'): Promise<SvadminDevtoolsSnapshot | null>;
    call(
      method: 'cacheAction',
      params: { action: DevtoolsCacheMutation; selector?: DevtoolsQuerySelector },
    ): Promise<unknown>;
    close(): void;
  }

  interface DevframeChannelModule {
    connectPanelChannel?: (options: {
      name: string;
      functions: Record<string, never>;
    }) => DevframePanelChannel;
  }

  function isDevframeChannelModule(value: unknown): value is DevframeChannelModule {
    return typeof value === 'object' && value !== null;
  }

  let channel = $state<DevframePanelChannel | null>(null);
  let snapshot = $state<SvadminDevtoolsSnapshot | null>(null);
  let status = $state('connecting');
  let busy = $state(false);
  let selectedProvider = $state('');
  let selectedResource = $state('');
  let selectedOperation = $state('');

  const selector = $derived<DevtoolsQuerySelector>({
    ...(selectedProvider ? { provider: selectedProvider } : {}),
    ...(selectedResource ? { resource: selectedResource } : {}),
    ...(selectedOperation ? { operation: selectedOperation } : {}),
  });

  async function run(action: DevtoolsCacheMutation, selector?: DevtoolsQuerySelector): Promise<void> {
    if (!channel || !snapshot) return;
    busy = true;
    try {
      await channel.call('cacheAction', {
        action,
        ...(selector && Object.keys(selector).length > 0 ? { selector } : {}),
      });
      snapshot = await channel.call('getSnapshot');
    } finally {
      busy = false;
    }
  }

  onMount(() => {
    let cancelled = false;
    let activeChannel: DevframePanelChannel | null = null;
    // 可选 devframe 通信通道仅在挂载时动态加载
    import('devframe/in-page-channel')
      .then((pkg) => {
        if (cancelled) return;
        if (!isDevframeChannelModule(pkg) || typeof pkg.connectPanelChannel !== 'function') {
          status = 'unavailable';
          return;
        }
        const nextChannel = pkg.connectPanelChannel({
          name: DEVTOOLS_CHANNEL,
          functions: {},
        });
        activeChannel = nextChannel;
        channel = nextChannel;
        status = nextChannel.status;
        const onStatus = () => {
          status = nextChannel.status;
          if (nextChannel.status === 'connected') {
            void nextChannel.call('getSnapshot').then((next) => { snapshot = next; });
          }
        };
        nextChannel.events.on('status:updated', onStatus);
        onStatus();
      })
      .catch(() => {
        if (!cancelled) status = 'unavailable';
      });
    return () => {
      cancelled = true;
      activeChannel?.close();
    };
  });

  function unique(values: string[]): string[] {
    return [...new Set(values)].sort();
  }
</script>

<section aria-label="svadmin Devframe panel">
  <header>
    <strong>svadmin DevTools</strong>
    <span>{status}</span>
  </header>

  {#if snapshot}
    <dl>
      <div><dt>Route</dt><dd>{snapshot.route}</dd></div>
      <div><dt>Resources</dt><dd>{snapshot.resourceCount}</dd></div>
      <div><dt>Queries</dt><dd>{snapshot.cache.queries.total}</dd></div>
      <div><dt>Mutations</dt><dd>{snapshot.cache.mutations.total}</dd></div>
    </dl>
    <div>
      <label>
        Provider
        <select bind:value={selectedProvider}>
          <option value="">All</option>
          {#each unique(snapshot.queries.map((query) => query.provider)) as provider (provider)}
            <option value={provider}>{provider}</option>
          {/each}
        </select>
      </label>
      <label>
        Resource
        <select bind:value={selectedResource}>
          <option value="">All</option>
          {#each unique(snapshot.queries.map((query) => query.resource)) as resource (resource)}
            <option value={resource}>{resource}</option>
          {/each}
        </select>
      </label>
      <label>
        Operation
        <select bind:value={selectedOperation}>
          <option value="">All</option>
          {#each unique(snapshot.queries.map((query) => query.operation)) as operation (operation)}
            <option value={operation}>{operation}</option>
          {/each}
        </select>
      </label>
    </div>
    {#if snapshot.queries.length > 0}
      <ul>
        {#each snapshot.queries as query (`${query.provider}:${query.resource}:${query.operation}`)}
          <li>
            <strong>{query.provider} / {query.resource}</strong>
            <span>{query.operation} · {query.status} · {query.duration}</span>
          </li>
        {/each}
      </ul>
    {/if}
    <div>
      <button type="button" disabled={busy} onclick={() => run('invalidate', selector)}>Invalidate</button>
      <button type="button" disabled={busy} onclick={() => run('refetch', selector)}>Refetch</button>
      <button type="button" disabled={busy} onclick={() => run('cancel', selector)}>Cancel</button>
      <button type="button" disabled={busy} onclick={() => run('reset', selector)}>Reset</button>
      <button type="button" disabled={busy} onclick={() => run('remove', selector)}>Remove</button>
      <button type="button" disabled={busy} onclick={() => run('clear')}>Clear cache</button>
      <button type="button" disabled={busy} onclick={() => run('clearMutations')}>Clear mutations</button>
    </div>
  {:else}
    <p>Waiting for an svadmin page.</p>
  {/if}
</section>
