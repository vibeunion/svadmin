<script module lang="ts">
  export type MemoryContextSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'scopes'
    | 'items'
    | 'actions';

  export type MemoryScopeKind = 'profile' | 'episodic' | 'procedural' | 'workspace';
  export type MemoryLifecycleState = 'recalled' | 'created' | 'updated' | 'stale';

  export interface MemoryEntryItem {
    readonly id: string;
    readonly key: string;
    readonly summary: string;
    readonly scope: MemoryScopeKind;
    readonly state: MemoryLifecycleState;
    readonly confidence?: number;
    readonly pinned?: boolean;
    readonly sourceLabel?: string;
  }

  export interface MemoryContextSummary {
    readonly totalCount: number;
    readonly pinnedCount: number;
    readonly staleCount: number;
    readonly mutatedCount: number;
    readonly avgConfidencePercent: number;
    readonly scopeCounts: Readonly<Record<MemoryScopeKind, number>>;
  }

  export function computeMemoryContextSummary(
    entries: readonly MemoryEntryItem[],
  ): MemoryContextSummary {
    const scopeCounts: Record<MemoryScopeKind, number> = {
      profile: 0,
      episodic: 0,
      procedural: 0,
      workspace: 0,
    };

    if (entries.length === 0) {
      return {
        totalCount: 0,
        pinnedCount: 0,
        staleCount: 0,
        mutatedCount: 0,
        avgConfidencePercent: 0,
        scopeCounts,
      };
    }

    let pinnedCount = 0;
    let staleCount = 0;
    let mutatedCount = 0;
    let confSum = 0;
    let confTotal = 0;

    for (const item of entries) {
      scopeCounts[item.scope] = (scopeCounts[item.scope] ?? 0) + 1;
      if (item.pinned) pinnedCount += 1;
      if (item.state === 'stale') staleCount += 1;
      if (item.state === 'created' || item.state === 'updated') mutatedCount += 1;
      if (typeof item.confidence === 'number' && Number.isFinite(item.confidence)) {
        const pct = item.confidence <= 1 ? item.confidence * 100 : item.confidence;
        confSum += Math.max(0, Math.min(100, pct));
        confTotal += 1;
      }
    }

    const avgConfidencePercent =
      confTotal > 0 ? Number((confSum / confTotal).toFixed(1)) : 100;

    return {
      totalCount: entries.length,
      pinnedCount,
      staleCount,
      mutatedCount,
      avgConfidencePercent,
      scopeCounts,
    };
  }

  export interface MemoryContextCardProps {
    sessionId?: string;
    title: string;
    subtitle?: string;
    entries: readonly MemoryEntryItem[];
    defaultScope?: 'all' | MemoryScopeKind;
    collapsible?: boolean;
    defaultExpanded?: boolean;
    onSelectMemory?: (id: string, entry: MemoryEntryItem) => void;
    onTogglePin?: (id: string, nextPinned: boolean) => void;
    onForgetMemory?: (id: string) => void;
    onClearStale?: (staleIds: readonly string[]) => void;
    classNames?: Partial<Readonly<Record<MemoryContextSemanticSlot, string>>>;
    styles?: Partial<Readonly<Record<MemoryContextSemanticSlot, string>>>;
    class?: string;
    style?: string;
  }
</script>

