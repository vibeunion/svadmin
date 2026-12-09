<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  export interface ListItemProps {
    actions?: Snippet;
    extra?: Snippet;
    actionLayout?: 'horizontal' | 'vertical';
    disabled?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    actions,
    extra,
    actionLayout = 'horizontal',
    disabled = false,
    class: className = '',
    children,
  }: ListItemProps = $props();
</script>

<li
  class={cn(
    'svadmin-list-item',
    actionLayout === 'vertical' && 'svadmin-list-item--vertical',
    disabled && 'svadmin-list-item--disabled',
    className,
  )}
  data-svadmin-component="ListItem"
  data-action-layout={actionLayout}
  data-disabled={disabled ? 'true' : undefined}
>
  <div class="svadmin-list-item__main">
    <div class="svadmin-list-item__body">
      {@render children?.()}
    </div>
    {#if actions && actionLayout === 'horizontal'}
      <div class="svadmin-list-item__actions">
        {@render actions()}
      </div>
    {/if}
  </div>
  {#if actions && actionLayout === 'vertical'}
    <div class="svadmin-list-item__actions svadmin-list-item__actions--vertical">
      {@render actions()}
    </div>
  {/if}
  {#if extra}
    <div class="svadmin-list-item__extra">
      {@render extra()}
    </div>
  {/if}
</li>

<style>
  .svadmin-list-item {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: var(--svadmin-space-4);
    padding-block: var(--svadmin-space-3);
    padding-inline: var(--svadmin-space-4);
    border-bottom: 1px solid var(--border);
    list-style: none;
  }

  .svadmin-list-item:last-child {
    border-bottom: 0;
  }

  .svadmin-list-item--disabled {
    opacity: 0.55;
    pointer-events: none;
  }

  .svadmin-list-item--vertical {
    flex-direction: column;
  }

  .svadmin-list-item__main {
    display: flex;
    flex: 1 1 auto;
    min-width: 0;
    align-items: center;
    justify-content: space-between;
    gap: var(--svadmin-space-4);
  }

  .svadmin-list-item__body {
    flex: 1 1 auto;
    min-width: 0;
  }

  .svadmin-list-item__actions {
    display: inline-flex;
    flex-shrink: 0;
    align-items: center;
    gap: var(--svadmin-space-2);
  }

  .svadmin-list-item__actions--vertical {
    margin-block-start: var(--svadmin-space-2);
  }

  .svadmin-list-item__extra {
    flex-shrink: 0;
  }
</style>
