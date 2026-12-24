<script module lang="ts">
  export interface StackTraceFrame {
    id?: string;
    functionName?: string;
    file?: string;
    line?: number;
    column?: number;
    source?: string;
    context?: string[];
  }

  export interface StackTraceErrorData {
    name?: string;
    message?: string;
    stack?: string;
  }
</script>

<script lang="ts">
  import { definedOptions, definedReactiveOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronDown, Copy, ExternalLink } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> {
    trace?: string;
    error?: StackTraceErrorData | Error | string;
    message?: string;
    stack?: string;
    frames?: StackTraceFrame[];
    title?: string;
    open?: boolean;
    defaultOpen?: boolean;
    class?: string;
    children?: Snippet;
    onframeclick?: (frame: StackTraceFrame, index: number) => void;
    onopenchange?: (open: boolean) => void;
    onfilepathclick?: (filePath: string, line?: number, column?: number) => void;
    onOpenChange?: (open: boolean) => void;
    onFilePathClick?: (filePath: string, line?: number, column?: number) => void;
  }

  let {
    trace,
    error,
    message,
    stack,
    frames,
    title = 'Stack trace',
    defaultOpen = false,
    open = $bindable(defaultOpen),
    class: className = '',
    children,
    onframeclick,
    onopenchange,
    onfilepathclick,
    onOpenChange,
    onFilePathClick,
    ...rest
  }: Props = $props();

  import { parseStackTrace as parseCompoundStackTrace, provideStackTraceContext } from './context.svelte.js';

  let selectedId = $state<string | undefined>();
  let copied = $state(false);
  const errorRecord = $derived(typeof error === 'object' && error !== null ? error as StackTraceErrorData : undefined);
  const errorMessage = $derived(message ?? (typeof error === 'string' ? error : errorRecord?.message));
  const stackText = $derived(trace ?? stack ?? errorRecord?.stack ?? (error instanceof Error ? error.stack : undefined) ?? '');
  const resolvedFrames = $derived(frames?.length ? frames : parseStack(stackText));
  const selectedFrame = $derived(resolvedFrames.find((frame) => frame.id === selectedId));
  const compoundTrace = $derived(parseCompoundStackTrace(stackText));
  provideStackTraceContext(definedReactiveOptions({
    get trace() { return compoundTrace; },
    get raw() { return stackText; },
    get open() { return open; },
    setOpen(nextOpen: boolean) { open = nextOpen; onopenchange?.(nextOpen); if (onOpenChange !== onopenchange) onOpenChange?.(nextOpen); },
    get onFilePathClick() { return onfilepathclick ?? onFilePathClick; },
  }));

  function parseStack(value: string): StackTraceFrame[] {
    return value.split('\n').map((line) => line.trim()).filter(Boolean).map((line, index) => {
      const match = line.match(/^(?:at\s+)?(?:(.*?)\s+\()?(.+?):(\d+):(\d+)\)?$/);
      if (!match) return { id: `frame-${index}`, source: line };
      return definedOptions({
        id: `frame-${index}`,
        functionName: match[1] || undefined,
        file: match[2],
        line: Number(match[3]),
        column: Number(match[4]),
        source: line,
      });
    });
  }

  async function copyStack(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(stackText);
      copied = true;
      setTimeout(() => { copied = false; }, 1600);
    } catch {
      copied = false;
    }
  }
</script>

{#if children}
<section {...rest} class={cn('svadmin-ai-stack-trace svadmin-ai-stack-trace--compound overflow-hidden rounded-lg border border-border bg-card text-card-foreground', className)} data-slot="stack-trace">
  {@render children()}
</section>
{:else}
<details {...rest} class={cn('svadmin-ai-stack-trace group/stack rounded-lg border border-border bg-card text-card-foreground', className)} {open} ontoggle={(event) => { const next = (event.currentTarget as HTMLDetailsElement).open; open = next; onopenchange?.(next); if (onOpenChange !== onopenchange) onOpenChange?.(next); }}>
  <summary class="svadmin-ai-stack-trace__summary flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
    <span class="svadmin-ai-stack-trace__summary-main inline-flex min-w-0 items-center gap-2 text-[0.82rem]">
      <span class="svadmin-ai-stack-trace__chevron transition-transform duration-150 group-open/stack:rotate-180" aria-hidden="true"><ChevronDown size={15} /></span>
      <span>{title}</span>
      {#if errorMessage}<strong class="truncate font-semibold text-destructive">{errorMessage}</strong>{/if}
    </span>
    <button type="button" class="svadmin-ai-stack-trace__copy inline-flex cursor-pointer items-center justify-center border-0 bg-transparent text-muted-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-45" aria-label={copied ? 'Stack copied' : 'Copy stack trace'} title={copied ? 'Copied' : 'Copy stack trace'} onclick={(event) => { event.preventDefault(); void copyStack(); }} disabled={!stackText}>
      <Copy size={14} aria-hidden="true" />
      <span class="svadmin-ai__sr-only sr-only">{copied ? 'Copied' : 'Copy stack trace'}</span>
    </button>
  </summary>

  <div class="svadmin-ai-stack-trace__content border-t border-border p-2">
    {#if resolvedFrames.length}
      <ol class="svadmin-ai-stack-trace__frames m-0 grid list-none gap-1 p-0" aria-label="Stack frames">
        {#each resolvedFrames as frame, index (frame.id ?? `${index}-${frame.source ?? frame.file}`)}
          <li class={cn('svadmin-ai-stack-trace__frame rounded-md', selectedFrame?.id === frame.id && 'svadmin-ai-stack-trace__frame--selected bg-muted')}>
            <button class="flex w-full cursor-pointer items-center gap-2.5 rounded-[inherit] border-0 bg-transparent p-2 text-left text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" onclick={() => { selectedId = frame.id; onframeclick?.(frame, index); if (frame.file) (onfilepathclick ?? onFilePathClick)?.(frame.file, frame.line, frame.column); }}>
              <span class="svadmin-ai-stack-trace__index w-5 flex-none text-right text-[0.7rem] text-muted-foreground" aria-hidden="true">{index + 1}</span>
              <span class="svadmin-ai-stack-trace__frame-copy grid min-w-0 flex-1 gap-0.5">
                <strong class="truncate text-xs">{frame.functionName ?? 'anonymous'}</strong>
                <span class="truncate font-mono text-[0.72rem] text-muted-foreground">{frame.file ?? frame.source ?? 'Unknown location'}{#if frame.line}:{frame.line}{/if}{#if frame.column}:{frame.column}{/if}</span>
              </span>
              {#if frame.file && (onfilepathclick || onFilePathClick)}<ExternalLink size={13} aria-hidden="true" />{/if}
            </button>
            {#if selectedFrame?.id === frame.id && frame.context?.length}
              <pre class="mt-0.5 mr-2.5 mb-2.5 ml-10 overflow-auto rounded-md bg-muted p-2.5 text-[0.72rem] leading-normal">{frame.context.join('\n')}</pre>
            {/if}
          </li>
        {/each}
      </ol>
    {:else}
      <p class="svadmin-ai-stack-trace__empty m-0 p-3 text-[0.8rem] text-muted-foreground">No stack frames available.</p>
    {/if}
  </div>
</details>
{/if}
