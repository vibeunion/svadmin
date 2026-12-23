<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { StreamdownProps } from '../../vendor/streamdown/index.js';
  import type { LiveOpenUIFenceSnapshot } from '../live-openui-fence.js';
  import type { StreamingSkeletonKind } from '../streaming-fence-skeletons.js';

  export type ResponseProps = Omit<
    StreamdownProps<Record<string, unknown>>,
    'content' | 'class' | 'className' | 'mode' | 'static' | 'isAnimating' | 'caret'
  > & {
    content?: string;
    text?: string;
    streaming?: boolean;
    /** 按标题与闭合围栏分段记忆已完成章节，仅增量重处理正在增长的末尾段落（默认 true）。 */
    incremental?: boolean;
    /** 在流式阶段即时闭合未完成的围栏代码、粗体、链接与表格头（默认跟随 streaming）。 */
    completeIncompleteSyntax?: boolean;
    /** 转义正文字面量货币金额（如 $19.99），防止单美元符号误触发数学公式模式（默认 true）。 */
    protectCurrencyMath?: boolean;
    /** 在流式阶段拦截未闭合的图表/画布/流程图/表格围栏（默认 true）。 */
    enableFenceSkeletons?: boolean;
    /** 自定义围栏语言名到骨架类型的映射。 */
    fenceSkeletonMap?: Readonly<Record<string, StreamingSkeletonKind>>;
    /** 是否同样将普通代码围栏拦截为骨架卡（默认 false，普通代码保持实时流式高亮）。 */
    interceptPlainCodeFences?: boolean;
    /** 在围栏闭合后是否继续将 `openui` / `openui-lang` 代码块渲染为渐进式结构画布（默认 false；传入 liveSurfaceSnippet 时默认启用）。 */
    renderCompletedOpenUI?: boolean;
    /** 在围栏闭合后是否将 ```mermaid 代码块直接渲染为交互式 `<MermaidCanvas>`（默认 false）。 */
    renderCompletedMermaid?: boolean;
    /** 可选宿主渲染桥（例如直接接入 `@svadmin/surface` 的 `createIncrementalOpenUISurfaceStream` + `<SurfaceRenderer>`）。 */
    liveSurfaceSnippet?: Snippet<[LiveOpenUIFenceSnapshot]>;
    /** 流式文本渐显动画：none | fade | gradient（默认 none）。 */
    streamingAnimation?: 'none' | 'fade' | 'gradient';
    /** 是否将 `<think>...</think>` / `<thinking>...</thinking>` 解析为 `ThinkBlock`（默认 true）。 */
    parseThinkBlocks?: boolean | undefined;
    /** 已完成思考块的初始展开状态（默认折叠）。 */
    defaultThinkExpanded?: boolean | undefined;
    class?: string;
  };
</script>

