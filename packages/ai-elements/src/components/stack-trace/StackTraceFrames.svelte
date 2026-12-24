<script lang="ts">
  import type { Snippet } from 'svelte'; import type { HTMLAttributes } from 'svelte/elements'; import { cn } from '../../utils.js'; import type { ParsedStackFrame } from './context.svelte.js'; import { useStackTraceContext } from './context.svelte.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { class?: string; children?: Snippet<[ParsedStackFrame, number]>; showInternalFrames?: boolean; }
  let { class: className = '', children, showInternalFrames = true, ...rest }: Props = $props(); const stack = useStackTraceContext('StackTraceFrames'); const frames = $derived(showInternalFrames ? stack.trace.frames : stack.trace.frames.filter((frame) => !frame.isInternal));
  function location(frame: ParsedStackFrame): string { return `${frame.filePath ?? ''}${frame.lineNumber === null ? '' : `:${frame.lineNumber}`}${frame.columnNumber === null ? '' : `:${frame.columnNumber}`}`; }
  function selectFrame(frame: ParsedStackFrame): void { if (!frame.filePath) return; stack.onFilePathClick?.(frame.filePath, frame.lineNumber ?? undefined, frame.columnNumber ?? undefined); }
</script>

<div {...rest} class={cn('svadmin-ai-stack-part__frames grid gap-1 p-3 font-mono text-[0.72rem]', className)} data-slot="stack-trace-frames">
  {#each frames as frame, index (frame.raw)}
    {#if children}{@render children(frame, index)}{:else}<div class={cn('svadmin-ai-stack-part__frame flex min-w-0 items-baseline gap-1.5', frame.isInternal && 'svadmin-ai-stack-part__frame--internal opacity-55')}><span class="text-muted-foreground">at</span>{#if frame.functionName}<strong class="font-medium">{frame.functionName}</strong>{/if}{#if frame.filePath}{#if stack.onFilePathClick}<button class="min-w-0 cursor-pointer truncate border-0 bg-transparent p-0 text-primary underline decoration-dotted [font:inherit]" type="button" onclick={() => selectFrame(frame)}>{location(frame)}</button>{:else}<code class="text-muted-foreground">{location(frame)}</code>{/if}{:else}<code class="text-muted-foreground">{frame.raw.replace(/^at\s+/, '')}</code>{/if}</div>{/if}
  {:else}<p class="m-0 text-muted-foreground">No stack frames</p>{/each}
</div>
