<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../../utils.js';

  let {
    title,
    description,
    avatar,
    children,
    class: className = '',
  }: {
    title?: string | Snippet;
    description?: string | Snippet;
    avatar?: Snippet;
    children?: Snippet;
    class?: string;
  } = $props();
</script>

<div class={cn('svadmin-card-meta flex items-start gap-3', className)} data-svadmin-component="CardMeta">
  {#if avatar}
    <div class="shrink-0">{@render avatar()}</div>
  {/if}
  <div class="min-w-0 flex-1 space-y-1">
    {#if title}
      <div class="truncate text-sm font-semibold text-card-foreground">
        {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
      </div>
    {/if}
    {#if description}
      <div class="text-xs text-muted-foreground">
        {#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
      </div>
    {/if}
    {@render children?.()}
  </div>
</div>
