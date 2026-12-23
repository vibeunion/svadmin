<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { AIProviderDirection } from '../ai-provider-context.js';

  export type BubbleSlot = 'root' | 'avatar' | 'header' | 'content' | 'footer' | 'extra';
  export type BubbleSemanticResolver =
    | Partial<Readonly<Record<BubbleSlot, string | undefined>>>
    | ((ctx: {
        readonly props: Readonly<Record<string, unknown>>;
      }) => Partial<Readonly<Record<BubbleSlot, string | undefined>>> | undefined);

  export type BubbleVariant = 'filled' | 'outlined' | 'shadow' | 'borderless';
  export type BubbleShape = 'default' | 'round' | 'corner';
  export type BubblePlacement = 'start' | 'end';
  export type BubbleStreamingAnimation = 'none' | 'fade' | 'gradient';

  export interface BubbleTypingConfig {
    readonly step?: number;
    readonly interval?: number;
    readonly suffix?: string;
  }

  export type BubbleProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'style'> & {
    from?: string;
    placement?: BubblePlacement | undefined;
    variant?: BubbleVariant;
    shape?: BubbleShape;
    typing?: boolean | BubbleTypingConfig | undefined;
    onTypingComplete?: (() => void) | undefined;
    editable?: boolean;
    text?: string;
    editPlaceholder?: string;
    onEditSubmit?: (newText: string) => void;
    siblingCount?: number;
    currentSibling?: number;
    onSwitchBranch?: (nextIndex: number) => void;
    streamingAnimation?: BubbleStreamingAnimation;
    locale?: string | undefined;
    direction?: AIProviderDirection | undefined;
    class?: string;
    style?: string;
    classNames?: BubbleSemanticResolver;
    styles?: BubbleSemanticResolver;
    avatar?: Snippet;
    header?: Snippet;
    footer?: Snippet;
    extra?: Snippet;
    children?: Snippet;
  };
</script>

