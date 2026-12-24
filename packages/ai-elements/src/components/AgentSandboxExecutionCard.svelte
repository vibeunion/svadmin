<script module lang="ts">
  export type SandboxExecutionSemanticSlot =
    | 'root'
    | 'header'
    | 'policy'
    | 'metrics'
    | 'output'
    | 'actions';

  export type SandboxExecutionStatus =
    | 'queued'
    | 'running'
    | 'completed'
    | 'failed'
    | 'killed';

  export type SandboxRuntimeIsolationKind =
    | 'docker-microvm'
    | 'wasm-wasi'
    | 'firecracker'
    | 'local-seatbelt';

  export type SandboxNetworkPolicyKind =
    | 'isolated'
    | 'allowlist'
    | 'egress-open';

  export type SandboxFilesystemPolicyKind =
    | 'read-only'
    | 'workspace-rw'
    | 'ephemeral-tmp';

  export type SandboxFailureReason =
    | 'timeout'
    | 'oom'
    | 'nonzero-exit'
    | 'killed'
    | 'runtime-error';

  export interface SandboxExecutionSummaryInput {
    readonly status: SandboxExecutionStatus;
    readonly exitCode?: number | null | undefined;
    readonly stdout?: string | undefined;
    readonly stderr?: string | undefined;
    readonly timedOut?: boolean | undefined;
    readonly oomKilled?: boolean | undefined;
  }

  export interface SandboxExecutionSummary {
    readonly succeeded: boolean;
    readonly failed: boolean;
    readonly stdoutLines: number;
    readonly stderrLines: number;
    readonly failureReason: SandboxFailureReason | null;
  }

  function countNonEmptyLines(text: string | undefined): number {
    if (!text || text.length === 0) return 0;
    const trimmed = text.replace(/\r?\n$/u, '');
    return trimmed.length === 0 ? 0 : trimmed.split(/\r?\n/u).length;
  }

  export function computeSandboxExecutionSummary(
    input: SandboxExecutionSummaryInput,
  ): SandboxExecutionSummary {
    const stdoutLines = countNonEmptyLines(input.stdout);
    const stderrLines = countNonEmptyLines(input.stderr);

    let failureReason: SandboxFailureReason | null = null;
    if (input.oomKilled) {
      failureReason = 'oom';
    } else if (input.timedOut) {
      failureReason = 'timeout';
    } else if (input.status === 'killed') {
      failureReason = 'killed';
    } else if (typeof input.exitCode === 'number' && input.exitCode !== 0) {
      failureReason = 'nonzero-exit';
    } else if (input.status === 'failed') {
      failureReason = 'runtime-error';
    }

    const failed = failureReason !== null;
    const succeeded =
      !failed &&
      input.status === 'completed' &&
      (input.exitCode === 0 || input.exitCode === undefined || input.exitCode === null);

    return {
      succeeded,
      failed,
      stdoutLines,
      stderrLines,
      failureReason,
    };
  }

  export interface AgentSandboxExecutionCardProps {
    executionId?: string | undefined;
    title: string;
    command: string;
    cwd?: string | undefined;
    runtime?: SandboxRuntimeIsolationKind | undefined;
    status: SandboxExecutionStatus;
    exitCode?: number | null | undefined;
    durationMs?: number | undefined;
    cpuTimeMs?: number | undefined;
    memoryPeakMb?: number | undefined;
    networkPolicy?: SandboxNetworkPolicyKind | undefined;
    filesystemPolicy?: SandboxFilesystemPolicyKind | undefined;
    timedOut?: boolean | undefined;
    oomKilled?: boolean | undefined;
    stdout?: string | undefined;
    stderr?: string | undefined;
    defaultTab?: 'stdout' | 'stderr' | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRerunCommand?: ((executionId: string | undefined, command: string) => void) | undefined;
    onKillProcess?: ((executionId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<SandboxExecutionSemanticSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<SandboxExecutionSemanticSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Copy,
    OctagonX,
    RotateCcw,
    ShieldCheck,
    Terminal,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    executionId,
    title,
    command,
    cwd,
    runtime = 'docker-microvm',
    status,
    exitCode,
    durationMs,
    cpuTimeMs,
    memoryPeakMb,
    networkPolicy = 'isolated',
    filesystemPolicy = 'workspace-rw',
    timedOut = false,
    oomKilled = false,
    stdout = '',
    stderr = '',
    defaultTab,
    collapsible = true,
    defaultExpanded = true,
    onRerunCommand,
    onKillProcess,
    classNames,
    styles,
    class: className = '',
    style,
  }: AgentSandboxExecutionCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<SandboxExecutionSemanticSlot>(
      aiContext,
      'AgentSandboxExecutionCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let activeTab = $state<'stdout' | 'stderr'>(
    untrack(() => defaultTab ?? (stderr && !stdout ? 'stderr' : 'stdout')),
  );
  let copied = $state(false);

  const summary = $derived(
    computeSandboxExecutionSummary({
      status,
      exitCode,
      stdout,
      stderr,
      timedOut,
      oomKilled,
    }),
  );

  function statusBadgeClass(st: SandboxExecutionStatus, isFail: boolean): string {
    if (isFail || st === 'failed' || st === 'killed') return 'bg-destructive/15 text-destructive';
    if (st === 'completed') return 'bg-success/15 text-success';
    if (st === 'running') return 'bg-info/15 text-info';
    return 'bg-muted text-muted-foreground';
  }

  function statusLabel(st: SandboxExecutionStatus): string {
    if (oomKilled) return isZh ? '内存超限终止 (OOM)' : 'OOM Killed';
    if (timedOut) return isZh ? '执行超时' : 'Timed Out';
    if (st === 'queued') return isZh ? '排队中' : 'Queued';
    if (st === 'running') return isZh ? '沙箱执行中' : 'Running';
    if (st === 'killed') return isZh ? '已强制终止' : 'Killed';
    if (st === 'failed' || summary.failed) return isZh ? '退出异常' : 'Failed';
    return isZh ? '执行成功' : 'Completed';
  }

  async function handleCopyOutput(): Promise<void> {
    const payload = activeTab === 'stderr' ? stderr : stdout;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(payload);
      }
      copied = true;
      aiContext.telemetry.onCopy?.({
        component: 'AgentSandboxExecutionCard',
        text: payload,
      });
    } catch {
      copied = false;
    }
  }

  function handleRerun(): void {
    onRerunCommand?.(executionId, command);
    aiContext.telemetry.onFeedback?.({
      component: 'AgentSandboxExecutionCard',
      value: 'rerun_sandbox_command',
      ...(executionId !== undefined ? { targetId: executionId } : {}),
    });
  }

  function handleKill(): void {
    onKillProcess?.(executionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AgentSandboxExecutionCard',
      value: 'kill_sandbox_process',
      ...(executionId !== undefined ? { targetId: executionId } : {}),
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
  data-svadmin-component="AgentSandboxExecutionCard"
  data-slot="sandbox-execution-root"
  data-status={status}
  data-runtime={runtime}
  data-testid="ai-sandbox-execution-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="sandbox-execution-header"
  >
    <div class="flex min-w-0 flex-1 items-start gap-2">
      <Terminal class="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-1.5">
          <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
          <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-primary">
            {runtime}
          </span>
          <span
            data-testid="ai-sandbox-status-badge"
            class={cn('rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold', statusBadgeClass(status, summary.failed))}
          >
            {statusLabel(status)}
          </span>
          {#if typeof exitCode === 'number'}
            <code
              data-testid="ai-sandbox-exit-code"
              class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums {exitCode === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}"
            >
              exit {exitCode}
            </code>
          {/if}
        </div>
        <code class="block break-all rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-1 font-mono text-xs text-foreground">
          $ {command}
        </code>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起沙箱执行卡' : 'Collapse sandbox execution card')
          : (isZh ? '展开沙箱执行卡' : 'Expand sandbox execution card')}
        data-testid="ai-sandbox-toggle"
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
  </header>

  {#if expanded}
    <div
      class={cn('flex flex-wrap items-center justify-between gap-2 text-[11px]', semantic.classes['policy'])}
      style={semantic.styles['policy']}
      data-slot="sandbox-execution-policy"
    >
      <div class="flex flex-wrap items-center gap-1.5 font-mono">
        <span class="inline-flex items-center gap-1 rounded-[2px] bg-muted px-1.5 py-0.5 text-foreground">
          <ShieldCheck class="size-3 text-primary" aria-hidden="true" />
          net:{networkPolicy}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-foreground">
          fs:{filesystemPolicy}
        </span>
        {#if cwd}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">cwd:{cwd}</span>
        {/if}
      </div>

      <div
        class={cn('flex flex-wrap items-center gap-2 font-mono tabular-nums text-muted-foreground', semantic.classes['metrics'])}
        style={semantic.styles['metrics']}
        data-slot="sandbox-execution-metrics"
      >
        {#if typeof durationMs === 'number'}
          <span>{isZh ? '耗时' : 'wall'} <strong class="text-foreground">{durationMs}ms</strong></span>
        {/if}
        {#if typeof cpuTimeMs === 'number'}
          <span>cpu <strong class="text-foreground">{cpuTimeMs}ms</strong></span>
        {/if}
        {#if typeof memoryPeakMb === 'number'}
          <span>mem <strong class="text-foreground">{memoryPeakMb}MB</strong></span>
        {/if}
      </div>
    </div>

    <div
      class={cn('flex flex-col gap-1.5 rounded-[4px] border border-border bg-background p-2.5', semantic.classes['output'])}
      style={semantic.styles['output']}
      data-slot="sandbox-execution-output"
    >
      <div class="flex items-center justify-between gap-2">
        <div class="flex items-center gap-1" role="tablist" aria-label={isZh ? '标准输出流切换' : 'Output stream tabs'}>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stdout'}
            data-testid="ai-sandbox-tab-stdout"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors {activeTab === 'stdout' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              activeTab = 'stdout';
              copied = false;
            }}
          >
            stdout ({summary.stdoutLines})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'stderr'}
            data-testid="ai-sandbox-tab-stderr"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors {activeTab === 'stderr' ? 'bg-primary text-primary-foreground' : summary.stderrLines > 0 ? 'bg-warning/15 text-warning' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              activeTab = 'stderr';
              copied = false;
            }}
          >
            stderr ({summary.stderrLines})
          </button>
        </div>

        <button
          type="button"
          data-testid="ai-sandbox-copy-output"
          class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-muted-foreground transition-colors hover:text-foreground"
          onclick={handleCopyOutput}
        >
          <Copy class="size-3" aria-hidden="true" />
          <span>{copied ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制输出' : 'Copy')}</span>
        </button>
      </div>

      <pre
        data-testid="ai-sandbox-stream-pre"
        class="m-0 max-h-52 overflow-auto whitespace-pre-wrap break-words font-mono text-xs leading-relaxed {activeTab === 'stderr' && stderr ? 'text-destructive' : 'text-foreground'}"
      >{activeTab === 'stderr' ? (stderr || (isZh ? '（无标准错误输出）' : '(empty stderr)')) : (stdout || (isZh ? '（无标准输出）' : '(empty stdout)'))}</pre>
    </div>

    {#if onRerunCommand || (onKillProcess && status === 'running')}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 pt-0.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="sandbox-execution-actions"
      >
        {#if onKillProcess && status === 'running'}
          <button
            type="button"
            data-testid="ai-sandbox-kill-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/12 px-2.5 text-xs font-medium text-destructive transition-opacity hover:opacity-90"
            onclick={handleKill}
          >
            <OctagonX class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '终止进程' : 'Kill Process'}</span>
          </button>
        {/if}
        {#if onRerunCommand}
          <button
            type="button"
            data-testid="ai-sandbox-rerun-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-card px-2.5 text-xs text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
            onclick={handleRerun}
          >
            <RotateCcw class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '重新执行命令' : 'Re-run Command'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
