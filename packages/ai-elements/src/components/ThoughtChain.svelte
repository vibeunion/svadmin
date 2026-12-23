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
    class="svadmin-thought-chain__item {showRail ? 'grid grid-cols-[1rem_minmax(0,1fr)] gap-2' : 'svadmin-thought-chain__item--lane block'} {slotMap.classes.item}"
    style={slotMap.styles.item}
    data-slot="thought-chain-item"
    data-thought-node={node.key}
    data-thought-status={node.status}
    data-thought-parents={node.parentIds?.length ? node.parentIds.join(',') : undefined}
  >
    {#if showRail}
      <div class="svadmin-thought-chain__rail flex flex-col items-center pt-1" aria-hidden="true">
        <span
          class="svadmin-thought-chain__dot size-[0.55rem] shrink-0 rounded-full border-[1.5px] border-muted-foreground bg-background data-[status=running]:border-primary data-[status=running]:bg-primary data-[status=success]:border-primary data-[status=success]:bg-accent data-[status=error]:border-destructive data-[status=error]:bg-destructive data-[status=abort]:border-dashed data-[status=abort]:border-warning data-[status=abort]:bg-transparent"
          data-status={node.status}
        ></span>
        {#if hasNextLine}
          <span class="svadmin-thought-chain__line mt-1 min-h-3 w-px flex-1 bg-border"></span>
        {/if}
      </div>
    {/if}

    <div class="svadmin-thought-chain__body flex min-w-0 flex-col gap-1 {showRail ? 'pb-2' : 'pb-0'}">
      <div class="svadmin-thought-chain__row flex flex-wrap items-center justify-between gap-2">
        <div class="svadmin-thought-chain__title-wrap inline-flex min-w-0 items-center gap-1.5">
          {#if !showRail}
            <span
              class="svadmin-thought-chain__dot size-[0.55rem] shrink-0 rounded-full border-[1.5px] border-muted-foreground bg-background data-[status=running]:border-primary data-[status=running]:bg-primary data-[status=success]:border-primary data-[status=success]:bg-accent data-[status=error]:border-destructive data-[status=error]:bg-destructive data-[status=abort]:border-dashed data-[status=abort]:border-warning data-[status=abort]:bg-transparent"
              data-status={node.status}
              aria-hidden="true"
            ></span>
          {/if}
          {#if expandable}
            <button
              type="button"
              class="svadmin-thought-chain__trigger inline-flex cursor-pointer items-center gap-1 border-0 bg-transparent p-0 text-start font-semibold text-inherit"
              data-thought-toggle={node.key}
              aria-expanded={isOpen}
              onclick={() => toggleNode(node.key)}
            >
              <span class="svadmin-thought-chain__node-title font-semibold">{node.title}</span>
              <span class="svadmin-thought-chain__chevron text-[11px] text-muted-foreground">{isOpen ? '▾' : '▸'}</span>
            </button>
          {:else}
            <span class="svadmin-thought-chain__node-title font-semibold">{node.title}</span>
          {/if}
          {#if node.retryCount && node.retryCount > 0}
            <span class="svadmin-thought-chain__retry-tag font-mono text-[10px] text-muted-foreground">#{node.retryCount}</span>
          {/if}
        </div>

        <div class="svadmin-thought-chain__badges inline-flex items-center gap-1.5">
          {#if displayDuration !== undefined}
            <span
              class="svadmin-thought-chain__duration font-mono text-[11px] tabular-nums text-muted-foreground"
              data-testid="thought-duration-{node.key}"
              data-live={node.durationMs === undefined && node.status === 'running' ? 'true' : undefined}
            >
              {formatThoughtDuration(displayDuration)}
            </span>
          {/if}
          <span
            class="svadmin-thought-chain__badge rounded-full border border-border bg-background px-1.5 py-[1px] text-[10px] text-muted-foreground data-[status=running]:border-primary data-[status=running]:text-primary data-[status=success]:border-primary data-[status=success]:text-primary data-[status=error]:border-destructive data-[status=error]:text-destructive data-[status=abort]:border-warning data-[status=abort]:text-warning"
            data-status={node.status}
          >
            {statusText(node.status)}
          </span>
          {#if canRetry}
            <button
              type="button"
              class="svadmin-thought-chain__retry-btn cursor-pointer rounded-[2px] border border-border bg-card px-1.5 py-[1px] text-[10px] text-foreground transition-colors hover:border-primary hover:text-primary"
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
        <p class="svadmin-thought-chain__desc m-0 leading-[1.45] text-muted-foreground">{node.description}</p>
      {/if}

      {#if hasDetails(node) && (isOpen || !destroyOnCollapse)}
        <div
          class="svadmin-thought-chain__details mt-1 flex flex-col gap-1.5 [&[hidden]]:hidden"
          data-testid="thought-details-{node.key}"
          hidden={!isOpen ? true : undefined}
        >
          {#if node.input !== undefined}
            <div class="svadmin-thought-chain__payload rounded-[4px] border border-border bg-background px-2 py-1.5">
              <span class="svadmin-thought-chain__label mb-0.5 block text-[10px] font-semibold text-muted-foreground">{isZh ? '输入参数' : 'Input'}</span>
              <pre class="m-0 max-h-32 overflow-auto font-mono text-[11px] whitespace-pre-wrap break-words">{formatPayload(node.input)}</pre>
            </div>
          {/if}
          {#if node.output !== undefined}
            <div class="svadmin-thought-chain__payload rounded-[4px] border border-border bg-background px-2 py-1.5">
              <span class="svadmin-thought-chain__label mb-0.5 block text-[10px] font-semibold text-muted-foreground">{isZh ? '输出结果' : 'Output'}</span>
              {#if toolRenderers || enableStructuredCards}
                <ThoughtToolResultCard
                  {node}
                  {...(toolRenderers ? { toolRenderers } : {})}
                  locale={effectiveLocale}
                  {enableStructuredCards}
                />
              {:else}
                <pre class="m-0 max-h-32 overflow-auto font-mono text-[11px] whitespace-pre-wrap break-words">{formatPayload(node.output)}</pre>
              {/if}
            </div>
          {/if}
          {#if node.error !== undefined}
            <div class="svadmin-thought-chain__payload svadmin-thought-chain__payload--error rounded-[4px] border border-destructive bg-background px-2 py-1.5 text-destructive" role="alert">
              <span class="svadmin-thought-chain__label mb-0.5 block text-[10px] font-semibold text-muted-foreground">
                {node.status === 'abort' ? (isZh ? '中断原因' : 'Aborted') : (isZh ? '异常详情' : 'Error')}
              </span>
              <pre class="m-0 max-h-32 overflow-auto font-mono text-[11px] whitespace-pre-wrap break-words">{node.error}</pre>
            </div>
          {/if}
          {#if node.children && node.children.length > 0}
            <ol class="svadmin-thought-chain__sublist m-0 flex list-none flex-col gap-1 p-0 pt-0.5">
              {#each node.children as child (child.key)}
                <li class="svadmin-thought-chain__subitem flex items-center gap-1.5 text-muted-foreground" data-thought-status={child.status}>
                  <span
                    class="svadmin-thought-chain__dot size-[0.55rem] shrink-0 rounded-full border-[1.5px] border-muted-foreground bg-background data-[status=running]:border-primary data-[status=running]:bg-primary data-[status=success]:border-primary data-[status=success]:bg-accent data-[status=error]:border-destructive data-[status=error]:bg-destructive data-[status=abort]:border-dashed data-[status=abort]:border-warning data-[status=abort]:bg-transparent"
                    data-status={child.status}
                  ></span>
                  <span>{child.title}</span>
                  {#if child.durationMs !== undefined}
                    <span class="svadmin-thought-chain__duration font-mono text-[11px] tabular-nums text-muted-foreground">{formatThoughtDuration(child.durationMs)}</span>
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
  class={cn(
    applyAIProviderClassPrefix(defaults.classPrefix, 'svadmin-thought-chain'),
    'flex flex-col gap-2 rounded-[4px] border border-border bg-card text-foreground',
    size === 'sm' ? 'px-2.5 py-2 text-[11px]' : 'p-3 text-xs',
    slotMap.classes.root,
    className,
  )}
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
    <header class="svadmin-thought-chain__head flex items-center justify-between gap-2 border-b border-border pb-1.5 {slotMap.classes.header}" style={slotMap.styles.header} data-slot="thought-chain-header">
      <strong class="svadmin-thought-chain__title text-[13px] font-semibold">{title}</strong>
      <span class="svadmin-thought-chain__count font-mono text-[11px] tabular-nums text-muted-foreground">
        {items.filter((n) => n.status === 'success').length} / {items.length}
      </span>
    </header>
  {/if}

  <ol class="svadmin-thought-chain__list m-0 flex list-none flex-col p-0">
    {#each topologyStages as stage, stageIdx (stage.stageKey)}
      {@const hasNextStage = stageIdx < topologyStages.length - 1}
      {#if stage.kind === 'single'}
        <li class="svadmin-thought-chain__stage m-0 p-0">
          {@render renderNodeCard(stage.node, true, hasNextStage)}
        </li>
      {:else}
        <li
          class="svadmin-thought-chain__stage svadmin-thought-chain__stage--parallel m-0 grid grid-cols-[1rem_minmax(0,1fr)] gap-2 p-0"
          data-thought-parallel-group={stage.groupId}
          data-parallel-count={stage.nodes.length}
          data-parallel-parents={stage.parentIds.length > 0 ? stage.parentIds.join(',') : undefined}
        >
          <div class="svadmin-thought-chain__rail flex flex-col items-center pt-1" aria-hidden="true">
            <span
              class="svadmin-thought-chain__dot size-[0.55rem] shrink-0 rounded-full border-[1.5px] border-muted-foreground bg-background data-[status=running]:border-primary data-[status=running]:bg-primary data-[status=success]:border-primary data-[status=success]:bg-accent data-[status=error]:border-destructive data-[status=error]:bg-destructive data-[status=abort]:border-dashed data-[status=abort]:border-warning data-[status=abort]:bg-transparent"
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
              <span class="svadmin-thought-chain__line mt-1 min-h-3 w-px flex-1 bg-border"></span>
            {/if}
          </div>
          <div class="svadmin-thought-chain__parallel-wrap flex min-w-0 flex-col gap-1.5 pb-2">
            <div class="svadmin-thought-chain__parallel-bar flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
              <span class="svadmin-thought-chain__parallel-label font-semibold text-primary">
                {isZh ? `并行执行 · ${stage.nodes.length} 路工具` : `Parallel Fan-out · ${stage.nodes.length} tools`}
              </span>
              {#if stage.parentIds.length > 0}
                <span class="svadmin-thought-chain__parallel-deps font-mono text-[10px]">
                  ← {stage.parentIds.join(', ')}
                </span>
              {/if}
            </div>
            <div class="svadmin-thought-chain__parallel-lanes grid grid-cols-[repeat(auto-fit,minmax(11rem,1fr))] gap-1.5">
              {#each stage.nodes as laneNode (laneNode.key)}
                <div class="svadmin-thought-chain__lane-card min-w-0 rounded-[4px] border border-dashed border-border bg-background px-2 py-1.5">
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
