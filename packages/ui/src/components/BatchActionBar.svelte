<script lang="ts">
  import type { Snippet } from 'svelte';
  import { CheckCircle2, X } from '@lucide/svelte';
  import { Button } from './ui/button/index.js';
  import { Badge } from './ui/badge/index.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';

  const i18n = useTranslation();

  interface Props {
    selectedCount?: number;
    totalCount?: number;
    selectedLabel?: string;
    clearLabel?: string;
    ariaLabel?: string;
    pending?: boolean;
    pendingLabel?: string;
    /** 全量匹配等选择模式可在零计数时保留清除入口。 */
    forceVisible?: boolean;
    variant?: 'default' | 'floating' | 'subtle';
    onclear?: () => void;
    actions?: Snippet;
    children?: Snippet;
    class?: string;
  }

  let {
    selectedCount = 0,
    totalCount,
    selectedLabel,
    clearLabel,
    ariaLabel,
    pending = false,
    pendingLabel,
    forceVisible = false,
    variant = 'default',
    onclear,
    actions,
    children,
    class: className = '',
  }: Props = $props();

  const isVisible = $derived(selectedCount > 0 || pending || forceVisible);
  const clearText = $derived(clearLabel ?? i18n.t('common.clearSelection'));
  const regionLabel = $derived(ariaLabel ?? i18n.t('common.batchActions'));
  const busyText = $derived(pendingLabel ?? i18n.t('common.processing'));
  const displayText = $derived.by(() => {
    if (selectedLabel) {
      return selectedLabel.replace('{count}', String(selectedCount));
    }
    return totalCount !== undefined
      ? i18n.t('common.selectedOfTotal', { count: selectedCount, total: totalCount })
      : i18n.t('common.selectedCount', { count: selectedCount });
  });

  function handleClear() {
    if (!pending) onclear?.();
  }
</script>

<span class="sr-only" role="status" aria-live="polite" aria-atomic="true">{pending ? busyText : ''}</span>

{#if isVisible}
  {#if variant === 'floating'}
    <div
      class={cn(
        'bg-[var(--svadmin-pro-table-batch-bar-bg,var(--accent))] svadmin-batch-action-bar svadmin-batch-action-bar--floating fixed bottom-6 left-1/2 z-40 flex w-max max-w-[calc(100%-2rem)] -translate-x-1/2 flex-wrap items-center justify-between gap-3 rounded-lg border border-border/80 bg-background/95 px-4 py-2.5 text-xs shadow-[var(--shadow-overlay)] backdrop-blur-md animate-in fade-in-0 slide-in-from-bottom-2 duration-200 motion-reduce:animate-none',
        className,
      )}
      role="region"
      aria-label={regionLabel}
      aria-busy={pending || undefined}
    >
      <div class="svadmin-batch-action-bar__selection flex items-center gap-2 border-e border-border/60 pe-2">
        <CheckCircle2 class="svadmin-batch-action-bar__icon size-4 shrink-0 text-primary" aria-hidden="true" />
        <span class="svadmin-batch-action-bar__label font-medium text-foreground tabular-nums">{displayText}</span>
        {#if pending}<span aria-hidden="true" class="text-muted-foreground">{busyText}</span>{/if}
      </div>

      {#if actions}
        <div class="svadmin-batch-action-bar__actions flex flex-wrap items-center gap-1.5" inert={pending}>
          {@render actions()}
        </div>
      {/if}

      {#if children}
        <div class="svadmin-batch-action-bar__actions flex flex-wrap items-center gap-1.5" inert={pending}>
          {@render children()}
        </div>
      {/if}

      {#if onclear}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          class="svadmin-batch-action-bar__clear h-7 min-h-7 cursor-pointer rounded-xs px-2 text-xs text-muted-foreground hover:text-foreground"
          onclick={handleClear}
          aria-label={clearText}
          disabled={pending}
        >
          <X class="svadmin-batch-action-bar__clear-icon me-1 size-3.5" aria-hidden="true" />
          {clearText}
        </Button>
      {/if}
    </div>
  {:else}
    <div
      class={cn(
        'svadmin-batch-action-bar flex flex-wrap items-center justify-between gap-2 rounded-md border px-3 py-2 text-xs',
        variant === 'subtle'
          ? 'svadmin-batch-action-bar--subtle border-border/60 bg-muted/40'
          : 'border-primary/20 bg-primary/5',
        className,
      )}
      role="region"
      aria-label={regionLabel}
      aria-busy={pending || undefined}
    >
      <div class="svadmin-batch-action-bar__selection flex flex-wrap items-center gap-2">
        <Badge
          variant="secondary"
          class="svadmin-batch-action-bar__count h-5 border-primary/20 bg-primary/15 px-1.5 text-xs text-primary tabular-nums"
        >
          {selectedCount}
        </Badge>
        <span class="svadmin-batch-action-bar__label font-medium text-foreground tabular-nums">{displayText}</span>
        {#if pending}<span aria-hidden="true" class="text-muted-foreground">{busyText}</span>{/if}
        {#if onclear}
          <button
            type="button"
            class="svadmin-batch-action-bar__clear ms-1 cursor-pointer rounded-xs border-0 bg-transparent p-0 text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground focus-visible:outline-[length:var(--svadmin-focus-width,2px)] focus-visible:outline-offset-[var(--svadmin-focus-offset,2px)] focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50"
            onclick={handleClear}
            disabled={pending}
          >
            {clearText}
          </button>
        {/if}
      </div>

      <div class="svadmin-batch-action-bar__actions flex flex-wrap items-center gap-1.5" inert={pending}>
        {#if actions}
          {@render actions()}
        {/if}
        {#if children}
          {@render children()}
        {/if}
      </div>
    </div>
  {/if}
{/if}
