<script module lang="ts">
  import type { StreamdownProps } from '../../vendor/streamdown/index.js';
  import type { StreamingSkeletonKind } from '../streaming-fence-skeletons.js';

  export type ResponseProps = Omit<
    StreamdownProps<Record<string, unknown>>,
    'content' | 'class' | 'className' | 'mode' | 'static' | 'isAnimating' | 'caret'
  > & {
    content?: string;
    text?: string;
    streaming?: boolean;
    /** 按标题分段记忆已完成章节，仅增量重处理正在增长的末尾段落（默认 true）。 */
    incremental?: boolean;
    /** 在流式阶段即时闭合未完成的围栏代码、粗体、链接与表格头（默认跟随 streaming）。 */
    completeIncompleteSyntax?: boolean;
    /** 转义正文字面量货币金额（如 $19.99），防止单美元符号误触发数学公式模式（默认 true）。 */
    protectCurrencyMath?: boolean;
    /** 在流式阶段将未闭合的图表/画布/流程图/表格围栏拦截为稳定语义骨架卡（默认 true）。 */
    enableFenceSkeletons?: boolean;
    /** 自定义围栏语言名到骨架类型的映射。 */
    fenceSkeletonMap?: Readonly<Record<string, StreamingSkeletonKind>>;
    /** 是否同样将普通代码围栏拦截为骨架卡（默认 false，普通代码保持实时流式高亮）。 */
    interceptPlainCodeFences?: boolean;
    class?: string;
  };
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { Streamdown } from '../../vendor/streamdown/index.js';
  import { createIncrementalMarkdownProcessor } from '../markdown-stream.js';
  import { extractStreamingFenceSkeletons } from '../streaming-fence-skeletons.js';
  import { cn } from '../utils.js';

  let {
    content = '',
    text,
    streaming = false,
    incremental = true,
    completeIncompleteSyntax,
    protectCurrencyMath = true,
    enableFenceSkeletons = true,
    fenceSkeletonMap,
    interceptPlainCodeFences = false,
    class: className = '',
    baseTheme = 'shadcn',
    skipHtml = true,
    controls = { code: { copy: true, download: false }, mermaid: false, table: false },
    translations,
    streamdown = $bindable(),
    ...rest
  }: ResponseProps = $props();

  const markdownProcessor = createIncrementalMarkdownProcessor();

  const fenceSplit = $derived.by(() => {
    const raw = text ?? content;
    if (!streaming || !enableFenceSkeletons) {
      return { committedMarkdown: raw, pendingFence: null };
    }
    return extractStreamingFenceSkeletons(raw, {
      ...(fenceSkeletonMap ? { fenceSkeletonMap } : {}),
      interceptPlainCodeFences,
    });
  });

  const responseText = $derived(
    markdownProcessor.process(fenceSplit.committedMarkdown, {
      streaming,
      escapeHtml: true,
      incremental,
      protectCurrencyMath,
      ...(completeIncompleteSyntax === undefined ? {} : { completeIncompleteSyntax }),
    }),
  );

  const pendingFence = $derived(fenceSplit.pendingFence);

  // Preserve the renderer-owned context when parent props or streaming state change.
  const contextBinding = definedReactiveOptions({
    get streamdown() { return streamdown; },
    set streamdown(next: StreamdownProps<Record<string, unknown>>['streamdown']) { streamdown = next; },
  });
</script>

{#if !pendingFence || fenceSplit.committedMarkdown.trim().length > 0}
  <Streamdown
    {...rest}
    {...contextBinding}
    content={responseText}
    class={cn('svadmin-ai__markdown', className)}
    mode={streaming ? 'streaming' : 'static'}
    isAnimating={streaming && !pendingFence}
    caret="block"
    {baseTheme}
    {skipHtml}
    {controls}
    translations={{ copyCode: 'Copy code', copied: 'Copied', ...translations }}
  />
{/if}

{#if pendingFence}
  <div
    class="svadmin-ai__fence-skeleton"
    role="status"
    aria-live="polite"
    aria-busy="true"
    data-testid="streaming-fence-skeleton"
    data-streaming-fence-skeleton={pendingFence.skeletonKind}
    data-fence-language={pendingFence.language}
  >
    <div class="svadmin-ai__fence-skeleton-head">
      <span class="svadmin-ai__fence-skeleton-title">
        {pendingFence.previewTitle ?? pendingFence.skeletonKind.toUpperCase()}
      </span>
      <span class="svadmin-ai__fence-skeleton-meta">
        {pendingFence.language || pendingFence.skeletonKind} · {pendingFence.bufferedLines}L
      </span>
    </div>
    <div class="svadmin-ai__fence-skeleton-bars">
      <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--lg"></div>
      <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--md"></div>
    </div>
  </div>
{/if}

<style>
  .svadmin-ai__fence-skeleton {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-top: 0.5rem;
    padding: 0.75rem 0.875rem;
    border: 1px dashed var(--border);
    border-radius: 0.5rem;
    background: var(--card);
  }
  .svadmin-ai__fence-skeleton-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.75rem;
  }
  .svadmin-ai__fence-skeleton-title {
    font-weight: 600;
    color: var(--foreground);
  }
  .svadmin-ai__fence-skeleton-meta {
    font-family: ui-monospace, monospace;
    font-size: 0.6875rem;
    color: var(--muted-foreground);
  }
  .svadmin-ai__fence-skeleton-bars {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .svadmin-ai__fence-bar {
    height: 0.75rem;
    border-radius: 0.25rem;
    background: var(--muted, rgba(127, 127, 127, 0.16));
    animation: svadmin-fence-pulse 1.4s ease-in-out infinite;
  }
  .svadmin-ai__fence-bar--lg { width: 88%; height: 1.5rem; }
  .svadmin-ai__fence-bar--md { width: 62%; }
  @keyframes svadmin-fence-pulse {
    0%, 100% { opacity: 0.45; }
    50% { opacity: 0.95; }
  }
</style>
