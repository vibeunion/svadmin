<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    class?: string;
    children?: Snippet;
    ariaLabel?: string;
  };

  let { class: className = '', children, ariaLabel = 'Suggestions', ...rest }: Props = $props();
</script>

<div
  class="svadmin-ai min-w-0 svadmin-ai-suggestions w-full overflow-x-auto whitespace-nowrap [scrollbar-width:none] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-scrollbar]:hidden"
  role="list"
  aria-label={ariaLabel}
  data-slot="suggestions"
  {...rest}
>
  <div class={cn('svadmin-ai-suggestions__content flex w-max flex-nowrap items-center gap-2', className)}>
    {@render children?.()}
  </div>
</div>
