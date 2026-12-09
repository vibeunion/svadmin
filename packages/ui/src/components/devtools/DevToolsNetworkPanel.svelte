<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, RotateCw, Search, Trash2 } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';
  import { Separator } from '../ui/separator/index.js';
  import type { DevtoolsQueryDiagnostic } from '../../devtools-bridge.js';
  import type { DevtoolsHttpRequestEntry } from './devtools-fetch-interceptor.js';
  import { getDevtoolsMessages } from './devtools-i18n.js';

  interface Props {
    queries?: readonly DevtoolsQueryDiagnostic[];
    httpRequests?: readonly DevtoolsHttpRequestEntry[];
    onRefetch?: (query: DevtoolsQueryDiagnostic) => void;
    onClearHttp?: () => void;
  }

  let { queries = [], httpRequests = [], onRefetch, onClearHttp }: Props = $props();
  const i18n = useTranslation();
  const msg = $derived(getDevtoolsMessages(i18n.locale));

  let search = $state('');
  let statusFilter = $state<'all' | 'success' | 'error' | 'fetching'>('all');
  let copiedId = $state<string | null>(null);

  function durationMs(raw: string): number {
    const parsed = parseFloat(String(raw).replace(/[^\d.]/g, ''));
    return Number.isFinite(parsed) ? parsed : 0;
  }

  const filteredQueries = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return queries.filter((item) => {
      if (statusFilter !== 'all' && item.status !== statusFilter) return false;
      if (!q) return true;
      return `${item.provider} ${item.resource} ${item.operation} ${item.status}`.toLowerCase().includes(q);
    });
  });

  const filteredHttp = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return httpRequests.filter((item) => {
      if (statusFilter === 'error' && item.ok) return false;
      if (statusFilter === 'success' && !item.ok) return false;
      if (!q) return true;
      return `${item.method} ${item.url} ${item.status ?? 'err'}`.toLowerCase().includes(q);
    });
  });

  const maxDuration = $derived(
    Math.max(100, ...filteredQueries.map((q) => durationMs(String(q.duration)))),
  );
  const maxHttpDuration = $derived(
    Math.max(100, ...filteredHttp.map((h) => h.durationMs)),
  );

  async function copySafeText(text: string, id: string): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      copiedId = id;
      setTimeout(() => {
        if (copiedId === id) copiedId = null;
      }, 1500);
    } catch {
      copiedId = null;
    }
  }

  function copyWaterfallSummary(): void {
    const redacted = {
      dataProvider: filteredQueries.map((q) => ({
        provider: q.provider,
        resource: q.resource,
        operation: q.operation,
        status: q.status,
        duration: q.duration,
        retries: q.retries,
      })),
      http: filteredHttp.map((h) => ({
        method: h.method,
        url: h.url,
        status: h.status,
        durationMs: h.durationMs,
      })),
    };
    void copySafeText(JSON.stringify(redacted, null, 2), '__summary__');
  }
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-2.5" data-testid="devtools-network-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {msg.networkTitle}
      </h4>
      <div class="flex items-center gap-1.5">
        <Badge variant="secondary">{filteredQueries.length}/{queries.length} ops</Badge>
        <Button
          type="button"
          size="sm"
          variant="ghost"
          class="h-6 px-2 text-[0.6875rem]"
          data-testid="devtools-network-copy-summary"
          onclick={copyWaterfallSummary}
        >
          {#if copiedId === '__summary__'}
            <Check class="me-1 h-3 w-3 text-success" />
            <span>{msg.copied}</span>
          {:else}
            <Copy class="me-1 h-3 w-3" />
            <span>{msg.copySummary}</span>
          {/if}
        </Button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      <div class="relative min-w-[160px] flex-1">
        <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          bind:value={search}
          placeholder="Filter provider, resource, method, url…"
          class="h-7 ps-7 text-xs"
          aria-label={msg.networkTitle}
          data-testid="devtools-network-search"
        />
      </div>
      <div class="flex items-center gap-1" role="group" aria-label={msg.networkTitle}>
        {#each (['all', 'success', 'error', 'fetching'] as const) as status (status)}
          <button
            type="button"
            class="rounded border px-1.5 py-0.5 text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {statusFilter === status ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
            onclick={() => { statusFilter = status; }}
          >
            {status}
          </button>
        {/each}
      </div>
    </div>

    {#if filteredQueries.length === 0}
      <div class="rounded-md border px-2.5 py-2.5 text-[0.6875rem] text-muted-foreground">
        {msg.dataEmpty}
      </div>
    {:else}
      {#each filteredQueries as query, idx (`${query.provider}:${query.resource}:${query.operation}:${idx}`)}
        {@const ms = durationMs(String(query.duration))}
        {@const widthPct = Math.min(100, Math.max(8, Math.round((ms / maxDuration) * 100)))}
        {@const rowKey = `${query.provider}:${query.resource}:${query.operation}:${idx}`}
        <div class="rounded-md border px-2.5 py-2 space-y-1.5 text-xs" data-testid="devtools-network-row">
          <div class="flex items-center justify-between gap-2">
            <span class="min-w-0 truncate font-medium text-foreground">{query.provider} · {query.resource}.{query.operation}</span>
            <div class="flex shrink-0 items-center gap-1.5">
              <Badge variant={query.status === 'error' ? 'destructive' : 'outline'}>{query.status}</Badge>
              <span class="font-mono text-[0.6875rem] text-muted-foreground">{query.duration}</span>
              <button
                type="button"
                class="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Copy ${query.resource}.${query.operation}`}
                onclick={() => copySafeText(`${query.provider} ${query.resource}.${query.operation} [${query.status}] ${query.duration}`, rowKey)}
              >
                {#if copiedId === rowKey}
                  <Check class="h-3 w-3 text-success" />
                {:else}
                  <Copy class="h-3 w-3" />
                {/if}
              </button>
              {#if onRefetch}
                <button
                  type="button"
                  class="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={`Refetch ${query.resource}.${query.operation}`}
                  onclick={() => onRefetch(query)}
                >
                  <RotateCw class="h-3 w-3" />
                </button>
              {/if}
            </div>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div class="h-full rounded-full bg-primary" style:width="{widthPct}%"></div>
          </div>
        </div>
      {/each}
    {/if}

    <Separator />

    <div class="space-y-2" data-testid="devtools-http-section">
      <div class="flex items-center justify-between gap-2">
        <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
          {msg.httpTitle}
        </h4>
        <div class="flex items-center gap-1.5">
          <Badge variant="outline">{filteredHttp.length}/{httpRequests.length}</Badge>
          {#if onClearHttp && httpRequests.length > 0}
            <Button type="button" size="sm" variant="ghost" class="h-6 px-2 text-[0.6875rem]" onclick={onClearHttp}>
              <Trash2 class="me-1 h-3 w-3" />
              <span>{msg.clear}</span>
            </Button>
          {/if}
        </div>
      </div>

      {#if filteredHttp.length === 0}
        <div class="rounded-md border px-2.5 py-2.5 text-[0.6875rem] text-muted-foreground">
          {msg.httpEmpty}
        </div>
      {:else}
        {#each filteredHttp as req (req.id)}
          {@const widthPct = Math.min(100, Math.max(8, Math.round((req.durationMs / maxHttpDuration) * 100)))}
          <div class="rounded-md border px-2.5 py-2 space-y-1 text-xs" data-testid="devtools-http-row">
            <div class="flex items-center justify-between gap-2">
              <div class="flex items-center gap-1.5 min-w-0">
                <Badge variant="secondary" class="font-mono text-[0.625rem]">{req.method}</Badge>
                <span class="truncate font-mono text-[0.6875rem] text-foreground">{req.url}</span>
              </div>
              <div class="flex shrink-0 items-center gap-1.5">
                <Badge variant={req.ok ? 'outline' : 'destructive'}>{req.status ?? 'ERR'}</Badge>
                <span class="font-mono text-[0.6875rem] text-muted-foreground">{req.durationMs}ms</span>
              </div>
            </div>
            <div class="h-1 w-full overflow-hidden rounded-full bg-muted">
              <div class="h-full rounded-full {req.ok ? 'bg-primary' : 'bg-destructive'}" style:width="{widthPct}%"></div>
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <span class="sr-only" aria-live="polite">
      {copiedId ? msg.copied : ''}
    </span>
  </div>
</ScrollArea>
