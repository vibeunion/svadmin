<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  export type LoaderProps = Omit<HTMLAttributes<HTMLDivElement>, 'class' | 'children'> & {
    size?: number;
    label?: string;
    class?: string;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import LoaderIcon from './LoaderIcon.svelte';

  let { size = 16, label = 'Loading', class: className = '', ...rest }: LoaderProps = $props();
</script>

<div {...rest} class={cn('svadmin-ai-loader inline-flex animate-[spin_800ms_linear_infinite] items-center justify-center motion-reduce:animate-[spin_1600ms_linear_infinite]', className)} role="status" aria-label={label} aria-live="polite" data-slot="loader">
  <LoaderIcon {size} />
</div>
