<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import AnsiText from './AnsiText.svelte';
  import { useTerminalContext } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    class?: string | undefined;
    children?: Snippet | undefined;
    maxHeight?: string | undefined;
  }

  let { class: className = '', children, maxHeight, ...rest }: Props = $props();
  const terminal = useTerminalContext('TerminalContent');
  let element = $state<HTMLDivElement>();

  $effect(() => {
    if (terminal.autoScroll && element) {
      element.scrollTop = element.scrollHeight;
    }
  });
</script>

<div
  {...rest}
  bind:this={element}
  class={cn(
    'svadmin-ai-terminal-part__content max-h-[var(--terminal-max-height,24rem)] overflow-auto p-3 font-mono text-[0.78rem] leading-[1.55]',
    className,
  )}
  style:--terminal-max-height={maxHeight}
  data-slot="terminal-content"
  role="log"
  aria-live="polite"
  aria-busy={terminal.isStreaming}
>
  {#if children}
    {@render children()}
  {:else}
    <pre class="m-0 whitespace-pre-wrap [overflow-wrap:anywhere]"><AnsiText text={terminal.output} />{#if terminal.isStreaming}<span class="svadmin-ai-terminal-part__cursor ml-1 inline-block h-[1em] w-[0.45rem] bg-current align-[-0.15em] [animation:svadmin-ai-terminal-cursor_1s_steps(2,jump-none)_infinite] motion-reduce:animate-none" aria-hidden="true"></span>{/if}</pre>
  {/if}
</div>
