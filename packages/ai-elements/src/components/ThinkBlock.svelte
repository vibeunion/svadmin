<script lang="ts">
  import { untrack } from 'svelte';
  import { useAIProviderContext } from '../ai-provider-context.js';
  import { formatThoughtDuration } from '../thought-chain.js';
  import { cn } from '../utils.js';
  import {
    applyAIProviderClassPrefix,
    pickAIProviderCopy,
    resolveAIProviderDefaults,
    resolveAIProviderLocaleTag,
    type AIProviderLocaleTag,
  } from './copilot-provider-defaults.js';

  export interface ThinkBlockProps {
    /** 思考块内部推理文本（不含 `<think>` 标签）。 */
    content: string;
    /** 是否仍在流式输出（未闭合的 `<think>` 块）。 */
    streaming?: boolean | undefined;
    /** 受控展开状态（可绑定）；未传时由组件内部管理。 */
    expanded?: boolean | undefined;
    /** 已闭合思考块的初始展开状态（默认 false）。 */
    defaultExpanded?: boolean | undefined;
    /** 显式思考耗时（毫秒）；未传时自动计时。 */
    durationMs?: number | undefined;
    /** 流式阶段标题覆盖。 */
    title?: string | undefined;
    /** 完成阶段标题覆盖。 */
    completedTitle?: string | undefined;
    /** `zh` / `zh-CN` / `en` / `en-US` 等 locale 覆盖。 */
    locale?: string | undefined;
    onToggle?: ((expanded: boolean) => void) | undefined;
    class?: string | undefined;
  }

  let {
    content,
    streaming = false,
    expanded = $bindable(undefined),
    defaultExpanded,
    durationMs,
    title,
    completedTitle,
    locale,
    onToggle,
    class: className = '',
  }: ThinkBlockProps = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(resolveAIProviderDefaults(aiContext));
  const effectiveLocaleTag = $derived<AIProviderLocaleTag>(
    locale ? resolveAIProviderLocaleTag(locale) : defaults.localeTag,
  );

  let internalOpen = $state<boolean>(untrack(() => defaultExpanded ?? streaming === true));
  let userToggled = $state<boolean>(false);
  let startedAtMs = untrack(() => Date.now());
  let liveNowMs = $state<number>(untrack(() => Date.now()));
  let frozenElapsedMs = $state<number | undefined>(undefined);
  let previousStreaming = untrack(() => streaming === true);

  const isOpen = $derived(expanded ?? internalOpen);
  const isStreaming = $derived(streaming === true);

  // 流式结束（`<think>` 闭合）且用户未手动切换时自动折叠，并冻结思考耗时。
  $effect(() => {
    const nowStreaming = streaming === true;
    untrack(() => {
      if (nowStreaming && !previousStreaming) {
        startedAtMs = Date.now();
        liveNowMs = startedAtMs;
        frozenElapsedMs = undefined;
      } else if (!nowStreaming && previousStreaming) {
        frozenElapsedMs = Math.max(0, Date.now() - startedAtMs);
        if (!userToggled) internalOpen = false;
      }
      previousStreaming = nowStreaming;
    });
  });

  $effect(() => {
    if (streaming !== true) return;
    const timer = setInterval(() => {
      liveNowMs = Date.now();
    }, 100);
    return () => clearInterval(timer);
  });

  const elapsedMs = $derived.by<number>(() => {
    if (durationMs !== undefined) return durationMs;
    if (isStreaming) return Math.max(0, liveNowMs - startedAtMs);
    return frozenElapsedMs ?? 0;
  });

  const label = $derived.by<string>(() => {
    if (isStreaming) {
      return title ?? pickAIProviderCopy(effectiveLocaleTag, { zh: '深度思考中...', en: 'Thinking...' });
    }
    return completedTitle ?? pickAIProviderCopy(effectiveLocaleTag, { zh: '已深度思考', en: 'Thought process' });
  });

  const durationLabel = $derived(!isStreaming && elapsedMs > 0 ? formatThoughtDuration(elapsedMs) : '');
  const displayContent = $derived(content.trim());

  function handleToggle(): void {
    const next = !isOpen;
    userToggled = true;
    if (expanded === undefined) internalOpen = next;
    else expanded = next;
    onToggle?.(next);
    defaults.telemetry.onThinkToggle?.({
      component: 'ThinkBlock',
      expanded: next,
      streaming: isStreaming,
      contentLength: content.length,
    });
  }
