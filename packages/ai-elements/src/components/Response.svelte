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

  const AI_MARKDOWN_CLASSES =
    'svadmin-ai__markdown leading-[1.65] wrap-anywhere [&_p]:my-2 [&_p:first-child]:mt-0 [&_p:last-child]:mb-0 [&_pre]:m-0 [&_pre]:overflow-x-auto [&_pre]:p-3 [&_code]:font-mono [&_code]:text-[0.875em] [&_:not(pre)>code]:rounded [&_:not(pre)>code]:bg-muted [&_:not(pre)>code]:px-1.5 [&_:not(pre)>code]:py-0.5 [&_strong]:font-[650]';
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
    const pattern = /(<div class="svadmin-math-block[^"]*" data-math-pending="true">[\s\S]*?<\/div>|<span class="svadmin-math-inline[^"]*" data-math-pending="true">[\s\S]*?<\/span>)/gu;
    return stabilizedCommittedMarkdown
      .split(pattern)
      .filter((part) => part.length > 0)
      .map((part) =>
        part.startsWith('<div class="svadmin-math-block') || part.startsWith('<span class="svadmin-math-inline')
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
    class={cn(AI_MARKDOWN_CLASSES, className)}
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
      class="svadmin-ai__openui-live flex flex-col gap-2"
      data-testid="live-openui-stream-canvas"
      data-openui-surface-id={snap.surfaceId}
      data-openui-complete={snap.complete ? 'true' : 'false'}
    >
      <div class="svadmin-ai__openui-head flex items-center justify-between gap-2 text-xs">
        <span class="svadmin-ai__fence-skeleton-title font-semibold text-foreground">{snap.title}</span>
        <span class="svadmin-ai__fence-skeleton-meta font-mono text-[11px] text-muted-foreground">
          {snap.language} · {snap.nodes.length} mounted{#if snap.pendingSlots.length > 0} · {snap.pendingSlots.length} pending{/if}
        </span>
      </div>
      {#if snap.params.length > 0}
        <div class="svadmin-ai__openui-params flex flex-wrap gap-1" data-testid="live-openui-params">
          {#each snap.params as param (param.name)}
            <span class="svadmin-ai__openui-param-pill rounded-full bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">${param.name}={param.defaultValue}</span>
          {/each}
        </div>
      {/if}
      {#if snap.nodes.length > 0 || snap.pendingSlots.length > 0}
        <div class="svadmin-ai__openui-grid grid grid-cols-12 gap-1.5">
          {#each snap.nodes as node (node.statementId)}
            <div
              class="svadmin-ai__openui-node flex flex-col gap-0.5 rounded-[4px] border border-border bg-background px-2.5 py-2"
              style="grid-column: span {node.columnSpan} / span {node.columnSpan};"
              data-testid="live-openui-node-{node.statementId}"
              data-openui-statement-id={node.statementId}
              data-openui-kind={node.kind}
              data-openui-chart-ready={node.chartDataReady ? 'true' : 'false'}
            >
              <div class="svadmin-ai__openui-node-head flex justify-between gap-1.5 font-mono text-[10px] text-muted-foreground">
                <span class="svadmin-ai__openui-node-kind font-semibold text-primary">{node.callee}</span>
                <span class="svadmin-ai__openui-node-id">{node.widgetId}</span>
              </div>
              <div class="svadmin-ai__openui-node-title text-xs font-medium text-foreground">{node.title}</div>
              {#if node.kind === 'chart' && !node.chartDataReady}
                <div class="svadmin-ai__openui-chart-guard text-[11px] italic text-muted-foreground" data-testid="live-openui-chart-guard">
                  Awaiting series data…
                </div>
              {/if}
            </div>
          {/each}
          {#each snap.pendingSlots as slotRef (slotRef)}
            <div
              class="svadmin-ai__openui-node svadmin-ai__openui-node--pending col-span-6 flex animate-pulse flex-col gap-0.5 rounded-[4px] border border-dashed border-border bg-background px-2.5 py-2 opacity-75"
              data-testid="live-openui-pending-{slotRef}"
            >
              <span class="svadmin-ai__fence-skeleton-meta font-mono text-[11px] text-muted-foreground">Pending {slotRef}…</span>
            </div>
          {/each}
        </div>
      {:else}
        <div class="svadmin-ai__fence-skeleton-bars flex flex-col gap-1.5">
          <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--lg h-6 w-[88%] animate-pulse rounded-[2px] bg-muted"></div>
          <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--md h-3 w-[62%] animate-pulse rounded-[2px] bg-muted"></div>
        </div>
      {/if}
    </div>
  {/if}
{/snippet}

<div class="svadmin-ai__response data-[streaming-animation=fade]:[&_.svadmin-ai__markdown]:animate-[svadmin-ai-stream-fade_0.45s_ease-out_both] data-[streaming-animation=gradient]:[&_.svadmin-ai__markdown]:bg-[linear-gradient(90deg,transparent_0%,color-mix(in_srgb,var(--primary,currentColor)_12%,transparent)_50%,transparent_100%)] data-[streaming-animation=gradient]:[&_.svadmin-ai__markdown]:bg-[length:200%_100%] data-[streaming-animation=gradient]:[&_.svadmin-ai__markdown]:animate-[svadmin-ai-stream-gradient_1.8s_linear_infinite] motion-reduce:[&_.svadmin-ai__markdown]:!animate-none motion-reduce:[&_.svadmin-ai__markdown]:!bg-none" data-streaming-animation={streamingAnimation}>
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
        class={cn(AI_MARKDOWN_CLASSES, className)}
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
        class={cn(AI_MARKDOWN_CLASSES, className)}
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
            class={cn(AI_MARKDOWN_CLASSES, className)}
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
        class={cn(AI_MARKDOWN_CLASSES, className)}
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
      class="svadmin-ai__fence-skeleton mt-2 flex flex-col gap-2 rounded-[4px] border border-dashed border-border bg-card px-3.5 py-3"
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
        <div class="svadmin-ai__fence-skeleton-head flex items-center justify-between gap-2 text-xs">
          <span class="svadmin-ai__fence-skeleton-title font-semibold text-foreground">
            {pendingFence.previewTitle ?? pendingFence.skeletonKind.toUpperCase()}
          </span>
          <span class="svadmin-ai__fence-skeleton-meta font-mono text-[11px] text-muted-foreground">
            {pendingFence.language || pendingFence.skeletonKind} · {pendingFence.bufferedLines}L
          </span>
        </div>
        <div class="svadmin-ai__fence-skeleton-bars flex flex-col gap-1.5">
          <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--lg h-6 w-[88%] animate-pulse rounded-[2px] bg-muted"></div>
          <div class="svadmin-ai__fence-bar svadmin-ai__fence-bar--md h-3 w-[62%] animate-pulse rounded-[2px] bg-muted"></div>
        </div>
      {/if}
    </div>
  {/if}
{/if}
</div>
