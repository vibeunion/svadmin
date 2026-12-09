<script lang="ts">
  import { getAllContexts, onDestroy } from 'svelte';
  import { useModel, type ResourceDefinition } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { redactDevtoolsRecord, subscribeDevtoolsEvents, type DevtoolsEvent } from '@svadmin/devtools';
  import { RefreshCw, Radio } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';
  import { Separator } from '../ui/separator/index.js';
  import { getDevtoolsMessages } from './devtools-i18n.js';

  interface InitialStateCtrlLike {
    readonly initialState?: unknown;
    readonly loading?: boolean;
    readonly error?: unknown;
    refresh?: () => Promise<unknown>;
  }

  interface Props {
    path: string;
    theme: string;
    colorTheme: string;
    locale: string;
    resources: readonly ResourceDefinition[];
    accessMap?: Record<string, unknown>;
    initialStateCtrl?: InitialStateCtrlLike;
    onSseEvent?: (event: DevtoolsEvent) => void;
  }

  let {
    path,
    theme,
    colorTheme,
    locale,
    resources,
    accessMap = {},
    initialStateCtrl,
    onSseEvent,
  }: Props = $props();

  const i18n = useTranslation();
  const msg = $derived(getDevtoolsMessages(i18n.locale));

  const accessEntries = $derived.by(() => {
    try {
      return Object.keys(accessMap).map((key) => {
        const val = accessMap[key];
        const isFn = typeof val === 'function';
        return {
          key,
          allowed: isFn ? true : Boolean(val),
          display: isFn ? 'fn(...)' : (val ? 'true' : 'false'),
        };
      });
    } catch {
      return [];
    }
  });

  const redactedInitialState = $derived.by(() => {
    const raw = initialStateCtrl?.initialState;
    if (raw === undefined) return null;
    if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
      return JSON.stringify(redactDevtoolsRecord(raw as Record<string, unknown>), null, 2);
    }
    return JSON.stringify(raw, null, 2);
  });

  interface ModelRegistryLike {
    get<T = unknown>(namespace: string): T;
    has(namespace: string): boolean;
  }

  // 在组件初始化阶段捕获树内模型注册表与 @@initialState，避免点击 inspect 时在事件回调里调用 getContext 抛错。
  let scopedModelRegistry: ModelRegistryLike | undefined;
  try {
    const contexts = getAllContexts();
    for (const [key, val] of contexts.entries()) {
      if (
        typeof key === 'symbol' &&
        key.description === 'svadmin-models-registry' &&
        val &&
        typeof val === 'object' &&
        typeof (val as ModelRegistryLike).get === 'function' &&
        typeof (val as ModelRegistryLike).has === 'function'
      ) {
        scopedModelRegistry = val as ModelRegistryLike;
        break;
      }
    }
  } catch {
    scopedModelRegistry = undefined;
  }

  let capturedInitialState: unknown = undefined;
  try {
    capturedInitialState = useModel('@@initialState');
  } catch {
    capturedInitialState = undefined;
  }

  let modelNamespace = $state('');
  let inspectedModelJson = $state<string | null>(null);
  let modelError = $state<string | null>(null);
  let selectedResourceName = $state<string | null>(null);

  const inspectedResource = $derived(
    selectedResourceName ? resources.find((item) => item.name === selectedResourceName) ?? null : null,
  );
  const inspectedResourceJson = $derived.by(() => {
    if (!inspectedResource) return null;
    const summary = {
      name: inspectedResource.name,
      identifier: inspectedResource.identifier ?? 'id',
      label: inspectedResource.label,
      fields: inspectedResource.fields.map((field) => ({
        key: field.key,
        type: field.type,
        required: Boolean(field.required),
        ...(field.label ? { label: field.label } : {}),
        ...(field.description ? { description: field.description } : {}),
      })),
    };
    return JSON.stringify(redactDevtoolsRecord(summary as Record<string, unknown>), null, 2);
  });

  function inspectNamedModel(): void {
    const ns = modelNamespace.trim();
    if (!ns) return;
    modelError = null;
    try {
      let value: unknown;
      if (ns === '@@initialState') {
        value = initialStateCtrl ?? capturedInitialState ?? useModel(ns);
      } else if (scopedModelRegistry && scopedModelRegistry.has(ns)) {
        value = scopedModelRegistry.get(ns);
      } else {
        value = useModel(ns);
      }
      if (value && typeof value === 'object' && !Array.isArray(value)) {
        inspectedModelJson = JSON.stringify(redactDevtoolsRecord(value as Record<string, unknown>), null, 2);
      } else {
        inspectedModelJson = JSON.stringify(value, null, 2);
      }
    } catch (err) {
      inspectedModelJson = null;
      modelError = err instanceof Error ? err.message : 'Model unavailable';
    }
  }

  let sseUrl = $state('/__svadmin_devtools/events');
  let sseStatus = $state<'idle' | 'connected' | 'error'>('idle');
  let sseEventsCount = $state(0);
  let disposeSse = $state<(() => void) | null>(null);

  function toggleSse(): void {
    if (disposeSse) {
      disposeSse();
      disposeSse = null;
      sseStatus = 'idle';
      return;
    }
    disposeSse = subscribeDevtoolsEvents({
      url: sseUrl.trim() || '/__svadmin_devtools/events',
      onOpen: () => { sseStatus = 'connected'; },
      onEvent: (evt) => {
        sseEventsCount += 1;
        onSseEvent?.(evt);
      },
      onError: () => { sseStatus = 'error'; },
    });
  }

  onDestroy(() => {
    disposeSse?.();
  });
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-2.5 space-y-2" data-testid="devtools-state-panel">
    <div class="py-1">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-1 px-1">{msg.router}</h4>
      <div class="flex items-center justify-between px-1 py-0.5 rounded hover:bg-muted/50">
        <span class="text-xs text-foreground">{msg.path}</span>
        <Badge variant="secondary" class="font-mono text-[0.6875rem]">{path}</Badge>
      </div>
    </div>

    <Separator />

    <div class="py-1">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-1 px-1">{msg.theme}</h4>
      <div class="flex items-center justify-between px-1 py-0.5 rounded hover:bg-muted/50">
        <span class="text-xs text-foreground">{msg.mode}</span>
        <Badge variant="secondary" class="font-mono text-[0.6875rem]">{theme}</Badge>
      </div>
      <div class="flex items-center justify-between px-1 py-0.5 rounded hover:bg-muted/50">
        <span class="text-xs text-foreground">{msg.color}</span>
        <Badge variant="secondary" class="font-mono text-[0.6875rem]">{colorTheme}</Badge>
      </div>
    </div>

    <Separator />

    <div class="py-1">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-1 px-1">{msg.i18n}</h4>
      <div class="flex items-center justify-between px-1 py-0.5 rounded hover:bg-muted/50">
        <span class="text-xs text-foreground">{msg.locale}</span>
        <Badge variant="secondary" class="font-mono text-[0.6875rem]">{locale}</Badge>
      </div>
    </div>

    <Separator />

    <div class="py-1" data-testid="devtools-live-access-map">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-1 px-1">{msg.accessMap}</h4>
      {#if accessEntries.length === 0}
        <p class="px-1 text-[0.6875rem] text-muted-foreground">{msg.accessMapEmpty}</p>
      {:else}
        <div class="flex flex-wrap gap-1 px-1">
          {#each accessEntries as entry (entry.key)}
            <Badge variant={entry.allowed ? 'secondary' : 'destructive'} class="font-mono text-[0.625rem]">
              {entry.key}: {entry.display}
            </Badge>
          {/each}
        </div>
      {/if}
    </div>

    <Separator />

    <div class="py-1 space-y-1.5" data-testid="devtools-initial-state">
      <div class="flex items-center justify-between px-1">
        <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">{msg.initialState}</h4>
        {#if initialStateCtrl?.refresh}
          <Button type="button" size="sm" variant="ghost" class="h-6 px-2 text-[0.6875rem]" onclick={() => void initialStateCtrl.refresh?.()}>
            <RefreshCw class="me-1 h-3 w-3" />
            <span>{initialStateCtrl.loading ? msg.loading : msg.refresh}</span>
          </Button>
        {/if}
      </div>
      {#if redactedInitialState !== null}
        <pre class="max-h-28 overflow-auto rounded border bg-muted/30 p-2 font-mono text-[0.6875rem]" data-testid="devtools-initial-state-json">{redactedInitialState}</pre>
      {:else}
        <p class="px-1 text-[0.6875rem] text-muted-foreground">{msg.initialStateEmpty}</p>
      {/if}
    </div>

    <Separator />

    <div class="py-1 space-y-1.5" data-testid="devtools-model-inspector">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground px-1">{msg.modelInspector}</h4>
      <div class="flex items-center gap-1.5 px-1">
        <Input bind:value={modelNamespace} placeholder={msg.modelPlaceholder} class="h-7 text-xs" />
        <Button type="button" size="sm" variant="outline" class="h-7 px-2.5 text-[0.6875rem]" onclick={inspectNamedModel}>
          {msg.inspectBtn}
        </Button>
      </div>
      {#if modelError}
        <p class="px-1 text-[0.6875rem] text-destructive">{modelError}</p>
      {:else if inspectedModelJson !== null}
        <pre class="max-h-28 overflow-auto rounded border bg-muted/30 p-2 font-mono text-[0.6875rem]">{inspectedModelJson}</pre>
      {/if}
    </div>

    <Separator />

    <div class="py-1 space-y-1.5" data-testid="devtools-sse-stream">
      <div class="flex items-center justify-between px-1">
        <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">{msg.sseStream}</h4>
        <Badge variant={sseStatus === 'connected' ? 'secondary' : sseStatus === 'error' ? 'destructive' : 'outline'} class="text-[0.625rem]">
          {sseStatus === 'connected' ? `${msg.sseConnected} (${sseEventsCount})` : msg.sseDisconnected}
        </Badge>
      </div>
      <div class="flex items-center gap-1.5 px-1">
        <Input bind:value={sseUrl} class="h-7 font-mono text-[0.6875rem]" aria-label={msg.sseStream} />
        <Button type="button" size="sm" variant="outline" class="h-7 px-2.5 text-[0.6875rem]" onclick={toggleSse}>
          <Radio class="me-1 h-3 w-3" />
          <span>{disposeSse ? msg.sseDisconnect : msg.sseConnect}</span>
        </Button>
      </div>
    </div>

    <Separator />

    <div class="py-1 space-y-1.5">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground mb-1 px-1">{msg.resources} ({resources.length})</h4>
      {#each resources as resource (resource.identifier ?? resource.name)}
        <button
          type="button"
          data-testid={`devtools-state-resource-${resource.name}`}
          class="w-full flex items-center justify-between px-1 py-0.5 rounded text-start hover:bg-muted/50 {selectedResourceName === resource.name ? 'bg-primary/10 font-medium' : ''}"
          onclick={() => {
            selectedResourceName = selectedResourceName === resource.name ? null : resource.name;
          }}
        >
          <span class="text-xs text-foreground">{resource.name}</span>
          <Badge variant="outline" class="font-mono text-[0.6875rem]">{resource.fields.length} {msg.fields}</Badge>
        </button>
      {/each}
      {#if inspectedResource && inspectedResourceJson}
        <div class="rounded border bg-muted/30 p-2 space-y-1" data-testid="devtools-resource-schema">
          <div class="flex items-center justify-between text-[0.6875rem]">
            <span class="font-mono font-semibold text-foreground">{inspectedResource.name} ({inspectedResource.identifier ?? 'id'})</span>
            <span class="text-muted-foreground">{inspectedResource.fields.length} {msg.fields}</span>
          </div>
          <pre class="max-h-36 overflow-auto font-mono text-[0.6875rem]">{inspectedResourceJson}</pre>
        </div>
      {/if}
    </div>
  </div>
</ScrollArea>
