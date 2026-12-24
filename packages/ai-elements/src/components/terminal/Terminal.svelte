<script module lang="ts">
  export type TerminalLineKind = 'input' | 'output' | 'error' | 'system' | 'success';

  export interface TerminalLine {
    id?: string;
    text: string;
    kind?: TerminalLineKind;
    timestamp?: string;
  }
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';

  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn, isPromiseLike } from '../../utils.js';
  import AnsiText from './AnsiText.svelte';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> {
    lines?: TerminalLine[];
    output?: string;
    isStreaming?: boolean;
    autoScroll?: boolean;
    value?: string;
    prompt?: string;
    title?: string;
    cwd?: string;
    readOnly?: boolean;
    disabled?: boolean;
    class?: string;
    children?: Snippet;
    oncommand?: (command: string) => void | Promise<void>;
    oncommanderror?: (error: Error, command: string) => void;
    onclear?: () => void;
    onClear?: () => void;
  }

  let {
    lines = [],
    output,
    isStreaming = false,
    autoScroll = true,
    value = $bindable(''),
    prompt = '$',
    title = 'Terminal',
    cwd,
    readOnly = false,
    disabled = false,
    class: className = '',
    children,
    oncommand,
    oncommanderror,
    onclear,
    onClear,
    ...rest
  }: Props = $props();

  let localLines = $state<TerminalLine[]>([]);
  let commandHistory = $state<string[]>([]);
  let historyIndex = $state(-1);
  let submitting = $state(false);
  let inputElement: HTMLInputElement | undefined = $state();
  let bodyElement: HTMLDivElement | undefined = $state();
  const renderedLines = $derived([...lines, ...localLines]);
  const outputText = $derived(output ?? renderedLines.map((line) => line.text).join('\n'));
  const effectiveStreaming = $derived(submitting || isStreaming);
  const statusLabel = $derived(effectiveStreaming ? 'Running command' : readOnly ? 'Read only' : 'Ready');
  const hasClearCallback = $derived(Boolean(onclear || onClear));

  import { provideTerminalContext } from './context.svelte.js';
  provideTerminalContext(definedReactiveOptions({
    get output() { return outputText; },
    get lines() { return renderedLines; },
    get isStreaming() { return effectiveStreaming; },
    get autoScroll() { return autoScroll; },
    get onClear() { return hasClearCallback ? clearTerminal : undefined; },
  }));

  $effect(() => {
    void outputText;
    if (autoScroll && bodyElement) bodyElement.scrollTop = bodyElement.scrollHeight;
  });

  function submitCommand(): void {
    const command = value.trim();
    if (!command || disabled || readOnly || submitting) return;

    localLines = [...localLines, { text: command, kind: 'input' }];
    commandHistory = [command, ...commandHistory.filter((entry) => entry !== command)].slice(0, 50);
    historyIndex = -1;
    value = '';

    try {
      const result = oncommand?.(command);
      if (isPromiseLike(result)) {
        submitting = true;
        result.then(
          () => { submitting = false; },
          (error) => {
            submitting = false;
            const resolvedError = error instanceof Error ? error : new Error(String(error));
            localLines = [...localLines, { text: resolvedError.message, kind: 'error' }];
            oncommanderror?.(resolvedError, command);
          },
        );
      }
    } catch (error) {
      submitting = false;
      const resolvedError = error instanceof Error ? error : new Error(String(error));
      localLines = [...localLines, { text: resolvedError.message, kind: 'error' }];
      oncommanderror?.(resolvedError, command);
    }
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter') {
      event.preventDefault();
      submitCommand();
      return;
    }
    if (event.key === 'ArrowUp' && commandHistory.length) {
      event.preventDefault();
      historyIndex = Math.min(historyIndex + 1, commandHistory.length - 1);
      value = commandHistory[historyIndex] ?? '';
      return;
    }
    if (event.key === 'ArrowDown' && commandHistory.length) {
      event.preventDefault();
      historyIndex = Math.max(historyIndex - 1, -1);
      value = historyIndex < 0 ? '' : commandHistory[historyIndex] ?? '';
    }
  }

  function clearTerminal(): void {
    localLines = [];
    onclear?.();
    if (onClear !== onclear) onClear?.();
    inputElement?.focus();
  }
