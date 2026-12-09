<script lang="ts">
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    buildSelfHealingReport,
    type DevtoolsAppDiagnostics,
    type DevtoolsDiagnostic,
  } from '@svadmin/devtools';
  import {
    AlertCircle,
    AlertTriangle,
    Check,
    Copy,
    Info,
    RefreshCw,
    RotateCcw,
    Sparkles,
    Trash2,
  } from '@lucide/svelte';
  import { Badge } from '../ui/badge/index.js';
  import { Button } from '../ui/button/index.js';
  import { ScrollArea } from '../ui/scroll-area/index.js';
  import { Separator } from '../ui/separator/index.js';
  import type {
    DevtoolsDiagnosticsController,
    DiagnosticSeverity,
    RuntimeDiagnosticEntry,
  } from './devtools-diagnostics.svelte.js';

  interface Props {
    controller: DevtoolsDiagnosticsController;
    appDiagnostics: DevtoolsAppDiagnostics;
    onToast?: (msg: string) => void;
  }

  let { controller, appDiagnostics, onToast }: Props = $props();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale.toLowerCase().startsWith('zh'));

  let severityFilter = $state<'all' | DiagnosticSeverity>('all');
  let busy = $state(false);
  let copiedKind = $state<'json' | 'prompt' | null>(null);

  const contractErrors = $derived(
    appDiagnostics.snapshot.diagnostics.filter((item) => item.severity === 'error'),
  );

  const filteredEntries = $derived.by(() => {
    if (severityFilter === 'all') return controller.entries;
    return controller.entries.filter((entry) => entry.severity === severityFilter);
  });

  const totalFailedCache = $derived(
    controller.failedQueries.length + controller.failedMutations.length,
  );

  function formatTime(ts: number): string {
    try {
      return new Date(ts).toLocaleTimeString();
    } catch {
      return String(ts);
    }
  }

  async function copyPayload(text: string, kind: 'json' | 'prompt', toastMsg: string): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(text);
      copiedKind = kind;
      onToast?.(toastMsg);
      setTimeout(() => {
        if (copiedKind === kind) copiedKind = null;
      }, 1500);
    } catch {
      copiedKind = null;
    }
  }

  async function handleRetryAll(): Promise<void> {
    busy = true;
    try {
      const count = await controller.retryFailedQuery();
      onToast?.(
        isZh
          ? `已重放 ${count} 项失败查询`
          : `Retried ${count} failed query operation(s)`,
      );
    } finally {
      busy = false;
    }
  }

  async function handleRetrySingle(queryHash?: string): Promise<void> {
    busy = true;
    try {
      await controller.retryFailedQuery(queryHash);
    } finally {
      busy = false;
    }
  }

  async function handleClearStale(): Promise<void> {
    busy = true;
    try {
      const count = await controller.clearStaleCache();
      onToast?.(
        isZh
          ? `已清理 ${count} 条过期缓存`
          : `Cleared ${count} stale cache entry(ies)`,
      );
    } finally {
      busy = false;
    }
  }

  function handleResetErrors(): void {
    controller.resetErrorState();
    onToast?.(isZh ? '已重置运行时错误状态' : 'Reset runtime diagnostic state');
  }

  async function runEntryRemediation(entry: RuntimeDiagnosticEntry): Promise<void> {
    if (entry.remediationAction === 'retry-query') {
      await handleRetrySingle(entry.queryHash);
      controller.resolveEntry(entry.id);
      return;
    }
    if (entry.remediationAction === 'clear-stale-cache') {
      await handleClearStale();
      controller.resolveEntry(entry.id);
      return;
    }
    if (entry.remediationAction === 'clear-mutations') {
      controller.clearFailedMutations();
      controller.resolveEntry(entry.id);
      return;
    }
    controller.resolveEntry(entry.id);
  }

  function copyDiagnosticJson(): void {
    const json = controller.toDiagnosticJson(appDiagnostics.snapshot.diagnostics);
    void copyPayload(
      json,
      'json',
      isZh ? '已复制结构化诊断 JSON！' : 'Copied diagnostic JSON!',
    );
  }

  function copyAgentPrompt(): void {
    const runtimeAsDiagnostics: DevtoolsDiagnostic[] = controller.entries
      .filter((entry) => entry.severity === 'error' && !entry.resolved)
      .map((entry) => ({
        code: entry.code,
        source: 'frontend',
        severity: 'error',
        message: entry.message,
        fix: {
          kind: entry.category,
          safe: entry.remediationAction === 'retry-query',
          input: {
            suggestedAction: entry.remediationHint,
            ...(entry.resource ? { resource: entry.resource } : {}),
            ...(entry.operation ? { operation: entry.operation } : {}),
          },
        },
      }));
    const report = buildSelfHealingReport([
      ...appDiagnostics.snapshot.diagnostics,
      ...runtimeAsDiagnostics,
    ]);
    void copyPayload(
      report.agentPrompt,
      'prompt',
      isZh ? '已复制 AI 自愈 Prompt！' : 'Copied AI self-healing prompt!',
    );
  }
</script>

