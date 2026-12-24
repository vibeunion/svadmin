<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type ConfirmationActionProps = Omit<HTMLButtonAttributes, 'children' | 'class'> & {
    class?: string;
    variant?: 'default' | 'outline' | 'ghost' | 'destructive';
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';

  let { class: className = '', variant = 'default', type = 'button', children, ...rest }: ConfirmationActionProps = $props();
</script>

<button {...rest} {type} class={cn('svadmin-ai-confirmation-action inline-flex min-h-8 items-center justify-center gap-1.5 border border-transparent rounded-md py-1.5 px-3 bg-primary text-[var(--primary-foreground,_Canvas)] [font:inherit] text-[length:0.8125rem] cursor-pointer data-[variant=outline]:border-border data-[variant=outline]:bg-transparent data-[variant=outline]:text-foreground data-[variant=ghost]:bg-transparent data-[variant=ghost]:text-foreground data-[variant=destructive]:bg-destructive data-[variant=destructive]:text-[var(--destructive-foreground,_Canvas)] enabled:hover:opacity-88 disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} data-slot="confirmation-action" data-variant={variant}>
  {@render children?.()}
</button>
