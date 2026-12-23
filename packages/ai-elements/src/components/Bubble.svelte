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
  export type BubbleStreamingAnimation = 'none' | 'fade' | 'gradient';

  export type BubbleProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class' | 'style'> & {
    from?: string;
    variant?: BubbleVariant;
    shape?: BubbleShape;
    editable?: boolean;
    text?: string;
    editPlaceholder?: string;
    onEditSubmit?: (newText: string) => void;
    siblingCount?: number;
    currentSibling?: number;
    onSwitchBranch?: (nextIndex: number) => void;
    streamingAnimation?: BubbleStreamingAnimation;
    /** 覆盖 `AIProvider` 注入的 locale / 方向。 */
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
    variant = 'filled',
    shape = 'default',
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

  let editing = $state(false);
  let editDraft = $state('');
  let textareaEl = $state<HTMLTextAreaElement | null>(null);

  const safeTotal = $derived(Math.max(0, Math.floor(siblingCount)));
  const normalizedSibling = $derived(
    safeTotal > 0
      ? ((Math.floor(currentSibling) % safeTotal) + safeTotal) % safeTotal
      : 0,
  );
  const canSwitchBranch = $derived(safeTotal > 1 && typeof onSwitchBranch === 'function');
  const canEdit = $derived(editable && typeof onEditSubmit === 'function');

  const slotMap = $derived.by(() => {
    const ctx = { from, variant, shape, id };
    const cls = typeof classNames === 'function' ? classNames({ props: ctx }) : classNames;
    const st = typeof styles === 'function' ? styles({ props: ctx }) : styles;
    const classes: Record<string, string> = {};
    const resolvedStyles: Record<string, string | undefined> = {};
    for (const slot of BUBBLE_SLOTS) {
      classes[slot] = cls?.[slot] ?? '';
      resolvedStyles[slot] = slot === 'root'
        ? [rootStyle, st?.root].filter(Boolean).join('; ') || undefined
        : st?.[slot];
    }
    return { classes, styles: resolvedStyles };
  });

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
    slotMap.classes['root'],
    className,
  )}
  dir={defaults.direction}
  data-locale={defaults.localeTag}
  data-slot="bubble-root"
  data-variant={variant}
  data-shape={shape}
  data-from={from}
  data-streaming-animation={streamingAnimation}
  data-editable={canEdit ? 'true' : 'false'}
