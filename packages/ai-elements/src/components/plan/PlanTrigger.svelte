<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { ChevronsUpDown } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { usePlanContext } from './context.svelte.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> { class?: string; children?: Snippet; onclick?: (event: MouseEvent) => void; }
  let { class: className = '', children, type = 'button', onclick, ...rest }: Props = $props();
  const plan = usePlanContext('PlanTrigger');
  function toggle(event: MouseEvent): void {
    onclick?.(event);
    if (!event.defaultPrevented) plan.setOpen(!plan.open);
  }
</script>
<button {...rest} {type} class={cn('svadmin-ai-plan-part__trigger inline-flex w-8 h-8 items-center justify-center border border-border rounded-lg bg-transparent text-muted-foreground cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} data-slot="plan-trigger" aria-expanded={plan.open} onclick={toggle}>{#if children}{@render children()}{:else}<ChevronsUpDown size={16} aria-hidden="true" /><span class="svadmin-ai__sr-only">Toggle plan</span>{/if}</button>
