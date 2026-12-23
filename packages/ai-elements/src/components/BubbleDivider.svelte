<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export type BubbleDividerKind = 'stage' | 'context-cleared' | 'date';

  export type BubbleDividerProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'title'> & {
    label?: string;
    badge?: string;
    kind?: BubbleDividerKind;
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  let {
    label = '',
    badge,
    kind = 'stage',
    class: className = '',
    children,
    ...rest
  }: BubbleDividerProps = $props();

  const lineClass = $derived(
    kind === 'context-cleared'
      ? 'h-0 flex-1 border-t border-dashed border-border opacity-75'
      : 'h-px flex-1 bg-border opacity-75',
  );
</script>

<div
  {...rest}
  class={cn(
    'svadmin-ai-bubble-divider my-3 flex w-full items-center gap-2 text-[11px] font-semibold tracking-wide text-muted-foreground',
    kind !== 'date' && 'uppercase',
    className,
  )}
  role="separator"
  aria-label={label || undefined}
  data-slot="bubble-divider"
  data-divider-kind={kind}
>
  <span class={cn('svadmin-ai-bubble-divider__line', lineClass)} aria-hidden="true"></span>
  <span class="svadmin-ai-bubble-divider__label whitespace-nowrap">
    {#if children}
      {@render children()}
    {:else}
      {label}
    {/if}
  </span>
  {#if badge}
    <span
      class="svadmin-ai-bubble-divider__badge rounded-full border border-border bg-muted px-1.5 py-0.5 text-[10px] font-medium normal-case text-foreground"
      data-testid="bubble-divider-badge"
    >
      {badge}
    </span>
  {/if}
  <span class={cn('svadmin-ai-bubble-divider__line', lineClass)} aria-hidden="true"></span>
</div>
