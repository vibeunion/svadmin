<script lang="ts">
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, Search, ShieldCheck, ShieldAlert, Trash2 } from '@lucide/svelte';
  import { Button } from '../ui/button/index.js';
  import { Badge } from '../ui/badge/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';

  interface AccessHistoryItem {
    readonly id: number;
    readonly resource: string;
    readonly action: string;
    readonly recordId: string;
    readonly can: boolean;
    readonly reason?: string;
    readonly at: string;
  }

  interface Props {
    resources?: ReadonlyArray<{ name: string }>;
  }

  let { resources = [] }: Props = $props();
  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  const QUICK_ACTIONS = ['list', 'show', 'create', 'edit', 'delete'] as const;

  let resource = $state('');
  let action = $state('list');
  let recordId = $state('');
  let historyFilter = $state('');
  let checking = $state(false);
  let lastResult = $state<{ can: boolean; reason?: string } | null>(null);
  let history = $state<AccessHistoryItem[]>([]);
  let copiedId = $state<string | null>(null);
  let seq = 0;

  const selectedResource = $derived(resource || resources[0]?.name || 'posts');
  const filteredHistory = $derived.by(() => {
    const q = historyFilter.trim().toLowerCase();
    if (!q) return history;
    return history.filter((item) =>
      `${item.resource} ${item.action} ${item.recordId} ${item.can ? 'allowed' : 'denied'} ${item.reason ?? ''}`
        .toLowerCase()
        .includes(q),
    );
  });

  async function copySnippet(text: string, id: string): Promise<void> {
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

  function buildCheckSnippet(): string {
    const paramsPart = recordId.trim() ? `, params: { id: ${JSON.stringify(recordId.trim())} }` : '';
    return `await accessControlProvider.can({ resource: ${JSON.stringify(selectedResource)}, action: ${JSON.stringify(action || 'list')}${paramsPart} });`;
  }

  async function runAccessCheck(): Promise<void> {
    checking = true;
    const targetResource = selectedResource;
    const targetAction = action || 'list';
    const targetRecordId = recordId.trim();
    try {
      const provider = adminContext.accessControlProvider;
      if (!provider) {
        lastResult = {
          can: true,
          reason: isZh
            ? '未配置 AccessControlProvider（默认放行）。'
            : 'No AccessControlProvider configured (default allow).',
        };
      } else {
        const res = await provider.can({
          resource: targetResource,
          action: targetAction,
          ...(targetRecordId ? { params: { id: targetRecordId } } : {}),
        });
        lastResult = {
          can: Boolean(res.can),
          ...(res.reason !== undefined ? { reason: res.reason } : {}),
        };
      }
    } catch (err) {
      lastResult = {
        can: false,
        reason: err instanceof Error ? err.message : 'Access check error',
      };
    } finally {
      if (lastResult) {
        seq += 1;
        history = [
          {
            id: seq,
            resource: targetResource,
            action: targetAction,
            recordId: targetRecordId,
            can: lastResult.can,
            ...(lastResult.reason !== undefined ? { reason: lastResult.reason } : {}),
            at: new Date().toLocaleTimeString(),
          },
          ...history,
        ].slice(0, 12);
      }
      checking = false;
    }
  }
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-3" data-testid="devtools-access-panel">
    <div class="flex items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {isZh ? 'RBAC / 权限诊断' : 'RBAC / Access Tester'}
      </h4>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        class="h-6 px-2 text-[0.6875rem]"
        data-testid="devtools-access-copy"
        onclick={() => copySnippet(buildCheckSnippet(), 'snippet')}
      >
        {#if copiedId === 'snippet'}
          <Check class="me-1 h-3 w-3 text-success" />
          <span>{isZh ? '已复制' : 'Copied'}</span>
        {:else}
          <Copy class="me-1 h-3 w-3" />
          <span>{isZh ? '复制调用' : 'Copy Call'}</span>
        {/if}
      </Button>
    </div>

    {#if resources.length > 0}
      <div class="flex flex-wrap gap-1" role="group" aria-label={isZh ? '快捷资源' : 'Quick resources'}>
        {#each resources.slice(0, 8) as item (item.name)}
          <button
            type="button"
            class="rounded border px-1.5 py-0.5 text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {selectedResource === item.name ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
            onclick={() => { resource = item.name; }}
          >
            {item.name}
          </button>
        {/each}
      </div>
    {/if}

    <div class="grid gap-2 sm:grid-cols-3">
      <Input bind:value={resource} placeholder={selectedResource} class="h-8 text-xs" aria-label={isZh ? '资源名称' : 'Resource'} />
      <Input bind:value={action} placeholder="list | create | edit | delete" class="h-8 text-xs" aria-label={isZh ? '操作类型' : 'Action'} />
      <Input bind:value={recordId} placeholder={isZh ? '记录 ID（可选）' : 'Record ID (optional)'} class="h-8 text-xs" aria-label={isZh ? '记录 ID' : 'Record ID'} />
    </div>

    <div class="flex flex-wrap items-center gap-1" role="group" aria-label={isZh ? '常用操作' : 'Preset actions'}>
      {#each QUICK_ACTIONS as preset (preset)}
        <button
          type="button"
          class="rounded border px-1.5 py-0.5 font-mono text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {action === preset ? 'border-primary bg-primary/10 text-foreground' : 'border-border text-muted-foreground hover:bg-muted/50'}"
          onclick={() => { action = preset; }}
        >
          {preset}
        </button>
      {/each}
    </div>

    <div class="flex items-center justify-between gap-2">
      <Button
        type="button"
        size="sm"
        variant="outline"
        disabled={checking}
        data-testid="devtools-access-run"
        onclick={runAccessCheck}
      >
        {checking
          ? (isZh ? '检查中…' : 'Checking…')
          : (isZh ? '执行 accessControlProvider.can()' : 'Evaluate accessControlProvider.can()')}
      </Button>
      {#if lastResult}
        <Badge variant={lastResult.can ? 'secondary' : 'destructive'} data-testid="devtools-access-result">
          {#if lastResult.can}
            <ShieldCheck class="me-1 h-3 w-3" />
          {:else}
            <ShieldAlert class="me-1 h-3 w-3" />
          {/if}
          {lastResult.can ? 'ALLOWED' : 'DENIED'}
        </Badge>
      {/if}
    </div>

    {#if lastResult?.reason}
      <p class="rounded-md border bg-muted/20 px-2.5 py-2 text-[0.6875rem] text-muted-foreground" role="status">
        {lastResult.reason}
      </p>
    {/if}

    {#if history.length > 0}
      <div class="space-y-2 border-t pt-2.5">
        <div class="flex items-center justify-between gap-2">
          <div class="relative flex-1">
            <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
            <Input
              bind:value={historyFilter}
              placeholder={isZh ? '筛选检查记录…' : 'Filter check history…'}
              class="h-7 ps-7 text-[0.6875rem]"
              aria-label={isZh ? '筛选权限检查记录' : 'Filter access check history'}
              data-testid="devtools-access-filter"
            />
          </div>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            class="h-7 px-2 text-[0.6875rem]"
            aria-label={isZh ? '清空历史' : 'Clear history'}
            onclick={() => { history = []; historyFilter = ''; }}
          >
            <Trash2 class="h-3 w-3" />
          </Button>
        </div>

        <div class="space-y-1">
          {#each filteredHistory as entry (entry.id)}
            <div class="flex items-center justify-between gap-2 rounded border px-2 py-1 text-[0.6875rem]" data-testid="devtools-access-history-row">
              <div class="min-w-0 truncate font-mono text-foreground">
                {entry.resource}.{entry.action}{entry.recordId ? `#${entry.recordId}` : ''}
              </div>
              <div class="flex shrink-0 items-center gap-1.5">
                <Badge variant={entry.can ? 'secondary' : 'destructive'} class="text-[0.625rem]">
                  {entry.can ? 'ALLOW' : 'DENY'}
                </Badge>
                <span class="text-muted-foreground">{entry.at}</span>
              </div>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <span class="sr-only" aria-live="polite">
      {copiedId ? (isZh ? '已复制到剪贴板' : 'Copied to clipboard') : ''}
    </span>
  </div>
</ScrollArea>
