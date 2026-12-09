<script lang="ts">
  import { chartMessages } from './chart-i18n.js';

  interface Props {
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    empty?: boolean | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    height?: number | undefined;
  }

  let {
    loading = false,
    error = null,
    empty = false,
    emptyText,
    locale,
    height = 180,
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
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
    style:min-height={`${Math.max(80, height)}px`}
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
    class="flex w-full items-center justify-center rounded-md border border-destructive/30 bg-destructive/10 px-4 text-xs text-destructive"
    style:min-height={`${Math.max(80, height)}px`}
    role="alert"
    data-chart-error
  >
    <span>{errorText}</span>
  </div>
{:else if empty}
  <div
    class="flex w-full items-center justify-center px-4 text-sm text-muted-foreground"
    style:min-height={`${Math.max(64, Math.min(height, 140))}px`}
    data-chart-empty
  >
    <p>{emptyText ?? msg.empty}</p>
  </div>
{/if}
