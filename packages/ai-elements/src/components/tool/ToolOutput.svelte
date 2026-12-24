<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';

  export type ToolOutputProps = Omit<HTMLAttributes<HTMLDivElement>, 'class'> & { output?: unknown; errorText?: string; class?: string };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { useToolContext } from './context.svelte.js';
  import { formatToolValue } from './status.js';

  let { output, errorText, class: className = '', ...rest }: ToolOutputProps = $props();
  const tool = useToolContext('ToolOutput');
  const resolvedOutput = $derived(output ?? tool.output);
  const resolvedError = $derived(errorText ?? tool.errorText);
</script>

{#if resolvedOutput !== undefined || resolvedError}
  <div {...rest} class={cn('svadmin-ai-tool-output grid gap-2', className)} data-slot="tool-output" data-error={resolvedError ? 'true' : undefined}>
    <h4 class="m-0 text-[11px] font-semibold uppercase text-muted-foreground">{resolvedError ? 'Error' : 'Result'}</h4>
    <pre class={cn('m-0 max-h-48 overflow-auto rounded-md p-2.5 text-xs whitespace-pre-wrap', resolvedError ? 'bg-destructive/10 text-destructive' : 'bg-muted text-foreground')}>{resolvedError ?? formatToolValue(resolvedOutput)}</pre>
  </div>
{/if}