<script lang="ts">
  import { definedReactiveOptions } from '@svadmin/core/options';
  import { Streamdown } from '../../vendor/streamdown/index.js';
  import { splitInlineSurfaceDslSegments } from '../inline-surface-dsl.js';
  import {
    isOpenUIFenceLanguage,
    parseLiveOpenUIFencePreview,
  } from '../live-openui-fence.js';
  import { getDefaultOpenUISurfaceRenderer } from '../live-openui-registry.js';
  import { createIncrementalMarkdownProcessor } from '../markdown-stream.js';
  import { stabilizeStreamingMathAndTables } from '../markdown-stream-stabilizer.js';
  import { extractStreamingFenceSkeletons } from '../streaming-fence-skeletons.js';
  import {
    hasPendingStreamingThinkPrefix,
    splitStreamingThinkSegments,
    type StreamingThinkSegment,
  } from '../think-stream-parser.js';
  import { cn } from '../utils.js';
  import MermaidCanvas from './MermaidCanvas.svelte';
  import ThinkBlock from './ThinkBlock.svelte';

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
    renderCompletedOpenUI,
    renderCompletedMermaid = false,
    liveSurfaceSnippet,
    streamingAnimation = 'none',
    parseThinkBlocks = true,
    defaultThinkExpanded,
    class: className = '',
    baseTheme = 'shadcn',
    skipHtml = true,
    controls = { code: { copy: true, download: false }, mermaid: false, table: false },
    translations,
    streamdown = $bindable(),
    ...rest
  }: ResponseProps = $props();

  const markdownProcessor = createIncrementalMarkdownProcessor();
  const registeredLiveBridge = $derived(getDefaultOpenUISurfaceRenderer());
  const shouldRenderCompletedOpenUI = $derived(
    renderCompletedOpenUI ?? Boolean(liveSurfaceSnippet || registeredLiveBridge),
  );

  const completedOpenUISegments = $derived.by(() => {
    const raw = text ?? content;
    if (!shouldRenderCompletedOpenUI || streaming) return null;
    if (!raw.includes('```openui')) return null;
    const tag = raw.includes('```openui-lang') ? 'openui-lang' : 'openui';
    return splitInlineSurfaceDslSegments(raw, tag);
  });

  const completedMermaidSegments = $derived.by(() => {
    const raw = text ?? content;
    if (!renderCompletedMermaid || streaming || !raw.includes('```mermaid')) return null;
    return splitInlineSurfaceDslSegments(raw, 'mermaid');
  });

  const fenceSplit = $derived.by(() => {
    const raw = text ?? content;
    if (!streaming || !enableFenceSkeletons) {
      return { committedMarkdown: raw, pendingFence: null };
    }
    return extractStreamingFenceSkeletons(raw, {
      ...(fenceSkeletonMap ? { fenceSkeletonMap } : {}),
      interceptPlainCodeFences,
      includeRawBody: true,
    });
  });

  const stabilizedCommittedMarkdown = $derived(
    stabilizeStreamingMathAndTables(fenceSplit.committedMarkdown, streaming, { protectCurrency: protectCurrencyMath }),
  );

  const stabilizedMathSegments = $derived.by(() => {
    if (!streaming) return null;
    if (!stabilizedCommittedMarkdown.includes('data-math-pending="true"')) return null;
    const pattern = /(<div class="svadmin-math-block" data-math-pending="true">[\s\S]*?<\/div>|<span class="svadmin-math-inline" data-math-pending="true">[\s\S]*?<\/span>)/gu;
    return stabilizedCommittedMarkdown
      .split(pattern)
      .filter((part) => part.length > 0)
      .map((part) =>
        part.startsWith('<div class="svadmin-math-block"') || part.startsWith('<span class="svadmin-math-inline"')
          ? { kind: 'math' as const, html: part, text: '' }
          : { kind: 'markdown' as const, html: '', text: part },
      );
  });

  const responseText = $derived(
    markdownProcessor.process(stabilizedCommittedMarkdown, {
      streaming,
      escapeHtml: true,
      incremental,
      protectCurrencyMath,
      ...(completeIncompleteSyntax === undefined ? {} : { completeIncompleteSyntax }),
    }),
  );

  const pendingFence = $derived(fenceSplit.pendingFence);

  const liveOpenUISnapshot = $derived.by<LiveOpenUIFenceSnapshot | null>(() => {
    if (!pendingFence || !isOpenUIFenceLanguage(pendingFence.language)) return null;
    return parseLiveOpenUIFencePreview(pendingFence.rawBody ?? '', {
      language: pendingFence.language,
      complete: false,
    });
  });

  const contextBinding = definedReactiveOptions({
    get streamdown() { return streamdown; },
    set streamdown(next: StreamdownProps<Record<string, unknown>>['streamdown']) { streamdown = next; },
  });

  interface ThinkRenderState {
    readonly segments: readonly StreamingThinkSegment[];
  }

  // 快速判空：无 `<` 或禁用解析时完全沿用既有渲染路径（零回归）。
  const thinkRender = $derived.by<ThinkRenderState | null>(() => {
    if (!parseThinkBlocks) return null;
    const raw = text ?? content;
    if (!raw.includes('<')) return null;
    const segments = splitStreamingThinkSegments(raw, { streaming });
    const hasThink = segments.some((seg) => seg.kind === 'think');
    const pendingPrefix = streaming && hasPendingStreamingThinkPrefix(raw);
    if (!hasThink && !pendingPrefix) return null;
    return { segments };
  });
</script>

