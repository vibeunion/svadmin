<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  interface Props extends Omit<HTMLAttributes<HTMLParagraphElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>

<p {...rest} class={cn('svadmin-ai-artifact-part__description m-0 text-muted-foreground text-[length:.8rem] leading-[1.45]', className)} data-slot="artifact-description">{@render children?.()}</p>
