<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<footer {...rest} class={cn('svadmin-ai-plan-part__footer flex items-center gap-2 border-t border-border py-3 px-4', className)} data-slot="plan-footer">{@render children?.()}</footer>
