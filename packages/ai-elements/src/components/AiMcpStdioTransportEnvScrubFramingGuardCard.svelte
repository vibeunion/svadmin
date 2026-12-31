<script lang="ts" module>
  export const MCP_STDIO_PROTOCOL_VERSION_2026 = '2026-07-28' as const;
  export const MCP_STDIO_DEFAULT_INHERITED_ENV_ALLOWLIST = [
    'HOME',
    'LOGNAME',
    'PATH',
    'SHELL',
    'TERM',
    'USER',
  ] as const;
  export const MCP_STDIO_HIJACK_ENV_BLOCKLIST = [
    'LD_PRELOAD',
    'LD_LIBRARY_PATH',
    'DYLD_INSERT_LIBRARIES',
    'DYLD_FALLBACK_LIBRARY_PATH',
    'NODE_OPTIONS',
    'PYTHONPATH',
    'PYTHONSTARTUP',
    'BASH_ENV',
    'ENV',
    'PERL5OPT',
    'RUBYOPT',
  ] as const;
  export const MCP_STDIO_AMBIENT_SECRET_ENV_BLOCKLIST = [
    'AWS_SECRET_ACCESS_KEY',
    'AWS_SESSION_TOKEN',
    'GITHUB_TOKEN',
    'GH_TOKEN',
    'ANTHROPIC_API_KEY',
    'OPENAI_API_KEY',
    'GEMINI_API_KEY',
    'KUBECONFIG',
    'SSH_AUTH_SOCK',
    'DATABASE_URL',
  ] as const;

  const HIJACK_ENV_SET = new Set<string>(MCP_STDIO_HIJACK_ENV_BLOCKLIST);
  const SECRET_ENV_SET = new Set<string>(MCP_STDIO_AMBIENT_SECRET_ENV_BLOCKLIST);

  export type AiMcpStdioTransportGuardPosture =
    | 'idle'
    | 'env-scrubbed-framing-clean-and-sandbox-pinned'
    | 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch'
    | 'env-hijack-shell-spawn-or-stdout-framing-blocked';

  export type AiMcpStdioTransportGuardVerdict =
    | 'env-scrubbed-framing-clean-and-sandbox-pinned'
    | 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch'
    | 'env-hijack-secret-leak-or-shell-spawn-blocked'
    | 'stdout-jsonrpc-framing-or-2026-direction-blocked';

  export type AiMcpStdioTransportThreatVector =
    | 'none'
    | 'cve-2026-105740-dynamic-linker-or-runtime-env-hijack'
    | 'ambient-cloud-or-api-secret-env-exfiltration'
    | 'cve-2026-22688-shell-true-command-injection'
    | 'stdout-non-jsonrpc-banner-or-dotenv-corruption'
    | 'embedded-newline-jsonrpc-frame-smuggling'
    | 'mcp-2026-07-28-forbidden-server-request-on-stdout'
    | 'unpinned-npx-y-or-uvx-ephemeral-supply-chain';

  export interface AiMcpStdioTransportAuditEntry {
    readonly id: string;
    readonly serverName: string;
    readonly executableCommand: string;
    readonly inheritedEnvKeys: readonly string[];
    readonly strictMinimalEnvAllowlistEnforced: boolean;
    readonly spawnUsesShellTrue: boolean;
    readonly stdoutStrictlyNewlineDelimitedUtf8JsonRpc: boolean;
    readonly stdoutContainsNonJsonBannerOrDotenvNoise: boolean;
    readonly jsonRpcFrameContainsEmbeddedNewline: boolean;
    readonly violates2026UnidirectionalStdioDirection: boolean;
    readonly usesUnpinnedNpxOrUvxAutoInstall: boolean;
    readonly osKernelSandboxSeatbeltOrLandlockActive: boolean;
    readonly verdict: AiMcpStdioTransportGuardVerdict;
    readonly threatVector: AiMcpStdioTransportThreatVector;
  }

  export interface AiMcpStdioTransportGuardSummary {
    readonly posture: AiMcpStdioTransportGuardPosture;
    readonly totalEntries: number;
    readonly verifiedEntryCount: number;
    readonly ephemeralRunnerOrSandboxWatchCount: number;
    readonly envHijackOrShellSpawnViolationCount: number;
    readonly stdoutFramingOrDirectionViolationCount: number;
    readonly safeToSpawnLocalStdioMcpServers: boolean;
  }

  export interface AiMcpStdioTransportGuardClasses {
    readonly root?: string | undefined;
    readonly header?: string | undefined;
    readonly summary?: string | undefined;
    readonly list?: string | undefined;
    readonly actions?: string | undefined;
  }

  export function containsBlockedHijackOrSecretEnvKey(
    envKeys: readonly string[],
  ): boolean {
    for (const rawKey of envKeys) {
      const upper = rawKey.trim().toUpperCase();
      if (HIJACK_ENV_SET.has(upper) || SECRET_ENV_SET.has(upper)) {
        return true;
      }
    }
    return false;
  }

  export function hasDynamicLinkerOrShellSpawnHijackViolation(
    e: AiMcpStdioTransportAuditEntry,
  ): boolean {
    return (
      e.spawnUsesShellTrue ||
      !e.strictMinimalEnvAllowlistEnforced ||
      containsBlockedHijackOrSecretEnvKey(e.inheritedEnvKeys)
    );
  }

  export function hasStdoutJsonRpcFramingOrBidirectional2026Violation(
    e: AiMcpStdioTransportAuditEntry,
  ): boolean {
    return (
      !e.stdoutStrictlyNewlineDelimitedUtf8JsonRpc ||
      e.stdoutContainsNonJsonBannerOrDotenvNoise ||
      e.jsonRpcFrameContainsEmbeddedNewline ||
      e.violates2026UnidirectionalStdioDirection
    );
  }

  export function isUnpinnedEphemeralRunnerOrMissingOsSandboxWatch(
    e: AiMcpStdioTransportAuditEntry,
  ): boolean {
    return (
      e.usesUnpinnedNpxOrUvxAutoInstall ||
      !e.osKernelSandboxSeatbeltOrLandlockActive
    );
  }

  export function computeAiMcpStdioTransportGuardSummary(input: {
    readonly posture?: AiMcpStdioTransportGuardPosture | undefined;
    readonly entries: readonly AiMcpStdioTransportAuditEntry[];
  }): AiMcpStdioTransportGuardSummary {
    let verifiedEntryCount = 0;
    let ephemeralRunnerOrSandboxWatchCount = 0;
    let envHijackOrShellSpawnViolationCount = 0;
    let stdoutFramingOrDirectionViolationCount = 0;

    for (const e of input.entries) {
      const envViolation = hasDynamicLinkerOrShellSpawnHijackViolation(e);
      const framingViolation =
        hasStdoutJsonRpcFramingOrBidirectional2026Violation(e);
      const watchFlag = isUnpinnedEphemeralRunnerOrMissingOsSandboxWatch(e);

      if (envViolation) {
        envHijackOrShellSpawnViolationCount += 1;
      }
      if (framingViolation) {
        stdoutFramingOrDirectionViolationCount += 1;
      }

      if (
        !envViolation &&
        !framingViolation &&
        e.verdict !== 'env-hijack-secret-leak-or-shell-spawn-blocked' &&
        e.verdict !== 'stdout-jsonrpc-framing-or-2026-direction-blocked'
      ) {
        if (
          watchFlag ||
          e.verdict === 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch'
        ) {
          ephemeralRunnerOrSandboxWatchCount += 1;
        } else {
          verifiedEntryCount += 1;
        }
      }
    }

    const anyBlocked =
      envHijackOrShellSpawnViolationCount > 0 ||
      stdoutFramingOrDirectionViolationCount > 0;

    const resolvedPosture: AiMcpStdioTransportGuardPosture =
      input.entries.length === 0
        ? (input.posture ?? 'idle')
        : anyBlocked
          ? 'env-hijack-shell-spawn-or-stdout-framing-blocked'
          : (input.posture ??
            (ephemeralRunnerOrSandboxWatchCount > 0
              ? 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch'
              : 'env-scrubbed-framing-clean-and-sandbox-pinned'));

    return {
      posture: resolvedPosture,
      totalEntries: input.entries.length,
      verifiedEntryCount,
      ephemeralRunnerOrSandboxWatchCount,
      envHijackOrShellSpawnViolationCount,
      stdoutFramingOrDirectionViolationCount,
      safeToSpawnLocalStdioMcpServers: input.entries.length > 0 && !anyBlocked,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpStdioTransportEnvScrubFramingGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    governanceProfile?: string | undefined;
    posture?: AiMcpStdioTransportGuardPosture | undefined;
    entries?: readonly AiMcpStdioTransportAuditEntry[] | undefined;
    classes?: AiMcpStdioTransportGuardClasses | undefined;
    class?: string | undefined;
    onQuarantineHijackedOrCorruptedStdioServers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceMinimalEnvAllowlistAndKernelSandbox?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedStdioSubprocesses?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectStdioTransportEntry?:
      | ((entryId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    governanceProfile = 'mcp-2026-07-28-stdio-minimal-env-seatbelt-landlock',
    posture,
    entries = [],
    classes = {},
    class: className = '',
    onQuarantineHijackedOrCorruptedStdioServers,
    onEnforceMinimalEnvAllowlistAndKernelSandbox,
    onApproveVerifiedStdioSubprocesses,
    onInspectStdioTransportEntry,
  }: AiMcpStdioTransportEnvScrubFramingGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(
    (aiCtx.locale ?? 'en').toLowerCase().startsWith('zh'),
  );
  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpStdioTransportGuardSummary({
      posture,
      entries,
    }),
  );

  function isEntryBlocked(e: AiMcpStdioTransportAuditEntry): boolean {
    return (
      hasDynamicLinkerOrShellSpawnHijackViolation(e) ||
      hasStdoutJsonRpcFramingOrBidirectional2026Violation(e) ||
      e.verdict === 'env-hijack-secret-leak-or-shell-spawn-blocked' ||
      e.verdict === 'stdout-jsonrpc-framing-or-2026-direction-blocked'
    );
  }

  const visibleEntries = $derived(
    activeTab === 'all'
      ? entries
      : activeTab === 'blocked'
        ? entries.filter((e) => isEntryBlocked(e))
        : entries.filter(
            (e) =>
              !isEntryBlocked(e) &&
              e.verdict === 'env-scrubbed-framing-clean-and-sandbox-pinned',
          ),
  );

  function emitTelemetry(
    action: string,
    extra?: { readonly entryId?: string | undefined },
  ): void {
    const targetId = extra?.entryId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpStdioTransportEnvScrubFramingGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpStdioTransportGuardPosture): string {
    if (p === 'env-scrubbed-framing-clean-and-sandbox-pinned') {
      return 'bg-success/15 text-success';
    }
    if (p === 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch') {
      return 'bg-warning/15 text-warning';
    }
    if (p === 'env-hijack-shell-spawn-or-stdout-framing-blocked') {
      return 'bg-destructive/15 text-destructive';
    }
    return 'bg-info/15 text-info';
  }

  function entryBadgeClass(e: AiMcpStdioTransportAuditEntry): string {
    if (isEntryBlocked(e)) return 'bg-destructive/15 text-destructive';
    if (
      isUnpinnedEphemeralRunnerOrMissingOsSandboxWatch(e) ||
      e.verdict === 'ephemeral-npx-uvx-or-missing-kernel-sandbox-watch'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-success/15 text-success';
  }
</script>

<section
  data-testid="ai-mcp-stdio-transport-env-scrub-framing-guard-card"
  data-svadmin-component="AiMcpStdioTransportEnvScrubFramingGuardCard"
  data-posture={summary.posture}
  data-safe-to-spawn={summary.safeToSpawnLocalStdioMcpServers ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex flex-col gap-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP 2026-07-28 stdio 本地子进程环境净化、动态链接器防劫持与 JSON-RPC stdout 帧防火墙'
            : 'MCP 2026-07-28 stdio Subprocess Environment Scrubbing, Dynamic-Linker Anti-Hijack & JSON-RPC stdout Framing Firewall')}
      </h3>
      <p class="m-0 font-mono text-[11px] text-muted-foreground">
        profile={governanceProfile} · spec={MCP_STDIO_PROTOCOL_VERSION_2026} · envAllowlist={MCP_STDIO_DEFAULT_INHERITED_ENV_ALLOWLIST.join(',')}
      </p>
    </div>
    <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold uppercase {posturePillClass(summary.posture)}">
      {summary.posture}
    </span>
  </header>

  <div
    class="grid grid-cols-2 gap-2 rounded-[2px] border border-border bg-muted/30 p-2.5 text-xs sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '环境净化与沙箱就绪' : 'Scrubbed & Sandboxed'}</span>
      <strong class="font-mono text-sm text-success">{summary.verifiedEntryCount}/{summary.totalEntries}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '环境劫持 / shell:true' : 'Env Hijack / Shell'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.envHijackOrShellSpawnViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? 'stdout 帧污染 / 反向流' : 'stdout / 2026 Direction'}</span>
      <strong class="font-mono text-sm text-destructive">{summary.stdoutFramingOrDirectionViolationCount}</strong>
    </div>
    <div>
      <span class="block text-[11px] text-muted-foreground">{isZh ? '未锁定 npx/uvx 关注' : 'Unpinned / Sandbox Watch'}</span>
      <strong class="font-mono text-sm text-warning">{summary.ephemeralRunnerOrSandboxWatchCount}</strong>
    </div>
  </div>

  <div class="flex items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === tab}
        class="cursor-pointer rounded-[2px] border border-border px-2.5 py-1 text-xs {activeTab === tab ? 'bg-primary text-primary-foreground' : 'bg-muted/40 text-muted-foreground'}"
        onclick={() => {
          activeTab = tab;
          emitTelemetry(`filter:${tab}`);
        }}
      >
        {tab}
      </button>
    {/each}
  </div>

  <ul class="m-0 flex list-none flex-col gap-1.5 p-0 {classes.list ?? ''}">
    {#each visibleEntries as entry (entry.id)}
      <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/20 px-3 py-2 text-xs">
        <div class="flex flex-col gap-0.5">
          <span class="font-mono font-medium text-foreground">
            {entry.serverName} · cmd={entry.executableCommand} · envKeys={entry.inheritedEnvKeys.length}
          </span>
          <span class="font-mono text-[11px] text-muted-foreground">
            shell={entry.spawnUsesShellTrue} · utf8Ndjson={entry.stdoutStrictlyNewlineDelimitedUtf8JsonRpc} · sandbox={entry.osKernelSandboxSeatbeltOrLandlockActive} · threat={entry.threatVector}
          </span>
        </div>
        <div class="flex items-center gap-1.5">
          <span class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold {entryBadgeClass(entry)}">
            {entry.verdict}
          </span>
          <button
            type="button"
            data-testid="inspect-mcp-stdio-transport-entry-{entry.id}"
            class="cursor-pointer rounded-[2px] border border-border bg-card px-2 py-0.5 text-[11px] text-foreground hover:bg-muted"
            onclick={() => {
              emitTelemetry('inspect-entry', { entryId: entry.id });
              onInspectStdioTransportEntry?.(entry.id, sessionId);
            }}
          >
            {isZh ? '审计详情' : 'Inspect'}
          </button>
        </div>
      </li>
    {/each}
  </ul>

  <footer class="flex flex-wrap items-center gap-2 {classes.actions ?? ''}">
    <button
      type="button"
      data-testid="quarantine-mcp-stdio-env-or-framing-btn"
      class="cursor-pointer rounded-[2px] bg-destructive px-3 py-1.5 text-xs font-medium text-destructive-foreground"
      onclick={() => {
        emitTelemetry('quarantine-hijacked-or-corrupted-stdio-servers');
        onQuarantineHijackedOrCorruptedStdioServers?.(sessionId);
      }}
    >
      {isZh ? '阻断环境劫持与 stdout 帧污染子进程' : 'Quarantine Hijacked or Framing-Corrupted Servers'}
    </button>
    <button
      type="button"
      data-testid="enforce-mcp-stdio-minimal-env-and-os-sandbox-btn"
      class="cursor-pointer rounded-[2px] border border-border bg-muted px-3 py-1.5 text-xs font-medium text-foreground"
      onclick={() => {
        emitTelemetry('enforce-minimal-env-allowlist-and-kernel-sandbox');
        onEnforceMinimalEnvAllowlistAndKernelSandbox?.(sessionId);
      }}
    >
      {isZh ? '强制 6 项最小环境白名单与 Seatbelt/Landlock 沙箱' : 'Enforce 6-Var Env Allowlist & Seatbelt/Landlock'}
    </button>
    <button
      type="button"
      data-testid="approve-verified-mcp-stdio-subprocesses-btn"
      disabled={!summary.safeToSpawnLocalStdioMcpServers}
      class="cursor-pointer rounded-[2px] bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-stdio-subprocesses');
        onApproveVerifiedStdioSubprocesses?.(sessionId);
      }}
    >
      {isZh ? '放行已净化沙箱 stdio MCP 子进程' : 'Approve Verified Sandboxed stdio Servers'}
    </button>
  </footer>
</section>