>
  {#if avatar}
    <div class={cn('svadmin-ai-bubble__avatar', slotMap.classes['avatar'])} style={slotMap.styles['avatar']} data-slot="bubble-avatar">
      {@render avatar()}
    </div>
  {/if}

  <div class="svadmin-ai-bubble__body">
    {#if header}
      <div class={cn('svadmin-ai-bubble__header', slotMap.classes['header'])} style={slotMap.styles['header']} data-slot="bubble-header">
        {@render header()}
      </div>
    {/if}

    {#if editing}
      <div class="svadmin-ai-bubble__editor" data-testid="bubble-edit-box">
        <textarea
          bind:this={textareaEl}
          class="svadmin-ai-bubble__textarea"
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
        <div class="svadmin-ai-bubble__edit-actions">
          <button
            type="button"
            class="svadmin-ai-bubble__btn svadmin-ai-bubble__btn--primary"
            data-testid="bubble-edit-save"
            onclick={submitEdit}
          >
            <Check size={12} aria-hidden="true" />
            <span>Save &amp; Resend</span>
          </button>
          <button
            type="button"
            class="svadmin-ai-bubble__btn"
            data-testid="bubble-edit-cancel"
            onclick={cancelEdit}
          >
            <X size={12} aria-hidden="true" />
            <span>Cancel</span>
          </button>
        </div>
      </div>
    {:else}
      <div class={cn('svadmin-ai-bubble__content', slotMap.classes['content'])} style={slotMap.styles['content']} data-slot="bubble-content">
        {#if children}
          {@render children()}
        {:else}
          <span>{text}</span>
        {/if}
        {#if canEdit}
          <button
            type="button"
            class="svadmin-ai-bubble__edit-trigger"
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
      <div class="svadmin-ai-bubble__branches" data-testid="bubble-branch-switcher">
        <button
          type="button"
          class="svadmin-ai-bubble__branch-btn"
          aria-label={copy.branchPrev}
          data-testid="bubble-branch-prev"
          onclick={() => switchBranch(-1)}
        >
          <ChevronLeft size={12} aria-hidden="true" />
        </button>
        <span class="svadmin-ai-bubble__branch-label" aria-live="polite">
          {normalizedSibling + 1} / {safeTotal}
        </span>
        <button
          type="button"
          class="svadmin-ai-bubble__branch-btn"
          aria-label={copy.branchNext}
          data-testid="bubble-branch-next"
          onclick={() => switchBranch(1)}
        >
          <ChevronRight size={12} aria-hidden="true" />
        </button>
      </div>
    {/if}

    {#if footer}
      <div class={cn('svadmin-ai-bubble__footer', slotMap.classes['footer'])} style={slotMap.styles['footer']} data-slot="bubble-footer">
        {@render footer()}
      </div>
    {/if}
  </div>

  {#if extra}
    <div class={cn('svadmin-ai-bubble__extra', slotMap.classes['extra'])} style={slotMap.styles['extra']} data-slot="bubble-extra">
      {@render extra()}
    </div>
  {/if}
</div>

<style>
  .svadmin-ai-bubble {
    display: flex;
    width: 100%;
    max-width: 95%;
    gap: 0.5rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid transparent;
    border-radius: 0.625rem;
    font-size: 0.875rem;
    color: var(--foreground, inherit);
  }
  .svadmin-ai-bubble.is-user { margin-inline-start: auto; justify-content: flex-end; }
  .svadmin-ai-bubble--filled { background: var(--muted, rgba(127, 127, 127, 0.12)); }
  .svadmin-ai-bubble--outlined { border-color: var(--border, currentColor); background: transparent; }
  .svadmin-ai-bubble--shadow { background: var(--card, transparent); box-shadow: 0 4px 16px rgba(0, 0, 0, 0.12); }
  .svadmin-ai-bubble--borderless { border-color: transparent; background: transparent; }
  .svadmin-ai-bubble--round { border-radius: 1.25rem; }
  .svadmin-ai-bubble--corner { border-radius: 0.125rem 0.75rem 0.75rem 0.75rem; }
  .svadmin-ai-bubble__body { display: flex; min-width: 0; flex: 1; flex-direction: column; gap: 0.375rem; }
  .svadmin-ai-bubble__content { display: flex; align-items: flex-start; gap: 0.375rem; min-width: 0; }
  .svadmin-ai-bubble__content > :first-child { min-width: 0; flex: 1; }
  .svadmin-ai-bubble__avatar { display: flex; align-items: flex-start; flex-shrink: 0; }
  .svadmin-ai-bubble__header, .svadmin-ai-bubble__footer, .svadmin-ai-bubble__extra { display: flex; align-items: center; gap: 0.375rem; font-size: 0.75rem; color: var(--muted-foreground, inherit); }
  .svadmin-ai-bubble__edit-trigger, .svadmin-ai-bubble__branch-btn { display: inline-flex; align-items: center; justify-content: center; width: 1.375rem; height: 1.375rem; padding: 0; border: 1px solid transparent; border-radius: 0.25rem; background: transparent; color: var(--muted-foreground, inherit); cursor: pointer; }
  .svadmin-ai-bubble__edit-trigger:hover, .svadmin-ai-bubble__branch-btn:hover { border-color: var(--border, currentColor); background: var(--muted, rgba(127, 127, 127, 0.12)); color: var(--primary, inherit); }
  .svadmin-ai-bubble__editor { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-ai-bubble__textarea { width: 100%; min-height: 4rem; resize: vertical; padding: 0.375rem 0.5rem; border: 1px solid var(--border, currentColor); border-radius: 0.375rem; background: var(--background, transparent); color: inherit; font: inherit; }
  .svadmin-ai-bubble__edit-actions { display: flex; align-items: center; gap: 0.375rem; }
  .svadmin-ai-bubble__btn { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.1875rem 0.5rem; border: 1px solid var(--border, currentColor); border-radius: 0.25rem; background: transparent; color: inherit; font-size: 0.75rem; cursor: pointer; }
  .svadmin-ai-bubble__btn--primary { border-color: var(--primary, currentColor); background: var(--primary, rgba(127, 127, 127, 0.16)); color: var(--primary-foreground, inherit); }
  .svadmin-ai-bubble__branches { display: inline-flex; align-items: center; gap: 0.25rem; font-size: 0.75rem; color: var(--muted-foreground, inherit); }
  .svadmin-ai-bubble__branch-label { font-variant-numeric: tabular-nums; }
  .svadmin-ai-bubble[data-streaming-animation='fade'] { animation: svadmin-bubble-fade 0.6s ease-out; }
  .svadmin-ai-bubble[data-streaming-animation='gradient'] { background-image: linear-gradient(90deg, transparent, var(--primary, rgba(127, 127, 127, 0.14)), transparent); background-size: 200% 100%; animation: svadmin-bubble-gradient 1.8s linear infinite; }
  @keyframes svadmin-bubble-fade { from { opacity: 0.4; } to { opacity: 1; } }
  @keyframes svadmin-bubble-gradient { from { background-position: 200% 0; } to { background-position: -200% 0; } }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-ai-bubble[data-streaming-animation='fade'], .svadmin-ai-bubble[data-streaming-animation='gradient'] { animation: none; }
  }
</style>
