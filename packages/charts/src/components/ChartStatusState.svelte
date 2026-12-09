<script lang="ts">
  import type { Snippet } from 'svelte';
  import { chartMessages } from './chart-i18n.js';

  interface Props {
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    emptySlot?: Snippet | undefined;
    onretry?: (() => void) | undefined;
    locale?: string | undefined;
    height?: number | undefined;
  }

  let {
    loading = false,
    error = null,
    empty = false,
    emptyText,
    emptySlot,
    onretry,
    locale,
    height = 180,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const minHeight = $derived(height < 64 ? Math.max(24, height) : Math.max(80, height));
  const emptyMinHeight = $derived(height < 64 ? Math.max(24, height) : Math.max(64, Math.min(height, 140)));
  const errorText = $derived.by(() => {
    if (!error) return '';
    if (error instanceof Error) return error.message || msg.error;
    if (typeof error === 'string') return error || msg.error;
    return msg.error;
  });
</script>

{#if loading}
  <div
    class="flex w-full items-center justify-center rounded-md border border-border/60 bg-muted/20 px-4 text-xs text-muted-foreground"
    style:min-height={`${minHeight}px`}
    role="status"
    aria-busy="true"
    data-chart-loading
  >
    <span class="inline-flex items-center gap-2">
      <span class="h-3.5 w-3.5 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden="true"></span>
      <span>{msg.loading}</span>
    </span>
  </div>
{:else if error}
  <div
    class="flex w-full flex-col items-center justify-center gap-2 rounded-md border border-destructive/30 bg-destructive/10 px-4 py-2 text-xs text-destructive"
    style:min-height={`${minHeight}px`}
    role="alert"
    data-chart-error
  >
    <span>{errorText}</span>
    {#if onretry}
      <button
        type="button"
        data-chart-retry
        class="inline-flex items-center gap-1 rounded border border-destructive/40 bg-background px-2.5 py-1 text-[11px] font-medium text-foreground transition-colors hover:bg-muted"
        onclick={onretry}
      >
        {msg.retry}
      </button>
    {/if}
  </div>
{:else if empty}
  <div
    class="flex w-full flex-col items-center justify-center gap-1.5 px-4 text-sm text-muted-foreground"
    style:min-height={`${emptyMinHeight}px`}
    data-chart-empty
  >
    {#if emptySlot}
      {@render emptySlot()}
    {:else}
      {#if height >= 64}
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="1.5"
          class="opacity-45"
          aria-hidden="true"
          data-chart-empty-icon
        >
          <path stroke-linecap="round" stroke-linejoin="round" d="M3 19h18M6 16v-4m4 4V8m4 8v-6m4 6V5" />
        </svg>
      {/if}
      <p>{emptyText ?? msg.empty}</p>
    {/if}
  </div>
{/if}
