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
  class={cn('svadmin-slot-composer flex min-h-9 items-center gap-1.5 rounded-[2px] border border-transparent bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1 transition-colors hover:bg-[var(--svadmin-fill-3,var(--accent))] focus-within:border-[var(--ring)] focus-within:bg-card', className)}
  role="group"
  aria-label="Structured inline slot composer"
  data-testid="copilot-structured-slot-composer"
>
  <div class="svadmin-slot-composer__flow flex min-w-0 flex-1 flex-wrap items-center gap-1">
    {#each activeSegments as seg, idx (seg.id)}
      {#if seg.kind === 'text'}
        <input
          type="text"
          class="svadmin-slot-composer__text min-w-10 max-w-full flex-auto border-0 bg-transparent text-[13px] text-foreground outline-none"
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
          class="svadmin-slot-composer__capsule inline-flex h-6 items-center gap-1 rounded-[2px] border border-primary/35 bg-primary/10 px-1.5 text-xs text-foreground"
          data-slot-capsule-key={seg.key}
          data-slot-capsule-kind={seg.kind}
          data-required={seg.required ? 'true' : undefined}
        >
          <span class="svadmin-slot-composer__label whitespace-nowrap font-medium text-muted-foreground">{seg.label}</span>
          {#if (seg.kind === 'select' || seg.kind === 'resource') && seg.options && seg.options.length > 0}
            <select
              class="svadmin-slot-composer__control border-0 bg-transparent text-xs font-semibold text-primary outline-none"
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
              class="svadmin-slot-composer__control svadmin-slot-composer__capsule-input w-22 border-0 bg-transparent text-xs font-semibold text-primary outline-none"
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
              class="svadmin-slot-composer__remove cursor-pointer border-0 bg-transparent px-0.5 leading-none text-muted-foreground hover:text-foreground"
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
