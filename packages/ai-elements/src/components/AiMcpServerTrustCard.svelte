<script module lang="ts">
  export type AiMcpServerTrustSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'servers'
    | 'actions';

  export type AiMcpTransportMode =
    | 'stdio-sandboxed'
    | 'streamable-http-mtls'
    | 'remote-sse-unverified';

  export type AiMcpServerVerdict =
    | 'pinned-verified'
    | 'schema-digest-drifted'
    | 'rugpull-quarantined';

  export type AiMcpTrustPosture =
    | 'supply-chain-locked'
    | 'schema-drift-review'
    | 'untrusted-fenced'
    | 'attesting-manifests';

  export interface AiMcpServerTrustItem {
    readonly id: string;
    readonly serverName: string;
    readonly transport: AiMcpTransportMode;
    readonly oauthAudienceBound: boolean;
    readonly pinnedManifestHash: string;
    readonly liveManifestHash: string;
    readonly exposedToolCount: number;
    readonly privilegedShellAccess: boolean;
    readonly verdict: AiMcpServerVerdict;
  }

  export interface AiMcpServerTrustSummaryInput {
    readonly posture: AiMcpTrustPosture;
    readonly servers?: readonly AiMcpServerTrustItem[] | undefined;
  }

  export interface AiMcpServerTrustSummary {
    readonly posture: AiMcpTrustPosture;
    readonly serverCount: number;
    readonly verifiedCount: number;
    readonly driftedSchemaCount: number;
    readonly quarantinedCount: number;
    readonly privilegedShellCount: number;
    readonly totalExposedTools: number;
    readonly invocationAllowed: boolean;
  }

  export function computeAiMcpServerTrustSummary(
    input: AiMcpServerTrustSummaryInput,
  ): AiMcpServerTrustSummary {
    const servers = input.servers ?? [];
    let verifiedCount = 0;
    let driftedSchemaCount = 0;
    let quarantinedCount = 0;
    let privilegedShellCount = 0;
    let totalExposedTools = 0;

    for (const s of servers) {
      const hashMismatch = s.pinnedManifestHash !== s.liveManifestHash;
      if (s.verdict === 'rugpull-quarantined') {
        quarantinedCount += 1;
      } else if (s.verdict === 'schema-digest-drifted' || hashMismatch) {
        driftedSchemaCount += 1;
      } else {
        verifiedCount += 1;
      }
      if (s.privilegedShellAccess) privilegedShellCount += 1;
      totalExposedTools += Math.max(0, s.exposedToolCount);
    }

    return {
      posture: input.posture,
      serverCount: servers.length,
      verifiedCount,
      driftedSchemaCount,
      quarantinedCount,
      privilegedShellCount,
      totalExposedTools,
      invocationAllowed:
        quarantinedCount === 0 &&
        input.posture !== 'untrusted-fenced' &&
        input.posture !== 'attesting-manifests',
    };
  }

  export interface AiMcpServerTrustCardProps {
    registryId?: string | undefined;
    title: string;
    policyBundle?: string | undefined;
    posture: AiMcpTrustPosture;
    servers?: readonly AiMcpServerTrustItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onPinVerifiedDigests?: ((registryId: string | undefined) => void) | undefined;
    onQuarantineDriftedServers?:
      | ((registryId: string | undefined) => void)
      | undefined;
    onReverifyAttestations?:
      | ((registryId: string | undefined) => void)
      | undefined;
    onInspectServer?:
      | ((serverId: string, registryId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpServerTrustSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpServerTrustSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Lock,
    RefreshCw,
    ServerCrash,
    ShieldCheck,
  } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import {
    resolveAISemanticContext,
    useAIProviderContext,
  } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    registryId,
    title,
    policyBundle = 'mcp-sep1865-zero-rugpull',
    posture,
    servers = [],
    collapsible = true,
    defaultExpanded = true,
    onPinVerifiedDigests,
    onQuarantineDriftedServers,
    onReverifyAttestations,
    onInspectServer,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpServerTrustCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpServerTrustSlot>(
      aiContext,
      'AiMcpServerTrustCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let serverFilter = $state<'all' | 'drifted' | 'privileged'>('all');

  const summary = $derived(
    computeAiMcpServerTrustSummary({
      posture,
      servers,
    }),
  );

  const visibleServers = $derived(
    serverFilter === 'all'
      ? servers
      : serverFilter === 'privileged'
        ? servers.filter((s) => s.privilegedShellAccess)
        : servers.filter(
            (s) =>
              s.verdict !== 'pinned-verified' ||
              s.pinnedManifestHash !== s.liveManifestHash,
          ),
  );

  function postureBadgeClass(p: AiMcpTrustPosture): string {
    if (p === 'supply-chain-locked') return 'bg-success/15 text-success';
    if (p === 'schema-drift-review' || p === 'attesting-manifests') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpTrustPosture): string {
    if (!isZh) return p;
    if (p === 'supply-chain-locked') return '清单摘要锁定可信';
    if (p === 'schema-drift-review') return '工具 Schema 漂移待审';
    if (p === 'attesting-manifests') return '远程证明校验中';
    return 'Rug-Pull 围栏阻断';
  }

  function verdictBadgeClass(v: AiMcpServerVerdict): string {
    if (v === 'pinned-verified') return 'bg-success/15 text-success';
    if (v === 'schema-digest-drifted') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handlePin(): void {
    onPinVerifiedDigests?.(registryId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpServerTrustCard',
      value: 'mcp_trust_pin_digests',
      ...(registryId !== undefined ? { targetId: registryId } : {}),
    });
  }

  function handleQuarantine(): void {
    onQuarantineDriftedServers?.(registryId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpServerTrustCard',
      value: 'mcp_trust_quarantine_drifted',
      ...(registryId !== undefined ? { targetId: registryId } : {}),
    });
  }

  function handleReverify(): void {
    onReverifyAttestations?.(registryId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpServerTrustCard',
      value: 'mcp_trust_reverify_attestations',
      ...(registryId !== undefined ? { targetId: registryId } : {}),
    });
  }

  function handleInspect(serverId: string): void {
    onInspectServer?.(serverId, registryId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpServerTrustCard',
      value: `mcp_trust_inspect_server:${serverId}`,
      ...(registryId !== undefined ? { targetId: registryId } : {}),
    });
  }
