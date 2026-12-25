<script module lang="ts">
  import type { Snippet } from 'svelte';

  export type AlertBannerTone = 'info' | 'success' | 'warning' | 'danger';

  export interface AlertBannerProps {
    tone?: AlertBannerTone | undefined;
    title?: string | Snippet | undefined;
    description?: string | Snippet | undefined;
    actionLabel?: string | undefined;
    closable?: boolean | undefined;
    closeLabel?: string | undefined;
    bordered?: boolean | undefined;
    compact?: boolean | undefined;
    visible?: boolean | undefined;
    defaultVisible?: boolean | undefined;
    icon?: Snippet | undefined;
    actions?: Snippet | undefined;
    children?: Snippet | undefined;
    class?: string | undefined;
    onAction?: (() => void) | undefined;
    onClose?: (() => void) | undefined;
  }
</script>

<script lang="ts">
  import { untrack } from 'svelte';
  import { AlertTriangle, CheckCircle2, Info, OctagonAlert, X } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    tone = 'info',
    title,
    description,
    actionLabel,
    closable = false,
    closeLabel = 'Dismiss announcement',
    bordered = true,
    compact = false,
    visible = $bindable<boolean | undefined>(undefined),
    defaultVisible = true,
    icon,
    actions,
    children,
    class: className = '',
    onAction,
    onClose,
  }: AlertBannerProps = $props();

  let internalVisible = $state(untrack(() => defaultVisible));
  const isVisible = $derived(visible !== undefined ? visible : internalVisible);

  const toneSurfaceMap: Record<AlertBannerTone, string> = {
    info: 'bg-[var(--primary-light-1,var(--accent))] text-foreground border-primary/25',
    success: 'bg-[var(--success-light-1,var(--accent))] text-foreground border-success/30',
    warning: 'bg-[var(--warning-light-1,var(--accent))] text-foreground border-warning/35',
    danger: 'bg-[var(--danger-light-1,var(--accent))] text-foreground border-destructive/35',
  };

  const toneIconMap: Record<AlertBannerTone, string> = {
    info: 'text-primary',
    success: 'text-success',
    warning: 'text-warning',
    danger: 'text-destructive',
  };

  const DefaultIcon = $derived(
    tone === 'success'
      ? CheckCircle2
      : tone === 'warning'
        ? AlertTriangle
        : tone === 'danger'
          ? OctagonAlert
          : Info,
  );

  function handleDismiss(): void {
    internalVisible = false;
    if (visible !== undefined) visible = false;
    onClose?.();
  }
</script>

{#if isVisible}
  <div
    role={tone === 'danger' || tone === 'warning' ? 'alert' : 'status'}
    data-svadmin-component="AlertBanner"
    data-slot="alert-banner"
    data-tone={tone}
    data-compact={compact ? 'true' : undefined}
    class={cn(
      'flex w-full min-w-0 items-center justify-between gap-3',
      compact ? 'px-3 py-1.5 text-xs' : 'px-4 py-2.5 text-sm',
      bordered && 'border-b',
      toneSurfaceMap[tone],
      className,
    )}
  >
    <div class="flex min-w-0 flex-1 items-start gap-2.5 sm:items-center">
      <span class={cn('mt-0.5 inline-flex shrink-0 items-center sm:mt-0', toneIconMap[tone])} aria-hidden="true">
        {#if icon}
          {@render icon()}
        {:else}
          <DefaultIcon class="size-4" />
        {/if}
      </span>

      <div class="flex min-w-0 flex-1 flex-col gap-0.5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-2">
        {#if title}
          <span class="font-medium text-foreground" data-slot="alert-banner-title">
            {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
          </span>
        {/if}
        {#if description}
          <span class="min-w-0 text-muted-foreground [overflow-wrap:anywhere]" data-slot="alert-banner-description">
            {#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
          </span>
        {/if}
        {#if children}
          <div class="min-w-0 text-foreground">{@render children()}</div>
        {/if}
      </div>
    </div>

    {#if actions || actionLabel || closable}
      <div class="flex shrink-0 items-center gap-2">
        {#if actions}
          {@render actions()}
        {:else if actionLabel}
          <button
            type="button"
            data-slot="alert-banner-action"
            data-testid="svadmin-alert-banner-action"
            class="inline-flex cursor-pointer items-center rounded-sm border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            onclick={() => onAction?.()}
          >
            {actionLabel}
          </button>
        {/if}
        {#if closable}
          <button
            type="button"
            data-slot="alert-banner-close"
            data-testid="svadmin-alert-banner-close"
            aria-label={closeLabel}
            class="inline-flex size-6 shrink-0 cursor-pointer items-center justify-center rounded-sm border-0 bg-transparent p-0 text-muted-foreground transition-colors hover:bg-foreground/10 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring"
            onclick={handleDismiss}
          >
            <X class="size-3.5" aria-hidden="true" />
          </button>
        {/if}
      </div>
    {/if}
  </div>
{/if}
