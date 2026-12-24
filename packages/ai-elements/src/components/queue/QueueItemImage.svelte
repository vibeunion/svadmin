<script lang="ts">
  import type { HTMLImgAttributes } from 'svelte/elements';
  import { cn, safeResourceUrl } from '../../utils.js';
  interface Props extends Omit<HTMLImgAttributes, 'class' | 'src'> { src?: string; class?: string; }
  let { src, alt = '', class: className = '', width = 32, height = 32, ...rest }: Props = $props();
  const safeSrc = $derived(safeResourceUrl(src));
</script>
{#if safeSrc}<img {...rest} src={safeSrc} {alt} {width} {height} class={cn('svadmin-ai-queue-part__image w-8 h-8 border border-border rounded-[min(var(--radius,_.5rem),_.4rem)] object-cover', className)} data-slot="queue-item-image" />{/if}
