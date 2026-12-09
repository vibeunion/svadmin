<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, Search } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';

  interface RouteResourceSummary {
    readonly name: string;
    readonly label?: string;
    readonly fields?: readonly unknown[];
  }

  interface Props {
    path?: string;
    locale?: string;
    resourcesCount?: number;
    timelineCount?: number;
    resources?: readonly RouteResourceSummary[];
  }

  let {
    path = '/',
    locale = 'en',
    resourcesCount = 0,
    timelineCount = 0,
    resources = [],
  }: Props = $props();

  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  let resourceSearch = $state('');
  let copiedKey = $state<string | null>(null);

  const filteredResources = $derived.by(() => {
    const q = resourceSearch.trim().toLowerCase();
    if (!q) return resources;
    return resources.filter((item) =>
      `${item.name} ${item.label ?? ''}`.toLowerCase().includes(q),
    );
  });

  async function copyValue(text: string, key: string): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      copiedKey = key;
      setTimeout(() => {
        if (copiedKey === key) copiedKey = null;
      }, 1500);
    } catch {
      copiedKey = null;
    }
  }

  function copyRouteSnapshot(): void {
    const snapshot = {
      path,
      locale,
      resourcesCount: resources.length || resourcesCount,
      timelineCount,
      resources: resources.map((r) => r.name),
    };
    void copyValue(JSON.stringify(snapshot, null, 2), 'snapshot');
  }
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-3" data-testid="devtools-route-panel">
    <div class="flex items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {isZh ? '路由与渲染剖析器' : 'Route & Render Profiler'}
      </h4>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        class="h-6 px-2 text-[0.6875rem]"
        data-testid="devtools-route-copy-snapshot"
        onclick={copyRouteSnapshot}
      >
        {#if copiedKey === 'snapshot'}
          <Check class="me-1 h-3 w-3 text-success" />
          <span>{isZh ? '已复制' : 'Copied'}</span>
        {:else}
          <Copy class="me-1 h-3 w-3" />
          <span>{isZh ? '复制快照' : 'Copy Snapshot'}</span>
        {/if}
      </Button>
    </div>

    <dl class="space-y-2 text-xs">
      <div class="flex items-center justify-between gap-2 rounded-md border px-2.5 py-2">
        <dt class="text-muted-foreground">{isZh ? '当前路由路径' : 'Active Route Path'}</dt>
        <dd class="flex items-center gap-1.5">
          <Badge variant="secondary" class="font-mono">{path}</Badge>
          <button
            type="button"
            class="rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label={isZh ? '复制路由路径' : 'Copy route path'}
            data-testid="devtools-route-copy-path"
            onclick={() => copyValue(path, 'path')}
          >
            {#if copiedKey === 'path'}
              <Check class="h-3 w-3 text-success" />
            {:else}
              <Copy class="h-3 w-3" />
            {/if}
          </button>
        </dd>
      </div>
      <div class="flex items-center justify-between rounded-md border px-2.5 py-2">
        <dt class="text-muted-foreground">{isZh ? '当前语言环境' : 'Active Locale'}</dt>
        <dd><Badge variant="outline" class="font-mono">{locale}</Badge></dd>
      </div>
      <div class="flex items-center justify-between rounded-md border px-2.5 py-2">
        <dt class="text-muted-foreground">{isZh ? '已注册资源数' : 'Registered Resources'}</dt>
        <dd class="font-mono font-medium">{resources.length || resourcesCount}</dd>
      </div>
      <div class="flex items-center justify-between rounded-md border px-2.5 py-2">
        <dt class="text-muted-foreground">{isZh ? '捕获的响应式更新' : 'Reactive Updates Captured'}</dt>
        <dd class="font-mono font-medium">{timelineCount}</dd>
      </div>
    </dl>

    {#if resources.length > 0}
      <div class="space-y-2 border-t pt-2.5">
        <div class="relative">
          <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
          <Input
            bind:value={resourceSearch}
            placeholder={isZh ? '搜索已注册资源…' : 'Filter registered resources…'}
            class="h-7 ps-7 text-xs"
            aria-label={isZh ? '搜索已注册资源' : 'Filter registered resources'}
            data-testid="devtools-route-resource-search"
          />
        </div>
        <div class="space-y-1">
          {#each filteredResources as res (res.name)}
            <div class="flex items-center justify-between gap-2 rounded border px-2 py-1 text-[0.6875rem]" data-testid="devtools-route-resource-row">
              <span class="font-mono text-foreground">{res.name}</span>
              <Badge variant="outline" class="text-[0.625rem]">
                {res.fields?.length ?? 0} {isZh ? '字段' : 'fields'}
              </Badge>
            </div>
          {/each}
        </div>
      </div>
    {/if}

    <span class="sr-only" aria-live="polite">
      {copiedKey ? (isZh ? '已复制到剪贴板' : 'Copied to clipboard') : ''}
    </span>
  </div>
</ScrollArea>