<script lang="ts">
  import { BrainCircuit, ChevronDown, Pin, Sparkles, Trash2 } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    subtitle,
    entries,
    defaultScope = 'all',
    collapsible = true,
    defaultExpanded = true,
    onSelectMemory,
    onTogglePin,
    onForgetMemory,
    onClearStale,
    classNames,
    styles,
    class: className = '',
    style,
  }: MemoryContextCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<MemoryContextSemanticSlot>(
      aiContext,
      'MemoryContextCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let activeScope = $state<'all' | MemoryScopeKind>(untrack(() => defaultScope));

  const summary = $derived(computeMemoryContextSummary(entries));
  const filteredEntries = $derived(
    activeScope === 'all' ? entries : entries.filter((item) => item.scope === activeScope),
  );

  const SCOPE_KEYS: readonly ('all' | MemoryScopeKind)[] = [
    'all',
    'profile',
    'episodic',
    'procedural',
    'workspace',
  ];

  function scopeLabel(scope: 'all' | MemoryScopeKind): string {
    if (isZh) {
      switch (scope) {
        case 'profile':
          return '画像';
        case 'episodic':
          return '情节';
        case 'procedural':
          return '流程';
        case 'workspace':
          return '工作区';
        default:
          return '全部';
      }
    }
    switch (scope) {
      case 'profile':
        return 'Profile';
      case 'episodic':
        return 'Episodic';
      case 'procedural':
        return 'Procedural';
      case 'workspace':
        return 'Workspace';
      default:
        return 'All';
    }
  }

  function stateMeta(state: MemoryLifecycleState): {
    readonly label: string;
    readonly cls: string;
  } {
    switch (state) {
      case 'created':
        return {
          label: isZh ? '新增写入' : 'Created',
          cls: 'bg-success/15 text-success',
        };
      case 'updated':
        return {
          label: isZh ? '已更新' : 'Updated',
          cls: 'bg-primary/15 text-primary',
        };
      case 'stale':
        return {
          label: isZh ? '待清理' : 'Stale',
          cls: 'bg-warning/15 text-warning',
        };
      default:
        return {
          label: isZh ? '已召回' : 'Recalled',
          cls: 'bg-muted text-muted-foreground',
        };
    }
  }

  function selectEntry(item: MemoryEntryItem): void {
    onSelectMemory?.(item.id, item);
    aiContext.telemetry.onFeedback?.({
      component: 'MemoryContextCard',
      value: `select:${item.id}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : { targetId: item.id }),
    });
  }

  function togglePinEntry(item: MemoryEntryItem): void {
    const nextPinned = !item.pinned;
    onTogglePin?.(item.id, nextPinned);
    aiContext.telemetry.onFeedback?.({
      component: 'MemoryContextCard',
      value: nextPinned ? `pin:${item.id}` : `unpin:${item.id}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : { targetId: item.id }),
    });
  }

  function forgetEntry(item: MemoryEntryItem): void {
    onForgetMemory?.(item.id);
    aiContext.telemetry.onFeedback?.({
      component: 'MemoryContextCard',
      value: `forget:${item.id}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : { targetId: item.id }),
    });
  }

  function clearStaleEntries(): void {
    const staleIds = entries.filter((item) => item.state === 'stale').map((item) => item.id);
    onClearStale?.(staleIds);
    aiContext.telemetry.onFeedback?.({
      component: 'MemoryContextCard',
      value: 'clear_stale',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-2.5 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="MemoryContextCard"
  data-slot="memory-context-root"
  data-expanded={expanded ? 'true' : 'false'}
  data-testid="ai-memory-context-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="memory-context-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <BrainCircuit class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span
            class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-primary"
            data-testid="ai-memory-count-badge"
          >
            {isZh ? `${summary.totalCount} 条记忆` : `${summary.totalCount} memories`}
          </span>
        </div>
        {#if subtitle}
          <p class="m-0 text-xs text-muted-foreground">{subtitle}</p>
        {/if}
      </div>
    </div>

    <div
      class={cn('flex shrink-0 items-center gap-1.5', semantic.classes['actions'])}
      style={semantic.styles['actions']}
      data-slot="memory-context-actions"
    >
      {#if onClearStale && summary.staleCount > 0}
        <button
          type="button"
          data-testid="ai-memory-clear-stale"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={clearStaleEntries}
        >
          <span>{isZh ? `清理过期 (${summary.staleCount})` : `Prune stale (${summary.staleCount})`}</span>
        </button>
      {/if}
      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded
            ? (isZh ? '收起记忆面板' : 'Collapse memory context')
            : (isZh ? '展开记忆面板' : 'Expand memory context')}
          data-testid="ai-memory-toggle"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
          onclick={() => {
            expanded = !expanded;
          }}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform duration-150 motion-reduce:transition-none',
              !expanded && '-rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center gap-2.5 rounded-[4px] bg-[var(--svadmin-fill-1,var(--muted))]/60 px-2.5 py-1.5 text-[11px] text-muted-foreground',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="memory-context-summary"
    data-testid="ai-memory-summary"
  >
    <span class="inline-flex items-center gap-1 font-mono font-semibold tabular-nums text-foreground">
      <Sparkles class="size-3.5 text-primary" aria-hidden="true" />
      {isZh ? `置信度 ${summary.avgConfidencePercent}%` : `Confidence ${summary.avgConfidencePercent}%`}
    </span>
    <span class="font-mono tabular-nums" data-testid="ai-memory-pinned-count">
      {isZh ? `已置顶 ${summary.pinnedCount}` : `Pinned ${summary.pinnedCount}`}
    </span>
    {#if summary.mutatedCount > 0}
      <span class="font-mono font-medium tabular-nums text-success">
        {isZh ? `本轮写入 ${summary.mutatedCount}` : `Updated ${summary.mutatedCount}`}
      </span>
    {/if}
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-wrap items-center gap-1', semantic.classes['scopes'])}
      style={semantic.styles['scopes']}
      data-slot="memory-context-scopes"
      role="tablist"
      aria-label={isZh ? '记忆作用域筛选' : 'Memory scope filter'}
    >
      {#each SCOPE_KEYS as sk (sk)}
        {@const count = sk === 'all' ? summary.totalCount : summary.scopeCounts[sk]}
        <button
          type="button"
          role="tab"
          aria-selected={activeScope === sk}
          data-testid="ai-memory-scope-{sk}"
          class={cn(
            'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 text-[11px] font-medium transition-colors',
            activeScope === sk
              ? 'bg-primary text-primary-foreground'
              : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground hover:text-foreground',
          )}
          onclick={() => {
            activeScope = sk;
          }}
        >
          {scopeLabel(sk)} ({count})
        </button>
      {/each}
    </div>

    <ul
      class={cn('m-0 flex list-none flex-col gap-1.5 p-0', semantic.classes['items'])}
      style={semantic.styles['items']}
      data-slot="memory-context-items"
      data-testid="ai-memory-list"
    >
      {#each filteredEntries as item (item.id)}
        {@const sMeta = stateMeta(item.state)}
        {@const confPct =
          typeof item.confidence === 'number'
            ? Math.round(item.confidence <= 1 ? item.confidence * 100 : item.confidence)
            : null}
        <li
          class="flex items-start justify-between gap-2 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 p-2.5"
          data-testid="ai-memory-item-{item.id}"
        >
          <button
            type="button"
            data-testid="ai-memory-select-{item.id}"
            class="flex min-w-0 flex-1 cursor-pointer flex-col gap-1 border-0 bg-transparent p-0 text-start"
            onclick={() => selectEntry(item)}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <code class="font-mono text-[11px] font-semibold text-foreground">{item.key}</code>
              <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold', sMeta.cls)}>
                {sMeta.label}
              </span>
              {#if confPct !== null}
                <span class="font-mono text-[10px] tabular-nums text-muted-foreground">{confPct}%</span>
              {/if}
            </div>
            <p class="m-0 text-xs leading-snug text-foreground">{item.summary}</p>
            {#if item.sourceLabel}
              <span class="text-[10px] text-muted-foreground">{item.sourceLabel}</span>
            {/if}
          </button>

          <div class="flex shrink-0 items-center gap-1">
            {#if onTogglePin}
              <button
                type="button"
                aria-pressed={item.pinned === true}
                aria-label={item.pinned ? (isZh ? '取消置顶' : 'Unpin memory') : (isZh ? '置顶记忆' : 'Pin memory')}
                data-testid="ai-memory-pin-{item.id}"
                class={cn(
                  'inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 transition-colors',
                  item.pinned
                    ? 'bg-primary/15 text-primary'
                    : 'bg-transparent text-muted-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground',
                )}
                onclick={() => togglePinEntry(item)}
              >
                <Pin class="size-3" aria-hidden="true" />
              </button>
            {/if}
            {#if onForgetMemory}
              <button
                type="button"
                aria-label={isZh ? '遗忘该记忆' : 'Forget memory'}
                data-testid="ai-memory-forget-{item.id}"
                class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-destructive/15 hover:text-destructive"
                onclick={() => forgetEntry(item)}
              >
                <Trash2 class="size-3" aria-hidden="true" />
              </button>
            {/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
</section>
