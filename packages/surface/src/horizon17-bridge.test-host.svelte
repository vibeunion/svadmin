<script lang="ts">
  import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
  import SurfaceQueryProbe from './horizon17-query-probe.test-host.svelte';
  import { defineSurfaceCatalog } from './render-catalog.js';
  import { createRichSurfaceCatalog } from './rich.js';
  import { Type } from 'typebox';
  import type { OpenUIToolProvider } from './openui-multiturn.js';
  import type { SurfacePolicy } from './types.js';

  interface Props {
    readonly dsl: string;
    readonly rootName?: string | undefined;
    readonly policy: SurfacePolicy;
    readonly toolProvider?: OpenUIToolProvider | undefined;
    readonly useCustomSnippets?: boolean | undefined;
  }

  let {
    dsl,
    rootName,
    policy,
    toolProvider,
    useCustomSnippets = true,
  }: Props = $props();

  let bridgeRef = $state<{
    retryQuery: (id: string) => Promise<void>;
    retryAllQueries: () => Promise<void>;
  } | null>(null);

  const baseCatalog = createRichSurfaceCatalog();
  const probeCatalog = defineSurfaceCatalog({
    ...baseCatalog,
    widgets: [
      ...baseCatalog.widgets,
      {
        type: 'query-probe',
        dataKind: 'none',
        description: 'Test widget reading useSurfaceQueryState context',
        propsSchema: Type.Object({ label: Type.String() }, { additionalProperties: false }),
        component: SurfaceQueryProbe,
      },
    ],
  });

  export async function triggerRetryAll(): Promise<void> {
    await bridgeRef?.retryAllQueries();
  }
</script>

{#if useCustomSnippets}
  <LiveOpenUISurfaceBridge
    bind:this={bridgeRef}
    {dsl}
    {...(rootName ? { rootName } : {})}
    {policy}
    catalog={probeCatalog}
    {...(toolProvider ? { toolProvider } : {})}
  >
    {#snippet queryLoading({ loadingQueries, isRetrying })}
      <div data-testid="custom-query-loading">
        {isRetrying ? 'retrying' : 'loading'}:{loadingQueries.map((q) => q.id).join(',')}
      </div>
    {/snippet}
    {#snippet queryError({ failedQueries, retryAll })}
      <div data-testid="custom-query-error">
        <span>failed:{failedQueries.map((q) => `${q.id}:${q.error ?? ''}`).join('|')}</span>
        <button type="button" data-testid="custom-retry-all-btn" onclick={() => void retryAll()}>Retry All</button>
      </div>
    {/snippet}
  </LiveOpenUISurfaceBridge>
{:else}
  <LiveOpenUISurfaceBridge
    bind:this={bridgeRef}
    {dsl}
    {...(rootName ? { rootName } : {})}
    {policy}
    catalog={probeCatalog}
    {...(toolProvider ? { toolProvider } : {})}
    showQueryLoadingBanner={true}
  />
{/if}