<ScrollArea class="max-h-[420px]">
  <div class="p-3 space-y-3" data-testid="devtools-diagnostics-panel">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h4 class="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          {isZh ? '运行时诊断与自愈' : 'Runtime Self-Healing'}
        </h4>
        <p class="text-[0.6875rem] text-muted-foreground">
          {isZh
            ? '实时捕获 Window / Promise / QueryCache 异常与一键恢复动作'
            : 'Live runtime errors, Query/Mutation cache failures, and 1-click remediation'}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-1">
        <Badge
          variant={controller.errorCount + contractErrors.length > 0 ? 'destructive' : 'secondary'}
          data-testid="devtools-diagnostics-error-count"
        >
          {controller.errorCount + contractErrors.length} {isZh ? '异常' : 'errors'}
        </Badge>
        <Badge variant="outline" data-testid="devtools-diagnostics-stale-count">
          {controller.staleQueryCount} {isZh ? '过期缓存' : 'stale'}
        </Badge>
      </div>
    </div>

    <div class="flex flex-wrap items-center gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        class="h-7 px-2 text-[0.6875rem]"
        disabled={busy || controller.failedQueries.length === 0}
        data-testid="devtools-heal-retry-all"
        onclick={handleRetryAll}
      >
        <RefreshCw class="me-1 h-3 w-3" />
        <span>{isZh ? '重试失败查询' : 'Retry Failed'}</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        class="h-7 px-2 text-[0.6875rem]"
        disabled={busy || controller.staleQueryCount === 0}
        data-testid="devtools-heal-clear-stale"
        onclick={handleClearStale}
      >
        <Trash2 class="me-1 h-3 w-3" />
        <span>{isZh ? '清理过期缓存' : 'Clear Stale Cache'}</span>
      </Button>
      <Button
        type="button"
        variant="outline"
        size="sm"
        class="h-7 px-2 text-[0.6875rem]"
        disabled={busy || (controller.entries.length === 0 && totalFailedCache === 0)}
        data-testid="devtools-heal-reset"
        onclick={handleResetErrors}
      >
        <RotateCcw class="me-1 h-3 w-3" />
        <span>{isZh ? '重置错误状态' : 'Reset Errors'}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        class="h-7 px-2 text-[0.6875rem]"
        data-testid="devtools-heal-copy-json"
        onclick={copyDiagnosticJson}
      >
        {#if copiedKind === 'json'}
          <Check class="me-1 h-3 w-3 text-success" />
        {:else}
          <Copy class="me-1 h-3 w-3" />
        {/if}
        <span>{isZh ? '复制诊断 JSON' : 'Copy JSON'}</span>
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        class="h-7 px-2 text-[0.6875rem]"
        data-testid="devtools-heal-copy-prompt"
        onclick={copyAgentPrompt}
      >
        {#if copiedKind === 'prompt'}
          <Check class="me-1 h-3 w-3 text-success" />
        {:else}
          <Sparkles class="me-1 h-3 w-3" />
        {/if}
        <span>{isZh ? '复制自愈 Prompt' : 'Copy AI Prompt'}</span>
      </Button>
    </div>

    {#if controller.lastHealingSummary}
      <div
        class="flex items-center justify-between gap-2 rounded-md border bg-muted/20 px-2.5 py-1.5 text-[0.6875rem] text-foreground"
        role="status"
        data-testid="devtools-heal-status"
      >
        <span>{controller.lastHealingSummary}</span>
        {#if controller.lastHealedAt}
          <span class="font-mono text-muted-foreground">{formatTime(controller.lastHealedAt)}</span>
        {/if}
      </div>
    {/if}

    <Separator />

    <section class="space-y-1.5" data-testid="devtools-failed-cache-list">
      <div class="flex items-center justify-between">
        <h5 class="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
          {isZh ? '失败 Query / Mutation 检查器' : 'Failed Query & Mutation Inspector'}
        </h5>
        <Badge variant="secondary">{totalFailedCache}</Badge>
      </div>
      {#if totalFailedCache === 0}
        <div class="rounded-md border px-2.5 py-2 text-[0.6875rem] text-muted-foreground">
          {isZh ? '当前缓存无失败的查询或变更。' : 'No failed queries or mutations in cache.'}
        </div>
      {:else}
        {#each controller.failedQueries as item (item.id)}
          <div class="rounded-md border border-destructive/40 bg-muted/20 p-2 space-y-1" data-testid="devtools-failed-cache-row">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-medium text-foreground truncate">
                query · {item.provider} · {item.resource}.{item.operation}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                class="h-6 px-2 text-[0.6875rem]"
                disabled={busy}
                data-testid="devtools-heal-retry-query"
                onclick={() => handleRetrySingle(item.queryHash)}
              >
                <RefreshCw class="me-1 h-3 w-3" />
                <span>{isZh ? '重试' : 'Retry'}</span>
              </Button>
            </div>
            <p class="font-mono text-[0.6875rem] text-destructive break-all">{item.message}</p>
            <p class="text-[0.6875rem] text-muted-foreground">{item.remediationHint}</p>
          </div>
        {/each}
        {#each controller.failedMutations as mut (mut.id)}
          <div class="rounded-md border border-destructive/40 bg-muted/20 p-2 space-y-1" data-testid="devtools-failed-cache-row">
            <div class="flex items-center justify-between gap-2 text-xs">
              <span class="font-medium text-foreground">{mut.id}</span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                class="h-6 px-2 text-[0.6875rem]"
                onclick={() => controller.clearFailedMutations()}
              >
                <span>{isZh ? '清除变更' : 'Clear'}</span>
              </Button>
            </div>
            <p class="font-mono text-[0.6875rem] text-destructive break-all">{mut.message}</p>
            <p class="text-[0.6875rem] text-muted-foreground">{mut.remediationHint}</p>
          </div>
        {/each}
      {/if}
    </section>

    <Separator />

    <section class="space-y-2" data-testid="devtools-diagnostics-list">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h5 class="text-[0.6875rem] font-bold uppercase tracking-wider text-muted-foreground">
          {isZh ? '实时运行时事件' : 'Live Runtime Events'}
        </h5>
        <div class="flex items-center gap-1" role="group" aria-label={isZh ? '诊断级别筛选' : 'Severity filter'}>
          {#each (['all', 'error', 'warning', 'info'] as const) as sev (sev)}
            <button
              type="button"
              class="rounded border px-1.5 py-0.5 text-[0.6875rem] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring {severityFilter === sev ? 'border-primary bg-primary/10 text-foreground font-medium' : 'border-border text-muted-foreground hover:bg-muted/50'}"
              onclick={() => { severityFilter = sev; }}
            >
              {sev}
            </button>
          {/each}
        </div>
      </div>

      {#if filteredEntries.length === 0 && contractErrors.length === 0}
        <div class="flex flex-col items-center justify-center py-5 text-center text-muted-foreground space-y-1 rounded-md border">
          <Check class="h-6 w-6 text-success mb-0.5" />
          <p class="text-xs font-medium text-foreground">
            {isZh ? '当前应用状态健康，无未解决异常' : 'Application healthy — no unresolved runtime issues'}
          </p>
          <p class="text-[0.6875rem]">
            {isZh ? 'Provider 契约、Window 运行时与缓存状态正常' : 'Providers, runtime listeners, and cache state look healthy'}
          </p>
        </div>
      {:else}
        <div class="space-y-1.5">
          {#each contractErrors as diag, index (`${diag.code}:${diag.message}:${index}`)}
            <div class="rounded-md border bg-muted/30 p-2 space-y-1" data-testid="devtools-diagnostic-entry">
              <div class="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                <AlertCircle class="h-3.5 w-3.5 text-destructive shrink-0" />
                <span>[{diag.fix?.kind ?? 'ERROR'}] {diag.code}</span>
              </div>
              <p class="text-[0.6875rem] font-mono text-muted-foreground break-all">{diag.message}</p>
              {#if diag.fix?.input?.['suggestedAction']}
                <p class="text-[0.6875rem] text-foreground">{diag.fix.input['suggestedAction']}</p>
              {/if}
            </div>
          {/each}

          {#each filteredEntries as entry (entry.id)}
            <div class="rounded-md border bg-muted/20 p-2 space-y-1" data-testid="devtools-diagnostic-entry">
              <div class="flex flex-wrap items-center justify-between gap-2">
                <div class="flex items-center gap-1.5 text-xs font-semibold text-foreground">
                  {#if entry.severity === 'error'}
                    <AlertCircle class="h-3.5 w-3.5 text-destructive shrink-0" />
                  {:else if entry.severity === 'warning'}
                    <AlertTriangle class="h-3.5 w-3.5 text-warning shrink-0" />
                  {:else}
                    <Info class="h-3.5 w-3.5 text-primary shrink-0" />
                  {/if}
                  <span>{entry.code}</span>
                  <Badge variant="outline" class="text-[0.625rem]">{entry.source}</Badge>
                  {#if entry.resolved}
                    <Badge variant="secondary" class="text-[0.625rem]">{isZh ? '已处理' : 'resolved'}</Badge>
                  {/if}
                </div>
                <span class="font-mono text-[0.6875rem] text-muted-foreground">{formatTime(entry.timestamp)}</span>
              </div>
              <p class="font-mono text-[0.6875rem] text-foreground break-all">{entry.message}</p>
              <div class="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                <span class="text-[0.6875rem] text-muted-foreground">{entry.remediationHint}</span>
                {#if !entry.resolved && entry.remediationAction}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    class="h-6 px-2 text-[0.6875rem]"
                    onclick={() => runEntryRemediation(entry)}
                  >
                    {entry.remediationAction === 'retry-query'
                      ? (isZh ? '重试查询' : 'Retry Query')
                      : entry.remediationAction === 'clear-stale-cache'
                        ? (isZh ? '清理缓存' : 'Clear Cache')
                        : entry.remediationAction === 'clear-mutations'
                          ? (isZh ? '清理变更' : 'Clear Mutations')
                          : (isZh ? '标记已解决' : 'Resolve')}
                  </Button>
                {/if}
              </div>
            </div>
          {/each}
        </div>
      {/if}
    </section>
  </div>
</ScrollArea>
