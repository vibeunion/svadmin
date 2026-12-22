<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type BubbleSystemTone = 'neutral' | 'info' | 'warning' | 'success';

  export type BubbleSystemProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & {
    tone?: BubbleSystemTone;
    label?: string;
    timestamp?: string | number | Date;
    actionLabel?: string;
    onAction?: () => void;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  let {
    tone = 'neutral',
    label,
    timestamp,
    actionLabel,
    onAction,
    class: className = '',
    children,
    ...rest
  }: BubbleSystemProps = $props();

  const formattedTime = $derived.by(() => {
    if (timestamp === undefined) return '';
    if (timestamp instanceof Date) return timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (typeof timestamp === 'number') return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    return timestamp;
  });
</script>

<div
  {...rest}
  class={cn('svadmin-ai-bubble-system', `svadmin-ai-bubble-system--${tone}`, className)}
  role="status"
  data-slot="bubble-system"
  data-tone={tone}
>
  <span class="svadmin-ai-bubble-system__dot" aria-hidden="true"></span>
  <span class="svadmin-ai-bubble-system__label">
    {#if children}
      {@render children()}
    {:else}
      {label ?? ''}
    {/if}
  </span>
  {#if formattedTime}
    <time class="svadmin-ai-bubble-system__time" datetime={timestamp instanceof Date ? timestamp.toISOString() : undefined}>{formattedTime}</time>
  {/if}
  {#if actionLabel && onAction}
    <button type="button" class="svadmin-ai-bubble-system__action" data-testid="bubble-system-action" onclick={onAction}>
      {actionLabel}
    </button>
  {/if}
</div>

<style>
  .svadmin-ai-bubble-system {
    display: inline-flex;
    align-items: center;
    align-self: center;
    gap: 0.375rem;
    margin-inline: auto;
    padding: 0.1875rem 0.625rem;
    border: 1px solid var(--border, currentColor);
    border-radius: 999px;
    background: var(--muted, rgba(127, 127, 127, 0.1));
    color: var(--muted-foreground, inherit);
    font-size: 0.6875rem;
    line-height: 1.25rem;
  }
  .svadmin-ai-bubble-system__dot { width: 0.375rem; height: 0.375rem; border-radius: 999px; background: currentColor; opacity: 0.75; }
  .svadmin-ai-bubble-system--info { border-color: var(--primary, currentColor); color: var(--primary, inherit); }
  .svadmin-ai-bubble-system--warning { border-color: var(--warning, #b45309); color: var(--warning, #b45309); }
  .svadmin-ai-bubble-system--success { border-color: var(--success, #15803d); color: var(--success, #15803d); }
  .svadmin-ai-bubble-system__time { font-variant-numeric: tabular-nums; opacity: 0.72; }
  .svadmin-ai-bubble-system__action {
    padding: 0 0.375rem;
    border: 1px solid currentColor;
    border-radius: 999px;
    background: transparent;
    color: inherit;
    font-size: 0.6875rem;
    cursor: pointer;
  }
</style>
