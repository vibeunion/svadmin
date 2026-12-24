<script module lang="ts">
  import type { LucideIcon } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export interface ArtifactActionProps extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'title'> {
    label?: string;
    tooltip?: string;
    icon?: LucideIcon;
    size?: 'xs' | 'sm' | 'default' | 'lg' | 'icon-xs' | 'icon-sm' | 'icon' | 'icon-lg';
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
    title?: string;
    class?: string;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';

  import { cn } from '../../utils.js';
  import Tooltip from '../../internal/Tooltip.svelte';
  let {
    label,
    tooltip,
    icon,
    size = 'sm',
    variant = 'ghost',
    title,
    class: className = '',
    children,
    type = 'button',
    'aria-describedby': ariaDescribedBy,
    ...rest
  }: ArtifactActionProps = $props();
  const accessibleLabel = $derived(label ?? tooltip);
  const Icon = $derived(icon);
  const actionChildren = $derived(children);
</script>

<Tooltip {...definedOptions({ "content": tooltip })}>
  {#snippet children({ describedBy: tooltipDescribedBy })}
  <button {...rest} {type} class={cn('svadmin-ai-artifact-part__action inline-flex min-h-8 items-center justify-center gap-[.35rem] border border-transparent rounded-lg py-[.35rem] px-2 bg-transparent text-muted-foreground [font:inherit] text-[length:.78rem] cursor-pointer data-[size=xs]:min-h-6 data-[size=xs]:py-[.2rem] data-[size=xs]:px-[.4rem] data-[size=xs]:text-[length:.72rem] data-[size^=icon]:w-8 data-[size^=icon]:p-0 data-[size=icon-xs]:w-6 data-[size=icon-xs]:min-h-6 data-[size=icon-lg]:w-10 data-[size=icon-lg]:min-h-10 data-[size=lg]:min-h-10 data-[size=lg]:px-3 data-[variant=outline]:border-border data-[variant=default]:border-primary data-[variant=default]:bg-primary data-[variant=default]:text-[var(--primary-foreground,_Canvas)] data-[variant=secondary]:bg-secondary data-[variant=secondary]:text-secondary-foreground data-[variant=destructive]:bg-destructive data-[variant=destructive]:text-[var(--destructive-foreground,_Canvas)] data-[variant=link]:px-0 data-[variant=link]:text-primary data-[variant=link]:underline data-[variant=link]:underline-offset-[.2rem] data-[variant=ghost]:enabled:hover:border-border data-[variant=ghost]:enabled:hover:bg-muted data-[variant=ghost]:enabled:hover:text-foreground data-[variant=outline]:enabled:hover:border-border data-[variant=outline]:enabled:hover:bg-muted data-[variant=outline]:enabled:hover:text-foreground data-[variant=default]:enabled:hover:border-primary data-[variant=default]:enabled:hover:bg-[color-mix(in_oklch,_var(--primary,_currentColor)_88%,_var(--background,_Canvas))] data-[variant=default]:enabled:hover:text-[var(--primary-foreground,_Canvas)] data-[variant=secondary]:enabled:hover:bg-[color-mix(in_oklch,_var(--secondary,_var(--muted,_transparent))_80%,_var(--foreground,_currentColor))] data-[variant=secondary]:enabled:hover:text-secondary-foreground data-[variant=destructive]:enabled:hover:border-destructive data-[variant=destructive]:enabled:hover:bg-[color-mix(in_oklch,_var(--destructive,_currentColor)_88%,_var(--background,_Canvas))] data-[variant=destructive]:enabled:hover:text-[var(--destructive-foreground,_Canvas)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50', className)} aria-label={accessibleLabel} aria-describedby={[ariaDescribedBy, tooltipDescribedBy].filter(Boolean).join(' ') || undefined} {title} data-slot="artifact-action" data-size={size} data-variant={variant}>
    {#if Icon}<Icon size={16} aria-hidden="true" />{:else}{@render actionChildren?.()}{/if}
    {#if accessibleLabel}<span class="svadmin-ai__sr-only">{accessibleLabel}</span>{/if}
  </button>
  {/snippet}
</Tooltip>
