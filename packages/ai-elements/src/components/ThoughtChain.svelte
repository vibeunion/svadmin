<script lang="ts">
  import { untrack } from 'svelte';
  import { resolveSemanticAnatomy } from '../copilot-panel-helpers.js';
  import type { ThoughtToolRendererRegistry } from '../copilot-tool-cards.js';
  import {
    formatThoughtDuration,
    type ThoughtChainNode,
    type ThoughtChainNodeStatus,
  } from '../thought-chain.js';
  import ThoughtToolResultCard from './ThoughtToolResultCard.svelte';

  type ThoughtChainSlot = 'root' | 'item' | 'icon' | 'header' | 'content' | 'footer';
  type ThoughtSemanticResolver =
    | Partial<Readonly<Record<ThoughtChainSlot, string | undefined>>>
    | ((ctx: { readonly props: Readonly<Record<string, unknown>> }) => Partial<Readonly<Record<ThoughtChainSlot, string | undefined>>> | undefined);

  export interface ThoughtChainProps {
    readonly items?: readonly ThoughtChainNode[];
    readonly collapsible?: boolean;
    readonly defaultExpandedKeys?: readonly string[];
    expandedKeys?: string[];
    readonly size?: 'sm' | 'md';
    readonly locale?: 'en' | 'zh';
    readonly title?: string;
    readonly toolRenderers?: ThoughtToolRendererRegistry;
    readonly enableStructuredCards?: boolean;
    readonly class?: string;
    readonly style?: string;
    readonly classNames?: ThoughtSemanticResolver;
    readonly styles?: ThoughtSemanticResolver;
  }

  const THOUGHT_SLOTS = ['root', 'item', 'icon', 'header', 'content', 'footer'] as const;

  let {
    items = [],
    collapsible = true,
    defaultExpandedKeys = [],
    expandedKeys = $bindable<string[] | undefined>(undefined),
    size = 'md',
    locale = 'zh',
    title,
    toolRenderers,
    enableStructuredCards = false,
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
  }: ThoughtChainProps = $props();

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'ThoughtChain',
      slots: THOUGHT_SLOTS,
      props: { size, locale, collapsible, count: items.length },
      baseStyle: rootStyle,
      classNames,
      styles,
    }),
  );

  const isZh = $derived(locale === 'zh');

  let internalExpanded = $state<string[]>(untrack(() => [...defaultExpandedKeys]));
  const activeExpandedSet = $derived(new Set(expandedKeys ?? internalExpanded));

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
    }
  }
</script>

<section
  class="svadmin-thought-chain {slotMap.classes.root} {className}"
  style={slotMap.styles.root}
  data-svadmin-component="ThoughtChain"
  data-slot="thought-chain-root"
  data-testid="thought-chain"
  data-size={size}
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
    {#each items as node, idx (node.key)}
      {@const expandable = collapsible && hasDetails(node)}
      {@const isOpen = !collapsible ? hasDetails(node) : activeExpandedSet.has(node.key)}
      <li
        class="svadmin-thought-chain__item {slotMap.classes.item}"
        style={slotMap.styles.item}
        data-slot="thought-chain-item"
        data-thought-node={node.key}
        data-thought-status={node.status}
      >
        <div class="svadmin-thought-chain__rail" aria-hidden="true">
          <span class="svadmin-thought-chain__dot" data-status={node.status}></span>
          {#if idx < items.length - 1}
            <span class="svadmin-thought-chain__line"></span>
          {/if}
        </div>

        <div class="svadmin-thought-chain__body">
          <div class="svadmin-thought-chain__row">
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

            <div class="svadmin-thought-chain__badges">
              {#if node.durationMs !== undefined}
                <span class="svadmin-thought-chain__duration" data-testid="thought-duration-{node.key}">
                  {formatThoughtDuration(node.durationMs)}
                </span>
              {/if}
              <span class="svadmin-thought-chain__badge" data-status={node.status}>
                {statusText(node.status)}
              </span>
            </div>
          </div>

          {#if node.description}
            <p class="svadmin-thought-chain__desc">{node.description}</p>
          {/if}

          {#if isOpen && hasDetails(node)}
            <div class="svadmin-thought-chain__details" data-testid="thought-details-{node.key}">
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
                      {locale}
                      {enableStructuredCards}
                    />
                  {:else}
                    <pre>{formatPayload(node.output)}</pre>
                  {/if}
                </div>
              {/if}
              {#if node.error !== undefined}
                <div class="svadmin-thought-chain__payload svadmin-thought-chain__payload--error" role="alert">
                  <span class="svadmin-thought-chain__label">{isZh ? '异常详情' : 'Error'}</span>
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
      </li>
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
  .svadmin-thought-chain__item {
    display: grid;
    grid-template-columns: 1rem minmax(0, 1fr);
    gap: 0.5rem;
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
