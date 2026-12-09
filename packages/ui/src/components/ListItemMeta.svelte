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

<div class={cn('svadmin-list-item-meta', className)} data-svadmin-component="ListItemMeta">
  {#if avatar}
    <div class="svadmin-list-item-meta__avatar">
      {#if typeof avatar === 'string'}
        <Avatar src={avatar} alt={typeof title === 'string' ? title : ''} fallback={typeof title === 'string' ? title.slice(0, 1).toUpperCase() : '?'} size="sm" />
      {:else}
        {@render avatar()}
      {/if}
    </div>
  {/if}
  <div class="svadmin-list-item-meta__content">
    {#if title}
      <div class="svadmin-list-item-meta__title">
        {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
      </div>
    {/if}
    {#if description}
      <div class="svadmin-list-item-meta__description">
        {#if typeof description === 'string'}{description}{:else}{@render description()}{/if}
      </div>
    {/if}
  </div>
</div>

<style>
  .svadmin-list-item-meta {
    display: flex;
    align-items: flex-start;
    gap: var(--svadmin-space-3);
    min-width: 0;
  }

  .svadmin-list-item-meta__avatar {
    flex-shrink: 0;
    margin-top: 2px;
  }

  .svadmin-list-item-meta__content {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .svadmin-list-item-meta__title {
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    color: var(--foreground);
    line-height: 1.45;
  }

  .svadmin-list-item-meta__description {
    font-size: var(--svadmin-text-caption);
    color: var(--muted-foreground);
    line-height: 1.45;
  }
</style>
