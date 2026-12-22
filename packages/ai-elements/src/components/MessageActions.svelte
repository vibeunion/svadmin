<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type {
    MessageActionSubItem as _MessageActionSubItem,
    MessageAudioPlaybackState as _MessageAudioPlaybackState,
    MessageFeedbackValue as _MessageFeedbackValue,
  } from '../conversation-scroll-anchor.js';

  export type MessageFeedbackValue = _MessageFeedbackValue;
  export type MessageAudioPlaybackState = _MessageAudioPlaybackState;
  export type MessageActionSubItem = _MessageActionSubItem;

  export interface MessageActionsProps {
    children?: Snippet | undefined;
    class?: string | undefined;
    messageId?: string | undefined;
    plainText?: string | undefined;
    htmlContent?: string | undefined;
    showFeedback?: boolean | undefined;
    feedback?: MessageFeedbackValue | undefined;
    onFeedbackChange?: ((next: MessageFeedbackValue, messageId?: string) => void) | undefined;
    showCopy?: boolean | undefined;
    onCopy?: ((payload: { plainText: string; htmlContent?: string; mimeTypes: readonly string[] }) => void) | undefined;
    showAudio?: boolean | undefined;
    audioStatus?: MessageAudioPlaybackState | undefined;
    onAudioToggle?: ((nextTargetState: 'playing' | 'idle') => void | Promise<void>) | undefined;
    allowEditFork?: boolean | undefined;
    onEditFork?: ((payload: { messageId?: string; draftText: string }) => void) | undefined;
    subItems?: readonly MessageActionSubItem[] | undefined;
  }
</script>

<script lang="ts">
  import {
    Check,
    Copy,
    GitBranch,
    Loader2,
    MoreHorizontal,
    Square,
    ThumbsDown,
    ThumbsUp,
    Volume2,
  } from '@lucide/svelte';
  import { copyRichMessageToClipboard } from '../conversation-scroll-anchor.js';
  import { speakWithWebSpeech, stopWebSpeech } from '../inline-prompt-slots.js';
  import { cn } from '../utils.js';

  let {
    children,
    class: className = '',
    messageId,
    plainText = '',
    htmlContent,
    showFeedback = false,
    feedback = $bindable<MessageFeedbackValue>(null),
    onFeedbackChange,
    showCopy = false,
    onCopy,
    showAudio = false,
    audioStatus: controlledAudioStatus,
    onAudioToggle,
    allowEditFork = false,
    onEditFork,
    subItems = [],
  }: MessageActionsProps = $props();

  let copied = $state(false);
  let internalAudioStatus = $state<MessageAudioPlaybackState>('idle');
  let overflowOpen = $state(false);
  let editingFork = $state(false);
  let forkDraft = $state('');

  const effectiveAudioStatus = $derived(controlledAudioStatus ?? internalAudioStatus);
  const hasStructuredToolbar = $derived(
    showFeedback || showCopy || showAudio || allowEditFork || subItems.length > 0,
  );

  function toggleFeedback(target: 'like' | 'dislike'): void {
    const next: MessageFeedbackValue = feedback === target ? null : target;
    feedback = next;
    onFeedbackChange?.(next, messageId);
  }

  async function handleCopy(): Promise<void> {
    const res = await copyRichMessageToClipboard(plainText, htmlContent);
    if (res.ok) {
      copied = true;
      setTimeout(() => {
        copied = false;
      }, 1600);
    }
    onCopy?.({
      plainText,
      ...(htmlContent !== undefined ? { htmlContent } : {}),
      mimeTypes: res.mimeTypes,
    });
  }

  async function handleAudioClick(): Promise<void> {
    if (effectiveAudioStatus === 'loading') return;
    if (effectiveAudioStatus === 'playing') {
      if (onAudioToggle) {
        await onAudioToggle('idle');
      } else {
        stopWebSpeech();
        internalAudioStatus = 'idle';
      }
      return;
    }

    if (onAudioToggle) {
      if (controlledAudioStatus === undefined) internalAudioStatus = 'loading';
      await onAudioToggle('playing');
      if (controlledAudioStatus === undefined) internalAudioStatus = 'playing';
      return;
    }

    if (!plainText.trim()) return;
    internalAudioStatus = 'playing';
    const started = speakWithWebSpeech(plainText, {
      onEnd: () => {
        internalAudioStatus = 'idle';
      },
    });
    if (!started) {
      internalAudioStatus = 'idle';
    }
  }

  function startEditFork(): void {
    forkDraft = plainText;
    editingFork = true;
  }

  function submitEditFork(): void {
    const trimmed = forkDraft.trim();
    if (!trimmed) return;
    editingFork = false;
    onEditFork?.({
      ...(messageId !== undefined ? { messageId } : {}),
      draftText: trimmed,
    });
  }
</script>

<div
  class={cn('mt-2 flex flex-wrap items-center gap-1.5', className)}
  data-slot="message-actions"
  data-message-id={messageId}
