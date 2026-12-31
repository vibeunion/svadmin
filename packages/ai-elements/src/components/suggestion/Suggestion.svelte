<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type SuggestionVariant = 'outline' | 'default' | 'destructive' | 'secondary' | 'ghost' | 'link';
  export type SuggestionSize = 'default' | 'sm' | 'lg' | 'icon';
  export type SuggestionProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick' | 'size'> & {
    suggestion: string;
    class?: string;
    variant?: SuggestionVariant;
    size?: SuggestionSize;
    children?: Snippet;
    onclick?: (suggestion: string) => void;
  };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';

  let {
    suggestion,
    onclick,
    class: className = '',
    variant = 'outline',
    size = 'sm',
    type = 'button',
    children,
    ...rest
  }: SuggestionProps = $props();
</script>

<button
  {...rest}
  {type}
  class={cn('svadmin-ai min-w-0 svadmin-ai-suggestion inline-flex min-h-8 items-center justify-center border border-border rounded-full py-1.5 px-4 bg-transparent text-foreground [font:inherit] text-[length:0.8125rem] leading-[1.25] whitespace-nowrap cursor-pointer data-[size=default]:min-h-9 data-[size=lg]:min-h-10 data-[size=lg]:px-5 data-[size=icon]:w-9 data-[size=icon]:p-0 data-[variant=default]:border-transparent data-[variant=default]:bg-primary data-[variant=default]:text-[var(--primary-foreground,_Canvas)] data-[variant=secondary]:border-transparent data-[variant=secondary]:bg-secondary data-[variant=secondary]:text-secondary-foreground data-[variant=destructive]:border-transparent data-[variant=destructive]:bg-destructive data-[variant=destructive]:text-[var(--destructive-foreground,_Canvas)] data-[variant=ghost]:border-transparent data-[variant=link]:border-transparent data-[variant=link]:text-primary data-[variant=link]:underline data-[variant=link]:underline-offset-[0.2em] enabled:hover:bg-secondary disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)}
  data-slot="suggestion"
  data-variant={variant}
  data-size={size}
  onclick={() => onclick?.(suggestion)}
>
  {#if children}{@render children()}{:else}{suggestion}{/if}
</button>
