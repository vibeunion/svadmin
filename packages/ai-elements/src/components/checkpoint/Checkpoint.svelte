<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    class?: string;
    children?: Snippet;
  };

  let { class: className = '', children, ...rest }: Props = $props();
</script>

<div
  {...rest}
  class={cn('svadmin-ai min-w-0 svadmin-ai-checkpoint flex min-w-0 items-center gap-0.5 overflow-hidden text-muted-foreground', className)}
  data-slot="checkpoint"
>
  {@render children?.()}
  <span class="svadmin-ai-checkpoint__separator min-w-4 h-px flex-1 bg-border" aria-hidden="true"></span>
</div>
