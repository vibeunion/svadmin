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

  const toneClass = $derived(
    tone === 'info'
      ? 'border-primary/50 bg-primary/10 text-primary'
      : tone === 'warning'
        ? 'border-amber-500/50 bg-amber-500/10 text-amber-700 dark:text-amber-300'
        : tone === 'success'
          ? 'border-emerald-500/50 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
          : 'border-border bg-muted/70 text-muted-foreground',
  );
</script>

<div
  {...rest}
  class={cn(
    'svadmin-ai-bubble-system',
    `svadmin-ai-bubble-system--${tone}`,
    'mx-auto inline-flex items-center gap-1.5 self-center rounded-full border px-2.5 py-0.5 text-[11px] leading-5',
    toneClass,
    className,
  )}
  role="status"
  data-slot="bubble-system"
  data-tone={tone}
>
  <span class="svadmin-ai-bubble-system__dot size-1.5 rounded-full bg-current opacity-75" aria-hidden="true"></span>
  <span class="svadmin-ai-bubble-system__label">
    {#if children}
      {@render children()}
    {:else}
      {label ?? ''}
    {/if}
  </span>
  {#if formattedTime}
    <time
      class="svadmin-ai-bubble-system__time tabular-nums opacity-75"
      datetime={timestamp instanceof Date ? timestamp.toISOString() : undefined}
    >
      {formattedTime}
    </time>
  {/if}
  {#if actionLabel && onAction}
    <button
      type="button"
      class="svadmin-ai-bubble-system__action rounded-full border border-current bg-transparent px-1.5 py-0 text-[11px] text-inherit transition-opacity hover:opacity-80 cursor-pointer"
      data-testid="bubble-system-action"
      onclick={onAction}
    >
      {actionLabel}
    </button>
  {/if}
</div>
