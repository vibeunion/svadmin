<script lang="ts">
  import type { Component } from 'svelte';
  import { onMount } from 'svelte';
  import { cn } from '../utils.js';

  /**
   * Thin adapter over the Svelte ecosystem `svelte-codemirror-editor` package.
   * The dependency is optional: if it cannot be loaded, an accessible
   * `<textarea>` fallback keeps the field usable.
   */
  interface Props {
    value?: string;
    placeholder?: string;
    readonly?: boolean;
    editable?: boolean;
    lineNumbers?: boolean;
    lineWrapping?: boolean;
    tabSize?: number;
    /** CodeMirror extensions supplied by the host (languages, themes, …). */
    extensions?: readonly unknown[];
    lang?: unknown;
    theme?: unknown;
    ariaLabel?: string;
    class?: string;
    onchange?: (value: string) => void;
    onready?: (view: unknown) => void;
  }

  let {
    value = $bindable(''),
    placeholder = 'Write code…',
    readonly = false,
    editable = true,
    lineNumbers = true,
    lineWrapping = true,
    tabSize = 2,
    extensions,
    lang,
    theme,
    ariaLabel = 'Code editor',
    class: className = '',
    onchange,
    onready,
  }: Props = $props();

  let Editor = $state<Component<Record<string, unknown>> | null>(null);
  let unavailable = $state(false);

  onMount(() => {
    let active = true;
    import('svelte-codemirror-editor')
      .then((module) => {
        if (active) Editor = module.default as unknown as Component<Record<string, unknown>>;
      })
      .catch(() => {
        if (active) unavailable = true;
      });
    return () => {
      active = false;
    };
  });

  const editorProps = $derived({
    value,
    placeholder,
    readonly,
    editable,
    lineNumbers,
    lineWrapping,
    tabSize,
    ...(extensions ? { extensions: [...extensions] } : {}),
    ...(lang ? { lang } : {}),
    ...(theme ? { theme } : {}),
    ...(onready ? { onready } : {}),
    onchange: (next: string) => {
      value = next;
      onchange?.(next);
    },
  });

  const editorState = $derived(Editor ? 'ready' : unavailable ? 'unavailable' : 'loading');
</script>

<div
  class={cn('svadmin-code-editor overflow-hidden rounded-[min(var(--radius,0.5rem),0.5rem)] border border-border bg-card text-card-foreground focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring', className)}
  data-slot="code-editor"
  data-state={editorState}
>
  {#if Editor}
    <Editor {...editorProps} />
  {:else}
    <textarea
      class="svadmin-code-editor__fallback block min-h-32 w-full resize-y border-0 bg-transparent p-3 font-mono text-[0.8125rem] leading-[1.6] text-inherit focus:outline-none"
      bind:value
      {placeholder}
      {readonly}
      disabled={!editable || readonly}
      aria-label={ariaLabel}
      spellcheck="false"
      autocapitalize="off"
      autocomplete="off"
      wrap={lineWrapping ? 'soft' : 'off'}
      oninput={(event) => onchange?.((event.currentTarget as HTMLTextAreaElement).value)}
    ></textarea>
    {#if unavailable}
      <p class="svadmin-code-editor__hint m-0 border-t border-border px-3 py-2 text-xs text-muted-foreground [&_code]:text-foreground" role="status">
        Install <code>svelte-codemirror-editor</code> and <code>codemirror</code> to enable syntax highlighting.
      </p>
    {/if}
  {/if}
</div>