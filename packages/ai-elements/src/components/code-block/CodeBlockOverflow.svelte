<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export interface CodeBlockOverflowProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    collapsed?: boolean;
    maxHeight?: number;
    expandLabel?: string;
    collapseLabel?: string;
    class?: string;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { ChevronDown, ChevronUp } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  let { collapsed = $bindable(true), maxHeight = 300, expandLabel = 'Expand', collapseLabel = 'Collapse', class: className = '', children, ...rest }: CodeBlockOverflowProps = $props();
</script>

<div
  {...rest}
  class={cn(
    "svadmin-ai-code-overflow relative overflow-hidden pb-10 data-[collapsed=true]:after:pointer-events-none data-[collapsed=true]:after:absolute data-[collapsed=true]:after:inset-x-0 data-[collapsed=true]:after:bottom-0 data-[collapsed=true]:after:h-16 data-[collapsed=true]:after:bg-background/90 data-[collapsed=true]:after:content-['']",
    className,
  )}
  data-code-overflow
  data-collapsed={collapsed}
  style:max-height={collapsed ? `${maxHeight}px` : undefined}
>
  {@render children?.()}
  <button type="button" class="svadmin-ai-code-overflow__toggle absolute bottom-2 left-1/2 z-10 inline-flex min-h-7 -translate-x-1/2 cursor-pointer items-center gap-1 rounded-md border border-border bg-secondary px-2.5 py-1 text-xs text-secondary-foreground [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" aria-expanded={!collapsed} onclick={() => collapsed = !collapsed}>
    {#if collapsed}<ChevronDown size={14} aria-hidden="true" /> {expandLabel}{:else}<ChevronUp size={14} aria-hidden="true" /> {collapseLabel}{/if}
  </button>
</div>
