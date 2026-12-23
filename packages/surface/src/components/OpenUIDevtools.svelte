<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { styledSurfaceCatalog, type SurfaceRenderCatalog } from '../catalog.js';
  import {
    compileOpenUIProgramToSvelte,
    exportOpenUIProgramAsRegistryBlock,
  } from '../openui-expressions.js';
  import { sanitizeOpenUIProgramLines } from '../openui-reliability.js';
  import { parseStreamingOpenUISurface } from '../openui-streaming.js';
  import {
    getSurfaceTelemetryBus,
    updateOpenUIWidgetPropInSource,
    type SurfaceTelemetrySpanEvent,
  } from '../openui-telemetry-canvas.js';
  import type { SurfaceParamValues } from '../reactive-params.js';
  import type { OpenUIQualityTelemetrySnapshot } from '../openui-quality-telemetry.js';
  import type { JsonObject, JsonPrimitive, SurfaceDataProvider, SurfaceGridSpan, SurfacePolicy } from '../types.js';
  import LiveOpenUISurfaceBridge from './LiveOpenUISurfaceBridge.svelte';
  import OpenUIStreamSelfHealPlayground from './OpenUIStreamSelfHealPlayground.svelte';

  const DEFAULT_CATALOG = styledSurfaceCatalog;

  export type OpenUIDevtoolsTab = 'replay' | 'self-heal' | 'live-edit' | 'ast-diff' | 'params' | 'tools' | 'telemetry' | 'eject';

  export interface OpenUIDevtoolsMutationEvent {
    readonly id: string;
    readonly widgetId: string;
    readonly resource: string;
    readonly action: 'create' | 'update';
    readonly payload: JsonObject;
    readonly decision: 'approved' | 'rejected';
  }

  export interface OpenUIDevtoolsProps {
    readonly dsl: string;
    readonly policy: SurfacePolicy;
    readonly catalog?: SurfaceRenderCatalog | undefined;
    readonly chunkMode?: 'line' | 'char' | undefined;
    readonly chunkSize?: number | undefined;
    readonly mockDatasets?: Readonly<Record<string, readonly JsonObject[]>> | undefined;
    readonly mockMutationDecision?: 'approve' | 'reject' | undefined;
    readonly initialTab?: OpenUIDevtoolsTab | undefined;
    readonly telemetrySnapshot?: OpenUIQualityTelemetrySnapshot | undefined;
    readonly onSourceChange?: ((updatedDsl: string) => void) | undefined;
    readonly class?: string | undefined;
  }

  let {
    dsl,
    policy,
    catalog = DEFAULT_CATALOG,
    chunkMode: initialChunkMode = 'line',
    chunkSize = 28,
    mockDatasets = {},
    mockMutationDecision: initialDecision = 'approve',
    initialTab = 'replay',
    telemetrySnapshot,
    onSourceChange,
    class: className = '',
  }: OpenUIDevtoolsProps = $props();

  let activeTab = $state<OpenUIDevtoolsTab>(untrack(() => initialTab));
  let mode = $state<'line' | 'char'>(untrack(() => initialChunkMode));
  let stepCursor = $state<number | null>(null);
  let editableDsl = $derived(dsl);
  let selectedEditWidgetId = $state<string>('');
  let paramOverrides = $state<Record<string, JsonPrimitive>>({});
  let localDatasets = $state<Record<string, readonly JsonObject[]>>(untrack(() => ({ ...mockDatasets })));
  let datasetJsonDraft = $state('');
  let selectedMockResource = $state('');
  let mutationDecision = $state<'approve' | 'reject'>(untrack(() => initialDecision));
  let mutationEvents = $state<OpenUIDevtoolsMutationEvent[]>([]);
  let telemetrySpans = $state<readonly SurfaceTelemetrySpanEvent[]>(
    untrack(() => getSurfaceTelemetryBus().getRecentSpans()),
  );
  let eventSeq = 0;

  onMount(() => {
    const bus = getSurfaceTelemetryBus();
    telemetrySpans = bus.getRecentSpans();
    return bus.subscribe(() => {
      telemetrySpans = bus.getRecentSpans();
    });
  });

  const chunks = $derived.by<string[]>(() => {
    if (!editableDsl) return [];
    if (mode === 'char') {
      const size = Math.max(4, Math.floor(chunkSize));
      const list: string[] = [];
      for (let i = 0; i < editableDsl.length; i += size) list.push(editableDsl.slice(i, i + size));
      return list;
    }
    const lines = editableDsl.split('\n');
    return lines.map((line, i) => (i < lines.length - 1 ? `${line}\n` : line)).filter((s) => s.length > 0);
  });

  const currentStep = $derived(stepCursor === null ? chunks.length : Math.max(0, Math.min(stepCursor, chunks.length)));
  const activePrefix = $derived(chunks.slice(0, currentStep).join(''));
  const isReplayingStream = $derived(currentStep < chunks.length);

  const sanitizedReport = $derived.by(() => sanitizeOpenUIProgramLines(editableDsl, { catalog }));

  const lineDiff = $derived.by(() => {
    const rawLines = editableDsl ? editableDsl.replace(/\r\n/g, '\n').split('\n') : [];
    const fixedLines = sanitizedReport.program ? sanitizedReport.program.replace(/\r\n/g, '\n').split('\n') : [];
    const maxLen = Math.max(rawLines.length, fixedLines.length);
    const items: Array<{ kind: 'same' | 'removed' | 'added'; line: number; text: string }> = [];
    for (let i = 0; i < maxLen; i += 1) {
      const r = rawLines[i];
      const f = fixedLines[i];
      if (r === f && r !== undefined) {
        items.push({ kind: 'same', line: i + 1, text: r });
      } else {
        if (r !== undefined) items.push({ kind: 'removed', line: i + 1, text: r });
        if (f !== undefined) items.push({ kind: 'added', line: i + 1, text: f });
      }
    }
    return items;
  });

  const parsedAst = $derived.by(() => {
    if (!activePrefix.trim()) return null;
    try {
      return parseStreamingOpenUISurface(activePrefix, { catalog, policy, emitTelemetry: false }, false);
    } catch {
      try {
        return parseStreamingOpenUISurface(sanitizedReport.program, { catalog, policy, emitTelemetry: false }, false);
      } catch {
        return null;
      }
    }
  });

  function applyCanvasSpanPatch(widgetId: string, nextSpan: SurfaceGridSpan): void {
    const patched = updateOpenUIWidgetPropInSource({
      programSource: editableDsl,
      widgetId,
      catalog,
      columnSpan: nextSpan,
    });
    if (patched.ok) {
      editableDsl = patched.updatedSource;
      onSourceChange?.(patched.updatedSource);
    }
  }

  const knownResources = $derived.by(() => {
    const keys = new Set<string>([
      ...Object.keys(policy.resources),
      ...Object.keys(localDatasets),
      ...(parsedAst?.spec?.dataSources.map((s) => s.resource) ?? []),
    ]);
    return [...keys];
  });

  $effect(() => {
    const first = knownResources[0];
    if (!selectedMockResource && first) {
      selectedMockResource = first;
      datasetJsonDraft = JSON.stringify(localDatasets[first] ?? [], null, 2);
    }
  });

  const mockDataProvider = $derived<SurfaceDataProvider>({
    async getList({ resource }) {
      const rows = localDatasets[resource] ?? mockDatasets[resource] ?? [];
      return { data: [...rows], total: rows.length };
    },
    async getOne({ resource, id }) {
      const rows = localDatasets[resource] ?? mockDatasets[resource] ?? [];
      const hit = rows.find((r) => String(r['id'] ?? '') === String(id)) ?? rows[0] ?? { id };
      return { data: hit };
    },
    async create({ resource, variables }) {
      const varsObj = (variables && typeof variables === 'object' && !Array.isArray(variables) ? variables : {}) as JsonObject;
      const nextRow: JsonObject = { id: `mock_${Date.now()}`, ...varsObj };
      localDatasets = { ...localDatasets, [resource]: [...(localDatasets[resource] ?? []), nextRow] };
      return { data: nextRow };
    },
    async update({ resource, id, variables }) {
      const varsObj = (variables && typeof variables === 'object' && !Array.isArray(variables) ? variables : {}) as JsonObject;
      const existing = localDatasets[resource] ?? [];
      const nextRows = existing.map((r) => (String(r['id']) === String(id) ? { ...r, ...varsObj } : r));
      localDatasets = { ...localDatasets, [resource]: nextRows };
      return { data: { id, ...varsObj } };
    },
  });

  const ejectedSvelte = $derived.by(() => {
    if (!sanitizedReport.program.trim()) return null;
    try {
      return compileOpenUIProgramToSvelte(sanitizedReport.program, { catalog, policy });
    } catch {
      return null;
    }
  });

  const ejectedRegistryBlock = $derived.by(() => {
    if (!sanitizedReport.program.trim()) return null;
    try {
      return exportOpenUIProgramAsRegistryBlock(sanitizedReport.program, {
        catalog,
        policy,
        blockName: parsedAst?.spec?.surfaceId ?? 'openui-surface-block',
      });
    } catch {
      return null;
    }
  });

  function selectMockResource(res: string): void {
    selectedMockResource = res;
    datasetJsonDraft = JSON.stringify(localDatasets[res] ?? [], null, 2);
  }

  function applyMockDatasetDraft(): void {
    if (!selectedMockResource) return;
    try {
      const parsed = JSON.parse(datasetJsonDraft) as unknown;
      if (Array.isArray(parsed)) {
        localDatasets = { ...localDatasets, [selectedMockResource]: parsed as JsonObject[] };
      }
    } catch {
      // ignore malformed draft until user fixes JSON
    }
  }

  const ctrlClass = 'rounded-[2px] border border-border bg-card px-2 py-0.5 text-xs text-foreground';
  const btnClass = `${ctrlClass} cursor-pointer hover:bg-muted disabled:cursor-not-allowed disabled:opacity-50`;
  const codePaneClass = 'm-0 max-h-72 overflow-auto rounded-[2px] border border-border bg-muted p-2 font-mono text-[11px] whitespace-pre-wrap text-foreground';
  const paneTitleClass = 'flex items-center justify-between gap-2 font-semibold text-muted-foreground';
