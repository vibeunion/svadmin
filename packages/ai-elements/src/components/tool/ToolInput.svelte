<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  export type ToolInputProps = Omit<HTMLAttributes<HTMLDivElement>, 'class'> & { input?: unknown; class?: string };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { useToolContext } from './context.svelte.js';
  import { formatToolValue } from './status.js';

  let { input, class: className = '', ...rest }: ToolInputProps = $props();
  const tool = useToolContext('ToolInput');
  const resolvedInput = $derived(input ?? tool.input);
</script>

{#if resolvedInput !== undefined}
  <div {...rest} class={cn('svadmin-ai-tool-input grid gap-2 overflow-hidden', className)} data-slot="tool-input">
    <h4 class="m-0 text-[11px] font-semibold uppercase text-muted-foreground">Parameters</h4>
    <pre class="m-0 max-h-48 overflow-auto rounded-md bg-muted p-2.5 text-xs whitespace-pre-wrap">{formatToolValue(resolvedInput)}</pre>
  </div>
{/if}
