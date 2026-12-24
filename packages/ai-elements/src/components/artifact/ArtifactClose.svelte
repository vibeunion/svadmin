<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export interface ArtifactCloseProps extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'title'> {
    label?: string;
    size?: 'sm' | 'default' | 'icon' | 'icon-sm' | 'lg';
    variant?: 'default' | 'outline' | 'ghost';
    title?: string;
    class?: string;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { X } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  let {
    label = 'Close',
    size = 'sm',
    variant = 'ghost',
    title,
    class: className = '',
    children,
    type = 'button',
    ...rest
  }: ArtifactCloseProps = $props();
</script>

<button {...rest} {type} class={cn('svadmin-ai-artifact-part__icon-button inline-flex w-8 h-8 items-center justify-center border border-transparent rounded-lg bg-transparent text-muted-foreground cursor-pointer data-[size=lg]:w-10 data-[size=lg]:h-10 data-[size=default]:w-auto data-[size=default]:px-2.5 data-[variant=outline]:border-border data-[variant=default]:border-primary data-[variant=default]:bg-primary data-[variant=default]:text-[var(--primary-foreground,_Canvas)] enabled:hover:border-border enabled:hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-50', className)} aria-label={label} title={title ?? label} data-slot="artifact-close" data-size={size} data-variant={variant}>
  {#if children}{@render children()}{:else}<X size={16} aria-hidden="true" />{/if}
  <span class="svadmin-ai__sr-only">{label}</span>
</button>
