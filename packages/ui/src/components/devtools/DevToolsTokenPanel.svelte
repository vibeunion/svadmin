<script lang="ts">
  import { onMount } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Check, Copy, RefreshCw, RotateCcw, Search } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { Input } from '../ui/input/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';
  import { getDevtoolsMessages } from './devtools-i18n.js';

  interface TokenEntry {
    readonly name: string;
    readonly value: string;
    readonly category: 'color' | 'layout';
    readonly overridden: boolean;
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
  const msg = $derived(getDevtoolsMessages(i18n.locale));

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

  const overrideCount = $derived(tokens.filter((t) => t.overridden).length);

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
    const root = document.documentElement;
    const style = getComputedStyle(root);
    direction = root.dir || style.direction || 'ltr';
    tokens = TOKEN_CATALOG.map((item) => {
      const inlineVal = root.style.getPropertyValue(item.name).trim();
      const computedVal = style.getPropertyValue(item.name).trim();
      return {
        name: item.name,
        category: item.category,
        value: inlineVal || computedVal || '(unset)',
        overridden: inlineVal.length > 0,
      };
    });
  }

  function updateToken(name: string, nextValue: string): void {
    if (typeof document === 'undefined') return;
    const trimmed = nextValue.trim();
    if (!trimmed) {
      document.documentElement.style.removeProperty(name);
    } else {
      document.documentElement.style.setProperty(name, trimmed);
    }
    tokens = tokens.map((entry) =>
      entry.name === name
        ? { ...entry, value: trimmed || '(unset)', overridden: trimmed.length > 0 }
        : entry,
    );
  }

  function resetToken(name: string): void {
    if (typeof document === 'undefined') return;
    document.documentElement.style.removeProperty(name);
    refreshTokens();
  }

  function resetAllOverrides(): void {
    if (typeof document === 'undefined') return;
    for (const item of TOKEN_CATALOG) {
      document.documentElement.style.removeProperty(item.name);
    }
    refreshTokens();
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

  $effect(() => {
    void theme;
    void colorTheme;
    refreshTokens();
  });
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-3" data-testid="devtools-token-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="text-[0.6875rem] font-bold uppercase tracking-widest text-muted-foreground">
        {msg.tokenTitle}
      </h4>
      <div class="flex flex-wrap items-center gap-1.5">
        <Badge variant="outline">{theme} / {colorTheme}</Badge>
        <Badge variant="secondary">dir={direction}</Badge>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      <div class="relative min-w-[140px] flex-1">
        <Search class="pointer-events-none absolute start-2 top-2 h-3.5 w-3.5 text-muted-foreground" />
        <Input
          bind:value={search}
          placeholder={msg.tokenFilter}
          class="h-7 ps-7 text-xs"
          aria-label={msg.tokenFilter}
          data-testid="devtools-token-search"
        />
      </div>
      <Button
        type="button"
        size="sm"
        variant="outline"
        class="h-7 px-2 text-[0.6875rem]"
        aria-label={msg.refresh}
        onclick={refreshTokens}
      >
        <RefreshCw class="h-3 w-3" />
      </Button>
      {#if overrideCount > 0}
        <Button
          type="button"
          size="sm"
          variant="outline"
          class="h-7 px-2 text-[0.6875rem]"
          data-testid="devtools-token-reset-all"
          onclick={resetAllOverrides}
        >
          <RotateCcw class="me-1 h-3 w-3" />
          <span>{msg.tokenResetAll}</span>
        </Button>
      {/if}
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
          <span>{msg.copied}</span>
        {:else}
          <Copy class="me-1 h-3 w-3" />
          <span>{msg.copyCss}</span>
        {/if}
      </Button>
    </div>

    <div class="flex items-center gap-1" role="group" aria-label={msg.tokenTitle}>
      {#each (['all', 'color', 'layout'] as const) as cat (cat)}
        <button
          type="button"
          class="rounded border px-2 py-0.5 text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {categoryFilter === cat ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
          onclick={() => { categoryFilter = cat; }}
        >
          {cat === 'all' ? msg.tokenAll : cat === 'color' ? msg.tokenColor : msg.tokenLayout}
        </button>
      {/each}
    </div>

    <div class="space-y-1.5">
      {#if filteredTokens.length === 0}
        <div class="rounded-md border px-2.5 py-3 text-[0.6875rem] text-muted-foreground">
          —
        </div>
      {:else}
        {#each filteredTokens as entry (entry.name)}
          <div class="flex items-center justify-between gap-2 rounded-md border px-2 py-1.5 text-xs" data-testid="devtools-token-row">
            <div class="flex items-center gap-1.5 min-w-0">
              {#if isColorValue(entry.value)}
                <span class="h-3.5 w-3.5 shrink-0 rounded border border-border" style:background-color={entry.value}></span>
              {/if}
              <code class="truncate text-[0.6875rem] text-foreground">{entry.name}</code>
              {#if entry.overridden}
                <Badge variant="secondary" class="h-4 px-1 text-[0.625rem]">{msg.tokenEdited}</Badge>
              {/if}
            </div>
            <div class="flex shrink-0 items-center gap-1">
              {#if entry.category === 'color' && /^#[0-9a-fA-F]{6}$/.test(entry.value)}
                <input
                  type="color"
                  class="h-6 w-6 cursor-pointer rounded border border-border bg-transparent p-0"
                  aria-label={`Color picker for ${entry.name}`}
                  value={entry.value}
                  oninput={(e) => updateToken(entry.name, (e.currentTarget as HTMLInputElement).value)}
                />
              {/if}
              <input
                type="text"
                class="h-6 w-32 rounded border border-border bg-background px-1.5 font-mono text-[0.6875rem] text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                aria-label={`Edit ${entry.name}`}
                data-testid={`devtools-token-input-${entry.name}`}
                value={entry.value}
                onchange={(e) => updateToken(entry.name, (e.currentTarget as HTMLInputElement).value)}
              />
              {#if entry.overridden}
                <button
                  type="button"
                  class="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                  aria-label={`Reset ${entry.name}`}
                  data-testid={`devtools-token-reset-${entry.name}`}
                  onclick={() => resetToken(entry.name)}
                >
                  <RotateCcw class="h-3 w-3" />
                </button>
              {/if}
              <button
                type="button"
                class="shrink-0 rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                aria-label={`Copy ${entry.name}`}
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
      {copiedToken ? msg.copied : ''}
    </span>
  </div>
</ScrollArea>
