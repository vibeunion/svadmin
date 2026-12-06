<script lang="ts">
  import { tick, type Snippet } from 'svelte';
  import { Check, Pencil, X } from '@lucide/svelte';
  import CopyButton from './CopyButton.svelte';
  import TypographyEllipsis from './TypographyEllipsis.svelte';
  import * as Tooltip from './ui/tooltip/index.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './ConfigProvider.svelte';
  import { componentText } from './component-messages.js';

  export type TypographyType = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';

  export interface TypographyEllipsisConfig {
    rows?: number;
    expandable?: boolean;
    expandText?: string;
    collapseText?: string;
    suffix?: string;
    tooltip?: boolean | string;
    showTooltip?: boolean | string | { content?: string };
  }

  export interface TypographyTextProps {
    text?: string;
    type?: TypographyType;
    strong?: boolean;
    bold?: boolean;
    disabled?: boolean;
    italic?: boolean;
    underline?: boolean;
    delete?: boolean;
    mark?: boolean;
    code?: boolean;
    blockquote?: boolean;
    spacing?: 'default' | 'close';
    copyable?: boolean;
    copyLabel?: string;
    copyDescription?: string;
    ellipsis?: boolean | TypographyEllipsisConfig;
    editable?: boolean;
    editing?: boolean;
    multiline?: boolean;
    editLabel?: string;
    saveLabel?: string;
    cancelLabel?: string;
    class?: string;
    children?: Snippet;
    onchange?: ((text: string) => void) | undefined;
    oncopied?: ((text: string) => void) | undefined;
  }

  let {
    text = $bindable(''),
    type = 'default',
    strong = false,
    bold = false,
    disabled = false,
    italic = false,
    underline = false,
    delete: strikethrough = false,
    mark = false,
    code = false,
    blockquote = false,
    spacing = 'default',
    copyable = false,
    copyLabel,
    copyDescription,
    ellipsis = false,
    editable = false,
    editing = $bindable(false),
    multiline = false,
    editLabel,
    saveLabel,
    cancelLabel,
    class: className = '',
    children,
    onchange,
    oncopied,
  }: TypographyTextProps = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const activeLocale = $derived(configActive ? config.locale : i18n.locale);
  const resolvedEditLabel = $derived(editLabel ?? componentText(i18n, activeLocale, 'typography.editText', config.localeMessages));
  const resolvedSaveLabel = $derived(saveLabel ?? componentText(i18n, activeLocale, 'common.save', config.localeMessages));
  const resolvedCancelLabel = $derived(cancelLabel ?? componentText(i18n, activeLocale, 'common.cancel', config.localeMessages));

  const isStrong = $derived(bold || strong);
  const useEllipsisPanel = $derived(
    typeof ellipsis === 'object' &&
      (Boolean(ellipsis.expandable) || Boolean(ellipsis.suffix) || (typeof ellipsis.rows === 'number' && ellipsis.rows > 1)),
  );
  const isSingleEllipsis = $derived(!useEllipsisPanel && Boolean(ellipsis));
  const richEllipsis = $derived(useEllipsisPanel && typeof ellipsis === 'object' ? ellipsis : null);
  const ellipsisTooltip = $derived.by(() => {
    if (!ellipsis) return undefined;
    if (typeof ellipsis === 'object') {
      const tipCfg = ellipsis.showTooltip ?? ellipsis.tooltip;
      if (typeof tipCfg === 'string') return tipCfg;
      if (tipCfg && typeof tipCfg === 'object' && typeof tipCfg.content === 'string') return tipCfg.content;
      if (tipCfg) return text || undefined;
      return undefined;
    }
    return text || undefined;
  });

  let draft = $state(text);
  let input = $state<HTMLInputElement | HTMLTextAreaElement | null>(null);
  let previous = '';

  async function startEditing() {
    previous = text;
    draft = text;
    editing = true;
    await tick();
    input?.focus();
    input?.select();
  }

  function save() {
    if (!editing) return;
    editing = false;
    if (draft !== previous) {
      text = draft;
      onchange?.(draft);
    }
  }

  function cancel() {
    draft = previous;
    editing = false;
  }

  function keydown(event: KeyboardEvent) {
    if (event.key === 'Escape') {
      event.preventDefault();
      cancel();
    } else if (event.key === 'Enter' && !multiline) {
      event.preventDefault();
      save();
    }
  }
</script>

<span
  class={cn('svadmin-typography-text', disabled && 'opacity-50 cursor-not-allowed select-none', className)}
  data-type={type}
  data-disabled={disabled || undefined}
  data-blockquote={blockquote ? 'true' : undefined}
  data-spacing={spacing}
  class:is-strong={isStrong}
  class:is-italic={italic}
  class:is-underline={underline}
  class:is-delete={strikethrough}
  class:is-mark={mark}
  class:is-code={code}
  class:is-blockquote={blockquote}
