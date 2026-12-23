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
    content: string;
    streaming?: boolean | undefined;
    expanded?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    autoCollapse?: boolean | undefined;
    durationMs?: number | undefined;
    title?: string | undefined;
    completedTitle?: string | undefined;
    locale?: string | undefined;
    onToggle?: ((expanded: boolean) => void) | undefined;
    class?: string | undefined;
  }

  let {
    content,
    streaming = false,
    expanded = $bindable(undefined),
    defaultExpanded,
    autoCollapse = true,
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

  $effect(() => {
    const nowStreaming = streaming === true;
    const shouldAutoCollapse = autoCollapse;
    untrack(() => {
      if (nowStreaming && !previousStreaming) {
        startedAtMs = Date.now();
        liveNowMs = startedAtMs;
        frozenElapsedMs = undefined;
      } else if (!nowStreaming && previousStreaming) {
        frozenElapsedMs = Math.max(0, Date.now() - startedAtMs);
        if (!userToggled && shouldAutoCollapse) internalOpen = false;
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
    'my-1.5 rounded-[4px] border border-[var(--color-border-2,var(--border))] bg-[var(--svadmin-fill-1,var(--muted))]',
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
    class="svadmin-ai-think-block__trigger flex w-full items-center gap-2 border-0 bg-transparent px-2.5 py-1.5 text-start text-xs font-medium text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none cursor-pointer"
    aria-expanded={isOpen}
    data-slot="think-block-trigger"
    data-testid="think-block-trigger"
    onclick={handleToggle}
  >
    <span
      class={cn(
        'svadmin-ai-think-block__dot size-1.5 shrink-0 rounded-full bg-primary',
        isStreaming ? 'animate-pulse opacity-100 motion-reduce:animate-none' : 'opacity-45',
      )}
      data-streaming={isStreaming ? 'true' : 'false'}
      data-testid="think-block-pulse"
      aria-hidden="true"
    ></span>
    <span class="svadmin-ai-think-block__label min-w-0 truncate" data-testid="think-block-label">{label}</span>
    {#if durationLabel}
      <span
        class="svadmin-ai-think-block__duration shrink-0 rounded-[2px] bg-primary/12 px-1 font-mono text-[10px] tabular-nums text-primary"
        data-testid="think-block-duration"
      >
        {durationLabel}
      </span>
    {/if}
    <span
      class={cn(
        'svadmin-ai-think-block__caret ms-auto shrink-0 text-[10px] opacity-60 transition-transform duration-150 motion-reduce:transition-none',
        isOpen && 'rotate-180',
      )}
      data-open={isOpen ? 'true' : 'false'}
      aria-hidden="true"
    >
      ▾
    </span>
  </button>

  {#if isOpen}
    <div
      class="svadmin-ai-think-block__content mx-2.5 mb-2 border-s-2 border-[var(--color-border-2,var(--border))] ps-2.5 pb-0.5 text-xs leading-relaxed whitespace-pre-wrap text-muted-foreground"
      data-slot="think-block-content"
      data-testid="think-block-content"
    >{displayContent}</div>
  {/if}
</div>