</script>

<section
  class="svadmin-openui-devtools flex flex-col overflow-hidden rounded-[4px] border border-border bg-card text-xs text-foreground {className}"
  data-svadmin-component="OpenUIDevtools"
  data-testid="openui-devtools"
>
  <header class="svadmin-openui-devtools__header flex flex-wrap items-center justify-between gap-2 border-b border-border bg-[var(--svadmin-fill-1,var(--muted))] px-3 py-2">
    <div class="svadmin-openui-devtools__brand flex items-center gap-2">
      <strong>OpenUI DevTools</strong>
      <span class="svadmin-openui-devtools__badge rounded-full border border-border bg-card px-1.5 py-0.5 font-mono text-[11px]" data-streaming={isReplayingStream ? 'true' : 'false'}>
        {isReplayingStream ? `Streaming ${currentStep}/${chunks.length}` : `Complete (${chunks.length} chunks)`}
      </span>
      {#if sanitizedReport.issues.length > 0}
        <span class="svadmin-openui-devtools__badge is-warn rounded-full border border-warning bg-warning/12 px-1.5 py-0.5 font-mono text-[11px] text-warning" data-testid="openui-devtools-repair-count">
          {sanitizedReport.issues.length} autofix
        </span>
      {/if}
    </div>

    <nav class="svadmin-openui-devtools__tabs flex flex-wrap gap-1" aria-label="OpenUI DevTools Tabs">
      {#each [
        { id: 'replay', label: 'Stream Replay' },
        { id: 'self-heal', label: 'Self-Heal & Themes' },
        { id: 'live-edit', label: 'Code ↔ Canvas' },
        { id: 'ast-diff', label: 'AST & Diff' },
        { id: 'params', label: '$params State' },
        { id: 'tools', label: `Mock Tools (${mutationEvents.length})` },
        { id: 'telemetry', label: `OTel Spans (${telemetrySpans.length})` },
        { id: 'eject', label: 'Eject .svelte' },
      ] as tab (tab.id)}
        {@const active = activeTab === tab.id}
        <button
          type="button"
          role="tab"
          aria-selected={active}
          data-testid={`openui-devtools-tab-${tab.id}`}
          class="svadmin-openui-devtools__tab cursor-pointer rounded-[2px] border px-2 py-1 text-xs transition-colors {active ? 'is-active border-border bg-card font-semibold text-foreground' : 'border-transparent bg-transparent text-muted-foreground hover:text-foreground'}"
          onclick={() => { activeTab = tab.id as OpenUIDevtoolsTab; }}
        >
          {tab.label}
        </button>
      {/each}
    </nav>
  </header>

  {#if telemetrySnapshot}
    <div class="svadmin-openui-devtools__quality flex flex-wrap gap-3 border-b border-border bg-muted px-3 py-1.5 font-mono text-[11px] text-muted-foreground" data-testid="openui-devtools-quality-telemetry">
      <span data-testid="openui-quality-ttfc">TTFC {telemetrySnapshot.firstWidgetMountMs ?? '—'} ms</span>
      <span data-testid="openui-quality-tokens">Tokens {telemetrySnapshot.estimatedDslTokens} / {telemetrySnapshot.estimatedEquivalentJsonTokens} ({telemetrySnapshot.tokenCompressionRatio}×)</span>
      <span data-testid="openui-quality-repairs">Repairs {telemetrySnapshot.sanitizerRepairCount}</span>
      <span data-testid="openui-quality-unknown">Unknown {telemetrySnapshot.unknownWidgetCount}</span>
      <span data-testid="openui-quality-conversion">Actions {telemetrySnapshot.actionClickCount} ({telemetrySnapshot.actionConversionRate})</span>
    </div>
  {/if}

  <div class="svadmin-openui-devtools__replay-bar flex items-center gap-2 border-b border-border px-3 py-1.5">
    <button
      type="button"
      class="svadmin-openui-devtools__btn {btnClass}"
      data-testid="openui-devtools-reset"
      onclick={() => { stepCursor = 0; }}
    >
      Reset
    </button>
    <button
      type="button"
      class="svadmin-openui-devtools__btn {btnClass}"
      data-testid="openui-devtools-prev"
      disabled={currentStep <= 0}
      onclick={() => { stepCursor = Math.max(0, currentStep - 1); }}
    >
      Prev
    </button>
    <input
      type="range"
      min={0}
      max={chunks.length}
      value={currentStep}
      aria-label="Stream Replay Chunk Cursor"
      data-testid="openui-devtools-slider"
      class="svadmin-openui-devtools__slider min-w-24 flex-1 accent-primary"
      oninput={(e) => { stepCursor = Number((e.currentTarget as HTMLInputElement).value); }}
    />
    <button
      type="button"
      class="svadmin-openui-devtools__btn {btnClass}"
      data-testid="openui-devtools-next"
      disabled={currentStep >= chunks.length}
      onclick={() => { stepCursor = Math.min(chunks.length, currentStep + 1); }}
    >
      Next
    </button>
    <button
      type="button"
      class="svadmin-openui-devtools__btn {btnClass}"
      data-testid="openui-devtools-end"
      onclick={() => { stepCursor = chunks.length; }}
    >
      End
    </button>
    <select
      aria-label="Chunk Mode"
      data-testid="openui-devtools-chunk-mode"
      class="svadmin-openui-devtools__select {ctrlClass}"
      value={mode}
      onchange={(e) => {
        mode = (e.currentTarget as HTMLSelectElement).value as 'line' | 'char';
        stepCursor = null;
      }}
    >
      <option value="line">By Statement Line</option>
      <option value="char">By Token Chars</option>
    </select>
  </div>

  <div class="svadmin-openui-devtools__body p-3">
    {#if activeTab === 'replay'}
      <div class="svadmin-openui-devtools__split grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-3">
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">Active Stream Prefix ({activePrefix.length} chars)</div>
          <pre class="svadmin-openui-devtools__code {codePaneClass}" data-testid="openui-devtools-prefix"><code>{activePrefix || '// Step 0: stream buffer empty'}</code></pre>
        </div>
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">Live Progressive Surface Canvas</div>
          <LiveOpenUISurfaceBridge
            dsl={activePrefix}
            streaming={isReplayingStream}
            {policy}
            {catalog}
            dataProvider={mockDataProvider}
            paramValues={paramOverrides}
            onParamChange={(next: SurfaceParamValues) => { paramOverrides = { ...next }; }}
            onMutationApproval={(req) => {
              const approved = mutationDecision === 'approve';
              eventSeq += 1;
              mutationEvents = [
                ...mutationEvents,
                {
                  id: `evt_${eventSeq}`,
                  widgetId: req.widgetId,
                  resource: req.resource,
                  action: req.operation,
                  payload: req.values,
                  decision: approved ? 'approved' : 'rejected',
                },
              ];
              return approved ? { approved: true } : { approved: false, reason: 'Rejected in DevTools sandbox' };
            }}
          />
        </div>
      </div>
    {:else if activeTab === 'live-edit'}
      <div class="svadmin-openui-devtools__split grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-3" data-testid="openui-devtools-live-edit">
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">
            <span>Bidirectional OpenUI Source (Query/Comments Preserved)</span>
            {#if (parsedAst?.spec?.widgets.length ?? 0) > 0}
              <select
                aria-label="Inspect Widget Span"
                class="svadmin-openui-devtools__select {ctrlClass}"
                bind:value={selectedEditWidgetId}
              >
                <option value="">Select widget…</option>
                {#each parsedAst?.spec?.widgets ?? [] as w (w.id)}
                  <option value={w.id}>{w.id} (span {w.placement?.columnSpan ?? 12})</option>
                {/each}
              </select>
            {/if}
          </div>
          {#if selectedEditWidgetId}
            <div class="svadmin-openui-devtools__span-bar flex flex-wrap items-center gap-1.5">
              <span>Column Span for <code>{selectedEditWidgetId}</code>:</span>
              {#each [4, 6, 8, 12] as const as sp (sp)}
                <button
                  type="button"
                  class="svadmin-openui-devtools__btn {btnClass}"
                  data-testid="openui-devtools-set-span-{sp}"
                  onclick={() => applyCanvasSpanPatch(selectedEditWidgetId, sp)}
                >
                  {sp}/12
                </button>
              {/each}
            </div>
          {/if}
          <textarea
            rows={10}
            aria-label="Live OpenUI Lang Editor"
            data-testid="openui-devtools-live-textarea"
            class="svadmin-openui-devtools__textarea {codePaneClass}"
            value={editableDsl}
            oninput={(e) => {
              editableDsl = (e.currentTarget as HTMLTextAreaElement).value;
              onSourceChange?.(editableDsl);
            }}
          ></textarea>
        </div>
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">Synced Live Surface Preview</div>
          <LiveOpenUISurfaceBridge
            dsl={editableDsl}
            streaming={false}
            {policy}
            {catalog}
            dataProvider={mockDataProvider}
            paramValues={paramOverrides}
            onParamChange={(next: SurfaceParamValues) => { paramOverrides = { ...next }; }}
          />
        </div>
      </div>
    {:else if activeTab === 'ast-diff'}
      <div class="svadmin-openui-devtools__split grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-3">
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">Autofix & Sanitizer Line Diff</div>
          <div class="svadmin-openui-devtools__diff {codePaneClass}" data-testid="openui-devtools-diff">
            {#each lineDiff as entry, idx (`${entry.kind}:${entry.line}:${idx}`)}
              <div class="svadmin-openui-devtools__diff-line is-{entry.kind} flex gap-2 {entry.kind === 'added' ? 'text-success' : entry.kind === 'removed' ? 'text-destructive' : ''}">
                <span class="svadmin-openui-devtools__diff-num w-7 text-end opacity-60">{entry.line}</span>
                <span>{entry.kind === 'added' ? '+ ' : entry.kind === 'removed' ? '- ' : '  '}{entry.text}</span>
              </div>
            {/each}
          </div>
        </div>
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">Parsed Surface AST Summary</div>
          <pre class="svadmin-openui-devtools__code {codePaneClass}" data-testid="openui-devtools-ast"><code>{JSON.stringify(
            {
              complete: parsedAst?.complete ?? false,
              recoveredStatements: parsedAst?.recoveredStatements ?? 0,
              unresolvedRefs: parsedAst?.unresolvedRefs ?? [],
              widgets: parsedAst?.spec?.widgets.map((w) => ({ id: w.id, type: w.type, span: w.placement?.columnSpan })) ?? [],
              dataSources: parsedAst?.spec?.dataSources ?? [],
              params: parsedAst?.paramBindings.params ?? [],
              mutations: parsedAst?.mutationBindings ?? {},
              sanitizerIssues: sanitizedReport.issues,
            },
            null,
            2,
          )}</code></pre>
        </div>
      </div>
    {:else if activeTab === 'params'}
      <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5" data-testid="openui-devtools-params">
        <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">Reactive $params State Inspector</div>
        {#if (parsedAst?.paramBindings.params.length ?? 0) === 0 && Object.keys(paramOverrides).length === 0}
          <p class="svadmin-openui-devtools__empty my-2 text-muted-foreground">No reactive $params declared in current OpenUI program.</p>
        {:else}
          <div class="svadmin-openui-devtools__param-grid flex flex-col gap-1.5">
            {#each parsedAst?.paramBindings.params ?? [] as pDef (pDef.name)}
              {@const curVal = paramOverrides[pDef.name] ?? pDef.defaultValue}
              <label class="svadmin-openui-devtools__param-row flex items-center gap-2">
                <span class="svadmin-openui-devtools__param-name min-w-36 font-mono">${pDef.name} <em>({pDef.kind})</em></span>
                <input
                  type="text"
                  class="svadmin-openui-devtools__input {ctrlClass}"
                  data-testid={`openui-devtools-param-${pDef.name}`}
                  value={curVal === null ? '' : String(curVal)}
                  oninput={(e) => {
                    const raw = (e.currentTarget as HTMLInputElement).value;
                    const coerced: JsonPrimitive =
                      pDef.kind === 'number'
                        ? Number(raw) || 0
                        : pDef.kind === 'boolean'
                          ? raw === 'true'
                          : raw;
                    paramOverrides = { ...paramOverrides, [pDef.name]: coerced };
                  }}
                />
              </label>
            {/each}
          </div>
        {/if}
      </div>
    {:else if activeTab === 'tools'}
      <div class="svadmin-openui-devtools__split grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-3" data-testid="openui-devtools-tools">
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">
            Mock Query Sandbox
            {#if knownResources.length > 0}
              <select
                aria-label="Mock Resource"
                class="svadmin-openui-devtools__select {ctrlClass}"
                value={selectedMockResource}
                onchange={(e) => selectMockResource((e.currentTarget as HTMLSelectElement).value)}
              >
                {#each knownResources as res (res)}
                  <option value={res}>{res}</option>
                {/each}
              </select>
            {/if}
          </div>
          <textarea
            rows={8}
            aria-label="Mock Query Rows JSON"
            data-testid="openui-devtools-mock-json"
            class="svadmin-openui-devtools__textarea {codePaneClass}"
            bind:value={datasetJsonDraft}
          ></textarea>
          <button type="button" class="svadmin-openui-devtools__btn self-start {btnClass}" onclick={applyMockDatasetDraft}>
            Apply Mock Rows
          </button>
        </div>

        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">
            Controlled Mutation HITL Gate:
            <select
              aria-label="Mutation Gate Policy"
              data-testid="openui-devtools-mutation-policy"
              class="svadmin-openui-devtools__select {ctrlClass}"
              bind:value={mutationDecision}
            >
              <option value="approve">Auto-Approve in Sandbox</option>
              <option value="reject">Simulate Operator Reject</option>
            </select>
          </div>
          {#if mutationEvents.length === 0}
            <p class="svadmin-openui-devtools__empty my-2 text-muted-foreground">No Mutation tool calls intercepted yet.</p>
          {:else}
            <ul class="svadmin-openui-devtools__log m-0 flex flex-col gap-1 ps-4">
              {#each mutationEvents as ev (ev.id)}
                <li>
                  <strong>[{ev.decision.toUpperCase()}]</strong> {ev.action} <code>{ev.resource}</code> via <code>{ev.widgetId}</code>:
                  <code>{JSON.stringify(ev.payload)}</code>
                </li>
              {/each}
            </ul>
          {/if}
        </div>
      </div>
    {:else if activeTab === 'telemetry'}
      <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5" data-testid="openui-devtools-telemetry">
        <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">
          <span>W3C Traceparent & OpenTelemetry Spans ({telemetrySpans.length})</span>
          <button
            type="button"
            class="svadmin-openui-devtools__btn {btnClass}"
            onclick={() => {
              getSurfaceTelemetryBus().clear();
              telemetrySpans = [];
            }}
          >Clear Spans</button>
        </div>
        {#if telemetrySpans.length === 0}
          <p class="svadmin-openui-devtools__empty my-2 text-muted-foreground">No telemetry spans captured yet.</p>
        {:else}
          <ul class="svadmin-openui-devtools__log m-0 flex flex-col gap-1 ps-4">
            {#each telemetrySpans.slice(-25).reverse() as sp (`${sp.spanId}:${sp.startTimeMs}`)}
              <li>
                <strong>[{sp.kind}]</strong> {sp.durationMs} ms · <code>{sp.traceparent}</code> · <code>{JSON.stringify(sp.attributes)}</code>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {:else if activeTab === 'eject'}
      <div class="svadmin-openui-devtools__split grid grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] gap-3" data-testid="openui-devtools-eject">
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">
            Compiled Svelte 5 Component ({ejectedSvelte?.fileName ?? 'Unavailable'})
          </div>
          <pre class="svadmin-openui-devtools__code {codePaneClass}" data-testid="openui-devtools-eject-svelte"><code>{ejectedSvelte?.svelteCode ?? '// Complete Surface required before ejecting .svelte'}</code></pre>
        </div>
        <div class="svadmin-openui-devtools__pane flex min-w-0 flex-col gap-1.5">
          <div class="svadmin-openui-devtools__pane-title {paneTitleClass}">svadmin-block-registry/v1 Manifest Item</div>
          <pre class="svadmin-openui-devtools__code {codePaneClass}" data-testid="openui-devtools-eject-block"><code>{ejectedRegistryBlock ? JSON.stringify(ejectedRegistryBlock, null, 2) : '// Unavailable'}</code></pre>
        </div>
      </div>
    {:else if activeTab === 'self-heal'}
      <OpenUIStreamSelfHealPlayground
        dsl={editableDsl}
        {policy}
        {catalog}
        dataProvider={mockDataProvider}
        {paramOverrides}
        onApplyHealedDsl={(healed) => { editableDsl = healed; onSourceChange?.(healed); }}
      />
    {/if}
  </div>
</section>
