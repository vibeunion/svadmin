<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type CheckpointTriggerProps = Omit<HTMLButtonAttributes, 'class' | 'children' | 'size'> & {
    class?: string;
    tooltip?: string;
    variant?: 'outline' | 'default' | 'destructive' | 'secondary' | 'ghost' | 'link';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';

  let {
    class: className = '',
    tooltip,
    variant = 'ghost',
    size = 'sm',
    type = 'button',
    title,
    children,
    ...rest
  }: CheckpointTriggerProps = $props();
</script>

<button
  {...rest}
  {type}
  title={title ?? tooltip}
  class={cn('svadmin-ai min-w-0 svadmin-ai-checkpoint-trigger inline-flex min-h-8 flex-none items-center justify-center border border-transparent rounded-md py-1.5 px-2.5 bg-transparent text-muted-foreground [font:inherit] text-[length:0.8125rem] cursor-pointer data-[variant=outline]:border-border data-[variant=default]:bg-primary data-[variant=default]:text-[var(--primary-foreground,_Canvas)] data-[variant=secondary]:bg-secondary data-[variant=secondary]:text-secondary-foreground data-[variant=destructive]:bg-destructive data-[variant=destructive]:text-[var(--destructive-foreground,_Canvas)] data-[variant=link]:text-primary data-[variant=link]:underline data-[size=lg]:min-h-10 data-[size=lg]:px-3.5 data-[size=icon]:w-9 data-[size=icon]:p-0 enabled:hover:bg-secondary enabled:hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)}
  data-slot="checkpoint-trigger"
  data-variant={variant}
  data-size={size}
>
  {@render children?.()}
</button>