{#snippet renderThinkAwareMarkdown(markdown: string, segmentStreaming: boolean)}
  <Streamdown
    {...rest}
    {...contextBinding}
    content={markdownProcessor.process(markdown, {
      streaming: segmentStreaming,
      escapeHtml: true,
      incremental,
      protectCurrencyMath,
      ...(completeIncompleteSyntax === undefined ? {} : { completeIncompleteSyntax }),
    })}
    class={cn('svadmin-ai__markdown', className)}
    mode={segmentStreaming ? 'streaming' : 'static'}
    isAnimating={segmentStreaming}
    caret="block"
    {baseTheme}
    {skipHtml}
    {controls}
    translations={{ copyCode: 'Copy code', copied: 'Copied', ...translations }}
  />
{/snippet}

{#snippet renderOpenUICanvas(snap: LiveOpenUIFenceSnapshot)}
  {#if liveSurfaceSnippet}
    {@render liveSurfaceSnippet(snap)}
  {:else if registeredLiveBridge}
    {@const RegisteredComp = registeredLiveBridge.component}
    <RegisteredComp
      dsl={snap.rawBody}
      streaming={!snap.complete}
      {...registeredLiveBridge.baseProps}
    />
  {:else}
    <div
      class="svadmin-ai__openui-live"
      data-testid="live-openui-stream-canvas"
      data-openui-surface-id={snap.surfaceId}
      data-openui-complete={snap.complete ? 'true' : 'false'}
    >
      <div class="svadmin-ai__openui-head">
        <span class="svadmin-ai__fence-skeleton-title">{snap.title}</span>
        <span class="svadmin-ai__fence-skeleton-meta">
          {snap.language} · {snap.nodes.length} mounted{#if snap.pendingSlots.length > 0} · {snap.pendingSlots.length} pending{/if}
        </span>
      </div>
      {#if snap.params.length > 0}
        <div class="svadmin-ai__openui-params" data-testid="live-openui-params">
          {#each snap.params as param (param.name)}
            <span class="svadmin-ai__openui-param-pill">${param.name}={param.defaultValue}</span>
          {/each}
        </div>
      {/if}
      {#if snap.nodes.length > 0 || snap.pendingSlots.length > 0}
        <div class="svadmin-ai__openui-grid">
          {#each snap.nodes as node (node.statementId)}
            <div
              class="svadmin-ai__openui-node"
              style="grid-column: span {node.columnSpan} / span {node.columnSpan};"
              data-testid="live-openui-node-{node.statementId}"
              data-openui-statement-id={node.statementId}
              data-openui-kind={node.kind}
              data-openui-chart-ready={node.chartDataReady ? 'true' : 'false'}
            >
              <div class="svadmin-ai__openui-node-head">
                <span class="svadmin-ai__openui-node-kind">{node.callee}</span>
                <span class="svadmin-ai__openui-node-id">{node.widgetId}</span>
              </div>
              <div class="svadmin-ai__openui-node-title">{node.title}</div>
              {#if node.kind === 'chart' && !node.chartDataReady}
                <div class="svadmin-ai__openui-chart-guard" data-testid="live-openui-chart-guard">
                  Awaiting series data…
                </div>
              {/if}
            </div>
          {/each}
          {#each snap.pendingSlots as slotRef (slotRef)}
            <div
              class="svadmin-ai__openui-node svadmin-ai__openui-node--pending"
              style="grid-column: span 6 / span 6;"
              data-testid="live-openui-pending-{slotRef}"
            >
              <span class="svadmin-ai__fence-skeleton-meta">Pending {slotRef}…</span>
            </div>
          {/each}
        </div>
      {:else}
        <div class="svadmin-ai__fence-skeleton-bars">
          <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--lg"></div>
          <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--md"></div>
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

<div class="svadmin-ai__response" data-streaming-animation={streamingAnimation}>
{#if thinkRender}
  {#each thinkRender.segments as seg, idx (idx)}
    {#if seg.kind === 'think'}
      <ThinkBlock
        content={seg.content}
        streaming={Boolean(streaming && !seg.closed)}
        defaultExpanded={defaultThinkExpanded}
      />
    {:else if seg.content.trim().length > 0}
      {@render renderThinkAwareMarkdown(seg.content, streaming && idx === thinkRender.segments.length - 1)}
    {/if}
  {/each}
{:else if completedOpenUISegments}
  {#each completedOpenUISegments as seg, idx (idx)}
    {#if seg.kind === 'markdown'}
      <Streamdown
        {...rest}
        {...contextBinding}
        content={markdownProcessor.process(seg.text, { streaming: false, escapeHtml: true, incremental, protectCurrencyMath })}
        class={cn('svadmin-ai__markdown', className)}
        mode="static"
        isAnimating={false}
        caret="block"
        {baseTheme}
        {skipHtml}
        {controls}
        translations={{ copyCode: 'Copy code', copied: 'Copied', ...translations }}
      />
    {:else}
      {@const completedSnap = parseLiveOpenUIFencePreview(seg.dsl, { language: 'openui', complete: seg.complete })}
      {@render renderOpenUICanvas(completedSnap)}
    {/if}
  {/each}
{:else if completedMermaidSegments}
  {#each completedMermaidSegments as seg, idx (idx)}
    {#if seg.kind === 'markdown'}
      <Streamdown
        {...rest}
        {...contextBinding}
        content={markdownProcessor.process(seg.text, { streaming: false, escapeHtml: true, incremental, protectCurrencyMath })}
        class={cn('svadmin-ai__markdown', className)}
        mode="static"
        isAnimating={false}
        caret="block"
        {baseTheme}
        {skipHtml}
        {controls}
        translations={{ copyCode: 'Copy code', copied: 'Copied', ...translations }}
      />
    {:else}
      <MermaidCanvas code={seg.dsl} streaming={!seg.complete} />
    {/if}
  {/each}
{:else}
  {#if !pendingFence || fenceSplit.committedMarkdown.trim().length > 0}
    {#if stabilizedMathSegments}
      {#each stabilizedMathSegments as segment, idx (idx)}
        {#if segment.kind === 'math'}
          <!-- Math pending placeholder HTML is generated locally with escaped text -->
          <!-- eslint-disable-next-line svelte/no-at-html-tags -->
          {@html segment.html}
        {:else if segment.text.trim().length > 0}
          <Streamdown
            {...rest}
            {...contextBinding}
            content={markdownProcessor.process(segment.text, {
              streaming,
              escapeHtml: true,
              incremental,
              protectCurrencyMath,
              ...(completeIncompleteSyntax === undefined ? {} : { completeIncompleteSyntax }),
            })}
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
      {/each}
    {:else}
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
      {#if liveOpenUISnapshot}
        {@render renderOpenUICanvas(liveOpenUISnapshot)}
      {:else}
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
      {/if}
    </div>
  {/if}
{/if}
</div>

<style>
  .svadmin-ai__fence-skeleton { display: flex; flex-direction: column; gap: 0.5rem; margin-top: 0.5rem; padding: 0.75rem 0.875rem; border: 1px dashed var(--border); border-radius: 0.5rem; background: var(--card); }
  .svadmin-ai__fence-skeleton-head, .svadmin-ai__openui-head { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; font-size: 0.75rem; }
  .svadmin-ai__fence-skeleton-title { font-weight: 600; color: var(--foreground); }
  .svadmin-ai__fence-skeleton-meta { font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-ai__fence-skeleton-bars { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-ai__fence-bar { height: 0.75rem; border-radius: 0.25rem; background: var(--muted, rgba(127, 127, 127, 0.16)); animation: svadmin-fence-pulse 1.4s ease-in-out infinite; }
  .svadmin-ai__fence-bar--lg { width: 88%; height: 1.5rem; }
  .svadmin-ai__fence-bar--md { width: 62%; }
  .svadmin-ai__openui-live { display: flex; flex-direction: column; gap: 0.5rem; }
  .svadmin-ai__openui-params { display: flex; flex-wrap: wrap; gap: 0.25rem; }
  .svadmin-ai__openui-param-pill { padding: 0.125rem 0.375rem; border-radius: 999px; background: var(--muted); color: var(--foreground); font-family: ui-monospace, monospace; font-size: 0.625rem; }
  .svadmin-ai__openui-grid { display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); gap: 0.375rem; }
  .svadmin-ai__openui-node { padding: 0.5rem 0.625rem; border: 1px solid var(--border); border-radius: 0.375rem; background: var(--background, transparent); display: flex; flex-direction: column; gap: 0.1875rem; }
  .svadmin-ai__openui-node--pending { border-style: dashed; opacity: 0.72; animation: svadmin-fence-pulse 1.4s ease-in-out infinite; }
  .svadmin-ai__openui-node-head { display: flex; justify-content: space-between; gap: 0.375rem; font-family: ui-monospace, monospace; font-size: 0.625rem; color: var(--muted-foreground); }
  .svadmin-ai__openui-node-kind { font-weight: 600; color: var(--primary); }
  .svadmin-ai__openui-node-title { font-size: 0.75rem; font-weight: 500; color: var(--foreground); }
  .svadmin-ai__openui-chart-guard { font-size: 0.6875rem; color: var(--muted-foreground); font-style: italic; }
  @keyframes svadmin-fence-pulse {
    0%, 100% { opacity: 0.45; }
    50% { opacity: 0.95; }
  }
</style>
