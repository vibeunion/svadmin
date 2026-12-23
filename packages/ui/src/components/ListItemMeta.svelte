<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Avatar } from './ui/avatar/index.js';
  import { cn } from '../utils.js';

  export interface ListItemMetaProps {
    avatar?: string | Snippet;
    title?: string | Snippet;
    description?: string | Snippet;
    class?: string;
  }

  let {
    avatar,
    title,
    description,
    class: className = '',
  }: ListItemMetaProps = $props();
</script>

<div
  class={cn('svadmin-list-item-meta flex min-w-0 items-start gap-3', className)}
  data-svadmin-component="ListItemMeta"
>
  {#if avatar}
    <div class="svadmin-list-item-meta__avatar mt-0.5 shrink-0">
      {#if typeof avatar === 'string'}
        <Avatar
          src={avatar}
          alt={typeof title === 'string' ? title : ''}
          fallback={typeof title === 'string' ? title.slice(0, 1).toUpperCase() : '?'}
          size="sm"
        />
      {:else}
        {@render avatar()}
      {/if}
    </div>
  {/if}
  <div class="svadmin-list-item-meta__content flex min-w-0 flex-col gap-0.5">
    {#if title}
      <div class="svadmin-list-item-meta__title text-sm leading-[1.45] font-medium text-foreground">
        {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
      </div>
    {/if}
    {#if description}
      <div class="svadmin-list-item-meta__description text-xs leading-[1.45] text-muted-foreground">
        {#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
      </div>
    {/if}
  </div>
</div>