</script>

<section aria-label={title} {...rest} class={cn('svadmin-ai-terminal overflow-hidden rounded-lg border border-border bg-background font-mono text-foreground', children ? 'svadmin-ai-terminal--compound flex flex-col' : 'grid', className)} data-slot="terminal">
  {#if children}
    {@render children()}
  {:else}
  <header class="svadmin-ai-terminal__header flex items-center justify-between gap-3 border-b border-border bg-muted px-3 py-2.5">
    <div class="svadmin-ai-terminal__heading flex min-w-0 items-center gap-2">
      <span class="svadmin-ai-terminal__dot size-2 flex-none rounded-full bg-success" aria-hidden="true"></span>
      <h3 class="m-0 text-[0.8rem] font-semibold">{title}</h3>
      {#if cwd}<span class="svadmin-ai-terminal__cwd truncate text-[0.72rem] text-muted-foreground">{cwd}</span>{/if}
    </div>
    <div class="svadmin-ai-terminal__actions flex min-w-0 items-center gap-2">
      <span class="svadmin-ai-terminal__status truncate text-[0.72rem] text-muted-foreground" role="status" aria-live="polite">{statusLabel}</span>
      {#if hasClearCallback}
        <button type="button" class="svadmin-ai-terminal__clear cursor-pointer border-0 bg-transparent text-[0.72rem] text-muted-foreground [font:inherit] enabled:hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label="Clear terminal" onclick={clearTerminal} disabled={disabled || submitting}>Clear</button>
      {/if}
    </div>
  </header>

  <div bind:this={bodyElement} class="svadmin-ai-terminal__body max-h-[28rem] min-h-32 overflow-auto p-3" role="log" aria-live="polite" aria-busy={submitting}>
    {#if output !== undefined}
      <div class="svadmin-ai-terminal__line flex min-h-[1.35rem] gap-2 leading-normal whitespace-pre-wrap wrap-anywhere"><code><AnsiText text={output} /></code></div>
    {:else}
    {#each renderedLines as line, index (line.id ?? `${line.kind ?? 'output'}-${index}-${line.text}`)}
      <div
        class={cn(
          'svadmin-ai-terminal__line flex min-h-[1.35rem] gap-2 leading-normal whitespace-pre-wrap wrap-anywhere',
          `svadmin-ai-terminal__line--${line.kind ?? 'output'}`,
          line.kind === 'error' && 'text-destructive',
          line.kind === 'success' && 'text-success',
          line.kind === 'system' && 'text-muted-foreground',
        )}
      >
        {#if line.kind === 'input'}<span class="svadmin-ai-terminal__prompt flex-none text-primary select-none" aria-hidden="true">{prompt}</span>{/if}
        <code><AnsiText text={line.text} /></code>
        {#if line.timestamp}<time class="ml-auto text-[0.68rem] text-muted-foreground" datetime={line.timestamp}>{line.timestamp}</time>{/if}
      </div>
    {:else}
      <p class="svadmin-ai-terminal__empty m-0 text-[0.78rem] text-muted-foreground">No output yet.</p>
    {/each}
    {/if}
  </div>

  {#if oncommand && !readOnly}
    <form class="svadmin-ai-terminal__form border-t border-border px-3 py-2.5" onsubmit={(event) => { event.preventDefault(); submitCommand(); }}>
      <label class="svadmin-ai-terminal__input-label flex items-center gap-2">
        <span class="svadmin-ai-terminal__prompt flex-none text-primary select-none" aria-hidden="true">{prompt}</span>
        <input
          bind:this={inputElement}
          bind:value
          class="svadmin-ai-terminal__input min-w-0 flex-1 border-0 bg-transparent text-inherit outline-none [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          type="text"
          autocomplete="off"
          spellcheck="false"
          aria-label="Terminal command"
          placeholder="Enter a command"
          {disabled}
          onkeydown={handleKeydown}
        />
      </label>
    </form>
  {/if}
  {/if}
</section>
