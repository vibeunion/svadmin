<script lang="ts">
  import { onMount } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, RefreshCw, Search } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';

  interface TokenEntry {
    readonly name: string;
    readonly value: string;
    readonly category: 'color' | 'layout';
  }

  interface Props {
    theme?: string;
    colorTheme?: string;
  }

  const TOKEN_CATALOG: ReadonlyArray<{ name: string; category: 'color' | 'layout' }> = [
    { name: '--primary', category: 'color' },
    { name: '--primary-foreground', category: 'color' },
    { name: '--background', category: 'color' },
    { name: '--foreground', category: 'color' },
    { name: '--card', category: 'color' },
    { name: '--muted', category: 'color' },
    { name: '--muted-foreground', category: 'color' },
    { name: '--border', category: 'color' },
    { name: '--ring', category: 'color' },
    { name: '--success', category: 'color' },
    { name: '--warning', category: 'color' },
    { name: '--destructive', category: 'color' },
    { name: '--info', category: 'color' },
    { name: '--radius', category: 'layout' },
    { name: '--svadmin-font-size-base', category: 'layout' },
    { name: '--svadmin-button-radius', category: 'layout' },
    { name: '--svadmin-card-padding', category: 'layout' },
    { name: '--svadmin-table-row-height', category: 'layout' },
  ];

  let { theme = 'light', colorTheme = 'default' }: Props = $props();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  let tokens = $state<TokenEntry[]>([]);
  let direction = $state('ltr');
  let search = $state('');
  let categoryFilter = $state<'all' | 'color' | 'layout'>('all');
  let copiedToken = $state<string | null>(null);

  const filteredTokens = $derived.by(() => {
    const q = search.trim().toLowerCase();
    return tokens.filter((entry) => {
      if (categoryFilter !== 'all' && entry.category !== categoryFilter) return false;
      if (!q) return true;
      return entry.name.toLowerCase().includes(q) || entry.value.toLowerCase().includes(q);
    });
  });

  function isColorValue(value: string): boolean {
    return (
      value.startsWith('#')
      || value.startsWith('oklch')
      || value.startsWith('rgb')
      || value.startsWith('hsl')
    );
  }

  function refreshTokens(): void {
    if (typeof document === 'undefined' || typeof getComputedStyle === 'undefined') return;
    const style = getComputedStyle(document.documentElement);
    direction = document.documentElement.dir || style.direction || 'ltr';
    tokens = TOKEN_CATALOG.map((item) => ({
      name: item.name,
      category: item.category,
      value: style.getPropertyValue(item.name).trim() || '(unset)',
    }));
  }

  async function copyText(text: string, id: string): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      copiedToken = id;
      setTimeout(() => {
        if (copiedToken === id) copiedToken = null;
      }, 1500);
    } catch {
      copiedToken = null;
    }
  }

  function copyAllCss(): void {
    const lines = filteredTokens.map((entry) => `  ${entry.name}: ${entry.value};`);
    void copyText(`:root {\n${lines.join('\n')}\n}`, '__all__');
  }

  onMount(refreshTokens);
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-3" data-testid="devtools-token-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {isZh ? '设计令牌检查器' : 'Design Token Inspector'}
      </h4>
      <div class="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">{theme} / {colorTheme}</Badge>
        <Badge variant="secondary">dir={direction}</Badge>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      <div class="relative min-w-[160px] flex-1">
        <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          bind:value={search}
          placeholder={isZh ? '搜索变量名或计算值…' : 'Filter token name or value…'}
          class="h-7 ps-7 text-xs"
          aria-label={isZh ? '搜索设计令牌' : 'Filter design tokens'}
          data-testid="devtools-token-search"
        />
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        class="h-7 px-2 text-[0.6875rem]"
        aria-label={isZh ? '刷新令牌' : 'Refresh tokens'}
        onclick={refreshTokens}
      >
        <RefreshCw class="h-3 w-3" />
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        class="h-7 px-2 text-[0.6875rem]"
        data-testid="devtools-token-copy-all"
        onclick={copyAllCss}
      >
        {#if copiedToken === '__all__'}
          <Check class="me-1 h-3 w-3 text-success" />
          <span>{isZh ? '已复制' : 'Copied'}</span>
        {:else}
          <Copy class="me-1 h-3 w-3" />
          <span>{isZh ? '复制 CSS' : 'Copy CSS'}</span>
        {/if}
      </Button>
    </div>

    <div class="flex items-center gap-1" role="group" aria-label={isZh ? '令牌分类筛选' : 'Token category filter'}>
      {#each (['all', 'color', 'layout'] as const) as cat (cat)}
        <button
          type="button"
          class="rounded border px-2 py-0.5 text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {categoryFilter === cat ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
          onclick={() => { categoryFilter = cat; }}
        >
          {cat === 'all' ? (isZh ? '全部' : 'All') : cat === 'color' ? (isZh ? '色彩' : 'Colors') : (isZh ? '尺寸/圆角' : 'Layout')}
        </button>
      {/each}
    </div>

    <div class="space-y-1.5">
      {#if filteredTokens.length === 0}
        <div class="rounded-md border px-2.5 py-3 text-[0.6875rem] text-muted-foreground">
          {isZh ? '没有匹配的设计令牌。' : 'No design tokens match the current filter.'}
        </div>
      {:else}
        {#each filteredTokens as entry (entry.name)}
          <div class="flex items-center justify-between gap-2 rounded-md border px-2.5 py-1.5 text-xs" data-testid="devtools-token-row">
            <code class="text-[0.6875rem] text-foreground">{entry.name}</code>
            <div class="flex min-w-0 items-center gap-1.5">
              {#if isColorValue(entry.value)}
                <span class="h-3.5 w-3.5 shrink-0 rounded border border-border" style:background-color={entry.value}></span>
              {/if}
              <span class="truncate font-mono text-[0.6875rem] text-muted-foreground">{entry.value}</span>
              <button
                type="button"
                class="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`${isZh ? '复制' : 'Copy'} ${entry.name}`}
                onclick={() => copyText(`${entry.name}: ${entry.value};`, entry.name)}
              >
                {#if copiedToken === entry.name}
                  <Check class="h-3 w-3 text-success" />
                {:else}
                  <Copy class="h-3 w-3" />
                {/if}
              </button>
            </div>
          </div>
        {/each}
      {/if}
    </div>

    <span class="sr-only" aria-live="polite">
      {copiedToken ? (isZh ? '已复制令牌到剪贴板' : 'Token copied to clipboard') : ''}
    </span>
  </div>
</ScrollArea>
