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
</script>

<div
  {...rest}
  class={cn('svadmin-ai-bubble-divider', className)}
  role="separator"
  aria-label={label || undefined}
  data-slot="bubble-divider"
  data-divider-kind={kind}
>
  <span class="svadmin-ai-bubble-divider__line" aria-hidden="true"></span>
  <span class="svadmin-ai-bubble-divider__label">
    {#if children}
      {@render children()}
    {:else}
      {label}
    {/if}
  </span>
  {#if badge}
    <span class="svadmin-ai-bubble-divider__badge" data-testid="bubble-divider-badge">{badge}</span>
  {/if}
  <span class="svadmin-ai-bubble-divider__line" aria-hidden="true"></span>
</div>

<style>
  .svadmin-ai-bubble-divider {
    display: flex;
    width: 100%;
    align-items: center;
    gap: 0.5rem;
    margin: 0.75rem 0;
    color: var(--muted-foreground, inherit);
    font-size: 0.6875rem;
    font-weight: 600;
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }
  .svadmin-ai-bubble-divider__line { height: 1px; flex: 1; background: var(--border, currentColor); opacity: 0.75; }
  .svadmin-ai-bubble-divider__label { white-space: nowrap; }
  .svadmin-ai-bubble-divider__badge {
    padding: 0.0625rem 0.375rem;
    border: 1px solid var(--border, currentColor);
    border-radius: 999px;
    background: var(--muted, rgba(127, 127, 127, 0.1));
    color: var(--foreground, inherit);
    font-size: 0.625rem;
    text-transform: none;
  }
  .svadmin-ai-bubble-divider[data-divider-kind='date'] { text-transform: none; }
  .svadmin-ai-bubble-divider[data-divider-kind='context-cleared'] .svadmin-ai-bubble-divider__line { border-top: 1px dashed var(--border, currentColor); background: transparent; }
</style>