>
  {#if editing}
    <span class="svadmin-typography-text__editor">
      {#if multiline}
        <textarea bind:this={input} bind:value={draft} rows="3" onkeydown={keydown}></textarea>
      {:else}
        <input bind:this={input} bind:value={draft} onkeydown={keydown} />
      {/if}
      <button type="button" class="svadmin-typography-text__action" aria-label={resolvedSaveLabel} onclick={save}>
        <Check size={13} />
      </button>
      <button type="button" class="svadmin-typography-text__action" aria-label={resolvedCancelLabel} onclick={cancel}>
        <X size={13} />
      </button>
    </span>
  {:else}
    {#snippet renderedBody()}
      {#if richEllipsis}
        <TypographyEllipsis
          rows={richEllipsis.rows ?? 1}
          expandable={richEllipsis.expandable ?? false}
          expandText={richEllipsis.expandText}
          collapseText={richEllipsis.collapseText}
          suffix={richEllipsis.suffix}
          tooltip={ellipsisTooltip}
        >
          {#if children}{@render children()}{:else}{text}{/if}
        </TypographyEllipsis>
      {:else}
        <span
          class="svadmin-typography-text__content"
          class:truncate={isSingleEllipsis}
          title={ellipsisTooltip}
        >{#if children}{@render children()}{:else}{text}{/if}</span>
      {/if}
    {/snippet}
    {#if ellipsisTooltip}
      <Tooltip.Root>
        <Tooltip.Trigger>
          {#snippet child({ props })}
            <span {...props} class="inline-flex min-w-0 max-w-full">
              {@render renderedBody()}
            </span>
          {/snippet}
        </Tooltip.Trigger>
        <Tooltip.Content>{ellipsisTooltip}</Tooltip.Content>
      </Tooltip.Root>
    {:else}
      {@render renderedBody()}
    {/if}
    {#if copyable}
      <CopyButton value={text} description={copyDescription} label={copyLabel} oncopy={oncopied} class="svadmin-typography-text__action" />
    {/if}
    {#if editable}
      <button
        type="button"
        class="svadmin-typography-text__action"
        aria-label={resolvedEditLabel}
        onclick={startEditing}
      >
        <Pencil size={13} />
      </button>
    {/if}
  {/if}
</span>

<style>
  .svadmin-typography-text {
    display: inline-flex;
    align-items: center;
    gap: var(--svadmin-space-1);
    max-width: 100%;
    color: var(--foreground);
    font-size: var(--svadmin-text-label);
    line-height: var(--svadmin-leading-body);
  }
  .svadmin-typography-text[data-type='primary'] { color: var(--primary); }
  .svadmin-typography-text[data-type='secondary'] { color: var(--muted-foreground); }
  .svadmin-typography-text[data-type='success'] { color: var(--success); }
  .svadmin-typography-text[data-type='warning'] { color: var(--warning); }
  .svadmin-typography-text[data-type='danger'] { color: var(--destructive); }
  .svadmin-typography-text.is-strong { font-weight: 600; }
  .svadmin-typography-text.is-italic { font-style: italic; }
  .svadmin-typography-text.is-underline .svadmin-typography-text__content { text-decoration: underline; }
  .svadmin-typography-text.is-delete .svadmin-typography-text__content { text-decoration: line-through; }
  .svadmin-typography-text.is-mark .svadmin-typography-text__content {
    padding-inline: 0.2em;
    background: var(--warning-subtle, var(--accent));
    border-radius: var(--radius-sm);
  }
  .svadmin-typography-text.is-code .svadmin-typography-text__content {
    padding-inline: 0.3em;
    border-radius: var(--radius-sm);
    background: var(--muted);
    font-family: var(--svadmin-font-mono, ui-monospace, monospace);
    font-size: 0.9em;
  }
  .svadmin-typography-text[data-spacing='close'] {
    line-height: 1.35;
  }
  .svadmin-typography-text.is-blockquote {
    padding-inline-start: var(--svadmin-space-3, 12px);
    border-inline-start: 2px solid var(--border);
    color: var(--muted-foreground);
  }
  .svadmin-typography-text__content { min-width: 0; overflow-wrap: anywhere; }
  .svadmin-typography-text__editor { display: inline-flex; align-items: center; gap: 0.25rem; }
  .svadmin-typography-text__editor input,
  .svadmin-typography-text__editor textarea {
    min-width: 8rem;
    border: 1px solid var(--border);
    border-radius: var(--radius-sm);
    padding: 0.1875rem 0.375rem;
    background: var(--background);
    color: var(--foreground);
    font: inherit;
  }
  .svadmin-typography-text__editor input:focus,
  .svadmin-typography-text__editor textarea:focus {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset, 2px);
  }
  .svadmin-typography-text__action {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 1.25rem;
    height: 1.25rem;
    border: 0;
    border-radius: var(--radius-sm);
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
  }
  .svadmin-typography-text__action:hover { color: var(--foreground); background: var(--accent); }
</style>
