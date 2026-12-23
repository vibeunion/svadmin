<script lang="ts">
  import { untrack } from 'svelte';
  import { useAIProviderContext, type AIProviderDirection } from '../ai-provider-context.js';
  import { resolveSemanticAnatomy } from '../copilot-panel-helpers.js';
  import type { ThoughtToolRendererRegistry } from '../copilot-tool-cards.js';
  import {
    formatThoughtDuration,
    groupThoughtChainTopology,
    type ThoughtChainNode,
    type ThoughtChainNodeStatus,
  } from '../thought-chain.js';
  import {
    applyAIProviderClassPrefix,
    resolveAIProviderDefaults,
    resolveAIProviderLocaleTag,
  } from './copilot-provider-defaults.js';
  import { cn } from '../utils.js';
  import ThoughtToolResultCard from './ThoughtToolResultCard.svelte';

  type ThoughtChainSlot = 'root' | 'item' | 'icon' | 'header' | 'content' | 'footer';
  type ThoughtSemanticResolver =
    | Partial<Readonly<Record<ThoughtChainSlot, string | undefined>>>
    | ((ctx: { readonly props: Readonly<Record<string, unknown>> }) => Partial<Readonly<Record<ThoughtChainSlot, string | undefined>>> | undefined);

  export interface ThoughtChainProps {
    readonly items?: readonly ThoughtChainNode[];
    readonly collapsible?: boolean;
    /** 折叠节点时是否销毁载荷与卡片 DOM 以释放长链路内存（默认 `true`） */
    readonly destroyOnCollapse?: boolean;
    /** 对处于 running 且携带 startedAtMs 的节点显示实时毫秒计时（默认 `true`） */
    readonly liveTimer?: boolean;
    readonly defaultExpandedKeys?: readonly string[];
    expandedKeys?: string[];
    readonly size?: 'sm' | 'md';
    readonly locale?: 'en' | 'zh' | undefined;
    readonly direction?: AIProviderDirection | undefined;
    readonly title?: string;
    readonly toolRenderers?: ThoughtToolRendererRegistry;
    readonly enableStructuredCards?: boolean;
    /** 单节点重试回调（对 error / abort 状态节点显示重试按钮） */
    readonly onRetry?: (node: ThoughtChainNode) => void;
    readonly class?: string;
    readonly style?: string;
    readonly classNames?: ThoughtSemanticResolver;
    readonly styles?: ThoughtSemanticResolver;
  }

  const THOUGHT_SLOTS = ['root', 'item', 'icon', 'header', 'content', 'footer'] as const;

  let {
    items = [],
    collapsible = true,
    destroyOnCollapse = true,
    liveTimer = true,
    defaultExpandedKeys = [],
    expandedKeys = $bindable<string[] | undefined>(undefined),
    size = 'md',
    locale,
    direction,
    title,
    toolRenderers,
    enableStructuredCards = false,
    onRetry,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
  }: ThoughtChainProps = $props();

  const aiContext = useAIProviderContext();
  const defaults = $derived(
    resolveAIProviderDefaults(aiContext, {
      ...(locale === undefined ? {} : { locale: locale === 'zh' ? 'zh-CN' : 'en-US' }),
      ...(direction === undefined ? {} : { direction }),
    }),
  );
  const effectiveLocale = $derived<'zh' | 'en'>(
    locale ?? resolveAIProviderLocaleTag(defaults.locale),
  );

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'ThoughtChain',
      slots: THOUGHT_SLOTS,
      props: { size, locale: effectiveLocale, collapsible, count: items.length },
      baseStyle: rootStyle,
      classNames,
      styles,
    }),
  );

  const isZh = $derived(effectiveLocale === 'zh');
  const topologyStages = $derived(groupThoughtChainTopology(items));

  let internalExpanded = $state<string[]>(untrack(() => [...defaultExpandedKeys]));
  const activeExpandedSet = $derived(new Set(expandedKeys ?? internalExpanded));

  let liveNowMs = $state(Date.now());
  const hasTimedRunningNodes = $derived(
    liveTimer && items.some((n) => n.status === 'running' && n.startedAtMs !== undefined),
  );

  $effect(() => {
    if (!hasTimedRunningNodes) return;
    liveNowMs = Date.now();
    const timer = setInterval(() => {
      liveNowMs = Date.now();
    }, 100);
    return () => clearInterval(timer);
  });

  function resolveDisplayDuration(node: ThoughtChainNode): number | undefined {
    if (node.durationMs !== undefined) return node.durationMs;
    if (liveTimer && node.status === 'running' && node.startedAtMs !== undefined) {
      return Math.max(0, liveNowMs - node.startedAtMs);
    }
    return undefined;
  }

  function toggleNode(key: string): void {
    if (!collapsible) return;
    const current = expandedKeys ?? internalExpanded;
    const next = current.includes(key)
      ? current.filter((k) => k !== key)
      : [...current, key];
    if (expandedKeys !== undefined) {
      expandedKeys = next;
    } else {
      internalExpanded = next;
    }
  }

  function hasDetails(node: ThoughtChainNode): boolean {
    return (
      node.input !== undefined ||
      node.output !== undefined ||
      node.error !== undefined ||
      Boolean(node.children && node.children.length > 0)
    );
  }

  function formatPayload(payload: unknown): string {
    if (typeof payload === 'string') return payload;
    try {
      return JSON.stringify(payload, null, 2);
    } catch {
      return String(payload);
    }
  }

  function statusText(status: ThoughtChainNodeStatus): string {
    if (!isZh) return status;
    switch (status) {
      case 'pending':
        return '排队中';
      case 'running':
        return '执行中';
      case 'success':
        return '已完成';
      case 'error':
        return '失败';
      case 'abort':
        return '已中断';
    }
  }
