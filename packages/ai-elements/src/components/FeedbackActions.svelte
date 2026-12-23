<script module lang="ts">
  export type FeedbackActionsSemanticSlot = 'root' | 'button' | 'divider';
  export type FeedbackRatingValue = 'up' | 'down' | null;

  export interface FeedbackActionExtraItem {
    readonly key: string;
    readonly label: string;
    readonly danger?: boolean;
    readonly disabled?: boolean;
    readonly onClick?: (key: string) => void;
  }

  export interface FeedbackActionsProps {
    targetId?: string;
    copyText?: string;
    copiedDurationMs?: number;
    rating?: FeedbackRatingValue;
    showRating?: boolean;
    onRatingChange?: (next: FeedbackRatingValue) => void;
    onCopy?: (text: string) => void;
    onRetry?: () => void;
    audioText?: string;
    speaking?: boolean;
    onAudioToggle?: (speaking: boolean) => void;
    extraItems?: readonly FeedbackActionExtraItem[];
    variant?: 'ghost' | 'outlined' | 'filled';
    classNames?: Partial<Readonly<Record<FeedbackActionsSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<FeedbackActionsSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { Check, Copy, RotateCcw, Square, ThumbsDown, ThumbsUp, Volume2 } from '@lucide/svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { speakWithWebSpeech, stopWebSpeech } from '../inline-prompt-slots.js';
  import { cn } from '../utils.js';

  let {
    targetId,
    copyText,
    copiedDurationMs = 1500,
    rating = $bindable<FeedbackRatingValue>(null),
    showRating = true,
    onRatingChange,
    onCopy,
    onRetry,
    audioText,
    speaking = $bindable(false),
    onAudioToggle,
    extraItems = [],
    variant = 'ghost',
    classNames,
    styles,
    class: className = '',
    style,
  }: FeedbackActionsProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<FeedbackActionsSemanticSlot>(
      aiContext,
      'FeedbackActions',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let copied = $state(false);

  const btnBaseClass = $derived(
    cn(
      'inline-flex h-7 items-center justify-center gap-1 rounded-[2px] px-2 text-xs transition-colors focus-visible:ring-1 focus-visible:ring-ring focus-visible:outline-none cursor-pointer disabled:cursor-not-allowed disabled:opacity-50',
      variant === 'outlined' && 'border border-border bg-card text-muted-foreground hover:bg-[var(--svadmin-fill-2)] hover:text-foreground',
      variant === 'filled' && 'bg-[var(--svadmin-fill-2)] text-muted-foreground hover:bg-[var(--svadmin-fill-3)] hover:text-foreground',
      variant === 'ghost' && 'bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-2)] hover:text-foreground',
      semantic.classes['button'],
    ),
  );

  function triggerCopy(): void {
    if (copyText === undefined) return;
    copied = true;
    try {
      void globalThis.navigator?.clipboard?.writeText(copyText);
    } catch {
      // ignore in SSR / restricted contexts
    }
    onCopy?.(copyText);
    aiContext.telemetry.onCopy?.({
      component: 'FeedbackActions',
      text: copyText,
    });
    setTimeout(() => {
      copied = false;
    }, copiedDurationMs);
  }

  function toggleRating(chosen: 'up' | 'down'): void {
    const next: FeedbackRatingValue = rating === chosen ? null : chosen;
    rating = next;
    onRatingChange?.(next);
    aiContext.telemetry.onFeedback?.({
      component: 'FeedbackActions',
      value: next ?? 'none',
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function toggleAudio(): void {
    if (!audioText) return;
    if (speaking) {
      stopWebSpeech();
      speaking = false;
      onAudioToggle?.(false);
      return;
    }
    speaking = true;
    onAudioToggle?.(true);
    const started = speakWithWebSpeech(audioText, {
      lang: aiContext.locale,
      onEnd: () => {
        speaking = false;
        onAudioToggle?.(false);
      },
    });
    if (!started && !onAudioToggle) {
      speaking = false;
    }
  }
</script>

<div
  class={cn('inline-flex flex-wrap items-center gap-1', semantic.classes['root'], className)}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  dir={aiContext.dir}
  role="toolbar"
  aria-label={isZh ? '消息反馈与操作' : 'Message feedback actions'}
  data-svadmin-component="FeedbackActions"
  data-slot="feedback-actions-root"
  data-testid="ai-feedback-actions"
>
  {#if copyText !== undefined}
    <button
      type="button"
      class={cn(btnBaseClass, copied && 'text-emerald-600 dark:text-emerald-400')}
      style={semantic.styles['button']}
      aria-label={aiContext.messages.bubble.copy}
      data-slot="feedback-actions-copy"
      data-testid="ai-feedback-copy"
      data-copied={copied ? 'true' : 'false'}
      onclick={triggerCopy}
    >
      {#if copied}
        <Check class="size-3.5" aria-hidden="true" />
      {:else}
        <Copy class="size-3.5" aria-hidden="true" />
      {/if}
    </button>
  {/if}

  {#if onRetry}
    <button
      type="button"
      class={btnBaseClass}
      style={semantic.styles['button']}
      aria-label={aiContext.messages.bubble.regenerate}
      data-slot="feedback-actions-retry"
      data-testid="ai-feedback-retry"
      onclick={onRetry}
    >
      <RotateCcw class="size-3.5" aria-hidden="true" />
    </button>
  {/if}

  {#if audioText}
    <button
      type="button"
      class={cn(btnBaseClass, speaking && 'bg-primary/12 text-primary')}
      style={semantic.styles['button']}
      aria-label={speaking ? (isZh ? '停止朗读' : 'Stop reading') : (isZh ? '语音朗读' : 'Read aloud')}
      aria-pressed={speaking}
      data-slot="feedback-actions-audio"
      data-testid="ai-feedback-audio"
      onclick={toggleAudio}
    >
      {#if speaking}
        <Square class="size-3.5" aria-hidden="true" />
      {:else}
        <Volume2 class="size-3.5" aria-hidden="true" />
      {/if}
    </button>
  {/if}

  {#if showRating}
    <button
      type="button"
      class={cn(btnBaseClass, rating === 'up' && 'bg-primary/12 font-medium text-primary')}
      style={semantic.styles['button']}
      aria-label={isZh ? '有帮助' : 'Helpful'}
      aria-pressed={rating === 'up'}
      data-slot="feedback-actions-up"
      data-testid="ai-feedback-up"
      onclick={() => toggleRating('up')}
    >
      <ThumbsUp class="size-3.5" aria-hidden="true" />
    </button>
    <button
      type="button"
      class={cn(btnBaseClass, rating === 'down' && 'bg-destructive/12 font-medium text-destructive')}
      style={semantic.styles['button']}
      aria-label={isZh ? '无帮助' : 'Not helpful'}
      aria-pressed={rating === 'down'}
      data-slot="feedback-actions-down"
      data-testid="ai-feedback-down"
      onclick={() => toggleRating('down')}
    >
      <ThumbsDown class="size-3.5" aria-hidden="true" />
    </button>
  {/if}

  {#if extraItems.length > 0}
    <span
      class={cn('mx-0.5 h-3.5 w-px bg-border', semantic.classes['divider'])}
      style={semantic.styles['divider']}
      aria-hidden="true"
      data-slot="feedback-actions-divider"
    ></span>
    {#each extraItems as extra (extra.key)}
      <button
        type="button"
        disabled={extra.disabled}
        class={cn(
          btnBaseClass,
          extra.danger && 'text-destructive hover:bg-destructive/12 hover:text-destructive',
        )}
        style={semantic.styles['button']}
        data-slot="feedback-actions-extra"
        data-testid="ai-feedback-extra-{extra.key}"
        onclick={() => extra.onClick?.(extra.key)}
      >
        <span>{extra.label}</span>
      </button>
    {/each}
  {/if}
</div>
