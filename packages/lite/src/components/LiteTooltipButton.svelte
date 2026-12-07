<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    tip?: string;
    href?: string;
    disabled?: boolean;
    children?: Snippet;
    class?: string;
  }

  let {
    label = 'Action',
    tip = '',
    href = '',
    disabled = false,
    children,
    class: className = '',
  }: Props = $props();
</script>

<span class={className} data-kind="tooltip-button" data-disabled={disabled ? 'true' : 'false'}>
  {#if href && !disabled}
    <a class="lite-btn" {href} title={tip || undefined}>{#if children}{@render children()}{:else}{label}{/if}</a>
  {:else}
    <button type="button" class="lite-btn" disabled={disabled} title={tip || undefined}>
      {#if children}{@render children()}{:else}{label}{/if}
    </button>
  {/if}
</span>