<script lang="ts">
  import { Check, ChevronLeft, ChevronRight, Pencil, X } from '@lucide/svelte';
  import { useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';
  import {
    applyAIProviderClassPrefix,
    resolveAIProviderDefaults,
  } from './copilot-provider-defaults.js';

  const BUBBLE_SLOTS = ['root', 'avatar', 'header', 'content', 'footer', 'extra'] as const;

  let {
    from = 'assistant',
    placement: placementProp,
    variant = 'filled',
    shape = 'default',
    typing,
    onTypingComplete,
    editable = false,
    text = '',
    editPlaceholder,
    onEditSubmit,
    siblingCount = 0,
    currentSibling = 0,
    onSwitchBranch,
    streamingAnimation = 'none',
    locale,
    direction,
    id,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
    avatar,
    header,
    footer,
    extra,
    children,
    ...rest
  }: BubbleProps = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );
  const copy = $derived(aiContext.messages.bubble);
  const effectiveEditPlaceholder = $derived(editPlaceholder ?? `${copy.edit}…`);
  const effectivePlacement = $derived<BubblePlacement>(
    placementProp ?? (from === 'user' ? 'end' : 'start'),
  );

  let editing = $state(false);
  let editDraft = $state('');
  let textareaEl = $state<HTMLTextAreaElement | null>(null);

  const typingOptions = $derived.by<{
    readonly enabled: boolean;
    readonly step: number;
    readonly interval: number;
    readonly suffix: string;
  }>(() => {
    if (!typing) return { enabled: false, step: 0, interval: 0, suffix: '' };
    if (typing === true) return { enabled: true, step: 2, interval: 28, suffix: '▍' };
    return {
      enabled: true,
      step: Math.max(1, Math.trunc(typing.step ?? 2)),
      interval: Math.max(10, Math.trunc(typing.interval ?? 28)),
      suffix: typing.suffix ?? '▍',
    };
  });

  const codePoints = $derived(Array.from(text));
  let typedCount = $state(0);
  let notifiedCompleteForLen = -1;

  $effect(() => {
    const total = codePoints.length;
    const cfg = typingOptions;
    if (!cfg.enabled) {
      typedCount = total;
      return;
    }
    if (typedCount > total) {
      typedCount = total;
    }
    if (typedCount >= total) {
      if (total > 0 && notifiedCompleteForLen !== total) {
        notifiedCompleteForLen = total;
        onTypingComplete?.();
      }
      return;
    }
    const timer = setInterval(() => {
      const next = Math.min(codePoints.length, typedCount + cfg.step);
      typedCount = next;
      if (next >= codePoints.length && codePoints.length > 0 && notifiedCompleteForLen !== codePoints.length) {
        notifiedCompleteForLen = codePoints.length;
        clearInterval(timer);
        onTypingComplete?.();
      }
    }, cfg.interval);
    return () => clearInterval(timer);
  });

  const isTypingActive = $derived(typingOptions.enabled && typedCount < codePoints.length);
  const renderedText = $derived(
    typingOptions.enabled ? codePoints.slice(0, typedCount).join('') : text,
  );

  const safeTotal = $derived(Math.max(0, Math.floor(siblingCount)));
  const normalizedSibling = $derived(
    safeTotal > 0 ? ((Math.floor(currentSibling) % safeTotal) + safeTotal) % safeTotal : 0,
  );
  const canSwitchBranch = $derived(safeTotal > 1 && typeof onSwitchBranch === 'function');
  const canEdit = $derived(editable && typeof onEditSubmit === 'function');

  const slotMap = $derived.by(() => {
    const ctx = { from, placement: effectivePlacement, variant, shape, id };
    const cls = typeof classNames === 'function' ? classNames({ props: ctx }) : classNames;
    const st = typeof styles === 'function' ? styles({ props: ctx }) : styles;
    const classes: Record<string, string> = {};
    const resolvedStyles: Record<string, string | undefined> = {};
    for (const slot of BUBBLE_SLOTS) {
      classes[slot] = cls?.[slot] ?? '';
      resolvedStyles[slot] =
        slot === 'root' ? [rootStyle, st?.root].filter(Boolean).join('; ') || undefined : st?.[slot];
    }
    return { classes, styles: resolvedStyles };
  });

  const variantClass = $derived(
    variant === 'outlined'
      ? 'border-border bg-transparent'
      : variant === 'shadow'
        ? 'border-transparent bg-card shadow-md'
        : variant === 'borderless'
          ? 'border-transparent bg-transparent'
          : 'border-transparent bg-muted',
  );

  const shapeClass = $derived(
    shape === 'round'
      ? 'rounded-[20px]'
      : shape === 'corner'
        ? effectivePlacement === 'end'
          ? 'rounded-xl rounded-se-[2px]'
          : 'rounded-xl rounded-ss-[2px]'
        : 'rounded-[10px]',
  );

  function beginEdit(): void {
    if (!canEdit) return;
    editDraft = text;
    editing = true;
  }

  function cancelEdit(): void {
    editing = false;
    editDraft = '';
  }

  function submitEdit(): void {
    const nextText = editDraft.trim();
    if (!nextText) return;
    editing = false;
    onEditSubmit?.(nextText);
  }

  function switchBranch(delta: number): void {
    if (!canSwitchBranch) return;
    const nextIndex = ((normalizedSibling + delta) % safeTotal + safeTotal) % safeTotal;
    onSwitchBranch?.(nextIndex);
    defaults.telemetry.onBranchChange?.({
      component: 'Bubble',
      direction: delta < 0 ? 'prev' : 'next',
      index: nextIndex,
      total: safeTotal,
    });
  }

  $effect(() => {
    if (editing && textareaEl) {
      textareaEl.focus();
      const length = textareaEl.value.length;
      textareaEl.setSelectionRange(length, length);
    }
  });
</script>

<div
  {...rest}
  {id}
  style={slotMap.styles['root']}
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-bubble'),
    `svadmin-ai-bubble--${variant}`,
    `svadmin-ai-bubble--${shape}`,
    from === 'user' ? 'is-user' : 'is-assistant',
    'flex w-full max-w-[95%] gap-2 border px-3 py-2 text-sm text-foreground',
    effectivePlacement === 'end' && 'ms-auto flex-row-reverse justify-end',
    variantClass,
    shapeClass,
    streamingAnimation === 'fade' && 'animate-in fade-in duration-500 motion-reduce:animate-none',
    streamingAnimation === 'gradient' && 'animate-pulse motion-reduce:animate-none',
    slotMap.classes['root'],
    className,
  )}
  dir={defaults.direction}
  data-locale={defaults.localeTag}
  data-slot="bubble-root"
  data-variant={variant}
  data-shape={shape}
  data-from={from}
  data-placement={effectivePlacement}
  data-typing={isTypingActive ? 'true' : 'false'}
  data-streaming-animation={streamingAnimation}
  data-editable={canEdit ? 'true' : 'false'}
