<script module lang="ts">
  export type SenderSemanticSlot =
    | 'root'
    | 'headerToggle'
    | 'header'
    | 'body'
    | 'prefix'
    | 'skill'
    | 'textarea'
    | 'slotRow'
    | 'slotChip'
    | 'suffix'
    | 'footer'
    | 'speech'
    | 'cancel'
    | 'submit';

  export interface SenderSkillTag {
    readonly key: string;
    readonly label: string;
    readonly closable?: boolean | undefined;
  }

  export type SenderSlotSelectOption =
    | string
    | {
        readonly label: string;
        readonly value: string;
      };

  export type SenderSlotConfigItem =
    | {
        readonly type: 'text';
        readonly value: string;
        readonly key?: string | undefined;
      }
    | {
        readonly type: 'input';
        readonly key: string;
        readonly label?: string | undefined;
        readonly placeholder?: string | undefined;
        readonly defaultValue?: string | undefined;
      }
    | {
        readonly type: 'select';
        readonly key: string;
        readonly options: readonly SenderSlotSelectOption[];
        readonly label?: string | undefined;
        readonly placeholder?: string | undefined;
        readonly defaultValue?: string | undefined;
      }
    | {
        readonly type: 'tag';
        readonly key: string;
        readonly label: string;
        readonly value?: string | undefined;
        readonly closable?: boolean | undefined;
      }
    | {
        readonly type: 'content';
        readonly key: string;
        readonly placeholder?: string | undefined;
        readonly defaultValue?: string | undefined;
      };

  export interface SenderSpeechConfig {
    readonly recording?: boolean | undefined;
    readonly lang?: string | undefined;
    readonly onRecordingChange?: ((recording: boolean) => void) | undefined;
  }
</script>