</script>

<div
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-ai-think-block'),
    'rounded-[4px] border border-[var(--color-border-2,var(--border))] bg-[var(--svadmin-fill-1,var(--muted))]',
    className,
  )}
  dir={defaults.direction}
  data-svadmin-component="ThinkBlock"
  data-slot="think-block"
  data-testid="think-block"
  data-state={isStreaming ? 'streaming' : 'complete'}
  data-open={isOpen ? 'true' : 'false'}
  data-locale={effectiveLocaleTag}
>
  <button
    type="button"
    class="svadmin-ai-think-block__trigger flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs font-medium text-muted-foreground"
    aria-expanded={isOpen}
    data-slot="think-block-trigger"
    data-testid="think-block-trigger"
    onclick={handleToggle}
  >
    <span
      class="svadmin-ai-think-block__dot"
      data-streaming={isStreaming ? 'true' : 'false'}
      data-testid="think-block-pulse"
      aria-hidden="true"
    ></span>
    <span class="svadmin-ai-think-block__label" data-testid="think-block-label">{label}</span>
    {#if durationLabel}
      <span class="svadmin-ai-think-block__duration" data-testid="think-block-duration">{durationLabel}</span>
    {/if}
    <span class="svadmin-ai-think-block__caret" data-open={isOpen ? 'true' : 'false'} aria-hidden="true">▾</span>
  </button>

  {#if isOpen}
    <div
      class="svadmin-ai-think-block__content whitespace-pre-wrap text-xs leading-relaxed text-muted-foreground"
      data-slot="think-block-content"
      data-testid="think-block-content"
    >{displayContent}</div>
  {/if}
</div>

<style>
  .svadmin-ai-think-block {
    margin: 0.375rem 0;
    border: 1px solid var(--color-border-2, var(--border, currentColor));
    border-radius: 4px;
    background: var(--svadmin-fill-1, var(--muted, rgba(127, 127, 127, 0.08)));
  }
  .svadmin-ai-think-block__trigger {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    width: 100%;
    padding: 0.375rem 0.625rem;
    border: 0;
    background: transparent;
    color: var(--muted-foreground, inherit);
    font: inherit;
    font-size: 0.75rem;
    font-weight: 500;
    text-align: left;
    cursor: pointer;
  }
  .svadmin-ai-think-block__trigger:focus-visible {
    outline: 2px solid var(--ring, currentColor);
    outline-offset: 2px;
  }
  .svadmin-ai-think-block__dot {
    flex-shrink: 0;
    width: 0.375rem;
    height: 0.375rem;
    border-radius: 999px;
    background: var(--primary, currentColor);
    opacity: 0.45;
  }
  .svadmin-ai-think-block__dot[data-streaming='true'] {
    opacity: 1;
    animation: svadmin-think-pulse 1.2s ease-in-out infinite;
  }
  .svadmin-ai-think-block__label {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .svadmin-ai-think-block__duration {
    flex-shrink: 0;
    padding: 0 0.25rem;
    border-radius: 3px;
    background: color-mix(in srgb, var(--primary, currentColor) 12%, transparent);
    color: var(--primary, inherit);
    font-family: ui-monospace, monospace;
    font-size: 0.625rem;
    font-variant-numeric: tabular-nums;
  }
  .svadmin-ai-think-block__caret {
    margin-inline-start: auto;
    flex-shrink: 0;
    font-size: 0.625rem;
    opacity: 0.6;
    transition: transform 120ms ease;
  }
  .svadmin-ai-think-block__caret[data-open='true'] {
    transform: rotate(180deg);
  }
  .svadmin-ai-think-block__content {
    margin: 0 0.625rem 0.5rem;
    padding-inline-start: 0.625rem;
    padding-bottom: 0.125rem;
    border-inline-start: 2px solid var(--color-border-2, var(--border, currentColor));
    white-space: pre-wrap;
    font-size: 0.75rem;
    line-height: 1.6;
    color: var(--muted-foreground, inherit);
  }
  @keyframes svadmin-think-pulse {
    0%, 100% { opacity: 0.35; transform: scale(0.85); }
    50% { opacity: 1; transform: scale(1); }
  }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-ai-think-block__dot[data-streaming='true'] { animation: none; }
  }
</style>