>
  {#if avatar}
    <div
      class={cn('svadmin-ai-bubble__avatar flex shrink-0 items-start', slotMap.classes['avatar'])}
      style={slotMap.styles['avatar']}
      data-slot="bubble-avatar"
    >
      {@render avatar()}
    </div>
  {/if}

  <div class="svadmin-ai-bubble__body flex min-w-0 flex-1 flex-col gap-1.5">
    {#if header}
      <div
        class={cn('svadmin-ai-bubble__header flex items-center gap-1.5 text-xs text-muted-foreground', slotMap.classes['header'])}
        style={slotMap.styles['header']}
        data-slot="bubble-header"
      >
        {@render header()}
      </div>
    {/if}

    {#if editing}
      <div class="svadmin-ai-bubble__editor flex flex-col gap-1.5" data-testid="bubble-edit-box">
        <textarea
          bind:this={textareaEl}
          class="svadmin-ai-bubble__textarea min-h-16 w-full resize-y rounded-[4px] border border-border bg-background px-2 py-1.5 font-sans text-sm text-foreground focus-visible:border-ring focus-visible:outline-none"
          aria-label="Edit bubble content"
          data-testid="bubble-edit-textarea"
          placeholder={effectiveEditPlaceholder}
          bind:value={editDraft}
          onkeydown={(event) => {
            if (event.key === 'Escape') {
              event.preventDefault();
              cancelEdit();
            } else if (event.key === 'Enter' && (event.metaKey || event.ctrlKey)) {
              event.preventDefault();
              submitEdit();
            }
          }}
        ></textarea>
        <div class="svadmin-ai-bubble__edit-actions flex items-center gap-1.5">
          <button
            type="button"
            class="svadmin-ai-bubble__btn svadmin-ai-bubble__btn--primary inline-flex items-center gap-1 rounded-[2px] border border-primary bg-primary px-2 py-0.5 text-xs text-primary-foreground cursor-pointer"
            data-testid="bubble-edit-save"
            onclick={submitEdit}
          >
            <Check size={12} aria-hidden="true" />
            <span>Save &amp; Resend</span>
          </button>
          <button
            type="button"
            class="svadmin-ai-bubble__btn inline-flex items-center gap-1 rounded-[2px] border border-border bg-transparent px-2 py-0.5 text-xs text-foreground cursor-pointer"
            data-testid="bubble-edit-cancel"
            onclick={cancelEdit}
          >
            <X size={12} aria-hidden="true" />
            <span>Cancel</span>
          </button>
        </div>
      </div>
    {:else}
      <div
        class={cn('svadmin-ai-bubble__content flex min-w-0 items-start gap-1.5 [&>:first-child]:min-w-0 [&>:first-child]:flex-1', slotMap.classes['content'])}
        style={slotMap.styles['content']}
        data-slot="bubble-content"
      >
        {#if children}
          {@render children()}
        {:else}
          <span data-testid="bubble-rendered-text">
            {renderedText}{#if isTypingActive && typingOptions.suffix}<span
                class="ms-0.5 inline-block animate-pulse text-primary"
                data-testid="bubble-typing-cursor"
                aria-hidden="true"
              >{typingOptions.suffix}</span>{/if}
          </span>
        {/if}
        {#if canEdit}
          <button
            type="button"
            class="svadmin-ai-bubble__edit-trigger inline-flex size-5.5 items-center justify-center rounded-[2px] border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-primary cursor-pointer"
            aria-label={copy.edit}
            data-testid="bubble-edit-trigger"
            onclick={beginEdit}
          >
            <Pencil size={12} aria-hidden="true" />
          </button>
        {/if}
      </div>
    {/if}

    {#if canSwitchBranch}
      <div class="svadmin-ai-bubble__branches inline-flex items-center gap-1 text-xs text-muted-foreground" data-testid="bubble-branch-switcher">
        <button
          type="button"
          class="svadmin-ai-bubble__branch-btn inline-flex size-5.5 items-center justify-center rounded-[2px] border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-primary cursor-pointer"
          aria-label={copy.branchPrev}
          data-testid="bubble-branch-prev"
          onclick={() => switchBranch(-1)}
        >
          <ChevronLeft size={12} aria-hidden="true" />
        </button>
        <span class="svadmin-ai-bubble__branch-label tabular-nums" aria-live="polite">
          {normalizedSibling + 1} / {safeTotal}
        </span>
        <button
          type="button"
          class="svadmin-ai-bubble__branch-btn inline-flex size-5.5 items-center justify-center rounded-[2px] border border-transparent bg-transparent p-0 text-muted-foreground transition-colors hover:border-border hover:bg-muted hover:text-primary cursor-pointer"
          aria-label={copy.branchNext}
          data-testid="bubble-branch-next"
          onclick={() => switchBranch(1)}
        >
          <ChevronRight size={12} aria-hidden="true" />
        </button>
      </div>
    {/if}

    {#if footer}
      <div
        class={cn('svadmin-ai-bubble__footer flex items-center gap-1.5 text-xs text-muted-foreground', slotMap.classes['footer'])}
        style={slotMap.styles['footer']}
        data-slot="bubble-footer"
      >
        {@render footer()}
      </div>
    {/if}
  </div>

  {#if extra}
    <div
      class={cn('svadmin-ai-bubble__extra flex items-center gap-1.5 text-xs text-muted-foreground', slotMap.classes['extra'])}
      style={slotMap.styles['extra']}
      data-slot="bubble-extra"
    >
      {@render extra()}
    </div>
  {/if}
</div>
