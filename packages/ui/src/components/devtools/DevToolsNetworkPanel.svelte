<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, RotateCw, Search } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';
  import type { DevtoolsQueryDiagnostic } from '../../devtools-bridge.js';

  interface Props {
    queries?: readonly DevtoolsQueryDiagnostic[];
    onRefetch?: (query: DevtoolsQueryDiagnostic) => void;
  }

  let { queries = [], onRefetch }: Props = $props();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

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

  const maxDuration = $derived(
    Math.max(100, ...filteredQueries.map((q) => durationMs(String(q.duration)))),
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
    const redacted = filteredQueries.map((q) => ({
      provider: q.provider,
      resource: q.resource,
      operation: q.operation,
      status: q.status,
      duration: q.duration,
      retries: q.retries,
    }));
    void copySafeText(JSON.stringify(redacted, null, 2), '__summary__');
  }
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-2.5" data-testid="devtools-network-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {isZh ? 'DataProvider 请求瀑布' : 'DataProvider Waterfall'}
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
            <span>{isZh ? '已复制' : 'Copied'}</span>
          {:else}
            <Copy class="me-1 h-3 w-3" />
            <span>{isZh ? '导出摘要' : 'Copy Summary'}</span>
          {/if}
        </Button>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      <div class="relative min-w-[160px] flex-1">
        <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          bind:value={search}
          placeholder={isZh ? '筛选 provider / resource / operation…' : 'Filter provider, resource, operation…'}
          class="h-7 ps-7 text-xs"
          aria-label={isZh ? '筛选 DataProvider 请求' : 'Filter DataProvider requests'}
          data-testid="devtools-network-search"
        />
      </div>
      <div class="flex items-center gap-1" role="group" aria-label={isZh ? '状态筛选' : 'Status filter'}>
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
      <div class="rounded-md border px-2.5 py-3 text-[0.6875rem] text-muted-foreground">
        {queries.length === 0
          ? (isZh ? '缓存中尚无 DataProvider 请求记录。' : 'No DataProvider operations recorded in cache yet.')
          : (isZh ? '当前筛选条件下无匹配请求。' : 'No operations match the active filter.')}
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
                aria-label={`${isZh ? '复制请求摘要' : 'Copy operation'} ${query.resource}.${query.operation}`}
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
                  aria-label={`${isZh ? '重新请求' : 'Refetch'} ${query.resource}.${query.operation}`}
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

    <span class="sr-only" aria-live="polite">
      {copiedId ? (isZh ? '已复制请求摘要' : 'Copied operation summary') : ''}
    </span>
  </div>
</ScrollArea>
