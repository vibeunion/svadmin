<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { ToolDisplayState } from './status.js';

  export type ToolStatusBadgeProps = Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> & {
    state: ToolDisplayState;
    class?: string;
    children?: Snippet<[{ label: string }]>;
  };
</script>

<script lang="ts">
  import { CheckCircle2, Circle, CircleX, Clock3 } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { getStatusBadge } from './status.js';

  let { state, class: className = '', children, ...rest }: ToolStatusBadgeProps = $props();
  const badge = $derived(getStatusBadge(state));
</script>

<span {...rest} class={cn('svadmin-ai-tool-status inline-flex items-center gap-1.5 rounded-full py-[.2rem] px-2 bg-muted text-muted-foreground text-[length:.6875rem] data-[tone=success]:text-[var(--success,_currentColor)] data-[tone=info]:text-[var(--info,_currentColor)] data-[tone=warning]:text-[var(--warning,_currentColor)] data-[tone=danger]:text-destructive data-[tone=pending]:text-primary', className)} data-tone={badge.tone} data-slot="tool-status-badge">
  {#if children}
    {@render children({ label: badge.label })}
  {:else}
    {#if badge.icon === 'check-circle'}<CheckCircle2 size={14} aria-hidden="true" />
    {:else if badge.icon === 'x-circle'}<CircleX size={14} aria-hidden="true" />
    {:else if badge.icon === 'clock'}<Clock3 class={badge.pulse ? 'animate-pulse' : ''} size={14} aria-hidden="true" />
    {:else}<Circle size={12} aria-hidden="true" />{/if}
    <span>{badge.label}</span>
  {/if}
</span>