</script>

<section
  aria-label={title}
  data-svadmin-ai="mcp-server-trust-card"
  data-posture={posture}
  data-invocation-allowed={summary.invocationAllowed ? 'true' : 'false'}
  data-testid="ai-mcp-server-trust-card"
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
      <ShieldCheck class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          policy: {policyBundle}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-trust-posture-badge"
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
          aria-label={isZh ? '折叠或展开 MCP 服务信任清单' : 'Toggle MCP server trust list'}
          data-testid="mcp-trust-collapse-toggle"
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
    data-testid="mcp-trust-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '摘要锁定服务' : 'Pinned Verified'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-success"
        data-testid="mcp-trust-verified-count"
      >
        {summary.verifiedCount}/{summary.serverCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'Schema 摘要漂移' : 'Schema Drift'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.driftedSchemaCount > 0 ? 'text-warning' : 'text-foreground',
        )}
        data-testid="mcp-trust-drifted-count"
      >
        {summary.driftedSchemaCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '隔离高危服务' : 'Quarantined'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.quarantinedCount > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="mcp-trust-quarantined-count"
      >
        {summary.quarantinedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '暴露工具总数' : 'Exposed Tools'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-trust-tools-count"
      >
        {summary.totalExposedTools}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.servers)}
      style={semantic.styles.servers}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'drifted', 'privileged'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={serverFilter === tab}
            data-testid="mcp-trust-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              serverFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (serverFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleServers as s (s.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-trust-item-{s.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(s.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {s.serverName} [{s.transport}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(s.verdict),
                  )}
                >
                  {s.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                tools={s.exposedToolCount} · oauthAud={s.oauthAudienceBound ? 'yes' : 'no'} · shell={s.privilegedShellAccess ? 'yes' : 'no'} · pin={s.pinnedManifestHash.slice(0, 10)} vs live={s.liveManifestHash.slice(0, 10)}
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
    {#if onReverifyAttestations}
      <button
        type="button"
        data-testid="mcp-trust-reverify-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleReverify}
      >
        <RefreshCw class="size-3.5" aria-hidden="true" />
        {isZh ? '重新校验远程证明' : 'Reverify Attestations'}
      </button>
    {/if}

    {#if onQuarantineDriftedServers}
      <button
        type="button"
        data-testid="mcp-trust-quarantine-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleQuarantine}
      >
        <ServerCrash class="size-3.5" aria-hidden="true" />
        {isZh ? '隔离漂移 MCP 服务' : 'Quarantine Drifted Servers'}
      </button>
    {/if}

    {#if onPinVerifiedDigests}
      <button
        type="button"
        disabled={!summary.invocationAllowed}
        data-testid="mcp-trust-pin-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity disabled:cursor-not-allowed disabled:opacity-50"
        onclick={handlePin}
      >
        <Lock class="size-3.5" aria-hidden="true" />
        {isZh ? '锁定清单 SHA-256' : 'Pin Manifest Digests'}
      </button>
    {/if}
  </footer>
</section>
