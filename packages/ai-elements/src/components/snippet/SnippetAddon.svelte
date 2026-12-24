<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    align?: 'inline-start' | 'inline-end' | 'block-start' | 'block-end';
    class?: string;
    children?: Snippet;
  };

  let { align = 'inline-start', class: className = '', children, ...rest }: Props = $props();
</script>

<div
  {...rest}
  class={cn('svadmin-ai-snippet-addon inline-flex flex-none items-center justify-center px-1 text-muted-foreground data-[align=inline-end]:ms-auto', className)}
  data-slot="snippet-addon"
  data-align={align}
>
  {@render children?.()}
</div>
