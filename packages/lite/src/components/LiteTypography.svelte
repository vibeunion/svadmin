<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    variant?: 'title' | 'text' | 'paragraph' | 'ellipsis' | 'secondary';
    text?: string;
    children?: Snippet;
    class?: string;
  }

  let { variant = 'text', text = '', children, class: className = '' }: Props = $props();
</script>

<div class={className} data-kind="typography" data-variant={variant}>
  {#if variant === 'title'}
    <h2>{text}{#if children}{@render children()}{/if}</h2>
  {:else if variant === 'paragraph'}
    <p>{text}{#if children}{@render children()}{/if}</p>
  {:else if variant === 'ellipsis'}
    <span class="lite-ellipsis" style:display="block" style:overflow="hidden" style:text-overflow="ellipsis" style:white-space="nowrap">{text}{#if children}{@render children()}{/if}</span>
  {:else if variant === 'secondary'}
    <span class="lite-muted">{text}{#if children}{@render children()}{/if}</span>
  {:else}
    <span>{text}{#if children}{@render children()}{/if}</span>
  {/if}
</div>