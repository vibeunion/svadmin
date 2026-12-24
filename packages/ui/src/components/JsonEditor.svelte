<script lang="ts">
  import type { Component } from 'svelte';
  import { onMount } from 'svelte';
  import { cn } from '../utils.js';

  /**
   * Thin adapter over the Svelte ecosystem `svelte-jsoneditor` package. The
   * dependency is optional: if it cannot be loaded, a validating `<textarea>`
   * fallback keeps the field usable.
   */
  type JsonMode = 'tree' | 'text' | 'table';

  interface Props {
    /** Parsed JSON value. */
    value?: unknown;
    mode?: JsonMode;
    readonly?: boolean;
    /** Height of the editor surface (CSS length). */
    height?: string;
    ariaLabel?: string;
    class?: string;
    onchange?: (value: unknown) => void;
    onerror?: (message: string) => void;
  }

  let {
    value = $bindable(undefined),
    mode = 'tree',
    readonly = false,
    height = '22rem',
    ariaLabel = 'JSON editor',
    class: className = '',
    onchange,
    onerror,
  }: Props = $props();

  const generatedId = $props.id();
  const errorId = `${generatedId}-error`;

  let Editor = $state<Component<Record<string, unknown>> | null>(null);
  let unavailable = $state(false);
  let error = $state('');

  function format(input: unknown): string {
    if (input === undefined) return '';
    try {
      return JSON.stringify(input, null, 2) ?? '';
    } catch {
      return '';
    }
  }

  let text = $state(format(value));

  onMount(() => {
    let active = true;
    import('svelte-jsoneditor')
      .then((module) => {
        if (active) Editor = module.JSONEditor as unknown as Component<Record<string, unknown>>;
      })
      .catch(() => {
        if (active) unavailable = true;
      });
    return () => {
      active = false;
    };
  });

  function handleEditorChange(updated: { content?: { json?: unknown; text?: string } }): void {
    const content = updated?.content ?? {};
    const next = 'json' in content ? content.json : content.text;
    value = next;
    error = '';
    onchange?.(next);
  }

  function handleFallbackInput(next: string): void {
    text = next;
    if (next.trim() === '') {
      error = '';
      value = undefined;
      onchange?.(undefined);
      return;
    }
    try {
      const parsed: unknown = JSON.parse(next);
      error = '';
      value = parsed;
      onchange?.(parsed);
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : 'Invalid JSON';
      error = message;
      onerror?.(message);
    }
  }

  const editorProps = $derived({
    content: { json: value },
    mode,
    readOnly: readonly,
    ariaLabel,
    mainMenuBar: !readonly,
    navigationBar: !readonly,
    statusBar: true,
    onChange: handleEditorChange,
  });

  const editorState = $derived(Editor ? 'ready' : unavailable ? 'unavailable' : 'loading');
</script>

<div
  class={cn('svadmin-json-editor overflow-hidden rounded-[min(var(--radius,0.5rem),0.5rem)] border border-border bg-card text-card-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring', className)}
  data-slot="json-editor"
  data-state={editorState}
>
  {#if Editor}
    <div class="svadmin-json-editor__surface w-full" style={`height: ${height};`}>
      <Editor {...editorProps} />
    </div>
  {:else}
    <textarea
      class="svadmin-json-editor__fallback block w-full resize-y border-0 bg-transparent p-3 font-mono text-[0.8125rem] leading-[1.6] text-inherit focus:outline-none"
      style={`min-height: ${height};`}
      bind:value={text}
      {readonly}
      aria-label={ariaLabel}
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      aria-invalid={error ? 'true' : undefined}
      aria-describedby={error ? errorId : undefined}
      oninput={(event) => handleFallbackInput((event.currentTarget as HTMLTextAreaElement).value)}
    ></textarea>
    {#if error}<p id={errorId} class="svadmin-json-editor__error m-0 border-t border-destructive px-3 py-2 text-xs text-destructive" role="alert">{error}</p>{/if}
    {#if unavailable}
      <p class="svadmin-json-editor__hint m-0 border-t border-border px-3 py-2 text-xs text-muted-foreground [&_code]:text-foreground" role="status">
        Install <code>svelte-jsoneditor</code> to enable the structured editor.
      </p>
    {/if}
  {/if}
</div>