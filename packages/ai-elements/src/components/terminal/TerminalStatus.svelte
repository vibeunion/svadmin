<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useTerminalContext } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let { class: className = '', children, ...rest }: Props = $props();
  const terminal = useTerminalContext('TerminalStatus');
</script>

{#if terminal.isStreaming}
  <div
    {...rest}
    class={cn(
      'svadmin-ai-terminal-part__status inline-flex items-center gap-1.5 text-[0.7rem] text-muted-foreground',
      className,
    )}
    data-slot="terminal-status"
    role="status"
    aria-live="polite"
  >
    {#if children}
      {@render children()}
    {:else}
      <span
        class="svadmin-ai-terminal-part__pulse size-1.5 rounded-full bg-primary [animation:svadmin-ai-terminal-pulse_1s_ease-in-out_infinite] motion-reduce:animate-none"
        aria-hidden="true"
      ></span>Running
    {/if}
  </div>
{/if}