</script>

{#snippet renderNodeCard(node: ThoughtChainNode, showRail: boolean, hasNextLine: boolean)}
  {@const expandable = collapsible && hasDetails(node)}
  {@const isOpen = !collapsible ? hasDetails(node) : activeExpandedSet.has(node.key)}
  {@const displayDuration = resolveDisplayDuration(node)}
  {@const canRetry = Boolean(onRetry && (node.status === 'error' || node.status === 'abort'))}
  <div
    class="svadmin-thought-chain__item { !showRail ? 'svadmin-thought-chain__item--lane' : '' } {slotMap.classes.item}"
    style={slotMap.styles.item}
    data-slot="thought-chain-item"
    data-thought-node={node.key}
    data-thought-status={node.status}
    data-thought-parents={node.parentIds?.length ? node.parentIds.join(',') : undefined}
  >
    {#if showRail}
      <div class="svadmin-thought-chain__rail" aria-hidden="true">
        <span class="svadmin-thought-chain__dot" data-status={node.status}></span>
        {#if hasNextLine}
          <span class="svadmin-thought-chain__line"></span>
        {/if}
      </div>
    {/if}

    <div class="svadmin-thought-chain__body">
      <div class="svadmin-thought-chain__row">
        <div class="svadmin-thought-chain__title-wrap">
          {#if !showRail}
            <span class="svadmin-thought-chain__dot" data-status={node.status} aria-hidden="true"></span>
          {/if}
          {#if expandable}
            <button
              type="button"
              class="svadmin-thought-chain__trigger"
              data-thought-toggle={node.key}
              aria-expanded={isOpen}
              onclick={() => toggleNode(node.key)}
            >
              <span class="svadmin-thought-chain__node-title">{node.title}</span>
              <span class="svadmin-thought-chain__chevron">{isOpen ? '▾' : '▸'}</span>
            </button>
          {:else}
            <span class="svadmin-thought-chain__node-title">{node.title}</span>
          {/if}
          {#if node.retryCount && node.retryCount > 0}
            <span class="svadmin-thought-chain__retry-tag">#{node.retryCount}</span>
          {/if}
        </div>

        <div class="svadmin-thought-chain__badges">
          {#if displayDuration !== undefined}
            <span
              class="svadmin-thought-chain__duration"
              data-testid="thought-duration-{node.key}"
              data-live={node.durationMs === undefined && node.status === 'running' ? 'true' : undefined}
            >
              {formatThoughtDuration(displayDuration)}
            </span>
          {/if}
          <span class="svadmin-thought-chain__badge" data-status={node.status}>
            {statusText(node.status)}
          </span>
          {#if canRetry}
            <button
              type="button"
              class="svadmin-thought-chain__retry-btn"
              data-thought-retry={node.key}
              aria-label={isZh ? `重试 ${node.title}` : `Retry ${node.title}`}
              onclick={() => onRetry?.(node)}
            >
              {isZh ? '重试' : 'Retry'}
            </button>
          {/if}
        </div>
      </div>

      {#if node.description}
        <p class="svadmin-thought-chain__desc">{node.description}</p>
      {/if}

      {#if hasDetails(node) && (isOpen || !destroyOnCollapse)}
        <div
          class="svadmin-thought-chain__details"
          data-testid="thought-details-{node.key}"
          hidden={!isOpen ? true : undefined}
        >
          {#if node.input !== undefined}
            <div class="svadmin-thought-chain__payload">
              <span class="svadmin-thought-chain__label">{isZh ? '输入参数' : 'Input'}</span>
              <pre>{formatPayload(node.input)}</pre>
            </div>
          {/if}
          {#if node.output !== undefined}
            <div class="svadmin-thought-chain__payload">
              <span class="svadmin-thought-chain__label">{isZh ? '输出结果' : 'Output'}</span>
              {#if toolRenderers || enableStructuredCards}
                <ThoughtToolResultCard
                  {node}
                  {...(toolRenderers ? { toolRenderers } : {})}
                  locale={effectiveLocale}
                  {enableStructuredCards}
                />
              {:else}
                <pre>{formatPayload(node.output)}</pre>
              {/if}
            </div>
          {/if}
          {#if node.error !== undefined}
            <div class="svadmin-thought-chain__payload svadmin-thought-chain__payload--error" role="alert">
              <span class="svadmin-thought-chain__label">
                {node.status === 'abort' ? (isZh ? '中断原因' : 'Aborted') : (isZh ? '异常详情' : 'Error')}
              </span>
              <pre>{node.error}</pre>
            </div>
          {/if}
          {#if node.children && node.children.length > 0}
            <ol class="svadmin-thought-chain__sublist">
              {#each node.children as child (child.key)}
                <li class="svadmin-thought-chain__subitem" data-thought-status={child.status}>
                  <span class="svadmin-thought-chain__dot" data-status={child.status}></span>
                  <span>{child.title}</span>
                  {#if child.durationMs !== undefined}
                    <span class="svadmin-thought-chain__duration">{formatThoughtDuration(child.durationMs)}</span>
                  {/if}
                </li>
              {/each}
            </ol>
          {/if}
        </div>
      {/if}
    </div>
  </div>
{/snippet}

<section
  class={cn(applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-thought-chain'), slotMap.classes.root, className)}
  style={slotMap.styles.root}
  dir={defaults.direction}
  data-svadmin-component="ThoughtChain"
  data-slot="thought-chain-root"
  data-testid="thought-chain"
  data-size={size}
  data-locale={effectiveLocale}
  data-destroy-on-collapse={destroyOnCollapse ? 'true' : 'false'}
  aria-label={title ?? (isZh ? '多步执行思维链' : 'Execution Thought Chain')}
>
  {#if title}
    <header class="svadmin-thought-chain__head {slotMap.classes.header}" style={slotMap.styles.header} data-slot="thought-chain-header">
      <strong class="svadmin-thought-chain__title">{title}</strong>
      <span class="svadmin-thought-chain__count">
        {items.filter((n) => n.status === 'success').length} / {items.length}
      </span>
    </header>
  {/if}

  <ol class="svadmin-thought-chain__list">
    {#each topologyStages as stage, stageIdx (stage.stageKey)}
      {@const hasNextStage = stageIdx < topologyStages.length - 1}
      {#if stage.kind === 'single'}
        <li class="svadmin-thought-chain__stage">
          {@render renderNodeCard(stage.node, true, hasNextStage)}
        </li>
      {:else}
        <li
          class="svadmin-thought-chain__stage svadmin-thought-chain__stage--parallel"
          data-thought-parallel-group={stage.groupId}
          data-parallel-count={stage.nodes.length}
          data-parallel-parents={stage.parentIds.length > 0 ? stage.parentIds.join(',') : undefined}
        >
          <div class="svadmin-thought-chain__rail" aria-hidden="true">
            <span
              class="svadmin-thought-chain__dot"
              data-status={
                stage.nodes.some((n) => n.status === 'running')
                  ? 'running'
                  : stage.nodes.some((n) => n.status === 'error')
                    ? 'error'
                    : stage.nodes.some((n) => n.status === 'abort')
                      ? 'abort'
                      : 'success'
              }
            ></span>
            {#if hasNextStage}
              <span class="svadmin-thought-chain__line"></span>
            {/if}
          </div>
          <div class="svadmin-thought-chain__parallel-wrap">
            <div class="svadmin-thought-chain__parallel-bar">
              <span class="svadmin-thought-chain__parallel-label">
                {isZh ? `并行执行 · ${stage.nodes.length} 路工具` : `Parallel Fan-out · ${stage.nodes.length} tools`}
              </span>
              {#if stage.parentIds.length > 0}
                <span class="svadmin-thought-chain__parallel-deps">
                  ← {stage.parentIds.join(', ')}
                </span>
              {/if}
            </div>
            <div class="svadmin-thought-chain__parallel-lanes">
              {#each stage.nodes as laneNode (laneNode.key)}
                <div class="svadmin-thought-chain__lane-card">
                  {@render renderNodeCard(laneNode, false, false)}
                </div>
              {/each}
            </div>
          </div>
        </li>
      {/if}
    {/each}
  </ol>
</section>

<style>
  .svadmin-thought-chain {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
  }
  .svadmin-thought-chain[data-size='sm'] {
    padding: 0.5rem 0.625rem;
    font-size: 0.6875rem;
  }
  .svadmin-thought-chain__head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    padding-bottom: 0.375rem;
    border-bottom: 1px solid var(--border);
  }
  .svadmin-thought-chain__title { font-size: 0.8125rem; font-weight: 600; }
  .svadmin-thought-chain__count {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--muted-foreground);
    font-size: 0.6875rem;
  }
  .svadmin-thought-chain__list,
  .svadmin-thought-chain__sublist {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
  }
  .svadmin-thought-chain__stage { margin: 0; padding: 0; }
  .svadmin-thought-chain__stage--parallel {
    display: grid;
    grid-template-columns: 1rem minmax(0, 1fr);
    gap: 0.5rem;
  }
  .svadmin-thought-chain__parallel-wrap {
    padding-bottom: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    min-width: 0;
  }
  .svadmin-thought-chain__parallel-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.6875rem;
    color: var(--muted-foreground);
  }
  .svadmin-thought-chain__parallel-label {
    font-weight: 600;
    color: var(--primary);
  }
  .svadmin-thought-chain__parallel-deps {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.625rem;
  }
  .svadmin-thought-chain__parallel-lanes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
    gap: 0.375rem;
  }
  .svadmin-thought-chain__lane-card {
    padding: 0.375rem 0.5rem;
    border: 1px dashed var(--border);
    border-radius: 0.375rem;
    background: var(--background);
    min-width: 0;
  }
  .svadmin-thought-chain__item {
    display: grid;
    grid-template-columns: 1rem minmax(0, 1fr);
    gap: 0.5rem;
  }
  .svadmin-thought-chain__item--lane {
    display: block;
  }
  .svadmin-thought-chain__item--lane .svadmin-thought-chain__body {
    padding-bottom: 0;
  }
  .svadmin-thought-chain__rail {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-top: 0.25rem;
  }
  .svadmin-thought-chain__dot {
    width: 0.55rem;
    height: 0.55rem;
    border-radius: 999px;
    border: 1.5px solid var(--muted-foreground);
    background: var(--background);
    flex-shrink: 0;
  }
  .svadmin-thought-chain__dot[data-status='running'] {
    border-color: var(--primary);
    background: var(--primary);
  }
  .svadmin-thought-chain__dot[data-status='success'] {
    border-color: var(--primary);
    background: var(--accent);
  }
  .svadmin-thought-chain__dot[data-status='error'] {
    border-color: var(--destructive);
    background: var(--destructive);
  }
  .svadmin-thought-chain__dot[data-status='abort'] {
    border-color: var(--warning, var(--muted-foreground));
    background: transparent;
    border-style: dashed;
  }
  .svadmin-thought-chain__line {
    flex: 1;
    width: 1px;
    min-height: 0.75rem;
    margin-top: 0.2rem;
    background: var(--border);
  }
  .svadmin-thought-chain__body {
    padding-bottom: 0.5rem;
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    min-width: 0;
  }
  .svadmin-thought-chain__row {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .svadmin-thought-chain__title-wrap {
    display: inline-flex;
    align-items: center;
    gap: 0.35rem;
    min-width: 0;
  }
  .svadmin-thought-chain__trigger {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-weight: 600;
    cursor: pointer;
    text-align: start;
  }
  .svadmin-thought-chain__node-title { font-weight: 600; }
  .svadmin-thought-chain__chevron { color: var(--muted-foreground); font-size: 0.6875rem; }
  .svadmin-thought-chain__retry-tag {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.625rem;
    color: var(--muted-foreground);
  }
  .svadmin-thought-chain__badges {
    display: inline-flex;
    align-items: center;
    gap: 0.375rem;
  }
  .svadmin-thought-chain__duration {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    color: var(--muted-foreground);
  }
  .svadmin-thought-chain__badge {
    padding: 0.05rem 0.4rem;
    border-radius: 999px;
    border: 1px solid var(--border);
    background: var(--background);
    color: var(--muted-foreground);
    font-size: 0.625rem;
  }
  .svadmin-thought-chain__badge[data-status='running'],
  .svadmin-thought-chain__badge[data-status='success'] {
    border-color: var(--primary);
    color: var(--primary);
  }
  .svadmin-thought-chain__badge[data-status='error'] {
    border-color: var(--destructive);
    color: var(--destructive);
  }
  .svadmin-thought-chain__badge[data-status='abort'] {
    border-color: var(--warning, var(--border));
    color: var(--warning, var(--muted-foreground));
  }
  .svadmin-thought-chain__retry-btn {
    padding: 0.05rem 0.375rem;
    border-radius: 0.25rem;
    border: 1px solid var(--border);
    background: var(--card);
    color: var(--foreground);
    font-size: 0.625rem;
    cursor: pointer;
  }
  .svadmin-thought-chain__retry-btn:hover {
    border-color: var(--primary);
    color: var(--primary);
  }
  .svadmin-thought-chain__desc {
    margin: 0;
    color: var(--muted-foreground);
    line-height: 1.45;
  }
  .svadmin-thought-chain__details {
    margin-top: 0.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
  }
  .svadmin-thought-chain__details[hidden] {
    display: none;
  }
  .svadmin-thought-chain__payload {
    padding: 0.375rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--background);
  }
  .svadmin-thought-chain__payload--error { border-color: var(--destructive); color: var(--destructive); }
  .svadmin-thought-chain__label {
    display: block;
    font-size: 0.625rem;
    font-weight: 600;
    color: var(--muted-foreground);
    margin-bottom: 0.2rem;
  }
  .svadmin-thought-chain__payload pre {
    margin: 0;
    max-height: 8rem;
    overflow: auto;
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .svadmin-thought-chain__sublist { gap: 0.25rem; padding-top: 0.2rem; }
  .svadmin-thought-chain__subitem {
    display: flex;
    align-items: center;
    gap: 0.4rem;
    color: var(--muted-foreground);
  }
</style>
