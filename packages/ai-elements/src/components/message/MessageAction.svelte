<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type MessageActionProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'size'> & {
    tooltip?: string;
    label?: string;
    size?: 'xs' | 'sm' | 'default' | 'lg' | 'icon-xs' | 'icon-sm' | 'icon' | 'icon-lg';
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
    class?: string;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { cn } from '../../utils.js';
  import Tooltip from '../../internal/Tooltip.svelte';

  let {
    tooltip,
    label,
    size = 'icon-sm',
    variant = 'ghost',
    class: className = '',
    type = 'button',
    title,
    children,
    'aria-describedby': ariaDescribedBy,
    ...rest
  }: MessageActionProps = $props();
  const actionChildren = $derived(children);
</script>

<Tooltip {...definedOptions({ "content": tooltip })}>
  {#snippet children({ describedBy: tooltipDescribedBy })}
  <button
    {...rest}
    {type}
    {title}
    class={cn('svadmin-ai-message-action inline-flex min-h-8 items-center justify-center gap-1.5 border border-transparent rounded-md py-1.5 px-2.5 bg-transparent text-muted-foreground [font:inherit] text-[length:0.8125rem] cursor-pointer data-[size=xs]:min-h-6 data-[size=xs]:py-[0.2rem] data-[size=xs]:px-[0.4rem] data-[size=xs]:text-xs data-[size=lg]:min-h-10 data-[size=lg]:px-4 data-[size^=icon]:w-8 data-[size^=icon]:p-0 data-[size=icon-xs]:w-6 data-[size=icon-xs]:min-h-6 data-[size=icon-lg]:w-10 data-[size=icon-lg]:min-h-10 data-[variant=outline]:border-border data-[variant=default]:bg-primary data-[variant=default]:text-[var(--primary-foreground,_Canvas)] data-[variant=secondary]:bg-secondary data-[variant=secondary]:text-secondary-foreground data-[variant=destructive]:bg-destructive data-[variant=destructive]:text-[var(--destructive-foreground,_Canvas)] data-[variant=link]:px-0 data-[variant=link]:text-primary data-[variant=link]:underline data-[variant=link]:underline-offset-[0.2rem] data-[variant=ghost]:enabled:hover:bg-muted data-[variant=ghost]:enabled:hover:text-foreground data-[variant=outline]:enabled:hover:bg-muted data-[variant=outline]:enabled:hover:text-foreground data-[variant=default]:enabled:hover:bg-[color-mix(in_oklch,_var(--primary,_currentColor)_88%,_var(--background,_Canvas))] data-[variant=default]:enabled:hover:text-[var(--primary-foreground,_Canvas)] data-[variant=secondary]:enabled:hover:bg-[color-mix(in_oklch,_var(--secondary,_var(--muted,_transparent))_80%,_var(--foreground,_currentColor))] data-[variant=secondary]:enabled:hover:text-secondary-foreground data-[variant=destructive]:enabled:hover:bg-[color-mix(in_oklch,_var(--destructive,_currentColor)_88%,_var(--background,_Canvas))] data-[variant=destructive]:enabled:hover:text-[var(--destructive-foreground,_Canvas)] disabled:cursor-not-allowed disabled:opacity-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)}
    data-slot="message-action"
    data-size={size}
    data-variant={variant}
    aria-describedby={[ariaDescribedBy, tooltipDescribedBy].filter(Boolean).join(' ') || undefined}
  >
    {@render actionChildren?.()}
    {#if label || tooltip}<span class="svadmin-ai__sr-only">{label ?? tooltip}</span>{/if}
  </button>
  {/snippet}
</Tooltip>
