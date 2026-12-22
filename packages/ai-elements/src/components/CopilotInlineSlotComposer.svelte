<script lang="ts">
  import { untrack } from 'svelte';
  import type { PromptSlotSchema, PromptSlotValues } from '../prompt-slots.js';
  import {
    createStructuredSlotComposerController,
    parseTemplateToSlotSegments,
    type CopilotSpeechConfig,
    type FormattedSlotPromptResult,
    type StructuredSlotSegment,
  } from '../structured-slot-composer.js';
  import VoiceInput from './VoiceInput.svelte';
  import { cn } from '../utils.js';

  export interface CopilotInlineSlotComposerProps {
    readonly template?: string;
    readonly schemas?: readonly PromptSlotSchema[];
    readonly slotValues?: PromptSlotValues;
    segments?: readonly StructuredSlotSegment[];
    readonly disabled?: boolean;
    readonly placeholder?: string;
    readonly speechConfig?: CopilotSpeechConfig;
    readonly class?: string;
    readonly onchange?: (result: FormattedSlotPromptResult, segments: readonly StructuredSlotSegment[]) => void;
    readonly onsubmit?: (result: FormattedSlotPromptResult) => void;
  }

  let {
    template = '',
    schemas = [],
    slotValues = {},
    segments = $bindable<readonly StructuredSlotSegment[] | undefined>(undefined),
    disabled = false,
    placeholder = 'Fill inline capsules or type prompt…',
    speechConfig,
    class: className = '',
    onchange,
    onsubmit,
  }: CopilotInlineSlotComposerProps = $props();

  const controller = createStructuredSlotComposerController(
    untrack(() => segments ?? parseTemplateToSlotSegments(template, schemas, slotValues)),
  );
  let activeSegments = $state<readonly StructuredSlotSegment[]>(controller.getSegments());

  function syncFromController(): void {
    activeSegments = controller.getSegments();
    segments = activeSegments;
    onchange?.(controller.formatResult(), activeSegments);
  }

  function handleTextKeydown(event: KeyboardEvent, segId: string): void {
    if (controller.isComposing() || event.isComposing) return;
    const isMod = event.metaKey || event.ctrlKey;
    if (isMod && event.key.toLowerCase() === 'z') {
      event.preventDefault();
      const changed = event.shiftKey ? controller.redo() : controller.undo();
      if (changed) syncFromController();
      return;
    }
    if (event.key === 'Backspace') {
      const input = event.currentTarget as HTMLInputElement;
      if ((input.selectionStart ?? 0) === 0 && (input.selectionEnd ?? 0) === 0) {
        if (controller.handleBackspaceAtStartOfText(segId)) {
          event.preventDefault();
          syncFromController();
        }
      }
      return;
    }
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      onsubmit?.(controller.formatResult());
    }
  }

  function appendTranscript(transcript: string): void {
    const clean = transcript.trim();
    if (!clean) return;
    const lastText = [...activeSegments].reverse().find((s) => s.kind === 'text');
    if (lastText && lastText.kind === 'text') {
      const joined = lastText.text.trim() ? `${lastText.text.trimEnd()} ${clean}` : clean;
      controller.updateTextSegment(lastText.id, joined);
      syncFromController();
    }
    speechConfig?.onTranscript?.(clean);
  }
</script>

<div
  class={cn('svadmin-slot-composer', className)}
  role="group"
  aria-label="Structured inline slot composer"
  data-testid="copilot-structured-slot-composer"
