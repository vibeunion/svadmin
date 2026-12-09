<script lang="ts">
  import { onMount } from 'svelte';
  import { DEV } from 'esm-env';
  import { SvelteMap } from 'svelte/reactivity';
  import { fade, fly } from 'svelte/transition';
  import { useQueryClient } from '@tanstack/svelte-query';
  import {
    captureAdminContext,
    getColorTheme,
    getTheme,
    parseQueryKey,
    useAccess,
    useModel,
  } from '@svadmin/core';
  import {
    buildAdminDiagnostics,
  } from '@svadmin/devtools';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    attachSvadminDevtoolsQueryClient,
    installSvadminDevtoolsBridge,
    publishSvadminDevtoolsSnapshot,
    runSvadminDevtoolsCacheAction,
  } from '../devtools-bridge.js';
  import {
    filterInspectorRows,
    type DevtoolsInspectorRow,
    type DevtoolsTimelineEntry,
  } from '../devtools-inspector.js';
  import {
    buildDataProviderSummaries,
    buildDevtoolsWritebackPayload,
    buildFrameworkProviderDiagnostics,
    collectDevtoolsCacheSnapshot,
    inspectTargetComponentBox,
    sendDevtoolsWriteback,
    type DevtoolsHoveredBox,
  } from './devtools-helpers.js';

  import TooltipButton from './TooltipButton.svelte';
  import * as Tabs from './ui/tabs/index.js';
  import { Badge } from './ui/badge/index.js';
  import { ScrollArea } from './ui/scroll-area/index.js';
  import { Separator } from './ui/separator/index.js';
  import { X, Bug, ChevronDown, ChevronUp, Wand2, Crosshair, Check } from '@lucide/svelte';
  import InferencerPanel from './InferencerPanel.svelte';
  import DevToolsAccessPanel from './devtools/DevToolsAccessPanel.svelte';
  import DevToolsTokenPanel from './devtools/DevToolsTokenPanel.svelte';
  import DevToolsNetworkPanel from './devtools/DevToolsNetworkPanel.svelte';
  import DevToolsRoutePanel from './devtools/DevToolsRoutePanel.svelte';
  import DevToolsStatePanel from './devtools/DevToolsStatePanel.svelte';
  import DevToolsDiagnosticsPanel from './devtools/DevToolsDiagnosticsPanel.svelte';
  import { createDevtoolsDiagnosticsController } from './devtools/devtools-diagnostics.svelte.js';
  import { attachFetchInterceptor, type DevtoolsHttpRequestEntry } from './devtools/devtools-fetch-interceptor.js';
  import { getDevtoolsMessages, isDevtoolsRtl } from './devtools/devtools-i18n.js';

  import type {
    DevtoolsCacheDiagnostics,
    DevtoolsQueryDiagnostic,
  } from '../devtools-bridge.js';

  const EMPTY_CACHE_DIAGNOSTICS: DevtoolsCacheDiagnostics = {
    queries: { total: 0, fetching: 0, stale: 0, errors: 0 },
    mutations: { total: 0, pending: 0, paused: 0, errors: 0 },
  };

  let { docked = false, enabled = DEV }: { docked?: boolean; enabled?: boolean } = $props();
  const isDev = $derived(Boolean(enabled));
  const i18n = useTranslation();
  const queryClient = useQueryClient();
  const adminContext = captureAdminContext();
  const accessMap = useAccess();
  const initialStateCtrl = useModel<{
    initialState?: unknown;
    loading?: boolean;
    error?: unknown;
    refresh?: () => Promise<unknown>;
  }>('@@initialState');
  const msg = $derived(getDevtoolsMessages(i18n.locale));
  const isRtl = $derived(isDevtoolsRtl(i18n.locale));

  let inspecting = $state(false);
  let hoveredBox = $state<DevtoolsHoveredBox | null>(null);
  let lastInspected = $state<{
    box: DevtoolsHoveredBox;
    patchPayload: { resource: string | undefined; component: string; field: string | undefined };
    structuredPrompt: string;
  } | null>(null);
  let writebackFile = $state('');
  let writebackTarget = $state('');
  let writebackReplacement = $state('');
  let writebackBusy = $state(false);
  let writebackStatus = $state<string | null>(null);
  let writebackPreview = $state<string | null>(null);
  let toastMessage = $state<string | null>(null);
  let visible = $state(false);
  let collapsed = $state(false);
  let cacheDiagnostics = $state.raw<DevtoolsCacheDiagnostics>(EMPTY_CACHE_DIAGNOSTICS);
  let safeQueryDiagnostics = $state.raw<DevtoolsQueryDiagnostic[]>([]);
  let invalidations = $state.raw<Array<{ at: number; provider: string; resource: string; operation: string }>>([]);
  let inspectorRows = $state.raw<DevtoolsInspectorRow[]>([]);
  let timeline = $state.raw<DevtoolsTimelineEntry[]>([]);
  let httpRequests = $state.raw<DevtoolsHttpRequestEntry[]>([]);
  let filterText = $state('');
  let filterKind = $state<'all' | 'query' | 'mutation'>('all');
  let filterResource = $state('all');
  let filterStatus = $state('all');
  let filterComponent = $state('');
  const queryTimings = new SvelteMap<string, { startedAt?: number; duration?: number }>();
  const triggers = new Map<string, string>();
  const diagnosticsController = createDevtoolsDiagnosticsController();

  function pushTimeline(entry: DevtoolsTimelineEntry) {
    timeline = [entry, ...timeline].slice(0, 24);
  }

  async function replayRow(row: DevtoolsInspectorRow) {
    if (row.kind !== 'query') return;
    triggers.set(row.id, 'devtools-replay');
    pushTimeline({
      at: Date.now(),
      kind: 'query',
      resource: row.resource,
      operation: row.operation,
      status: 'refetch',
      trigger: 'devtools-replay',
      source: 'devtools',
    });
    try {
      await runSvadminDevtoolsCacheAction({
        action: 'refetch',
        selector: {
          provider: row.provider,
          ...(row.resource === '—' || row.resource === '[custom]' || row.resource === '[mutation]' ? {} : { resource: row.resource }),
          operation: row.operation,
        },
      });
    } catch {
      pushTimeline({
        at: Date.now(),
        kind: 'query',
        resource: row.resource,
        operation: row.operation,
        status: 'error',
        trigger: 'devtools-replay',
        source: 'devtools',
      });
    }
  }

  function toggle() {
    visible = !visible;
  }

  function showToast(msg: string) {
    toastMessage = msg;
    setTimeout(() => {
      if (toastMessage === msg) toastMessage = null;
    }, 2500);
  }

  function toggleInspector() {
    inspecting = !inspecting;
    if (!inspecting) hoveredBox = null;
  }

  function handleDocumentMouseMove(event: MouseEvent) {
    if (!inspecting) return;
    const nextBox = inspectTargetComponentBox(event.target as HTMLElement | null);
    if (nextBox) hoveredBox = nextBox;
    else if (!(event.target as HTMLElement | null)?.closest('.svadmin-devtools-container, [data-svadmin-inspector-overlay]')) {
      hoveredBox = null;
    }
  }

  function handleDocumentClick(event: MouseEvent) {
    if (!inspecting || !hoveredBox) return;
    const target = event.target as HTMLElement | null;
    if (target?.closest('.svadmin-devtools-container') || target?.closest('[data-svadmin-inspector-overlay]')) return;

    event.preventDefault();
    event.stopPropagation();

    const { patchPayload, structuredPrompt } = buildDevtoolsWritebackPayload(hoveredBox);
    lastInspected = { box: hoveredBox, patchPayload, structuredPrompt };
    writebackStatus = null;
    writebackPreview = null;

    if (navigator?.clipboard?.writeText) {
      void navigator.clipboard.writeText(structuredPrompt);
    }

    if (typeof window !== 'undefined') {
      window.dispatchEvent(
        new CustomEvent('svadmin:vibe-inspect', {
          detail: { ...hoveredBox, prompt: structuredPrompt, patch: patchPayload },
        }),
      );
      window.dispatchEvent(
        new CustomEvent('svadmin:vibe-patch', {
          detail: { patch: patchPayload, prompt: structuredPrompt },
        }),
      );
    }

    showToast(msg.inspectCopied);
    inspecting = false;
    hoveredBox = null;
  }

  async function submitLiveWriteback(dryRun: boolean): Promise<void> {
    if (!lastInspected) return;
    writebackBusy = true;
    const res = await sendDevtoolsWriteback({
      file: writebackFile.trim(),
      target: writebackTarget,
      replacement: writebackReplacement,
      dryRun,
      patch: lastInspected.patchPayload,
      agentPrompt: lastInspected.structuredPrompt,
    });
    writebackBusy = false;
    if (res.ok) {
      writebackStatus = dryRun ? (res.changed ? 'Dry run: preview ready' : 'Dry run: no changes') : (res.applied ? 'Writeback applied' : 'No changes');
      writebackPreview = res.preview ?? null;
      showToast(writebackStatus);
    } else {
      if (res.fallbackToClipboard && navigator?.clipboard?.writeText) {
        void navigator.clipboard.writeText(lastInspected.structuredPrompt);
      }
      writebackStatus = res.error ?? 'Writeback unavailable (copied prompt fallback)';
      writebackPreview = null;
      showToast(writebackStatus);
    }
  }

  function handleKeydown(event: KeyboardEvent) {
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'd') {
      event.preventDefault();
      toggle();
    }
    if (event.ctrlKey && event.shiftKey && event.key.toLowerCase() === 'x') {
      event.preventDefault();
      toggleInspector();
    }
    if (event.key === 'Escape' && inspecting) {
      inspecting = false;
      hoveredBox = null;
    }
  }

  function refreshCacheDiagnostics() {
    const snapshot = collectDevtoolsCacheSnapshot({
      queries: queryClient.getQueryCache().getAll(),
      mutations: queryClient.getMutationCache().getAll(),
      queryTimings,
      triggers,
    });
    cacheDiagnostics = snapshot.cacheDiagnostics;
    safeQueryDiagnostics = snapshot.safeQueryDiagnostics;
    inspectorRows = snapshot.inspectorRows;
  }

  const filteredInspectorRows = $derived(filterInspectorRows(inspectorRows, {
    text: filterText,
    kind: filterKind,
    resource: filterResource,
    status: filterStatus,
    component: filterComponent,
  }));
  const inspectorResources = $derived(['all', ...new Set(inspectorRows.map((row) => row.resource))]);

  onMount(() => {
    if (!isDev) return;
    attachSvadminDevtoolsQueryClient(queryClient);
    installSvadminDevtoolsBridge();
    refreshCacheDiagnostics();
    const detachDiagnostics = diagnosticsController.attach({ queryClient });
    const detachFetch = attachFetchInterceptor({
      onRecord: (entry) => {
        httpRequests = [entry, ...httpRequests].slice(0, 50);
      },
    });
    const unsubscribeQueries = queryClient.getQueryCache().subscribe((event) => {
      // Observer events arrive in pairs during component rerenders. Refreshing diagnostics triggers another render,
      // so respond only to events that actually change cached content or request state.
      if (event.type.startsWith('observer')) return;
      if (event.type === 'removed') {
        queryTimings.delete(event.query.queryHash);
      } else if (event.type === 'updated') {
        const current = queryTimings.get(event.query.queryHash) ?? {};
        if (event.action.type === 'fetch') {
          queryTimings.set(event.query.queryHash, { startedAt: Date.now() });
        } else if ((event.action.type === 'success' || event.action.type === 'error') && current.startedAt !== undefined) {
          queryTimings.set(event.query.queryHash, {
            duration: Math.max(0, Date.now() - current.startedAt),
          });
        } else if (event.action.type === 'invalidate') {
          const descriptor = parseQueryKey(event.query.queryKey);
          if (descriptor) {
            invalidations = [{
              at: Date.now(),
              provider: descriptor.provider,
              resource: descriptor.kind === 'custom' ? '[custom]' : (descriptor.resource ?? '—'),
              operation: `${descriptor.kind}:${descriptor.action ?? 'call'}`,
            }, ...invalidations].slice(0, 8);
          }
        }
        const descriptor = parseQueryKey(event.query.queryKey);
        if (descriptor) {
          const trigger = event.action.type;
          triggers.set(event.query.queryHash, trigger);
          pushTimeline({
            at: Date.now(),
            kind: 'query',
            resource: descriptor.kind === 'custom' ? '[custom]' : (descriptor.resource ?? '—'),
            operation: `${descriptor.kind}:${descriptor.action ?? 'call'}`,
            status: event.query.state.fetchStatus === 'fetching' ? 'fetching' : event.query.state.status,
            trigger,
            source: 'query-cache',
          });
        }
      }
      refreshCacheDiagnostics();
    });
    const unsubscribeMutations = queryClient.getMutationCache().subscribe(refreshCacheDiagnostics);
    return () => {
      detachDiagnostics();
      detachFetch();
      unsubscribeQueries();
      unsubscribeMutations();
    };
  });

  const resources = $derived(adminContext.resources);
  const path = $derived(adminContext.currentPath());
  const theme = $derived(getTheme());
  const colorTheme = $derived(getColorTheme());
  const locale = $derived(i18n.locale);
  const appDiagnostics = $derived(buildAdminDiagnostics({
    providers: adminContext.providerBundle,
    resources,
    basePath: path,
  }));
  const selfHealingErrorCount = $derived(
    diagnosticsController.errorCount +
      appDiagnostics.snapshot.diagnostics.filter((item) => item.severity === 'error').length,
  );
  const overallHealthStatus = $derived(
    selfHealingErrorCount > 0 ? 'error' : appDiagnostics.health.status,
  );

  const dataProviders = $derived(buildDataProviderSummaries(adminContext));

  const frameworkProviders = $derived(buildFrameworkProviderDiagnostics(adminContext));

  $effect(() => {
    if (!isDev) return;
    publishSvadminDevtoolsSnapshot({
      version: 1,
      environment: 'development',
      route: path,
      locale,
      theme,
      colorTheme,
      resourceCount: resources.length,
      providers: frameworkProviders,
      cache: cacheDiagnostics,
      queries: safeQueryDiagnostics,
    });
  });
