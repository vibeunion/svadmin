<script module lang="ts">
  export type KnowledgeIngestionSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'documents'
    | 'actions';

  export type KnowledgePipelineKind =
    | 'pdf-ocr'
    | 'markdown-ast'
    | 'code-tree-sitter'
    | 'web-crawl'
    | 'sql-snapshot';

  export type KnowledgeIngestionStatus =
    | 'ingesting'
    | 'completed'
    | 'degraded'
    | 'failed';

  export type KnowledgeDocumentStage =
    | 'queued'
    | 'parsing'
    | 'embedding'
    | 'indexed'
    | 'failed';

  export interface KnowledgeDocumentEntry {
    readonly id: string;
    readonly sourceName: string;
    readonly stage: KnowledgeDocumentStage;
    readonly chunkCount: number;
    readonly tokenCount: number;
    readonly dedupedChunks?: number | undefined;
    readonly durationMs: number;
    readonly errorReason?: string | undefined;
  }

  export interface KnowledgeIngestionSummaryInput {
    readonly status: KnowledgeIngestionStatus;
    readonly documents?: readonly KnowledgeDocumentEntry[] | undefined;
  }

  export interface KnowledgeIngestionSummary {
    readonly status: KnowledgeIngestionStatus;
    readonly totalDocuments: number;
    readonly indexedCount: number;
    readonly activeCount: number;
    readonly failedCount: number;
    readonly totalChunks: number;
    readonly totalTokens: number;
    readonly totalDedupedChunks: number;
    readonly dedupRatioPercent: number;
    readonly totalDurationMs: number;
    readonly completionPercent: number;
  }

  export function computeKnowledgeIngestionSummary(
    input: KnowledgeIngestionSummaryInput,
  ): KnowledgeIngestionSummary {
    const docs = input.documents ?? [];
    let indexedCount = 0;
    let activeCount = 0;
    let failedCount = 0;
    let totalChunks = 0;
    let totalTokens = 0;
    let totalDedupedChunks = 0;
    let totalDurationMs = 0;

    for (const doc of docs) {
      if (doc.stage === 'indexed') indexedCount += 1;
      else if (doc.stage === 'failed') failedCount += 1;
      else activeCount += 1;

      totalChunks += Math.max(0, Math.trunc(doc.chunkCount));
      totalTokens += Math.max(0, Math.trunc(doc.tokenCount));
      totalDedupedChunks += Math.max(0, Math.trunc(doc.dedupedChunks ?? 0));
      totalDurationMs += Math.max(0, Math.round(doc.durationMs));
    }

    const rawCandidateChunks = totalChunks + totalDedupedChunks;
    const dedupRatioPercent =
      rawCandidateChunks > 0
        ? Number(((totalDedupedChunks / rawCandidateChunks) * 100).toFixed(1))
        : 0;
    const completionPercent =
      docs.length > 0 ? Number(((indexedCount / docs.length) * 100).toFixed(1)) : 0;

    return {
      status: input.status,
      totalDocuments: docs.length,
      indexedCount,
      activeCount,
      failedCount,
      totalChunks,
      totalTokens,
      totalDedupedChunks,
      dedupRatioPercent,
      totalDurationMs,
      completionPercent,
    };
  }

  export interface KnowledgeIngestionCardProps {
    jobId?: string | undefined;
    title: string;
    collectionName?: string | undefined;
    embeddingModel?: string | undefined;
    dimensions?: number | undefined;
    pipeline?: KnowledgePipelineKind | undefined;
    status: KnowledgeIngestionStatus;
    documents?: readonly KnowledgeDocumentEntry[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRetryDocument?: ((docId: string, jobId: string | undefined) => void) | undefined;
    onReindexAll?: ((jobId: string | undefined) => void) | undefined;
    onInspectDocument?: ((docId: string, jobId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<KnowledgeIngestionSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<KnowledgeIngestionSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Database, FileText, RefreshCw, RotateCcw } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    jobId,
    title,
    collectionName,
    embeddingModel = 'text-embedding-3-large',
    dimensions = 1536,
    pipeline = 'pdf-ocr',
    status,
    documents = [],
    collapsible = true,
    defaultExpanded = true,
    onRetryDocument,
    onReindexAll,
    onInspectDocument,
    classNames,
    styles,
    class: className = '',
    style,
  }: KnowledgeIngestionCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<KnowledgeIngestionSemanticSlot>(
      aiContext,
      'KnowledgeIngestionCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let docFilter = $state<'all' | 'active' | 'failed'>('all');

  const summary = $derived(
    computeKnowledgeIngestionSummary({
      status,
      documents,
    }),
  );

  const visibleDocuments = $derived(
    docFilter === 'all'
      ? documents
      : docFilter === 'failed'
        ? documents.filter((d) => d.stage === 'failed')
        : documents.filter((d) => d.stage !== 'indexed' && d.stage !== 'failed'),
  );

  function statusBadgeClass(st: KnowledgeIngestionStatus): string {
    if (st === 'completed') return 'bg-success/15 text-success';
    if (st === 'ingesting') return 'bg-info/15 text-info';
    if (st === 'degraded') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function stageBadgeClass(stage: KnowledgeDocumentStage): string {
    if (stage === 'indexed') return 'bg-success/15 text-success';
    if (stage === 'failed') return 'bg-destructive/15 text-destructive';
    if (stage === 'queued') return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function statusLabel(st: KnowledgeIngestionStatus): string {
    if (!isZh) return st;
    if (st === 'ingesting') return '索引中';
    if (st === 'completed') return '已同步';
    if (st === 'degraded') return '部分降级';
    return '同步失败';
  }

  function handleRetryDocument(docId: string): void {
    onRetryDocument?.(docId, jobId);
    aiContext.telemetry.onFeedback?.({
      component: 'KnowledgeIngestionCard',
      value: 'knowledge_ingestion_retry_doc',
      targetId: docId,
    });
  }

  function handleReindexAll(): void {
    onReindexAll?.(jobId);
    aiContext.telemetry.onFeedback?.({
      component: 'KnowledgeIngestionCard',
      value: 'knowledge_ingestion_reindex_all',
      ...(jobId !== undefined ? { targetId: jobId } : {}),
    });
  }

  function handleInspectDocument(docId: string): void {
    onInspectDocument?.(docId, jobId);
    aiContext.telemetry.onFeedback?.({
      component: 'KnowledgeIngestionCard',
      value: 'knowledge_ingestion_inspect_doc',
      targetId: docId,
    });
  }
</script>

<section
  aria-label={title}
  dir={aiContext.dir}
  class={cn(
    'flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-3.5 text-foreground shadow-xs',
    semantic.classes['root'],
    className,
  )}
  style={[semantic.styles['root'], style].filter(Boolean).join('; ') || undefined}
  data-svadmin-component="KnowledgeIngestionCard"
  data-slot="knowledge-ingestion-root"
  data-ingestion-pipeline={pipeline}
  data-ingestion-status={status}
  data-testid="ai-knowledge-ingestion-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="knowledge-ingestion-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <Database
        class={cn(
          'size-4 shrink-0',
          summary.failedCount > 0 ? 'text-warning' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-primary">
          {pipeline}
        </span>
        {#if embeddingModel}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {embeddingModel} ({dimensions}d)
          </code>
        {/if}
        <span
          data-testid="ai-knowledge-ingestion-status-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            statusBadgeClass(status),
          )}
        >
          {statusLabel(status)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起知识库摄取流水线卡' : 'Collapse knowledge ingestion card')
          : (isZh ? '展开知识库摄取流水线卡' : 'Expand knowledge ingestion card')}
        data-testid="ai-knowledge-ingestion-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn(
            'size-3.5 transition-transform duration-150',
            !expanded && '-rotate-90',
          )}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  <div
    class={cn(
      'flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] tabular-nums',
      semantic.classes['summary'],
    )}
    style={semantic.styles['summary']}
    data-slot="knowledge-ingestion-summary"
  >
    <div class="flex min-w-0 flex-wrap items-center gap-2 text-muted-foreground">
      {#if collectionName}
        <span class="inline-flex items-center gap-1 text-foreground">
          <FileText class="size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
          <code class="truncate rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px]">{collectionName}</code>
        </span>
      {/if}
      <span>
        {isZh ? '文档' : 'docs'} <strong class="text-foreground">{summary.indexedCount}/{summary.totalDocuments}</strong>
      </span>
      <span>
        {isZh ? '切片' : 'chunks'} <strong class="text-foreground">{summary.totalChunks}</strong>
      </span>
      <span>
        tokens <strong class="text-foreground">{summary.totalTokens}</strong>
      </span>
    </div>

    <div class="flex flex-wrap items-center gap-1.5 text-muted-foreground">
      {#if summary.totalDedupedChunks > 0}
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px]">
          dedup {summary.dedupRatioPercent}%
        </span>
      {/if}
      {#if summary.failedCount > 0}
        <span
          data-testid="ai-knowledge-ingestion-failed-badge"
          class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[10px] font-semibold text-destructive"
        >
          {summary.failedCount} FAILED
        </span>
      {/if}
    </div>
  </div>

  {#if expanded}
    {#if documents.length > 0}
      <div
        class={cn('flex flex-col gap-2 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['documents'])}
        style={semantic.styles['documents']}
        data-slot="knowledge-ingestion-documents"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <span class="text-xs font-medium text-muted-foreground">
            {isZh ? '文档切片与向量索引状态' : 'Document Chunking & Embedding Stages'}
          </span>
          <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '文档阶段筛选' : 'Document stage filter'}>
            {#each ['all', 'active', 'failed'] as fKey (fKey)}
              <button
                type="button"
                role="tab"
                aria-selected={docFilter === fKey}
                data-testid="ai-knowledge-ingestion-filter-{fKey}"
                class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {docFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
                onclick={() => {
                  docFilter = fKey as 'all' | 'active' | 'failed';
                }}
              >
                {fKey}
              </button>
            {/each}
          </div>
        </div>

        <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
          {#each visibleDocuments as doc (doc.id)}
            <li
              data-testid="ai-knowledge-ingestion-doc-{doc.id}"
              class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] bg-muted px-2.5 py-1.5 text-xs"
            >
              <div class="flex min-w-0 flex-1 flex-wrap items-center gap-2">
                {#if onInspectDocument}
                  <button
                    type="button"
                    data-testid="ai-knowledge-ingestion-inspect-{doc.id}"
                    class="cursor-pointer truncate border-0 bg-transparent p-0 font-mono text-[11px] font-semibold text-foreground transition-opacity hover:opacity-90"
                    onclick={() => handleInspectDocument(doc.id)}
                  >
                    {doc.sourceName}
                  </button>
                {:else}
                  <span class="truncate font-mono text-[11px] font-semibold text-foreground">{doc.sourceName}</span>
                {/if}
                <span class={cn('rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase', stageBadgeClass(doc.stage))}>
                  {doc.stage}
                </span>
                {#if doc.errorReason}
                  <span class="truncate text-destructive">({doc.errorReason})</span>
                {/if}
              </div>

              <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums">
                <span class="text-muted-foreground">{doc.chunkCount} chunks · {doc.tokenCount} tok</span>
                <span class="font-semibold text-foreground">{doc.durationMs}ms</span>
                {#if doc.stage === 'failed' && onRetryDocument}
                  <button
                    type="button"
                    data-testid="ai-knowledge-ingestion-retry-{doc.id}"
                    class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border-0 bg-primary px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary-foreground transition-opacity hover:opacity-90"
                    onclick={() => handleRetryDocument(doc.id)}
                  >
                    <RotateCcw class="size-3.5" aria-hidden="true" />
                    <span>{isZh ? '重试' : 'Retry'}</span>
                  </button>
                {/if}
              </div>
            </li>
          {/each}
        </ul>
      </div>
    {/if}

    {#if onReindexAll}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="knowledge-ingestion-actions"
      >
        <button
          type="button"
          data-testid="ai-knowledge-ingestion-reindex-btn"
          class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-opacity hover:opacity-90"
          onclick={handleReindexAll}
        >
          <RefreshCw class="size-3.5" aria-hidden="true" />
          <span>{isZh ? '全量重建索引' : 'Reindex Collection'}</span>
        </button>
      </footer>
    {/if}
  {/if}
</section>
