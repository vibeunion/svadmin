<script lang="ts">
  import { onDestroy, tick, type Snippet } from 'svelte';
  import { Check, Pencil, X } from '@lucide/svelte';
  import CopyButton from './CopyButton.svelte';
  import TypographyEllipsis from './TypographyEllipsis.svelte';
  import * as Tooltip from './ui/tooltip/index.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText } from './component-messages.js';

  export type TypographyType = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';

  export interface TypographyEllipsisConfig {
    rows?: number;
    expandable?: boolean;
    expandText?: string;
    collapseText?: string;
    cssEllipsis?: boolean | undefined;
    suffix?: string;
    suffixCount?: number | undefined;
    maxChars?: number | undefined;
    tooltip?: boolean | string;
    showTooltip?: boolean | string | { content?: string };
    onEllipsis?: ((overflowing: boolean) => void) | undefined;
  }

  export interface TypographyCopyableConfig {
    text?: string | undefined;
    tooltips?: [string, string] | undefined;
    icon?: Snippet | undefined;
    onCopy?: ((text: string) => void) | undefined;
  }

  export interface TypographyEditableConfig {
    editing?: boolean | undefined;
    tooltip?: string | undefined;
    maxLength?: number | undefined;
    triggerType?: 'icon' | 'text' | 'both' | undefined;
    autoSize?: boolean | { minRows?: number; maxRows?: number } | undefined;
    enterIcon?: Snippet | null | undefined;
    onStart?: (() => void) | undefined;
    onChange?: ((value: string) => void) | undefined;
    onCancel?: (() => void) | undefined;
    onEnd?: (() => void) | undefined;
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
    keyboard?: boolean;
    blockquote?: boolean;
    spacing?: 'default' | 'close';
    copyable?: boolean | TypographyCopyableConfig;
    copyLabel?: string;
    copyDescription?: string;
    ellipsis?: boolean | TypographyEllipsisConfig;
    editable?: boolean | TypographyEditableConfig;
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
    keyboard = false,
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
      (Boolean(ellipsis.expandable) ||
        Boolean(ellipsis.suffix) ||
        Boolean(ellipsis.onEllipsis) ||
        (typeof ellipsis.suffixCount === 'number' && ellipsis.suffixCount > 0) ||
        (typeof ellipsis.rows === 'number' && ellipsis.rows > 1)),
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

  const copyConfig = $derived(typeof copyable === 'object' ? copyable : null);
  const editConfig = $derived(typeof editable === 'object' ? editable : null);
  const isCopyable = $derived(Boolean(copyable));
  const isEditable = $derived(Boolean(editable));
  const isEditing = $derived(editConfig?.editing ?? editing);
  const copyTextValue = $derived(copyConfig?.text ?? text);
  const resolvedCopyLabel = $derived(copyConfig?.tooltips?.[0] ?? copyLabel);
  const resolvedCopiedLabel = $derived(copyConfig?.tooltips?.[1]);
  const resolvedEditTooltip = $derived(editConfig?.tooltip ?? resolvedEditLabel);
  const editableTriggerType = $derived(editConfig?.triggerType ?? 'icon');
  const autoSizeObj = $derived(typeof editConfig?.autoSize === 'object' ? editConfig.autoSize : null);
  const autoSizeRows = $derived.by(() => {
    const minRows = autoSizeObj?.minRows ?? 2;
    const maxRows = autoSizeObj?.maxRows;
    const approxCols = 32;
    const wrappedLines = draft
      .split('\n')
      .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / approxCols)), 0);
    if (!autoSizeObj && !editConfig?.autoSize) return 3;
    const targetRows = Math.max(minRows, wrappedLines);
    return maxRows !== undefined ? Math.min(maxRows, targetRows) : targetRows;
  });

  let draft = $state(text);
  let composing = $state(false);
  let input = $state<HTMLInputElement | HTMLTextAreaElement | null>(null);
  let editorEl = $state<HTMLSpanElement | null>(null);
  let previous = '';
  let customCopied = $state(false);
  let copyTimer: ReturnType<typeof setTimeout> | undefined;

  onDestroy(() => {
    if (copyTimer) clearTimeout(copyTimer);
  });

  async function triggerCustomCopy() {
    if (disabled || !copyTextValue) return;
    try {
      const writeText = globalThis.navigator?.clipboard?.writeText;
      if (!writeText) return;
      await writeText.call(globalThis.navigator.clipboard, copyTextValue);
      customCopied = true;
      if (copyTimer) clearTimeout(copyTimer);
      copyTimer = setTimeout(() => { customCopied = false; }, 1500);
      oncopied?.(copyTextValue);
      copyConfig?.onCopy?.(copyTextValue);
    } catch {
      /* 剪贴板不可用时静默忽略 */
    }
  }

  function handleEditorBlur(event: FocusEvent) {
    const nextFocus = event.relatedTarget as Node | null;
    if (nextFocus && editorEl?.contains(nextFocus)) return;
    save();
  }

  async function startEditing() {
    if (disabled) return;
    previous = text;
    draft = text;
    composing = false;
    editing = true;
    editConfig?.onStart?.();
    await tick();
    input?.focus();
    input?.select();
  }

  function save() {
    if (!isEditing) return;
    composing = false;
    editing = false;
    if (draft !== previous) {
      text = draft;
      onchange?.(draft);
      editConfig?.onChange?.(draft);
    }
    editConfig?.onEnd?.();
  }

  function cancel() {
    draft = previous;
    composing = false;
    editing = false;
    editConfig?.onCancel?.();
    editConfig?.onEnd?.();
  }

  function keydown(event: KeyboardEvent) {
    if (composing || event.isComposing || event.keyCode === 229) return;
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
  class={cn('svadmin-typography-text', disabled && 'is-disabled cursor-not-allowed select-none', className)}
  data-type={type}
  data-disabled={disabled || undefined}
  data-keyboard={keyboard ? 'true' : undefined}
  data-blockquote={blockquote ? 'true' : undefined}
  data-spacing={spacing}
  data-composing={composing ? 'true' : undefined}
  class:is-strong={isStrong}
  class:is-italic={italic}
  class:is-underline={underline}
  class:is-delete={strikethrough}
  class:is-mark={mark}
  class:is-code={code}
  class:is-keyboard={keyboard}
  class:is-blockquote={blockquote}
>
  {#if isEditing}
    <span class="svadmin-typography-text__editor" bind:this={editorEl}>
      {#if multiline || editConfig?.autoSize}
        <textarea
          bind:this={input}
          bind:value={draft}
          rows={autoSizeRows}
          maxlength={editConfig?.maxLength}
          oninput={() => editConfig?.onChange?.(draft)}
          oncompositionstart={() => { composing = true; }}
          oncompositionend={(event) => { composing = false; draft = (event.currentTarget as HTMLTextAreaElement).value; }}
          onblur={handleEditorBlur}
          onkeydown={keydown}
        ></textarea>
      {:else}
        <input
          bind:this={input}
          bind:value={draft}
          maxlength={editConfig?.maxLength}
          oninput={() => editConfig?.onChange?.(draft)}
          oncompositionstart={() => { composing = true; }}
          oncompositionend={(event) => { composing = false; draft = (event.currentTarget as HTMLInputElement).value; }}
          onblur={handleEditorBlur}
          onkeydown={keydown}
        />
      {/if}
      <button type="button" class="svadmin-typography-text__action" aria-label={resolvedSaveLabel} onmousedown={(e) => e.preventDefault()} onclick={save}>
        {#if editConfig?.enterIcon}
          {@render editConfig.enterIcon()}
        {:else}
          <Check size={13} />
        {/if}
      </button>
      <button type="button" class="svadmin-typography-text__action" aria-label={resolvedCancelLabel} onmousedown={(e) => e.preventDefault()} onclick={cancel}>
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
          cssEllipsis={richEllipsis.cssEllipsis}
          text={text}
          suffixCount={richEllipsis.suffixCount}
          maxChars={richEllipsis.maxChars}
          suffix={richEllipsis.suffix}
          tooltip={ellipsisTooltip}
          onEllipsis={richEllipsis.onEllipsis}
        >
          {#if children}{@render children()}{:else}{text}{/if}
        </TypographyEllipsis>
      {:else}
        {#if keyboard}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <kbd
            class="svadmin-typography-text__content svadmin-typography-text__kbd"
            class:truncate={isSingleEllipsis}
            title={ellipsisTooltip}
            onclick={() => { if (isEditable && (editableTriggerType === 'text' || editableTriggerType === 'both')) void startEditing(); }}
          >{#if children}{@render children()}{:else}{text}{/if}</kbd>
        {:else}
          <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
          <span
            class="svadmin-typography-text__content"
            class:truncate={isSingleEllipsis}
            title={ellipsisTooltip}
            onclick={() => { if (isEditable && (editableTriggerType === 'text' || editableTriggerType === 'both')) void startEditing(); }}
          >{#if children}{@render children()}{:else}{text}{/if}</span>
        {/if}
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
    {#if isCopyable}
      {#if copyConfig?.icon}
        <button
          type="button"
          class="svadmin-typography-text__action"
          data-svadmin-copy-button
          data-state={customCopied ? 'copied' : 'idle'}
          aria-label={customCopied ? (resolvedCopiedLabel ?? resolvedCopyLabel ?? 'Copied') : (resolvedCopyLabel ?? 'Copy')}
          title={customCopied ? (resolvedCopiedLabel ?? resolvedCopyLabel) : resolvedCopyLabel}
          disabled={disabled || !copyTextValue}
          onclick={(e) => { e.stopPropagation(); void triggerCustomCopy(); }}
        >
          {#if customCopied}
            <Check size={13} aria-hidden="true" />
          {:else}
            {@render copyConfig.icon()}
          {/if}
        </button>
      {:else}
        <CopyButton
          value={copyTextValue}
          description={copyDescription}
          label={resolvedCopyLabel}
          title={resolvedCopyLabel}
          copiedLabel={resolvedCopiedLabel}
          copiedTitle={resolvedCopiedLabel}
          oncopy={(copied) => {
            oncopied?.(copied);
            copyConfig?.onCopy?.(copied);
          }}
          class="svadmin-typography-text__action"
        />
      {/if}
    {/if}
    {#if isEditable && editableTriggerType !== 'text'}
      <button
        type="button"
        class="svadmin-typography-text__action"
        aria-label={resolvedEditTooltip}
        title={resolvedEditTooltip}
        onclick={(e) => { e.stopPropagation(); void startEditing(); }}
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
    font-size: var(--svadmin-text-body);
    line-height: var(--svadmin-leading-body);
  }
  .svadmin-typography-text.is-disabled { color: var(--svadmin-text-4); opacity: 1; }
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
  .svadmin-typography-text.is-keyboard .svadmin-typography-text__kbd,
  .svadmin-typography-text__kbd {
    padding: 0.08em 0.35em;
    border: 1px solid var(--border);
    border-bottom-width: 2px;
    border-radius: var(--radius-sm);
    background: var(--svadmin-fill-1, var(--muted));
    color: var(--foreground);
    font-family: var(--svadmin-font-mono, ui-monospace, monospace);
    font-size: 0.85em;
    line-height: 1.4;
  }
  .svadmin-typography-text[data-spacing='close'] { line-height: 1.35; }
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
