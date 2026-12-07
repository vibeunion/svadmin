<script lang="ts">
  import type { Snippet } from 'svelte';

  export interface LiteFooterError {
    field: string;
    label?: string;
    message: string;
  }

  interface Props {
    action?: string;
    method?: 'get' | 'post';
    errors?: LiteFooterError[];
    children?: Snippet;
    class?: string;
  }

  let {
    action = '',
    method = 'post',
    errors = [],
    children,
    class: className = '',
  }: Props = $props();
</script>

<form {action} {method} class={className} data-kind="footer-toolbar">
  {#if errors.length > 0}
    <ul class="lite-chart-legend">
      {#each errors as item (item.field)}
        <li><span class="lite-badge lite-badge-danger">{item.label ?? item.field}: {item.message}</span></li>
      {/each}
    </ul>
  {/if}
  <div>{#if children}{@render children()}{/if}</div>
</form>