<script lang="ts">
  import { Controls as ControlsPrimitive } from '@xyflow/svelte';
  import type { ControlsProps } from '@xyflow/svelte';
  import type { ClassValue } from 'svelte/elements';
  import { cn } from '../../utils.js';

  type Props = Omit<ControlsProps, 'class'> & { class?: ClassValue };
  let { class: className, ...rest }: Props = $props();
</script>

<ControlsPrimitive
  class={cn('svadmin-ai svadmin-ai-controls', className)}
  data-slot="controls"
  {...rest}
/>
