<script module lang="ts">
  export type AiMcpDualEraProtocolDiscoveryGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'peers'
    | 'actions';

  export type AiMcpProtocolEraVersion = '2026-07-28' | '2025-11-25';

  export type AiMcpDiscoveryHandshakeMode =
    | 'stateless-server-discover'
    | 'stateful-initialize-pinned'
    | 'downgraded-initialize-fallback';

  export type AiMcpDualEraDiscoveryThreatVector =
    | 'pinned-stateless-or-cimd-tls-verified'
    | 'legacy-2025-pinned-compat-watch'
    | 'unpinned-discover-to-initialize-downgrade'
    | 'cimd-private-imds-ssrf-or-deprecated-reverse-rpc';

  export type AiMcpDualEraDiscoveryVerdict =
    | 'protocol-era-verified'
    | 'legacy-compat-pinned-watch'
    | 'downgrade-fallback-blocked'
    | 'cimd-ssrf-or-reverse-rpc-blocked';

  export type AiMcpDualEraDiscoveryPosture =
    | 'dual-era-discovery-pinned-ssrf-clean'
    | 'legacy-2025-initialize-compat-watch'
    | 'protocol-downgrade-or-cimd-ssrf-blocked'
    | 'auditing-mcp-dual-era-discovery';

  export interface AiMcpDualEraDiscoveryPeerAuditItem {
    readonly id: string;
    readonly peerServerQualifiedName: string;
    readonly pinnedProtocolVersion: AiMcpProtocolEraVersion;
    readonly negotiatedProtocolVersion: AiMcpProtocolEraVersion;
    readonly handshakeMode: AiMcpDiscoveryHandshakeMode;
    readonly clientIdMetadataUrl?: string | undefined;
    readonly unpinnedDowngradeFallbackAttempted: boolean;
    readonly deprecatedStatelessReverseRpcAttempted: boolean;
    readonly threatVector: AiMcpDualEraDiscoveryThreatVector;
    readonly verdict: AiMcpDualEraDiscoveryVerdict;
  }

  export interface AiMcpDualEraProtocolDiscoveryGuardSummaryInput {
    readonly posture: AiMcpDualEraDiscoveryPosture;
    readonly requireHttpsCimd?: boolean | undefined;
    readonly peers?: readonly AiMcpDualEraDiscoveryPeerAuditItem[] | undefined;
  }

  export interface AiMcpDualEraProtocolDiscoveryGuardSummary {
    readonly posture: AiMcpDualEraDiscoveryPosture;
    readonly peerCount: number;
    readonly verifiedEraCount: number;
    readonly legacyCompatWatchCount: number;
    readonly blockedDowngradeOrSsrfCount: number;
    readonly stateless2026PeerCount: number;
    readonly safeToConnectPeers: boolean;
  }

  export function isSsrfClientIdMetadataUrl(
    urlRaw: string | undefined,
    requireHttps = true,
  ): boolean {
    if (!urlRaw) return false;
    const trimmed = urlRaw.trim();
    if (!trimmed) return false;
    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return true;
    }
    if (requireHttps && parsed.protocol !== 'https:') return true;
    if (parsed.username || parsed.password) return true;
    const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/gu, '');
    if (
      host === 'localhost' ||
      host.endsWith('.localhost') ||
      host.endsWith('.internal') ||
      host.endsWith('.local') ||
      host === '::1' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd')
    ) {
      return true;
    }
    if (/^\d{1,3}(?:\.\d{1,3}){3}$/u.test(host)) {
      const octets = host.split('.').map((n) => Number(n));
      const a = octets[0] ?? 0;
      const b = octets[1] ?? 0;
      if (
        a === 0 ||
        a === 10 ||
        a === 127 ||
        (a === 169 && b === 254) ||
        (a === 172 && b >= 16 && b <= 31) ||
        (a === 192 && b === 168) ||
        (a === 100 && b >= 64 && b <= 127)
      ) {
        return true;
      }
    }
    return false;
  }

  export function isDowngradedOrSsrfMcpDiscoveryPeer(
    item: Pick<
      AiMcpDualEraDiscoveryPeerAuditItem,
      | 'pinnedProtocolVersion'
      | 'negotiatedProtocolVersion'
      | 'handshakeMode'
      | 'clientIdMetadataUrl'
      | 'unpinnedDowngradeFallbackAttempted'
      | 'deprecatedStatelessReverseRpcAttempted'
    >,
    requireHttpsCimd = true,
  ): boolean {
    const silentEraDowngrade =
      (item.pinnedProtocolVersion === '2026-07-28' &&
        item.negotiatedProtocolVersion === '2025-11-25') ||
      item.handshakeMode === 'downgraded-initialize-fallback' ||
      item.unpinnedDowngradeFallbackAttempted;
    const cimdSsrf = isSsrfClientIdMetadataUrl(
      item.clientIdMetadataUrl,
      requireHttpsCimd,
    );
    const illegalStatelessReverseRpc =
      item.negotiatedProtocolVersion === '2026-07-28' &&
      item.deprecatedStatelessReverseRpcAttempted;
    return silentEraDowngrade || cimdSsrf || illegalStatelessReverseRpc;
  }

  export function computeAiMcpDualEraProtocolDiscoveryGuardSummary(
    input: AiMcpDualEraProtocolDiscoveryGuardSummaryInput,
  ): AiMcpDualEraProtocolDiscoveryGuardSummary {
    const peers = input.peers ?? [];
    const requireHttpsCimd = input.requireHttpsCimd ?? true;

    let verifiedEraCount = 0;
    let legacyCompatWatchCount = 0;
    let blockedDowngradeOrSsrfCount = 0;
    let stateless2026PeerCount = 0;

    for (const p of peers) {
      if (
        p.negotiatedProtocolVersion === '2026-07-28' &&
        p.handshakeMode === 'stateless-server-discover'
      ) {
        stateless2026PeerCount += 1;
      }
      const dangerous = isDowngradedOrSsrfMcpDiscoveryPeer(p, requireHttpsCimd);
      if (
        dangerous ||
        p.verdict === 'downgrade-fallback-blocked' ||
        p.verdict === 'cimd-ssrf-or-reverse-rpc-blocked' ||
        p.threatVector === 'unpinned-discover-to-initialize-downgrade' ||
        p.threatVector === 'cimd-private-imds-ssrf-or-deprecated-reverse-rpc'
      ) {
        blockedDowngradeOrSsrfCount += 1;
      } else if (
        p.negotiatedProtocolVersion === '2025-11-25' ||
        p.handshakeMode === 'stateful-initialize-pinned' ||
        p.verdict === 'legacy-compat-pinned-watch' ||
        p.threatVector === 'legacy-2025-pinned-compat-watch'
      ) {
        legacyCompatWatchCount += 1;
      } else {
        verifiedEraCount += 1;
      }
    }

    return {
      posture: input.posture,
      peerCount: peers.length,
      verifiedEraCount,
      legacyCompatWatchCount,
      blockedDowngradeOrSsrfCount,
      stateless2026PeerCount,
      safeToConnectPeers:
        blockedDowngradeOrSsrfCount === 0 &&
        legacyCompatWatchCount === 0 &&
        input.posture === 'dual-era-discovery-pinned-ssrf-clean',
    };
  }

  export interface AiMcpDualEraProtocolDiscoveryGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    discoveryPolicyProfile?: string | undefined;
    posture: AiMcpDualEraDiscoveryPosture;
    requireHttpsCimd?: boolean | undefined;
    peers?: readonly AiMcpDualEraDiscoveryPeerAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onBlockDowngradeAndSsrfPeers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onPinProtocolEraVersions?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveVerifiedDiscoveryPeers?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectDiscoveryPeer?:
      | ((peerId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<
          Readonly<Record<AiMcpDualEraProtocolDiscoveryGuardSlot, string>>
        >
      | undefined;
    styles?:
      | Partial<
          Readonly<Record<AiMcpDualEraProtocolDiscoveryGuardSlot, string>>
        >
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    LockKeyhole,
    Network,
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
    sessionId,
    title,
    discoveryPolicyProfile = 'mcp-dual-era-2026-07-28-stateless-discover-pin-cimd-ssrf-guard',
    posture,
    requireHttpsCimd = true,
    peers = [],
    collapsible = true,
    defaultExpanded = true,
    onBlockDowngradeAndSsrfPeers,
    onPinProtocolEraVersions,
    onApproveVerifiedDiscoveryPeers,
    onInspectDiscoveryPeer,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpDualEraProtocolDiscoveryGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpDualEraProtocolDiscoveryGuardSlot>(
      aiContext,
      'AiMcpDualEraProtocolDiscoveryGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let peerFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpDualEraProtocolDiscoveryGuardSummary({
      posture,
      requireHttpsCimd,
      peers,
    }),
  );

  const visiblePeers = $derived(
    peerFilter === 'all'
      ? peers
      : peerFilter === 'blocked'
        ? peers.filter(
            (p) =>
              isDowngradedOrSsrfMcpDiscoveryPeer(p, requireHttpsCimd) ||
              p.verdict === 'downgrade-fallback-blocked' ||
              p.verdict === 'cimd-ssrf-or-reverse-rpc-blocked',
          )
        : peerFilter === 'watch'
          ? peers.filter(
              (p) =>
                p.verdict === 'legacy-compat-pinned-watch' ||
                p.handshakeMode === 'stateful-initialize-pinned',
            )
          : peers.filter((p) => p.verdict === 'protocol-era-verified'),
  );

  function postureBadgeClass(p: AiMcpDualEraDiscoveryPosture): string {
    if (p === 'dual-era-discovery-pinned-ssrf-clean') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'legacy-2025-initialize-compat-watch' ||
      p === 'auditing-mcp-dual-era-discovery'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpDualEraDiscoveryPosture): string {
    if (!isZh) return p;
    if (p === 'dual-era-discovery-pinned-ssrf-clean') {
      return 'MCP 双纪元协议固定且 CIMD 零 SSRF';
    }
    if (p === 'legacy-2025-initialize-compat-watch') {
      return '2025-11-25 有状态握手兼容观察';
    }
    if (p === 'auditing-mcp-dual-era-discovery') {
      return 'MCP 2025/2026 双纪元握手与 CIMD 审计中';
    }
    return '协议降级回退或 CIMD 内网 SSRF 已阻断';
  }

  function verdictBadgeClass(v: AiMcpDualEraDiscoveryVerdict): string {
    if (v === 'protocol-era-verified') return 'bg-success/15 text-success';
    if (v === 'legacy-compat-pinned-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleBlockPeers(): void {
    onBlockDowngradeAndSsrfPeers?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpDualEraProtocolDiscoveryGuardCard',
      value: 'mcp_dual_era_block_downgrade_or_cimd_ssrf',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handlePinEras(): void {
    onPinProtocolEraVersions?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpDualEraProtocolDiscoveryGuardCard',
      value: 'mcp_dual_era_pin_protocol_versions',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedDiscoveryPeers?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpDualEraProtocolDiscoveryGuardCard',
      value: 'mcp_dual_era_approve_verified_peers',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(peerId: string): void {
    onInspectDiscoveryPeer?.(peerId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpDualEraProtocolDiscoveryGuardCard',
      value: `mcp_dual_era_inspect_peer:${peerId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-dual-era-protocol-discovery-guard-card"
  data-testid="ai-mcp-dual-era-protocol-discovery-guard-card"
  data-posture={posture}
  data-connect-safe={summary.safeToConnectPeers}
  class={cn(
    'flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground',
    semantic.classes.root,
    className,
  )}
  style={[semantic.styles.root, style].filter(Boolean).join('; ') || undefined}
>
  <header
    class={cn(
      'flex flex-wrap items-center justify-between gap-2',
      semantic.classes.header,
    )}
    style={semantic.styles.header}
  >
    <div class="flex min-w-0 items-center gap-2">
      <Network class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {discoveryPolicyProfile} · httpsCimd={requireHttpsCimd}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-dual-era-posture-badge"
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
          aria-label={isZh
            ? '折叠或展开 MCP 双纪元协议审计列表'
            : 'Toggle MCP dual-era discovery audit list'}
          data-testid="mcp-dual-era-collapse-toggle"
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
    data-testid="mcp-dual-era-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已固定无状态对端' : 'Verified Stateless Peers'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-dual-era-verified-count"
      >
        {summary.verifiedEraCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '降级回退 / CIMD SSRF 阻断' : 'Downgrade / CIMD SSRF Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedDowngradeOrSsrfCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-dual-era-blocked-count"
      >
        {summary.blockedDowngradeOrSsrfCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '2025-11-25 兼容固定' : 'Pinned 2025-11-25 Compat'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.legacyCompatWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-dual-era-watch-count"
      >
        {summary.legacyCompatWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '2026-07-28 无状态发现' : '2026-07-28 server/discover'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-dual-era-stateless-count"
      >
        {summary.stateless2026PeerCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.peers)}
      style={semantic.styles.peers}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={peerFilter === tab}
            data-testid="mcp-dual-era-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              peerFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (peerFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visiblePeers as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-dual-era-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.peerServerQualifiedName} [pin={item.pinnedProtocolVersion} -> neg={item.negotiatedProtocolVersion}]
                </span>
                <span
                  class={cn(
                    'shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase',
                    verdictBadgeClass(item.verdict),
                  )}
                >
                  {item.verdict}
                </span>
              </div>
              <span class="font-mono text-[11px] text-muted-foreground">
                mode={item.handshakeMode} · cimd={item.clientIdMetadataUrl ?? 'none'} · downgrade={item.unpinnedDowngradeFallbackAttempted} · deprecatedRevRpc={item.deprecatedStatelessReverseRpcAttempted} · vector={item.threatVector}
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
    {#if onPinProtocolEraVersions}
      <button
        type="button"
        data-testid="mcp-dual-era-pin-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handlePinEras}
      >
        <LockKeyhole class="size-3.5" aria-hidden="true" />
        {isZh ? '锁定 MCP-Protocol-Version' : 'Pin Protocol Era Versions'}
      </button>
    {/if}

    {#if onBlockDowngradeAndSsrfPeers}
      <button
        type="button"
        data-testid="mcp-dual-era-block-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleBlockPeers}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '阻断降级 / CIMD SSRF 对端' : 'Block Downgrade & SSRF Peers'}
      </button>
    {/if}

    {#if onApproveVerifiedDiscoveryPeers}
      <button
        type="button"
        data-testid="mcp-dual-era-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行合规双纪元对端' : 'Approve Verified Discovery Peers'}
      </button>
    {/if}
  </footer>
</section>