<script lang="ts">
  import { Mic, MicOff, Send, Square, X } from '@lucide/svelte';
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import {
    isModKeySubmit,
    resolveAISemanticContext,
    useAIProviderContext,
    type AIShortcutSubmitMode,
  } from '../ai-provider-context.js';
  import type { SpeechRecognitionConstructor, SpeechRecognitionLike } from './speech-input/index.js';
  import { cn } from '../utils.js';

  interface Props {
    readonly value?: string;
    readonly slotConfig?: readonly SenderSlotConfigItem[] | undefined;
    readonly slotValues?: Record<string, string> | undefined;
    readonly skill?: SenderSkillTag | null | undefined;
    readonly onSkillRemove?: ((key: string) => void) | undefined;
    readonly allowSpeech?: boolean | SenderSpeechConfig | undefined;
    readonly loading?: boolean;
    readonly disabled?: boolean;
    readonly submitMode?: AIShortcutSubmitMode;
    readonly placeholder?: string;
    readonly headerOpen?: boolean;
    readonly header?: Snippet;
    readonly prefix?: Snippet;
    readonly suffix?: Snippet;
    readonly footer?: Snippet;
    readonly onSubmit?: (value: string, slotValues?: Readonly<Record<string, string>>) => void;
    readonly onSlotChange?: ((formatted: string, slotValues: Readonly<Record<string, string>>) => void) | undefined;
    readonly onCancel?: () => void;
    readonly onPasteFiles?: (files: File[]) => void;
    readonly class?: string;
    readonly style?: string;
    readonly classNames?: Partial<Readonly<Record<SenderSemanticSlot, string>>>;
    readonly styles?: Partial<Readonly<Record<SenderSemanticSlot, string>>>;
  }

  let {
    value = $bindable(''),
    slotConfig,
    slotValues = $bindable<Record<string, string> | undefined>(undefined),
    skill = null,
    onSkillRemove,
    allowSpeech = false,
    loading = false,
    disabled = false,
    submitMode,
    placeholder,
    headerOpen = $bindable(false),
    header,
    prefix,
    suffix,
    footer,
    onSubmit,
    onSlotChange,
    onCancel,
    onPasteFiles,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
  }: Props = $props();

  const aiContext = useAIProviderContext();
  const copy = $derived(aiContext.messages.sender);
  const effectiveSubmitMode = $derived<AIShortcutSubmitMode>(
    submitMode ?? aiContext.shortcuts.submit ?? 'enter',
  );
  const effectivePlaceholder = $derived(placeholder ?? copy.placeholder);
  const semantic = $derived(
    resolveAISemanticContext<SenderSemanticSlot>(aiContext, 'Sender', classNames, styles),
  );
  const mergedRootStyle = $derived(
    [rootStyle, semantic.styles.root].filter(Boolean).join('; ') || undefined,
  );

  const hasSlotMode = $derived(Boolean(slotConfig && slotConfig.length > 0));

  function buildInitialSlotValues(items: readonly SenderSlotConfigItem[] | undefined): Record<string, string> {
    const out: Record<string, string> = {};
    if (!items) return out;
    for (const item of items) {
      if (item.type === 'text') {
        if (item.key) out[item.key] = item.value;
      } else if (item.type === 'tag') {
        out[item.key] = item.value ?? item.label;
      } else if (item.type === 'select') {
        const firstOpt = item.options[0];
        const fallback = typeof firstOpt === 'string' ? firstOpt : (firstOpt?.value ?? '');
        out[item.key] = item.defaultValue ?? fallback;
      } else {
        out[item.key] = item.defaultValue ?? '';
      }
    }
    return out;
  }

  let internalSlotValues = $state<Record<string, string>>(
    untrack(() => ({ ...buildInitialSlotValues(slotConfig), ...(slotValues ?? {}) })),
  );
  let removedTagKeys = $state<Record<string, boolean>>({});
  let slotEditorEl = $state<HTMLDivElement | null>(null);
  let activeSlotKey = $state<string | null>(null);

  const effectiveSlotValues = $derived<Record<string, string>>({
    ...buildInitialSlotValues(slotConfig),
    ...internalSlotValues,
    ...(slotValues ?? {}),
  });

  function formatSlotPrompt(
    items: readonly SenderSlotConfigItem[] | undefined,
    vals: Readonly<Record<string, string>>,
    removed: Readonly<Record<string, boolean>>,
  ): string {
    if (!items || items.length === 0) return '';
    const parts: string[] = [];
    for (const item of items) {
      if (item.type === 'text') {
        parts.push(item.key ? (vals[item.key] ?? item.value) : item.value);
      } else if (item.type === 'tag') {
        if (!removed[item.key]) {
          parts.push(vals[item.key] ?? item.value ?? item.label);
        }
      } else {
        parts.push(vals[item.key] ?? '');
      }
    }
    return parts.join('').replace(/\s+/gu, ' ').trim();
  }

  const formattedSlotPrompt = $derived(
    hasSlotMode ? formatSlotPrompt(slotConfig, effectiveSlotValues, removedTagKeys) : '',
  );
  const effectiveCanSubmit = $derived(
    !disabled && !loading && (hasSlotMode ? formattedSlotPrompt.length > 0 : value.trim().length > 0),
  );

  function updateSlotValue(key: string, nextVal: string): void {
    const nextMap = { ...effectiveSlotValues, [key]: nextVal };
    internalSlotValues = nextMap;
    if (slotValues !== undefined) slotValues = nextMap;
    const formatted = formatSlotPrompt(slotConfig, nextMap, removedTagKeys);
    value = formatted;
    onSlotChange?.(formatted, nextMap);
  }

  function removeSlotTag(key: string): void {
    if (disabled) return;
    const nextRemoved = { ...removedTagKeys, [key]: true };
    removedTagKeys = nextRemoved;
    const nextMap = { ...effectiveSlotValues };
    Reflect.deleteProperty(nextMap, key);
    internalSlotValues = nextMap;
    if (slotValues !== undefined) slotValues = nextMap;
    const formatted = formatSlotPrompt(slotConfig, nextMap, nextRemoved);
    value = formatted;
    onSlotChange?.(formatted, nextMap);
  }

  export function getSlotValues(): Readonly<Record<string, string>> {
    return { ...effectiveSlotValues };
  }

  export function clear(): void {
    value = '';
    removedTagKeys = {};
    const resetMap = buildInitialSlotValues(slotConfig);
    for (const k of Object.keys(resetMap)) {
      const cfg = slotConfig?.find((c) => 'key' in c && c.key === k);
      if (cfg && (cfg.type === 'input' || cfg.type === 'content')) resetMap[k] = '';
    }
    internalSlotValues = resetMap;
    if (slotValues !== undefined) slotValues = resetMap;
  }

  export function injectSpeechTranscript(transcript: string): void {
    const clean = transcript.trim();
    if (!clean || disabled) return;
    if (hasSlotMode && slotConfig) {
      const targetKey =
        activeSlotKey ??
        [...slotConfig]
          .reverse()
          .find((item): item is Extract<SenderSlotConfigItem, { type: 'input' | 'content' }> =>
            item.type === 'input' || item.type === 'content',
          )?.key;
      if (targetKey) {
        const cur = effectiveSlotValues[targetKey] ?? '';
        updateSlotValue(targetKey, cur.trim() ? `${cur.trimEnd()} ${clean}` : clean);
        return;
      }
    }
    value = value.trim() ? `${value.trimEnd()} ${clean}` : clean;
  }

  let internalRecording = $state(false);
  let recognitionInstance: SpeechRecognitionLike | null = null;
  const speechCfg = $derived(typeof allowSpeech === 'object' ? allowSpeech : undefined);
  const isRecording = $derived(speechCfg?.recording ?? internalRecording);

  function stopSpeechRecognition(): void {
    if (recognitionInstance) {
      try {
        recognitionInstance.stop();
      } catch {
        // ignore double-stop
      }
      recognitionInstance = null;
    }
    internalRecording = false;
  }

  function toggleSpeech(): void {
    if (disabled) return;
    const next = !isRecording;
    if (speechCfg?.recording === undefined) {
      internalRecording = next;
    }
    speechCfg?.onRecordingChange?.(next);

    if (!next) {
      stopSpeechRecognition();
      return;
    }
    const g = globalThis as unknown as {
      SpeechRecognition?: SpeechRecognitionConstructor;
      webkitSpeechRecognition?: SpeechRecognitionConstructor;
    };
    const Ctor = g.SpeechRecognition ?? g.webkitSpeechRecognition;
    if (!Ctor) return;
    const rec = new Ctor();
    rec.lang = speechCfg?.lang ?? (aiContext.locale === 'zh-CN' ? 'zh-CN' : 'en-US');
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (ev) => {
      const firstResult = ev.results?.[0]?.[0]?.transcript;
      if (typeof firstResult === 'string' && firstResult.trim()) {
        injectSpeechTranscript(firstResult);
      }
    };
    rec.onend = () => {
      internalRecording = false;
      speechCfg?.onRecordingChange?.(false);
      recognitionInstance = null;
    };
    recognitionInstance = rec;
    try {
      rec.start();
    } catch {
      internalRecording = false;
    }
  }

  onDestroy(stopSpeechRecognition);

  function handleSubmit(): void {
    if (disabled || loading) return;
    if (hasSlotMode) {
      if (!formattedSlotPrompt) return;
      onSubmit?.(formattedSlotPrompt, { ...effectiveSlotValues });
      return;
    }
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit?.(trimmed);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (isModKeySubmit(event, effectiveSubmitMode)) {
      event.preventDefault();
      handleSubmit();
    }
  }

  function handleSlotControlKeydown(event: KeyboardEvent, indexInDom: number): void {
    if (isModKeySubmit(event, effectiveSubmitMode)) {
      event.preventDefault();
      handleSubmit();
      return;
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const target = event.currentTarget as HTMLElement;
    if (target instanceof HTMLInputElement) {
      const start = target.selectionStart ?? 0;
      const end = target.selectionEnd ?? 0;
      if (event.key === 'ArrowLeft' && (start > 0 || end > 0)) return;
      if (event.key === 'ArrowRight' && (start < target.value.length || end < target.value.length)) return;
    }
    if (!slotEditorEl) return;
    const controls = Array.from(slotEditorEl.querySelectorAll<HTMLElement>('[data-sender-slot-control]'));
    const nextIdx = indexInDom + (event.key === 'ArrowRight' ? 1 : -1);
    const nextEl = controls[nextIdx];
    if (nextEl) {
      event.preventDefault();
      nextEl.focus();
    }
  }

  function handlePaste(event: ClipboardEvent): void {
    if (!onPasteFiles) return;
    const files = Array.from(event.clipboardData?.files ?? []);
    if (files.length === 0) return;
    event.preventDefault();
    onPasteFiles(files);
  }
</script>

<div
  class={cn(
    'svadmin-ai min-w-0 svadmin-ai-sender flex flex-col gap-1.5 rounded-xl border border-border bg-card p-2 text-foreground transition-colors focus-within:border-primary',
    semantic.classes.root,
    className,
  )}
  style={mergedRootStyle}
  dir={aiContext.dir}
  data-svadmin-component="Sender"
  data-slot-mode={hasSlotMode ? 'true' : undefined}
  data-testid="sender"
>
  {#if header}
    <div class="flex">
      <button
        type="button"
        class={cn(
          'inline-flex items-center gap-1 rounded px-1.5 py-0.5 border-0 bg-transparent text-[11px] text-muted-foreground hover:text-foreground cursor-pointer',
          semantic.classes.headerToggle,
        )}
        aria-expanded={headerOpen}
        aria-label={copy.headerToggle}
        data-testid="sender-header-toggle"
        onclick={() => {
          headerOpen = !headerOpen;
        }}
      >
        <span>{copy.headerLabel}</span>
        <span
          class={cn('inline-block transition-transform duration-150', !headerOpen && '-rotate-90')}
          data-open={headerOpen ? 'true' : 'false'}
          aria-hidden="true"
        >▾</span>
      </button>
    </div>
    {#if headerOpen}
      <div
        class={cn('rounded-lg bg-muted/60 p-1.5 text-xs', semantic.classes.header)}
        style={semantic.styles.header}
        data-testid="sender-header"
      >
        {@render header()}
      </div>
    {/if}
  {/if}

  <div
    class={cn('flex items-end gap-1.5', semantic.classes.body)}
    style={semantic.styles.body}
    data-testid="sender-body"
  >
    {#if prefix}
      <div
        class={cn('inline-flex shrink-0 items-center gap-1', semantic.classes.prefix)}
        style={semantic.styles.prefix}
        data-testid="sender-prefix"
      >
        {@render prefix()}
      </div>
    {/if}

    {#if skill}
      <span
        class={cn(
          'inline-flex h-6 shrink-0 items-center gap-1 self-center rounded-md bg-primary/10 px-2 text-xs font-medium text-primary',
          semantic.classes.skill,
        )}
        style={semantic.styles.skill}
        data-testid="sender-skill-tag"
        data-skill-key={skill.key}
      >
        <span>{skill.label}</span>
        {#if skill.closable !== false && !disabled}
          <button
            type="button"
            data-testid="sender-skill-remove"
            aria-label={`Remove skill ${skill.label}`}
            class="inline-flex size-3.5 items-center justify-center rounded-full border-0 bg-transparent p-0 text-primary/70 hover:text-primary cursor-pointer"
            onclick={() => onSkillRemove?.(skill.key)}
          >
            <X size={11} aria-hidden="true" />
          </button>
        {/if}
      </span>
    {/if}

    {#if hasSlotMode && slotConfig}
      {@const interactiveItems = slotConfig.filter((it) => it.type !== 'text' && !(it.type === 'tag' && removedTagKeys[it.key]))}
      <div
        bind:this={slotEditorEl}
        class={cn(
          'flex min-h-10 min-w-0 flex-1 flex-wrap items-center gap-1.5 px-1.5 py-1 text-[13px]',
          semantic.classes.slotRow,
        )}
        style={semantic.styles.slotRow}
        role="group"
        aria-label={effectivePlaceholder}
        data-testid="sender-slot-editor"
        onpaste={handlePaste}
      >
        {#each slotConfig as item, itemIdx (item.type === 'text' ? `${item.key ?? 'txt'}_${itemIdx}` : item.key)}
          {#if item.type === 'text'}
            <span class="whitespace-pre-wrap text-foreground" data-sender-slot-text>{item.value}</span>
          {:else if item.type === 'tag'}
            {#if !removedTagKeys[item.key]}
              {@const ctrlIdx = interactiveItems.indexOf(item)}
              <span
                role="button"
                tabindex={disabled ? -1 : 0}
                data-sender-slot-control
                data-sender-slot-key={item.key}
                data-sender-slot-type="tag"
                class={cn(
                  'inline-flex h-6 items-center gap-1 rounded-md border border-primary/25 bg-primary/10 px-2 text-xs font-medium text-primary outline-none focus-visible:border-primary',
                  semantic.classes.slotChip,
                )}
                style={semantic.styles.slotChip}
                onkeydown={(e) => handleSlotControlKeydown(e, ctrlIdx)}
              >
                <span>{item.label}</span>
                {#if item.closable !== false && !disabled}
                  <button
                    type="button"
                    aria-label={`Remove ${item.label}`}
                    data-sender-slot-tag-remove={item.key}
                    class="inline-flex size-3.5 items-center justify-center border-0 bg-transparent p-0 text-primary/70 hover:text-primary cursor-pointer"
                    onclick={() => removeSlotTag(item.key)}
                  >
                    <X size={11} aria-hidden="true" />
                  </button>
                {/if}
              </span>
            {/if}
          {:else if item.type === 'select'}
            {@const ctrlIdx = interactiveItems.indexOf(item)}
            <select
              data-sender-slot-control
              data-sender-slot-key={item.key}
              data-sender-slot-type="select"
              aria-label={item.label ?? item.placeholder ?? item.key}
              value={effectiveSlotValues[item.key] ?? ''}
              {disabled}
              class={cn(
                'inline-flex h-6 items-center rounded-md border border-primary/30 bg-primary/10 px-2 text-xs font-medium text-primary outline-none focus-visible:border-primary cursor-pointer',
                semantic.classes.slotChip,
              )}
              style={semantic.styles.slotChip}
              onfocus={() => { activeSlotKey = item.key; }}
              onchange={(e) => updateSlotValue(item.key, (e.currentTarget as HTMLSelectElement).value)}
              onkeydown={(e) => handleSlotControlKeydown(e, ctrlIdx)}
            >
              {#each item.options as opt (typeof opt === 'string' ? opt : opt.value)}
                {@const optVal = typeof opt === 'string' ? opt : opt.value}
                {@const optLbl = typeof opt === 'string' ? opt : opt.label}
                <option value={optVal}>{optLbl}</option>
              {/each}
            </select>
          {:else}
            {@const ctrlIdx = interactiveItems.indexOf(item)}
            {@const currentSlotVal = effectiveSlotValues[item.key] ?? ''}
            <input
              type="text"
              data-sender-slot-control
              data-sender-slot-key={item.key}
              data-sender-slot-type={item.type}
              aria-label={('label' in item && item.label) ? item.label : (item.placeholder ?? item.key)}
              placeholder={item.placeholder ?? item.key}
              value={currentSlotVal}
              {disabled}
              style={`width:${Math.max(6, currentSlotVal.length + 3)}ch`}
              class={cn(
                'inline-flex h-6 min-w-16 max-w-full items-center rounded-md border border-primary/30 bg-primary/10 px-2 text-xs text-foreground outline-none placeholder:text-primary/50 focus:border-primary focus:bg-card',
                item.type === 'content' && 'min-w-28 flex-1',
                semantic.classes.slotChip,
              )}
              onfocus={() => { activeSlotKey = item.key; }}
              oninput={(e) => updateSlotValue(item.key, (e.currentTarget as HTMLInputElement).value)}
              onkeydown={(e) => handleSlotControlKeydown(e, ctrlIdx)}
            />
          {/if}
        {/each}
      </div>
    {:else}
      <textarea
        class={cn(
          'min-h-10 min-w-0 flex-1 resize-y border-0 bg-transparent px-1.5 py-1 text-[13px] text-inherit outline-none placeholder:text-muted-foreground',
          semantic.classes.textarea,
        )}
        style={semantic.styles.textarea}
        rows={2}
        {disabled}
        placeholder={effectivePlaceholder}
        aria-label={effectivePlaceholder}
        data-testid="sender-textarea"
        bind:value
        onkeydown={handleKeydown}
        onpaste={handlePaste}
      ></textarea>
    {/if}

    {#if suffix}
      <div
        class={cn('inline-flex shrink-0 items-center gap-1', semantic.classes.suffix)}
        style={semantic.styles.suffix}
        data-testid="sender-suffix"
      >
        {@render suffix()}
      </div>
    {/if}
  </div>

  <div
    class={cn('flex items-center justify-between gap-2', semantic.classes.footer)}
    style={semantic.styles.footer}
    data-testid="sender-footer"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-1">
      {@render footer?.()}
    </div>
    <div class="inline-flex items-center gap-1 ms-auto">
      {#if allowSpeech}
        <button
          type="button"
          class={cn(
            'inline-flex size-7.5 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors cursor-pointer hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45',
            isRecording && 'border-primary bg-primary/10 text-primary',
            semantic.classes.speech,
          )}
          style={semantic.styles.speech}
          aria-pressed={isRecording}
          aria-label={isRecording ? 'Stop voice input' : 'Start voice input'}
          data-testid="sender-speech-button"
          {disabled}
          onclick={toggleSpeech}
        >
          {#if isRecording}
            <MicOff size={14} aria-hidden="true" />
          {:else}
            <Mic size={14} aria-hidden="true" />
          {/if}
        </button>
      {/if}
      {#if loading}
        <button
          type="button"
          class={cn(
            'inline-flex size-7.5 items-center justify-center rounded-lg border border-border bg-background text-foreground transition-colors cursor-pointer hover:bg-muted',
            semantic.classes.cancel,
          )}
          style={semantic.styles.cancel}
          aria-label={copy.stop}
          data-testid="sender-cancel"
          onclick={() => onCancel?.()}
        >
          <Square size={13} aria-hidden="true" />
        </button>
      {/if}
      <button
        type="button"
        class={cn(
          'inline-flex size-7.5 items-center justify-center rounded-lg border border-primary bg-primary text-primary-foreground transition-opacity cursor-pointer disabled:cursor-not-allowed disabled:opacity-45',
          semantic.classes.submit,
        )}
        style={semantic.styles.submit}
        aria-label={copy.send}
        data-testid="sender-submit"
        disabled={!effectiveCanSubmit}
        onclick={handleSubmit}
      >
        <Send size={14} aria-hidden="true" />
      </button>
    </div>
  </div>
</div>
