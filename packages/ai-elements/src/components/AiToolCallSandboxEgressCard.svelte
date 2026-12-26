<script module lang="ts">
  export type AiToolCallSandboxEgressSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'calls'
    | 'actions';

  export type AiSandboxIsolationRuntime =
    | 'firecracker-microvm'
    | 'gvisor-runsc'
    | 'wasmtime-wasi'
    | 'unisolated-host-warn';

  export type AiSandboxEgressVerdict =
    | 'allowlisted-egress-verified'
    | 'dns-tunnel-blocked'
    | 'metadata-ssrf-intercepted'
    | 'unpinned-domain-quarantined';

  export type AiToolCallSandboxEgressPosture =
    | 'zero-trust-egress-pinned'
    | 'allowlisted-domain-drift-watch'
    | 'metadata-ssrf-or-exfil-blocked'
    | 'auditing-sandbox';

  export interface AiToolCallEgressAttemptItem {
    readonly id: string;
    readonly toolName: string;
    readonly runtime: AiSandboxIsolationRuntime;
    readonly destinationEndpoint: string;
    readonly egressBytes: number;
    readonly verdict: AiSandboxEgressVerdict;
  }

  export interface AiToolCallSandboxEgressSummaryInput {
    readonly posture: AiToolCallSandboxEgressPosture;
    readonly maxEgressBytesPerCall?: number | undefined;
    readonly attempts?: readonly AiToolCallEgressAttemptItem[] | undefined;
  }

  export interface AiToolCallSandboxEgressSummary {
    readonly posture: AiToolCallSandboxEgressPosture;
    readonly attemptCount: number;
    readonly totalEgressBytes: number;
    readonly ssrfOrDnsBlockedCount: number;
    readonly quarantinedDomainCount: number;
    readonly overQuotaCallCount: number;
    readonly safeToReleaseOutput: boolean;
  }

  export function computeAiToolCallSandboxEgressSummary(
    input: AiToolCallSandboxEgressSummaryInput,
  ): AiToolCallSandboxEgressSummary {
    const attempts = input.attempts ?? [];
    const maxBytes = Math.max(1024, input.maxEgressBytesPerCall ?? 1_048_576);

    let totalEgressBytes = 0;
    let ssrfOrDnsBlockedCount = 0;
    let quarantinedDomainCount = 0;
    let overQuotaCallCount = 0;

    for (const item of attempts) {
      const bytes = Math.max(0, item.egressBytes);
      totalEgressBytes += bytes;
      if (bytes > maxBytes) overQuotaCallCount += 1;
      if (
        item.verdict === 'metadata-ssrf-intercepted' ||
        item.verdict === 'dns-tunnel-blocked'
      ) {
        ssrfOrDnsBlockedCount += 1;
      }
      if (
        item.verdict === 'unpinned-domain-quarantined' ||
        item.runtime === 'unisolated-host-warn'
      ) {
        quarantinedDomainCount += 1;
      }
    }

    return {
      posture: input.posture,
      attemptCount: attempts.length,
      totalEgressBytes,
      ssrfOrDnsBlockedCount,
      quarantinedDomainCount,
      overQuotaCallCount,
      safeToReleaseOutput:
        ssrfOrDnsBlockedCount === 0 &&
        quarantinedDomainCount === 0 &&
        overQuotaCallCount === 0 &&
        input.posture !== 'metadata-ssrf-or-exfil-blocked' &&
        input.posture !== 'auditing-sandbox',
    };
  }

  export interface AiToolCallSandboxEgressCardProps {
    sandboxId?: string | undefined;
    title: string;
    networkPolicyProfile?: string | undefined;
    posture: AiToolCallSandboxEgressPosture;
    maxEgressBytesPerCall?: number | undefined;
    attempts?: readonly AiToolCallEgressAttemptItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onFreezeSandboxAirgap?: ((sandboxId: string | undefined) => void) | undefined;
    onRotateEphemeralNetns?: ((sandboxId: string | undefined) => void) | undefined;
    onReleaseToolOutput?: ((sandboxId: string | undefined) => void) | undefined;
    onInspectAttempt?:
      | ((attemptId: string, sandboxId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiToolCallSandboxEgressSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiToolCallSandboxEgressSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    GlobeLock,
    RefreshCw,
    ShieldAlert,
    ShieldCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sandboxId,
    title,
    networkPolicyProfile = 'cilium-l7-deny-default',
    posture,
    maxEgressBytesPerCall = 1_048_576,
    attempts = [],
    collapsible = true,
    defaultExpanded = true,
    onFreezeSandboxAirgap,
    onRotateEphemeralNetns,
    onReleaseToolOutput,
    onInspectAttempt,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiToolCallSandboxEgressCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiToolCallSandboxEgressSlot>(
      aiContext,
      'AiToolCallSandboxEgressCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let attemptFilter = $state<'all' | 'blocked' | 'quarantined' | 'verified'>(
    'all',
  );

  const summary = $derived(
    computeAiToolCallSandboxEgressSummary({
      posture,
      maxEgressBytesPerCall,
      attempts,
    }),
  );

  const visibleAttempts = $derived(
    attemptFilter === 'all'
      ? attempts
      : attemptFilter === 'blocked'
        ? attempts.filter(
            (a) =>
              a.verdict === 'metadata-ssrf-intercepted' ||
              a.verdict === 'dns-tunnel-blocked',
          )
        : attemptFilter === 'quarantined'
          ? attempts.filter(
              (a) =>
                a.verdict === 'unpinned-domain-quarantined' ||
                a.runtime === 'unisolated-host-warn',
            )
          : attempts.filter((a) => a.verdict === 'allowlisted-egress-verified'),
  );

  function postureBadgeClass(p: AiToolCallSandboxEgressPosture): string {
    if (p === 'zero-trust-egress-pinned') return 'bg-success/15 text-success';
    if (p === 'allowlisted-domain-drift-watch' || p === 'auditing-sandbox') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiToolCallSandboxEgressPosture): string {
    if (!isZh) return p;
    if (p === 'zero-trust-egress-pinned') return '零信任出网白名单已锁定';
    if (p === 'allowlisted-domain-drift-watch') return '域名白名单漂移预警';
    if (p === 'auditing-sandbox') return '沙箱出网审计中';
    return '元数据 SSRF / 外泄已阻断';
  }

  function verdictBadgeClass(v: AiSandboxEgressVerdict): string {
    if (v === 'allowlisted-egress-verified') return 'bg-success/15 text-success';
    if (v === 'unpinned-domain-quarantined') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleFreezeAirgap(): void {
    onFreezeSandboxAirgap?.(sandboxId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolCallSandboxEgressCard',
      value: 'sandbox_freeze_airgap',
      ...(sandboxId !== undefined ? { targetId: sandboxId } : {}),
    });
  }

  function handleRotateNetns(): void {
    onRotateEphemeralNetns?.(sandboxId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolCallSandboxEgressCard',
      value: 'sandbox_rotate_ephemeral_netns',
      ...(sandboxId !== undefined ? { targetId: sandboxId } : {}),
    });
  }

  function handleReleaseOutput(): void {
    onReleaseToolOutput?.(sandboxId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolCallSandboxEgressCard',
      value: 'sandbox_release_tool_output',
      ...(sandboxId !== undefined ? { targetId: sandboxId } : {}),
    });
  }

  function handleInspect(attemptId: string): void {
    onInspectAttempt?.(attemptId, sandboxId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolCallSandboxEgressCard',
      value: `sandbox_inspect_attempt:${attemptId}`,
      ...(sandboxId !== undefined ? { targetId: sandboxId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="tool-call-sandbox-egress-card"
  data-posture={posture}
  data-release-safe={summary.safeToReleaseOutput ? 'true' : 'false'}
  data-testid="ai-tool-call-sandbox-egress-card"
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-4 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={style ?? semantic.styles.root}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <GlobeLock class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {networkPolicyProfile} · egress {summary.totalEgressBytes}B · cap {maxEgressBytesPerCall}B
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="sandbox-egress-posture-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold uppercase',
          postureBadgeClass(posture),
        )}
      >
        {postureLabel(posture)}
      </span>

      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          aria-label={isZh ? '折叠或展开沙箱出网调用记录' : 'Toggle sandbox egress attempts'}
          data-testid="sandbox-egress-collapse-toggle"
          class="inline-flex size-7 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          <ChevronDown
            class={cn(
              'size-3.5 transition-transform',
              !expanded && '-rotate-90',
            )}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    data-testid="sandbox-egress-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '累计出网字节' : 'Total Egress Bytes'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="sandbox-egress-total-bytes"
      >
        {summary.totalEgressBytes}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'SSRF / DNS 阻断' : 'SSRF / DNS Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.ssrfOrDnsBlockedCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="sandbox-egress-blocked-count"
      >
        {summary.ssrfOrDnsBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '未锁定端点隔离' : 'Quarantined Endpoints'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.quarantinedDomainCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="sandbox-egress-quarantined-count"
      >
        {summary.quarantinedDomainCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '超配额调用数' : 'Over-Quota Calls'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.overQuotaCallCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="sandbox-egress-overquota-count"
      >
        {summary.overQuotaCallCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.calls)}
      style={semantic.styles.calls}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'quarantined', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={attemptFilter === tab}
            data-testid="sandbox-egress-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              attemptFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (attemptFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleAttempts as att (att.id)}
          <li>
            <button
              type="button"
              data-testid="sandbox-egress-item-{att.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(att.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {att.toolName} → {att.destinationEndpoint} [{att.runtime}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(att.verdict),
                  )}
                >
                  {att.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                egressBytes={att.egressBytes} · runtime={att.runtime}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </div>
  {/if}

  <footer
    class={cn(
      'flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5',
      semantic.classes.actions,
    )}
    style={semantic.styles.actions}
  >
    {#if onRotateEphemeralNetns}
      <button
        type="button"
        data-testid="sandbox-egress-rotate-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleRotateNetns}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '轮换临时网络命名空间' : 'Rotate Ephemeral NetNS'}
      </button>
    {/if}

    {#if onFreezeSandboxAirgap}
      <button
        type="button"
        data-testid="sandbox-egress-freeze-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleFreezeAirgap}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '切换断网气隙锁定' : 'Freeze Airgap Sandbox'}
      </button>
    {/if}

    {#if onReleaseToolOutput}
      <button
        type="button"
        data-testid="sandbox-egress-release-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleReleaseOutput}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行沙箱工具输出' : 'Release Verified Output'}
      </button>
    {/if}
  </footer>
</section>