>
  {@render children?.()}

  {#if hasStructuredToolbar}
    {#if showFeedback}
      <button
        type="button"
        aria-label="Like response"
        aria-pressed={feedback === 'like'}
        data-action="feedback-like"
        onclick={() => toggleFeedback('like')}
        class={cn(
          'inline-flex h-7 items-center justify-center rounded px-2 text-xs transition-colors cursor-pointer border border-transparent hover:bg-muted',
          feedback === 'like' ? 'text-primary border-primary/30 bg-primary/10' : 'text-muted-foreground',
        )}
      >
        <ThumbsUp size={13} aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Dislike response"
        aria-pressed={feedback === 'dislike'}
        data-action="feedback-dislike"
        onclick={() => toggleFeedback('dislike')}
        class={cn(
          'inline-flex h-7 items-center justify-center rounded px-2 text-xs transition-colors cursor-pointer border border-transparent hover:bg-muted',
          feedback === 'dislike' ? 'text-destructive border-destructive/30 bg-destructive/10' : 'text-muted-foreground',
        )}
      >
        <ThumbsDown size={13} aria-hidden="true" />
      </button>
    {/if}

    {#if showCopy}
      <button
        type="button"
        aria-label={copied ? 'Copied' : 'Copy message'}
        data-action="copy-rich"
        data-copied={copied ? 'true' : undefined}
        onclick={() => void handleCopy()}
        class="inline-flex h-7 items-center gap-1 rounded px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
      >
        {#if copied}
          <Check size={13} aria-hidden="true" />
        {:else}
          <Copy size={13} aria-hidden="true" />
        {/if}
      </button>
    {/if}

    {#if showAudio}
      <button
        type="button"
        aria-label={effectiveAudioStatus === 'playing' ? 'Stop audio playback' : 'Read aloud'}
        data-action="audio-tts"
        data-audio-status={effectiveAudioStatus}
        disabled={effectiveAudioStatus === 'loading'}
        onclick={() => void handleAudioClick()}
        class="inline-flex h-7 items-center gap-1 rounded px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-50 cursor-pointer"
      >
        {#if effectiveAudioStatus === 'loading'}
          <Loader2 size={13} class="animate-spin" aria-hidden="true" />
        {:else if effectiveAudioStatus === 'playing'}
          <Square size={12} aria-hidden="true" />
        {:else}
          <Volume2 size={13} aria-hidden="true" />
        {/if}
      </button>
    {/if}

    {#if allowEditFork}
      <button
        type="button"
        aria-label="Edit and fork conversation branch"
        data-action="edit-fork"
        onclick={startEditFork}
        class="inline-flex h-7 items-center gap-1 rounded px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
      >
        <GitBranch size={13} aria-hidden="true" />
      </button>
    {/if}

    {#if subItems.length > 0}
      <div class="relative inline-flex">
        <button
          type="button"
          aria-label="More message actions"
          aria-haspopup="menu"
          aria-expanded={overflowOpen}
          data-action="overflow-trigger"
          onclick={() => {
            overflowOpen = !overflowOpen;
          }}
          class="inline-flex h-7 items-center justify-center rounded px-2 text-xs text-muted-foreground transition-colors hover:bg-muted hover:text-foreground cursor-pointer"
        >
          <MoreHorizontal size={14} aria-hidden="true" />
        </button>
        {#if overflowOpen}
          <div
            role="menu"
            data-action-overflow-menu
            class="absolute top-full left-0 z-30 mt-1 min-w-36 rounded-md border border-border bg-popover p-1 shadow-md"
          >
            {#each subItems as sub (sub.key)}
              <button
                type="button"
                role="menuitem"
                disabled={sub.disabled}
                data-sub-action={sub.key}
                onclick={() => {
                  overflowOpen = false;
                  sub.onClick?.(sub.key);
                }}
                class={cn(
                  'flex w-full items-center rounded px-2.5 py-1.5 text-left text-xs transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
                  sub.danger ? 'text-destructive hover:bg-destructive/10' : 'text-popover-foreground hover:bg-muted',
                )}
              >
                {sub.label}
              </button>
            {/each}
          </div>
        {/if}
      </div>
    {/if}
  {/if}
</div>

{#if editingFork}
  <div class="mt-2 flex flex-col gap-2 rounded-md border border-border bg-card p-2.5" data-slot="message-edit-fork-editor">
    <textarea
      rows={2}
      aria-label="Edit message to fork branch"
      data-fork-textarea
      bind:value={forkDraft}
      class="w-full resize-y rounded border border-border bg-background px-2.5 py-1.5 text-xs text-foreground outline-none focus:border-ring"
    ></textarea>
    <div class="flex items-center justify-end gap-1.5">
      <button
        type="button"
        data-fork-cancel
        onclick={() => {
          editingFork = false;
        }}
        class="rounded border border-border px-2.5 py-1 text-xs text-muted-foreground hover:bg-muted cursor-pointer"
      >Cancel</button>
      <button
        type="button"
        data-fork-submit
        onclick={submitEditFork}
        class="rounded bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground cursor-pointer"
      >Fork Branch</button>
    </div>
  </div>
{/if}
