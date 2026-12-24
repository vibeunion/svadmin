<script module lang="ts">
  import type { Snippet } from 'svelte'; import type { HTMLButtonAttributes } from 'svelte/elements';
  export type PromptInputButtonTooltip = string | { content: string; shortcut?: string; side?: 'top' | 'right' | 'bottom' | 'left' };
  export interface PromptInputButtonProps extends Omit<HTMLButtonAttributes, 'children' | 'class'> { class?: string; children?: Snippet; tooltip?: PromptInputButtonTooltip; variant?: 'default' | 'ghost' | 'outline'; size?: 'sm' | 'icon-sm'; }
</script>
<script lang="ts">
  import { cn } from '../../utils.js';
  let { class: className = '', children, tooltip, variant = 'ghost', size = 'icon-sm', type = 'button', title, ...rest }: PromptInputButtonProps = $props();
  const tooltipText = $derived(typeof tooltip === 'string' ? tooltip : tooltip?.content);
</script>
<button {...rest} {type} title={title ?? tooltipText} class={cn('inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50', variant === 'ghost' || variant === 'outline' ? 'border-border bg-transparent text-foreground hover:bg-muted' : 'border-transparent bg-primary text-primary-foreground hover:opacity-90', size === 'icon-sm' ? 'size-8 min-h-8 p-0' : 'min-h-8 px-3', className)} data-slot="prompt-input-button">{@render children?.()}{#if tooltip && typeof tooltip !== 'string' && tooltip.shortcut}<span class="sr-only">{tooltip.shortcut}</span>{/if}</button>
