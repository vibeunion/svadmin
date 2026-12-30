<script lang="ts">
  import { Controls as ControlsPrimitive } from '@xyflow/svelte';
  import type { ControlsProps } from '@xyflow/svelte';
  import type { ClassValue } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<ControlsProps, 'class'> & { class?: ClassValue };
  let { class: className, ...rest }: Props = $props();
</script>

<ControlsPrimitive
  class={cn('svadmin-ai min-w-0 svadmin-ai-controls flex gap-px overflow-hidden rounded-[min(var(--radius,0.5rem),0.5rem)] border border-border bg-card p-1 shadow-none [&_button]:rounded-[min(var(--radius,0.5rem),0.375rem)] [&_button]:border-0 [&_button]:bg-transparent [&_button]:text-foreground [&_button]:transition-colors [&_button:hover:not(:disabled)]:bg-secondary [&_button:focus-visible]:outline-2 [&_button:focus-visible]:-outline-offset-2 [&_button:focus-visible]:outline-ring', className)}
  data-slot="controls"
  {...rest}
/>