>
  <div class="svadmin-slot-composer__flow">
    {#each activeSegments as seg, idx (seg.id)}
      {#if seg.kind === 'text'}
        <input
          type="text"
          class="svadmin-slot-composer__text"
          data-slot-segment-text={seg.id}
          aria-label={`Prompt segment ${idx + 1}`}
          placeholder={activeSegments.length === 1 && !seg.text ? placeholder : ''}
          value={seg.text}
          {disabled}
          style={`width:${Math.max(4, seg.text.length + (activeSegments.length === 1 ? 18 : 2))}ch`}
          oncompositionstart={() => controller.beginComposition()}
          oncompositionend={(e) => {
            controller.endComposition();
            controller.updateTextSegment(seg.id, (e.currentTarget as HTMLInputElement).value);
            syncFromController();
          }}
          oninput={(e) => {
            controller.updateTextSegment(seg.id, (e.currentTarget as HTMLInputElement).value);
            syncFromController();
          }}
          onkeydown={(e) => handleTextKeydown(e, seg.id)}
        />
      {:else}
        <span
          class="svadmin-slot-composer__capsule"
          data-slot-capsule-key={seg.key}
          data-slot-capsule-kind={seg.kind}
          data-required={seg.required ? 'true' : undefined}
        >
          <span class="svadmin-slot-composer__label">{seg.label}</span>
          {#if (seg.kind === 'select' || seg.kind === 'resource') && seg.options && seg.options.length > 0}
            <select
              class="svadmin-slot-composer__control"
              aria-label={seg.label}
              value={seg.value}
              {disabled}
              onchange={(e) => {
                controller.updateCapsuleValue(seg.id, (e.currentTarget as HTMLSelectElement).value);
                syncFromController();
              }}
            >
              {#each seg.options as opt (`${seg.id}:${opt.value}`)}
                <option value={opt.value}>{opt.label}</option>
              {/each}
            </select>
          {:else}
            <input
              type="text"
              class="svadmin-slot-composer__control svadmin-slot-composer__capsule-input"
              aria-label={seg.label}
              placeholder={seg.placeholder ?? seg.key}
              value={seg.value}
              {disabled}
              oncompositionstart={() => controller.beginComposition()}
              oncompositionend={(e) => {
                controller.endComposition();
                controller.updateCapsuleValue(seg.id, (e.currentTarget as HTMLInputElement).value);
                syncFromController();
              }}
              oninput={(e) => {
                controller.updateCapsuleValue(seg.id, (e.currentTarget as HTMLInputElement).value);
                syncFromController();
              }}
            />
          {/if}
          {#if !disabled}
            <button
              type="button"
              class="svadmin-slot-composer__remove"
              aria-label={`Remove ${seg.label}`}
              onclick={() => {
                controller.removeCapsule(seg.id);
                syncFromController();
              }}
            >×</button>
          {/if}
        </span>
      {/if}
    {/each}
  </div>

  {#if speechConfig}
    <VoiceInput
      class="h-7 px-2 text-xs shrink-0"
      {speechConfig}
      onresult={appendTranscript}
    />
  {/if}
</div>

<style>
  .svadmin-slot-composer {
    display: flex;
    align-items: center;
    gap: 0.375rem;
    min-height: 2.25rem;
    padding: 0.25rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
  }
  .svadmin-slot-composer:focus-within {
    border-color: var(--primary);
  }
  .svadmin-slot-composer__flow {
    display: flex;
    flex: 1;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.25rem;
    min-width: 0;
  }
  .svadmin-slot-composer__text {
    min-width: 2.5rem;
    max-width: 100%;
    flex: 1 1 auto;
    border: 0;
    background: transparent;
    color: var(--foreground);
    font-size: 0.8125rem;
    outline: none;
  }
  .svadmin-slot-composer__capsule {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    height: 1.5rem;
    padding: 0 0.375rem;
    border: 1px solid color-mix(in oklch, var(--primary) 35%, var(--border));
    border-radius: 0.25rem;
    background: color-mix(in oklch, var(--primary) 10%, var(--card));
    color: var(--foreground);
    font-size: 0.75rem;
  }
  .svadmin-slot-composer__label {
    color: var(--muted-foreground);
    font-weight: 500;
    white-space: nowrap;
  }
  .svadmin-slot-composer__control {
    border: 0;
    background: transparent;
    color: var(--primary);
    font-size: 0.75rem;
    font-weight: 600;
    outline: none;
  }
  .svadmin-slot-composer__capsule-input {
    width: 5.5rem;
  }
  .svadmin-slot-composer__remove {
    border: 0;
    padding: 0 0.125rem;
    background: transparent;
    color: var(--muted-foreground);
    cursor: pointer;
    line-height: 1;
  }
  .svadmin-slot-composer__remove:hover {
    color: var(--foreground);
  }
</style>
