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
    /** 完整或流式输入的 OpenUI Lang 程序文本 */
    readonly dsl: string;
    /** 权限与资源契约策略 */
    readonly policy: SurfacePolicy;
    readonly catalog?: SurfaceRenderCatalog | undefined;
    /** 流式分片粒度：按语句行（`'line'`）或按固定字符块（`'char'`） */
    readonly chunkMode?: 'line' | 'char' | undefined;
    readonly chunkSize?: number | undefined;
    /** 沙箱 Mock 查询数据集（按 `resource` 名称映射记录列表） */
    readonly mockDatasets?: Readonly<Record<string, readonly JsonObject[]>> | undefined;
    /** 沙箱写回操作默认审批策略（默认 `'approve'`） */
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
</script>

<section
  class="svadmin-openui-devtools {className}"
  data-svadmin-component="OpenUIDevtools"
  data-testid="openui-devtools"
>
  <header class="svadmin-openui-devtools__header">
    <div class="svadmin-openui-devtools__brand">
      <strong>OpenUI DevTools</strong>
      <span class="svadmin-openui-devtools__badge" data-streaming={isReplayingStream ? 'true' : 'false'}>
        {isReplayingStream ? `Streaming ${currentStep}/${chunks.length}` : `Complete (${chunks.length} chunks)`}
      </span>
      {#if sanitizedReport.issues.length > 0}
        <span class="svadmin-openui-devtools__badge is-warn" data-testid="openui-devtools-repair-count">
          {sanitizedReport.issues.length} autofix
        </span>
      {/if}
    </div>

    <nav class="svadmin-openui-devtools__tabs" aria-label="OpenUI DevTools Tabs">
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
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === tab.id}
          data-testid={`openui-devtools-tab-${tab.id}`}
          class="svadmin-openui-devtools__tab"
          class:is-active={activeTab === tab.id}
          onclick={() => { activeTab = tab.id as OpenUIDevtoolsTab; }}
        >
          {tab.label}
        </button>
      {/each}
    </nav>
  </header>

  {#if telemetrySnapshot}
    <div class="svadmin-openui-devtools__quality" data-testid="openui-devtools-quality-telemetry">
      <span data-testid="openui-quality-ttfc">TTFC {telemetrySnapshot.firstWidgetMountMs ?? '—'} ms</span>
      <span data-testid="openui-quality-tokens">Tokens {telemetrySnapshot.estimatedDslTokens} / {telemetrySnapshot.estimatedEquivalentJsonTokens} ({telemetrySnapshot.tokenCompressionRatio}×)</span>
      <span data-testid="openui-quality-repairs">Repairs {telemetrySnapshot.sanitizerRepairCount}</span>
      <span data-testid="openui-quality-unknown">Unknown {telemetrySnapshot.unknownWidgetCount}</span>
      <span data-testid="openui-quality-conversion">Actions {telemetrySnapshot.actionClickCount} ({telemetrySnapshot.actionConversionRate})</span>
    </div>
  {/if}

  <div class="svadmin-openui-devtools__replay-bar">
    <button
      type="button"
      class="svadmin-openui-devtools__btn"
      data-testid="openui-devtools-reset"
      onclick={() => { stepCursor = 0; }}
    >
      Reset
    </button>
    <button
      type="button"
      class="svadmin-openui-devtools__btn"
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
      class="svadmin-openui-devtools__slider"
      oninput={(e) => { stepCursor = Number((e.currentTarget as HTMLInputElement).value); }}
    />
    <button
      type="button"
      class="svadmin-openui-devtools__btn"
      data-testid="openui-devtools-next"
      disabled={currentStep >= chunks.length}
      onclick={() => { stepCursor = Math.min(chunks.length, currentStep + 1); }}
    >
      Next
    </button>
    <button
      type="button"
      class="svadmin-openui-devtools__btn"
      data-testid="openui-devtools-end"
      onclick={() => { stepCursor = chunks.length; }}
    >
      End
    </button>
    <select
      aria-label="Chunk Mode"
      data-testid="openui-devtools-chunk-mode"
      class="svadmin-openui-devtools__select"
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

  <div class="svadmin-openui-devtools__body">
    {#if activeTab === 'replay'}
      <div class="svadmin-openui-devtools__split">
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">Active Stream Prefix ({activePrefix.length} chars)</div>
          <pre class="svadmin-openui-devtools__code" data-testid="openui-devtools-prefix"><code>{activePrefix || '// Step 0: stream buffer empty'}</code></pre>
        </div>
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">Live Progressive Surface Canvas</div>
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
      <div class="svadmin-openui-devtools__split" data-testid="openui-devtools-live-edit">
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">
            <span>Bidirectional OpenUI Source (Query/Comments Preserved)</span>
            {#if (parsedAst?.spec?.widgets.length ?? 0) > 0}
              <select
                aria-label="Inspect Widget Span"
                class="svadmin-openui-devtools__select"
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
            <div class="svadmin-openui-devtools__span-bar">
              <span>Column Span for <code>{selectedEditWidgetId}</code>:</span>
              {#each [4, 6, 8, 12] as const as sp (sp)}
                <button
                  type="button"
                  class="svadmin-openui-devtools__btn"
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
            class="svadmin-openui-devtools__textarea"
            value={editableDsl}
            oninput={(e) => {
              editableDsl = (e.currentTarget as HTMLTextAreaElement).value;
              onSourceChange?.(editableDsl);
            }}
          ></textarea>
        </div>
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">Synced Live Surface Preview</div>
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
      <div class="svadmin-openui-devtools__split">
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">Autofix & Sanitizer Line Diff</div>
          <div class="svadmin-openui-devtools__diff" data-testid="openui-devtools-diff">
            {#each lineDiff as entry, idx (`${entry.kind}:${entry.line}:${idx}`)}
              <div class="svadmin-openui-devtools__diff-line is-{entry.kind}">
                <span class="svadmin-openui-devtools__diff-num">{entry.line}</span>
                <span>{entry.kind === 'added' ? '+ ' : entry.kind === 'removed' ? '- ' : '  '}{entry.text}</span>
              </div>
            {/each}
          </div>
        </div>
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">Parsed Surface AST Summary</div>
          <pre class="svadmin-openui-devtools__code" data-testid="openui-devtools-ast"><code>{JSON.stringify(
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
      <div class="svadmin-openui-devtools__pane" data-testid="openui-devtools-params">
        <div class="svadmin-openui-devtools__pane-title">Reactive $params State Inspector</div>
        {#if (parsedAst?.paramBindings.params.length ?? 0) === 0 && Object.keys(paramOverrides).length === 0}
          <p class="svadmin-openui-devtools__empty">No reactive $params declared in current OpenUI program.</p>
        {:else}
          <div class="svadmin-openui-devtools__param-grid">
            {#each parsedAst?.paramBindings.params ?? [] as pDef (pDef.name)}
              {@const curVal = paramOverrides[pDef.name] ?? pDef.defaultValue}
              <label class="svadmin-openui-devtools__param-row">
                <span class="svadmin-openui-devtools__param-name">${pDef.name} <em>({pDef.kind})</em></span>
                <input
                  type="text"
                  class="svadmin-openui-devtools__input"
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
      <div class="svadmin-openui-devtools__split" data-testid="openui-devtools-tools">
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">
            Mock Query Sandbox
            {#if knownResources.length > 0}
              <select
                aria-label="Mock Resource"
                class="svadmin-openui-devtools__select"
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
            class="svadmin-openui-devtools__textarea"
            bind:value={datasetJsonDraft}
          ></textarea>
          <button type="button" class="svadmin-openui-devtools__btn" onclick={applyMockDatasetDraft}>
            Apply Mock Rows
          </button>
        </div>

        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">
            Controlled Mutation HITL Gate:
            <select
              aria-label="Mutation Gate Policy"
              data-testid="openui-devtools-mutation-policy"
              class="svadmin-openui-devtools__select"
              bind:value={mutationDecision}
            >
              <option value="approve">Auto-Approve in Sandbox</option>
              <option value="reject">Simulate Operator Reject</option>
            </select>
          </div>
          {#if mutationEvents.length === 0}
            <p class="svadmin-openui-devtools__empty">No Mutation tool calls intercepted yet.</p>
          {:else}
            <ul class="svadmin-openui-devtools__log">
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
      <div class="svadmin-openui-devtools__pane" data-testid="openui-devtools-telemetry">
        <div class="svadmin-openui-devtools__pane-title">
          <span>W3C Traceparent & OpenTelemetry Spans ({telemetrySpans.length})</span>
          <button
            type="button"
            class="svadmin-openui-devtools__btn"
            onclick={() => {
              getSurfaceTelemetryBus().clear();
              telemetrySpans = [];
            }}
          >Clear Spans</button>
        </div>
        {#if telemetrySpans.length === 0}
          <p class="svadmin-openui-devtools__empty">No telemetry spans captured yet.</p>
        {:else}
          <ul class="svadmin-openui-devtools__log">
            {#each telemetrySpans.slice(-25).reverse() as sp (`${sp.spanId}:${sp.startTimeMs}`)}
              <li>
                <strong>[{sp.kind}]</strong> {sp.durationMs} ms · <code>{sp.traceparent}</code> · <code>{JSON.stringify(sp.attributes)}</code>
              </li>
            {/each}
          </ul>
        {/if}
      </div>
    {:else if activeTab === 'eject'}
      <div class="svadmin-openui-devtools__split" data-testid="openui-devtools-eject">
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">
            Compiled Svelte 5 Component ({ejectedSvelte?.fileName ?? 'Unavailable'})
          </div>
          <pre class="svadmin-openui-devtools__code" data-testid="openui-devtools-eject-svelte"><code>{ejectedSvelte?.svelteCode ?? '// Complete Surface required before ejecting .svelte'}</code></pre>
        </div>
        <div class="svadmin-openui-devtools__pane">
          <div class="svadmin-openui-devtools__pane-title">svadmin-block-registry/v1 Manifest Item</div>
          <pre class="svadmin-openui-devtools__code" data-testid="openui-devtools-eject-block"><code>{ejectedRegistryBlock ? JSON.stringify(ejectedRegistryBlock, null, 2) : '// Unavailable'}</code></pre>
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

<style>
  .svadmin-openui-devtools {
    display: flex;
    flex-direction: column;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
    overflow: hidden;
  }
  .svadmin-openui-devtools__header {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border-bottom: 1px solid var(--border);
    background: var(--muted);
  }
  .svadmin-openui-devtools__brand {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .svadmin-openui-devtools__badge {
    padding: 0.125rem 0.375rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--card);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
  }
  .svadmin-openui-devtools__badge.is-warn {
    border-color: var(--warning, #d97706);
  }
  .svadmin-openui-devtools__tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.25rem;
  }
  .svadmin-openui-devtools__tab {
    padding: 0.25rem 0.5rem;
    border: 1px solid transparent;
    border-radius: 0.25rem;
    background: transparent;
    color: var(--muted-foreground);
    font-size: 0.75rem;
    cursor: pointer;
  }
  .svadmin-openui-devtools__tab.is-active {
    border-color: var(--border);
    background: var(--card);
    color: var(--foreground);
    font-weight: 600;
  }
  .svadmin-openui-devtools__replay-bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    padding: 0.375rem 0.75rem;
    border-bottom: 1px solid var(--border);
  }
  .svadmin-openui-devtools__span-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.375rem;
  }
  .svadmin-openui-devtools__slider {
    flex: 1;
    min-width: 6rem;
  }
  .svadmin-openui-devtools__btn,
  .svadmin-openui-devtools__select,
  .svadmin-openui-devtools__input {
    padding: 0.2rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
  }
  .svadmin-openui-devtools__btn { cursor: pointer; }
  .svadmin-openui-devtools__btn:disabled { opacity: 0.5; cursor: not-allowed; }
  .svadmin-openui-devtools__body { padding: 0.75rem; }
  .svadmin-openui-devtools__split {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(16rem, 1fr));
    gap: 0.75rem;
  }
  .svadmin-openui-devtools__pane {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    min-width: 0;
  }
  .svadmin-openui-devtools__pane-title {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-weight: 600;
    color: var(--muted-foreground);
  }
  .svadmin-openui-devtools__code,
  .svadmin-openui-devtools__diff,
  .svadmin-openui-devtools__textarea {
    margin: 0;
    max-height: 18rem;
    overflow: auto;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--muted);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    white-space: pre-wrap;
  }
  .svadmin-openui-devtools__diff-line { display: flex; gap: 0.5rem; }
  .svadmin-openui-devtools__diff-line.is-added { color: var(--success, #16a34a); }
  .svadmin-openui-devtools__diff-line.is-removed { color: var(--destructive, #dc2626); }
  .svadmin-openui-devtools__diff-num { width: 1.75rem; opacity: 0.6; text-align: end; }
  .svadmin-openui-devtools__param-grid { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-openui-devtools__param-row { display: flex; align-items: center; gap: 0.5rem; }
  .svadmin-openui-devtools__param-name { min-width: 9rem; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; }
  .svadmin-openui-devtools__empty { color: var(--muted-foreground); margin: 0.5rem 0; }
  .svadmin-openui-devtools__log { margin: 0; padding-inline-start: 1rem; display: flex; flex-direction: column; gap: 0.25rem; }
  .svadmin-openui-devtools__quality { display: flex; flex-wrap: wrap; gap: 0.75rem; padding: 0.375rem 0.75rem; border-bottom: 1px solid var(--border); background: var(--muted); color: var(--muted-foreground); font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.6875rem; }
</style>