</script>

<svelte:window
  onkeydown={isDev ? handleKeydown : undefined}
  onmousemove={isDev && inspecting ? handleDocumentMouseMove : undefined}
  onclickcapture={isDev && inspecting ? handleDocumentClick : undefined}
/>

{#if isDev}
  {#if inspecting && hoveredBox}
    <div
      data-svadmin-inspector-overlay
      class="pointer-events-none fixed z-[999999] border-2 border-dashed border-primary bg-primary/10 transition-all duration-75"
      style="left: {hoveredBox.x}px; top: {hoveredBox.y}px; width: {hoveredBox.width}px; height: {hoveredBox.height}px;"
    >
      <div class="absolute -top-7 left-0 flex items-center gap-1 rounded bg-primary px-2 py-0.5 text-xs font-mono font-medium text-primary-foreground shadow">
        <span>&lt;{hoveredBox.component}&gt;</span>
        {#if hoveredBox.resource}
          <span class="opacity-80">res: {hoveredBox.resource}</span>
        {/if}
        {#if hoveredBox.field}
          <span class="opacity-80">field: {hoveredBox.field}</span>
        {/if}
        <span class="ms-1 text-[10px] opacity-75">{msg.inspectHint}</span>
      </div>
    </div>
  {/if}

  {#if toastMessage}
    <div
      in:fly={{ y: 20, duration: 150 }}
      out:fade={{ duration: 150 }}
      class="fixed bottom-16 end-6 z-[999999] flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground shadow-lg"
    >
      <Check class="h-4 w-4" />
      <span>{toastMessage}</span>
    </div>
  {/if}

  {#if visible}
    <div
      dir={isRtl ? 'rtl' : 'ltr'}
      class="fixed bottom-0 end-4 z-[9999] w-[560px] max-w-[95vw] rounded-t-md border border-b-0 bg-card shadow-[var(--shadow-overlay)] text-[0.8125rem] overflow-hidden"
      class:svadmin-devtools--collapsed-width={collapsed}
      class:svadmin-devtools--collapsed-min-width={collapsed}
      transition:fly={{ y: 400, duration: 300 }}
    >
      <div class="flex items-center justify-between px-3 py-2 bg-muted border-b">
        <div class="flex items-center gap-1.5 font-semibold text-xs uppercase tracking-wider text-foreground">
          <Bug class="h-4 w-4" />
          <span>{msg.title}</span>
          <Badge variant={overallHealthStatus === 'error' ? 'destructive' : overallHealthStatus === 'warning' ? 'outline' : 'secondary'}>
            {overallHealthStatus}
          </Badge>
        </div>
        <div class="flex gap-1">
          <TooltipButton
            tooltip={inspecting ? msg.inspectStop : msg.inspectStart}
            variant={inspecting ? 'default' : 'ghost'}
            size="icon"
            class="h-6 w-6 {inspecting ? 'bg-primary text-primary-foreground' : ''}"
            onclick={toggleInspector}
          >
            <Crosshair class="h-3.5 w-3.5" />
          </TooltipButton>
          <TooltipButton tooltip={collapsed ? i18n.t('common.expand') : i18n.t('common.collapse')} variant="ghost" size="icon" class="h-6 w-6" onclick={() => collapsed = !collapsed}>
            {#if collapsed}
              <ChevronUp class="h-3.5 w-3.5" />
            {:else}
              <ChevronDown class="h-3.5 w-3.5" />
            {/if}
          </TooltipButton>
          <TooltipButton tooltip={i18n.t('common.close')} variant="ghost" size="icon" class="h-6 w-6" onclick={toggle}>
            <X class="h-3.5 w-3.5" />
          </TooltipButton>
        </div>
      </div>

      {#if !collapsed}
        {#if lastInspected}
          <div class="border-b bg-muted/30 px-3 py-2 space-y-1.5 text-xs" data-testid="devtools-live-writeback">
            <div class="flex items-center justify-between gap-2">
              <span class="font-mono font-medium text-foreground">
                &lt;{lastInspected.box.component}&gt;{lastInspected.box.resource ? ` · ${lastInspected.box.resource}` : ''}{lastInspected.box.field ? `.${lastInspected.box.field}` : ''}
              </span>
              <button type="button" class="text-[0.6875rem] text-muted-foreground hover:text-foreground" onclick={() => { lastInspected = null; writebackStatus = null; writebackPreview = null; }}>
                {i18n.t('common.close')}
              </button>
            </div>
            <div class="grid gap-1.5 sm:grid-cols-3">
              <input class="h-7 rounded border bg-background px-2 font-mono text-[0.6875rem]" placeholder="relative/file.svelte" data-testid="devtools-writeback-file" bind:value={writebackFile} />
              <input class="h-7 rounded border bg-background px-2 font-mono text-[0.6875rem]" placeholder="target snippet" data-testid="devtools-writeback-target" bind:value={writebackTarget} />
              <input class="h-7 rounded border bg-background px-2 font-mono text-[0.6875rem]" placeholder="replacement" data-testid="devtools-writeback-replacement" bind:value={writebackReplacement} />
            </div>
            <div class="flex flex-wrap items-center gap-2">
              <button type="button" class="rounded border px-2 py-0.5 text-[0.6875rem] hover:bg-muted" disabled={writebackBusy} data-testid="devtools-writeback-dryrun" onclick={() => void submitLiveWriteback(true)}>
                Dry Run
              </button>
              <button type="button" class="rounded border border-primary bg-primary/10 px-2 py-0.5 text-[0.6875rem] text-primary hover:bg-primary/15" disabled={writebackBusy} data-testid="devtools-writeback-apply" onclick={() => void submitLiveWriteback(false)}>
                Apply Patch
              </button>
              {#if writebackStatus}
                <span class="text-[0.6875rem] text-muted-foreground" data-testid="devtools-writeback-status">{writebackStatus}</span>
              {/if}
            </div>
            {#if writebackPreview}
              <pre class="max-h-20 overflow-auto rounded border bg-background p-1.5 font-mono text-[0.625rem]" data-testid="devtools-writeback-preview">{writebackPreview}</pre>
            {/if}
          </div>
        {/if}
        <Tabs.Root value="state" class="w-full">
          <Tabs.List class="flex w-full overflow-x-auto h-8 rounded-none border-b">
            <Tabs.Trigger value="state" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabState}</Tabs.Trigger>
            <Tabs.Trigger value="providers" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabProviders}</Tabs.Trigger>
            <Tabs.Trigger value="cache" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabCache}</Tabs.Trigger>
            <Tabs.Trigger value="access" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabAccess}</Tabs.Trigger>
            <Tabs.Trigger value="tokens" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabTokens}</Tabs.Trigger>
            <Tabs.Trigger value="network" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabNetwork}</Tabs.Trigger>
            <Tabs.Trigger value="route" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">{msg.tabRoute}</Tabs.Trigger>
            <Tabs.Trigger value="inferencer" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">
              <Wand2 class="h-3 w-3 me-1" /> {msg.tabInferencer}
            </Tabs.Trigger>
            <Tabs.Trigger value="selfhealing" class="text-xs shrink-0 px-2.5 data-[state=active]:shadow-none rounded-none border-b-2 border-transparent data-[state=active]:border-primary">
              <span>{msg.tabSelfHealing}</span>
              {#if selfHealingErrorCount > 0}
                <Badge variant="destructive" class="ms-1 h-4 px-1 text-[0.625rem]" data-testid="devtools-selfhealing-badge">
                  {selfHealingErrorCount}
                </Badge>
              {/if}
            </Tabs.Trigger>
          </Tabs.List>

          <Tabs.Content value="state" class="p-0">
            <DevToolsStatePanel
              {path}
              {theme}
              {colorTheme}
              {locale}
              {resources}
              {accessMap}
              {initialStateCtrl}
              onSseEvent={(evt) => {
                pushTimeline({
                  at: Date.now(),
                  kind: 'query',
                  resource: 'resource' in evt ? String(evt.resource ?? 'sse') : 'sse',
                  operation: String(evt.type ?? 'event'),
                  status: 'success',
                  trigger: 'sse-stream',
                  source: 'server',
                });
              }}
            />
          </Tabs.Content>

          <Tabs.Content value="providers" class="p-0">
            <ScrollArea class="max-h-[420px]">
              <div class="p-3 space-y-3">
                <div class="rounded-md border bg-muted/20 p-2 text-[0.6875rem] text-muted-foreground">
                  {msg.sensitiveHidden}
                </div>

                <section class="space-y-1.5">
                  <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">{msg.dataProviders} ({dataProviders.length})</h4>
                  {#each dataProviders as provider (provider.name)}
                    <div class="rounded-md border px-2.5 py-2">
                      <div class="flex items-center justify-between gap-2">
                        <span class="font-medium text-foreground">{provider.name}</span>
                        <Badge variant="outline">{provider.resourceCount} {msg.resources}</Badge>
                      </div>
                      <div class="mt-1 flex items-center justify-between gap-2 text-[0.6875rem] text-muted-foreground">
                        <span>{provider.capabilities}</span>
                        <span>{msg.endpointHidden}</span>
                      </div>
                    </div>
                  {/each}
                </section>

                <Separator />

                <section class="space-y-1">
                  <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">{msg.frameworkProviders}</h4>
                  {#each frameworkProviders as provider (provider.name)}
                    <div class="flex items-center justify-between gap-3 rounded px-1 py-1 hover:bg-muted/50">
                      <div class="min-w-0">
                        <div class="text-xs text-foreground">{provider.name}</div>
                        <div class="truncate text-[0.6875rem] text-muted-foreground">{provider.capabilities}</div>
                      </div>
                      <Badge variant={provider.configured ? 'secondary' : 'outline'}>{provider.configured ? msg.configured : msg.fallback}</Badge>
                    </div>
                  {/each}
                </section>
              </div>
            </ScrollArea>
          </Tabs.Content>

          <Tabs.Content value="cache" class="p-0">
            <ScrollArea class="max-h-[420px]">
              <div class="grid gap-3 p-3 sm:grid-cols-2">
                <section class="rounded-md border p-3">
                  <div class="mb-2 flex items-center justify-between">
                    <h4 class="text-xs font-semibold text-foreground">Queries</h4>
                    <Badge variant="secondary" data-testid="devtools-query-total">{cacheDiagnostics.queries.total}</Badge>
                  </div>
                  <dl class="space-y-1 text-xs">
                    <div class="flex justify-between"><dt class="text-muted-foreground">Fetching</dt><dd>{cacheDiagnostics.queries.fetching}</dd></div>
                    <div class="flex justify-between"><dt class="text-muted-foreground">Stale</dt><dd>{cacheDiagnostics.queries.stale}</dd></div>
                    <div class="flex justify-between"><dt class="text-muted-foreground">Errors</dt><dd>{cacheDiagnostics.queries.errors}</dd></div>
                  </dl>
                </section>

                <section class="rounded-md border p-3">
                  <div class="mb-2 flex items-center justify-between">
                    <h4 class="text-xs font-semibold text-foreground">Mutations</h4>
                    <Badge variant="secondary" data-testid="devtools-mutation-total">{cacheDiagnostics.mutations.total}</Badge>
                  </div>
                  <dl class="space-y-1 text-xs">
                    <div class="flex justify-between"><dt class="text-muted-foreground">Pending</dt><dd>{cacheDiagnostics.mutations.pending}</dd></div>
                    <div class="flex justify-between"><dt class="text-muted-foreground">Paused</dt><dd>{cacheDiagnostics.mutations.paused}</dd></div>
                    <div class="flex justify-between"><dt class="text-muted-foreground">Errors</dt><dd>{cacheDiagnostics.mutations.errors}</dd></div>
                  </dl>
                </section>

                <section class="space-y-1.5 sm:col-span-2">
                  <div class="flex items-center justify-between">
                    <h4 class="text-xs font-semibold text-foreground">Recent invalidations</h4>
                    <Badge variant="secondary" data-testid="devtools-invalidation-total">{invalidations.length}</Badge>
                  </div>
                  {#if invalidations.length === 0}
                    <div class="rounded-md border px-2.5 py-2 text-[0.6875rem] text-muted-foreground">
                      No query invalidations yet.
                    </div>
                  {:else}
                    {#each invalidations as invalidation, index (`${invalidation.at}:${invalidation.provider}:${index}`)}
                      <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs" data-testid="devtools-invalidation">
                        <span class="font-medium text-foreground">{invalidation.provider} · {invalidation.resource}</span>
                        <Badge variant="outline">{invalidation.operation}</Badge>
                      </div>
                    {/each}
                  {/if}
                </section>

                <section class="space-y-1.5 sm:col-span-2">
                  <div class="flex items-center justify-between">
                    <h4 class="text-xs font-semibold text-foreground">Safe query operations</h4>
                    <span class="text-[0.6875rem] text-muted-foreground">IDs, tenant and params hidden</span>
                  </div>
                  {#if safeQueryDiagnostics.length === 0}
                    <div class="rounded-md border px-2.5 py-2 text-[0.6875rem] text-muted-foreground">
                      No Query Key v2 operations in cache.
                    </div>
                  {:else}
                    {#each safeQueryDiagnostics as query, index (`${query.provider}:${query.resource}:${query.operation}:${index}`)}
                      <div class="rounded-md border px-2.5 py-2" data-testid="devtools-query-operation">
                        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span class="font-medium text-foreground">{query.provider} · {query.resource}</span>
                          <Badge variant="outline">{query.operation}</Badge>
                        </div>
                        <dl class="mt-1 grid grid-cols-5 gap-2 text-[0.6875rem] text-muted-foreground">
                          <div><dt>Status</dt><dd class="text-foreground">{query.status}</dd></div>
                          <div><dt>Retries</dt><dd class="text-foreground">{query.retries}</dd></div>
                          <div><dt>Duration</dt><dd class="text-foreground">{query.duration}</dd></div>
                          <div><dt>Cache age</dt><dd class="text-foreground">{query.cacheAge}</dd></div>
                          <div><dt>Invalidation</dt><dd class="text-foreground">{query.invalidation}</dd></div>
                        </dl>
                      </div>
                    {/each}
                  {/if}
                </section>

                <section class="space-y-2 sm:col-span-2" data-testid="devtools-inspector">
                  <h4 class="text-xs font-semibold text-foreground">Activity filters</h4>
                  <div class="grid gap-2 sm:grid-cols-2">
                    <input
                      class="h-8 rounded-md border bg-background px-2 text-xs"
                      placeholder="Filter query, mutation, resource, status, component"
                      data-testid="devtools-filter-query"
                      bind:value={filterText}
                    />
                    <input
                      class="h-8 rounded-md border bg-background px-2 text-xs"
                      placeholder="Component"
                      data-testid="devtools-filter-component"
                      bind:value={filterComponent}
                    />
                    <select class="svadmin-select" data-size="compact" data-testid="devtools-filter-kind" bind:value={filterKind}>
                      <option value="all">All kinds</option>
                      <option value="query">Queries</option>
                      <option value="mutation">Mutations</option>
                    </select>
                    <select class="svadmin-select" data-size="compact" data-testid="devtools-filter-status" bind:value={filterStatus}>
                      <option value="all">All statuses</option>
                      <option value="success">success</option>
                      <option value="error">error</option>
                      <option value="fetching">fetching</option>
                      <option value="pending">pending</option>
                    </select>
                    <select class="svadmin-select sm:col-span-2" data-size="compact" data-testid="devtools-filter-resource" bind:value={filterResource}>
                      {#each inspectorResources as resource (resource)}
                        <option value={resource}>{resource}</option>
                      {/each}
                    </select>
                  </div>
                  {#if filteredInspectorRows.length === 0}
                    <div class="rounded-md border px-2.5 py-2 text-[0.6875rem] text-muted-foreground">No matching activity.</div>
                  {:else}
                    {#each filteredInspectorRows as row (row.id)}
                      <div class="rounded-md border px-2.5 py-2 text-xs" data-testid="devtools-inspector-row">
                        <div class="flex flex-wrap items-center justify-between gap-2">
                          <span class="font-medium text-foreground">{row.kind} · {row.provider} · {row.resource}</span>
                          <Badge variant="outline">{row.operation}</Badge>
                        </div>
                        <dl class="mt-1 grid grid-cols-2 gap-1 text-[0.6875rem] text-muted-foreground sm:grid-cols-4">
                          <div><dt>Status</dt><dd class="text-foreground">{row.status}</dd></div>
                          <div><dt>Trigger</dt><dd class="text-foreground">{row.trigger}</dd></div>
                          <div><dt>Source</dt><dd class="text-foreground">{row.source}</dd></div>
                          <div><dt>Component</dt><dd class="text-foreground">{row.component}</dd></div>
                        </dl>
                        <p class="mt-1 text-[0.6875rem] text-muted-foreground" data-testid="devtools-redacted-payload">request {row.requestSummary} · response {row.responseSummary}</p>
                        {#if row.kind === 'query'}
                          <button type="button" class="mt-1 text-[0.6875rem] underline" data-testid="devtools-refetch" onclick={() => replayRow(row)}>
                            Refetch
                          </button>
                        {/if}
                      </div>
                    {/each}
                  {/if}
                </section>

                <section class="space-y-1.5 sm:col-span-2">
                  <h4 class="text-xs font-semibold text-foreground">Dependency updates</h4>
                  {#if timeline.length === 0}
                    <div class="rounded-md border px-2.5 py-2 text-[0.6875rem] text-muted-foreground">No dependency updates yet.</div>
                  {:else}
                    {#each timeline as entry, index (`${entry.at}:${entry.operation}:${index}`)}
                      <div class="flex flex-wrap items-center justify-between gap-2 rounded-md border px-2.5 py-2 text-xs" data-testid="devtools-timeline">
                        <span>{entry.resource} · {entry.operation}</span>
                        <Badge variant="outline">{entry.trigger} · {entry.source}</Badge>
                      </div>
                    {/each}
                  {/if}
                </section>

                <p class="text-[0.6875rem] text-muted-foreground sm:col-span-2">
                  Query keys, variables, cached records, mutation payloads, and error bodies are intentionally hidden.
                </p>
              </div>
            </ScrollArea>
          </Tabs.Content>

          <Tabs.Content value="access" class="p-0">
            <DevToolsAccessPanel {resources} />
          </Tabs.Content>

          <Tabs.Content value="tokens" class="p-0">
            <DevToolsTokenPanel {theme} {colorTheme} />
          </Tabs.Content>

          <Tabs.Content value="network" class="p-0">
            <DevToolsNetworkPanel
              queries={safeQueryDiagnostics}
              {httpRequests}
              onClearHttp={() => { httpRequests = []; }}
              onRefetch={(query) => {
                void runSvadminDevtoolsCacheAction({
                  action: 'refetch',
                  selector: {
                    provider: query.provider,
                    ...(query.resource === '—' || query.resource === '[custom]' || query.resource === '[mutation]'
                      ? {}
                      : { resource: query.resource }),
                    operation: query.operation,
                  },
                });
              }}
            />
          </Tabs.Content>

          <Tabs.Content value="route" class="p-0">
            <DevToolsRoutePanel {path} {locale} {resources} resourcesCount={resources.length} timelineCount={timeline.length} />
          </Tabs.Content>

          <Tabs.Content value="inferencer" class="p-0">
            <InferencerPanel />
          </Tabs.Content>

          <Tabs.Content value="selfhealing" class="p-0">
            <DevToolsDiagnosticsPanel
              controller={diagnosticsController}
              {appDiagnostics}
              onToast={showToast}
            />
          </Tabs.Content>
        </Tabs.Root>
      {/if}
    </div>
  {:else}
    <TooltipButton
      tooltip={i18n.t('devtools.title')}
      variant="default"
      size="icon"
      class="{docked ? 'relative rounded-md shadow-sm' : 'fixed bottom-5 end-[4.75rem] rounded-full shadow-lg sm:bottom-7 sm:end-[5.5rem]'} z-[9999] h-9 w-9 opacity-60 hover:opacity-100 hover:scale-110 transition-all"
      onclick={toggle}
    >
      <Bug class="h-4 w-4" />
    </TooltipButton>
  {/if}
{/if}
