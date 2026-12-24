<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLParagraphElement>, 'children' | 'class'> & {
    class?: string;
    children?: Snippet;
  };

  let { class: className = '', children, ...rest }: Props = $props();
</script>

<p {...rest} class={cn('svadmin-ai-confirmation__title m-0 text-foreground text-sm leading-[1.45]', className)} data-slot="confirmation-title">
  {@render children?.()}
</p>
