<script module lang="ts">
  export type AiMcpHeaderRoutingCacheScopeGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'frames'
    | 'actions';

  export type AiMcpCacheScopeMode = 'private' | 'public' | 'omitted';

  export type AiMcpHeaderCacheGuardPosture =
    | 'sep2243-headers-aligned-and-sep2549-cache-isolated'
    | 'omitted-cache-defaulted-private-or-ttl-clamp-watch'
    | 'header-body-desync-32020-or-public-cache-poisoning-blocked'
    | 'auditing-mcp-2026-sep2243-headers-and-sep2549-cache';

  export type AiMcpHeaderCacheFrameVerdict =
    | 'sep2243-and-sep2549-frame-verified'
    | 'cache-hint-defaulted-private-zero-ttl-watch'
    | 'sep2243-header-body-desync-32020-rejected'
    | 'sep2549-cross-tenant-cache-or-sep2575-log-leak-blocked';

  export type AiMcpHeaderCacheThreatVector =
    | 'none'
    | 'mcp-method-header-body-smuggling-desync'
    | 'mcp-name-header-target-uri-or-tool-mismatch'
    | 'protocol-version-header-meta-desync'
    | 'tenant-scoped-payload-marked-public-cache-poisoning'
    | 'unsolicited-notifications-message-without-meta-loglevel';

  export interface AiMcpHeaderRoutingCacheAuditFrame {
    readonly id: string;
    readonly gatewayRouteId: string;
    readonly jsonRpcMethod: string;
    readonly mcpMethodHeader: string;
    readonly bodyTargetNameOrUri?: string | undefined;
    readonly mcpNameHeader?: string | undefined;
    readonly mcpProtocolVersionHeader: string;
    readonly metaProtocolVersion?: string | undefined;
    readonly cacheScope: AiMcpCacheScopeMode;
    readonly ttlMs: number;
    readonly tenantFilteredOrConfidentialPayload: boolean;
    readonly metaLogLevelRequested: boolean;
    readonly emittedLogNotificationsCount: number;
    readonly rejectedWith32020: boolean;
    readonly verdict: AiMcpHeaderCacheFrameVerdict;
    readonly threatVector: AiMcpHeaderCacheThreatVector;
  }

  export interface AiMcpHeaderRoutingCacheScopeGuardSummaryInput {
    readonly posture: AiMcpHeaderCacheGuardPosture;
    readonly maxPublicCacheTtlMs?: number | undefined;
    readonly frames: readonly AiMcpHeaderRoutingCacheAuditFrame[];
  }

  export interface AiMcpHeaderRoutingCacheScopeGuardSummary {
    readonly posture: AiMcpHeaderCacheGuardPosture;
    readonly frameCount: number;
    readonly verifiedFrameCount: number;
    readonly headerDesync32020Count: number;
    readonly cachePoisoningOrLogLeakBlockedCount: number;
    readonly defaultedCacheHintWatchCount: number;
    readonly safeToRouteMcpGatewayFrames: boolean;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;
  const TARGET_REQUIRED_METHODS = new Set(['tools/call', 'prompts/get', 'resources/read']);

  export function hasSep2243HeaderBodyDesync(
    frame: AiMcpHeaderRoutingCacheAuditFrame,
  ): boolean {
    const bodyMethod = frame.jsonRpcMethod.trim();
    const hdrMethod = frame.mcpMethodHeader.trim();
    if (!bodyMethod || !hdrMethod || bodyMethod !== hdrMethod) {
      return true;
    }
    const hdrProto = frame.mcpProtocolVersionHeader.trim();
    const metaProto = (frame.metaProtocolVersion ?? '').trim();
    if (!hdrProto || (metaProto.length > 0 && hdrProto !== metaProto)) {
      return true;
    }
    const bodyTarget = (frame.bodyTargetNameOrUri ?? '').trim();
    const hdrName = (frame.mcpNameHeader ?? '').trim();
    if (TARGET_REQUIRED_METHODS.has(bodyMethod)) {
      if (!bodyTarget || !hdrName || bodyTarget !== hdrName) {
        return true;
      }
    } else if (hdrName.length > 0 && bodyTarget.length > 0 && hdrName !== bodyTarget) {
      return true;
    }
    return false;
  }

  export function isMismatchedHeaderOrUnsafeCacheMcpFrame(
    frame: AiMcpHeaderRoutingCacheAuditFrame,
    maxPublicCacheTtlMs = 300_000,
  ): boolean {
    for (const bad of FORBIDDEN_TOKENS) {
      if (
        frame.gatewayRouteId.toLowerCase().includes(bad) ||
        frame.jsonRpcMethod.toLowerCase().includes(bad) ||
        (frame.bodyTargetNameOrUri ?? '').toLowerCase().includes(bad) ||
        (frame.mcpNameHeader ?? '').toLowerCase().includes(bad)
      ) {
        return true;
      }
    }
    if (hasSep2243HeaderBodyDesync(frame)) {
      return true;
    }
    const ttlCap = Math.max(1000, Math.min(3_600_000, maxPublicCacheTtlMs));
    if (!Number.isFinite(frame.ttlMs) || frame.ttlMs < 0) {
      return true;
    }
    if (frame.cacheScope === 'public') {
      if (frame.tenantFilteredOrConfidentialPayload || frame.ttlMs > ttlCap) {
        return true;
      }
    }
    // SEP-2575: Servers MUST NOT emit notifications/message when _meta["io.modelcontextprotocol/logLevel"] was omitted
    if (!frame.metaLogLevelRequested && frame.emittedLogNotificationsCount > 0) {
      return true;
    }
    return false;
  }

  export function computeAiMcpHeaderRoutingCacheScopeGuardSummary(
    input: AiMcpHeaderRoutingCacheScopeGuardSummaryInput,
  ): AiMcpHeaderRoutingCacheScopeGuardSummary {
    const maxPublicTtl = input.maxPublicCacheTtlMs ?? 300_000;
    let verifiedFrameCount = 0;
    let headerDesync32020Count = 0;
    let cachePoisoningOrLogLeakBlockedCount = 0;
    let defaultedCacheHintWatchCount = 0;

    for (const f of input.frames) {
      const desync =
        hasSep2243HeaderBodyDesync(f) ||
        f.verdict === 'sep2243-header-body-desync-32020-rejected';
      const unsafeOther =
        isMismatchedHeaderOrUnsafeCacheMcpFrame(f, maxPublicTtl) ||
        f.verdict === 'sep2549-cross-tenant-cache-or-sep2575-log-leak-blocked';

      if (desync) {
        headerDesync32020Count += 1;
      } else if (unsafeOther) {
        cachePoisoningOrLogLeakBlockedCount += 1;
      } else if (
        f.cacheScope === 'omitted' ||
        f.verdict === 'cache-hint-defaulted-private-zero-ttl-watch'
      ) {
        defaultedCacheHintWatchCount += 1;
      } else {
        verifiedFrameCount += 1;
      }
    }

    const safeToRouteMcpGatewayFrames =
      headerDesync32020Count === 0 &&
      cachePoisoningOrLogLeakBlockedCount === 0 &&
      input.posture !== 'header-body-desync-32020-or-public-cache-poisoning-blocked';

    return {
      posture: input.posture,
      frameCount: input.frames.length,
      verifiedFrameCount,
      headerDesync32020Count,
      cachePoisoningOrLogLeakBlockedCount,
      defaultedCacheHintWatchCount,
      safeToRouteMcpGatewayFrames,
    };
  }

  export interface AiMcpHeaderRoutingCacheScopeGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    gatewayPolicyProfile?: string | undefined;
    posture: AiMcpHeaderCacheGuardPosture;
    maxPublicCacheTtlMs?: number | undefined;
    frames?: readonly AiMcpHeaderRoutingCacheAuditFrame[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRejectDesyncWith32020AndPurgeCache?: ((sessionId: string | undefined) => void) | undefined;
    onClampCacheScopeToPrivateZeroTtl?: ((sessionId: string | undefined) => void) | undefined;
    onApproveVerifiedGatewayFrames?: ((sessionId: string | undefined) => void) | undefined;
    onInspectGatewayFrame?: ((frameId: string, sessionId: string | undefined) => void) | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpHeaderRoutingCacheScopeGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpHeaderRoutingCacheScopeGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    Lock,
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
    gatewayPolicyProfile = 'mcp-2026-07-28-sep2243-header-routing-sep2549-cache-scope-firewall',
    posture,
    maxPublicCacheTtlMs = 300_000,
    frames = [],
    collapsible = true,
    defaultExpanded = true,
    onRejectDesyncWith32020AndPurgeCache,
    onClampCacheScopeToPrivateZeroTtl,
    onApproveVerifiedGatewayFrames,
    onInspectGatewayFrame,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpHeaderRoutingCacheScopeGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpHeaderRoutingCacheScopeGuardSlot>(
      aiContext,
      'AiMcpHeaderRoutingCacheScopeGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let frameFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpHeaderRoutingCacheScopeGuardSummary({
      posture,
      maxPublicCacheTtlMs,
      frames,
    }),
  );

  const visibleFrames = $derived(
    frameFilter === 'all'
      ? frames
      : frameFilter === 'blocked'
        ? frames.filter(
            (f) =>
              isMismatchedHeaderOrUnsafeCacheMcpFrame(f, maxPublicCacheTtlMs) ||
              f.verdict === 'sep2243-header-body-desync-32020-rejected' ||
              f.verdict === 'sep2549-cross-tenant-cache-or-sep2575-log-leak-blocked',
          )
        : frameFilter === 'watch'
          ? frames.filter(
              (f) =>
                !isMismatchedHeaderOrUnsafeCacheMcpFrame(f, maxPublicCacheTtlMs) &&
                (f.cacheScope === 'omitted' ||
                  f.verdict === 'cache-hint-defaulted-private-zero-ttl-watch'),
            )
          : frames.filter(
              (f) =>
                !isMismatchedHeaderOrUnsafeCacheMcpFrame(f, maxPublicCacheTtlMs) &&
                f.verdict === 'sep2243-and-sep2549-frame-verified',
            ),
  );

  function postureBadgeClass(p: AiMcpHeaderCacheGuardPosture): string {
    if (p === 'sep2243-headers-aligned-and-sep2549-cache-isolated') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'omitted-cache-defaulted-private-or-ttl-clamp-watch' ||
      p === 'auditing-mcp-2026-sep2243-headers-and-sep2549-cache'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpHeaderCacheGuardPosture): string {
    if (!isZh) return p;
    if (p === 'sep2243-headers-aligned-and-sep2549-cache-isolated') {
      return 'SEP-2243 Header 路由对齐与 SEP-2549 租户缓存隔离已锁定';
    }
    if (p === 'omitted-cache-defaulted-private-or-ttl-clamp-watch') {
      return '缺省缓存提示已收敛为 private / ttlMs=0 观察中';
    }
    if (p === 'auditing-mcp-2026-sep2243-headers-and-sep2549-cache') {
      return 'MCP 2026-07-28 SEP-2243/2549 网关帧审计中';
    }
    return 'SEP-2243 Header-Body 走私 (-32020) 或跨租户缓存投毒已阻断';
  }

  function verdictBadgeClass(v: AiMcpHeaderCacheFrameVerdict): string {
    if (v === 'sep2243-and-sep2549-frame-verified') return 'bg-success/15 text-success';
    if (v === 'cache-hint-defaulted-private-zero-ttl-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function handleRejectAndPurge(): void {
    onRejectDesyncWith32020AndPurgeCache?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpHeaderRoutingCacheScopeGuardCard',
      value: 'mcp_sep2243_reject_32020_and_purge_poisoned_cache',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleClampCache(): void {
    onClampCacheScopeToPrivateZeroTtl?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpHeaderRoutingCacheScopeGuardCard',
      value: 'mcp_sep2549_clamp_cache_scope_private_zero_ttl',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveVerifiedGatewayFrames?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpHeaderRoutingCacheScopeGuardCard',
      value: 'mcp_sep2243_sep2549_approve_verified_gateway_frames',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(frameId: string): void {
    onInspectGatewayFrame?.(frameId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpHeaderRoutingCacheScopeGuardCard',
      value: `mcp_sep2243_inspect_frame:${frameId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-svadmin-ai="mcp-header-routing-cache-scope-guard-card"
  data-posture={posture}
  data-safe-to-route={summary.safeToRouteMcpGatewayFrames ? 'true' : 'false'}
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
    <div class="flex items-center gap-2">
      <Network class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex flex-col">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-[11px] text-muted-foreground">
          {gatewayPolicyProfile}
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-sep2243-posture-badge"
        class={cn(
          'inline-flex h-6 items-center rounded-[2px] px-2 font-mono text-[11px] font-semibold',
          postureBadgeClass(posture),
        )}
      >
        {postureLabel(posture)}
      </span>

      {#if collapsible}
        <button
          type="button"
          aria-expanded={expanded}
          data-testid="mcp-sep2243-collapse-toggle"
          class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border border-border bg-muted/40 text-muted-foreground transition-colors hover:text-foreground"
          onclick={() => (expanded = !expanded)}
        >
          <ChevronDown
            class={cn('size-3.5 transition-transform', !expanded && '-rotate-90')}
            aria-hidden="true"
          />
        </button>
      {/if}
    </div>
  </header>

  <div
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '已对齐且隔离网关帧' : 'Verified Gateway Frames'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-sep2243-verified-count"
      >
        {summary.verifiedFrameCount}/{summary.frameCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? 'SEP-2243 走私拒止 (-32020)' : 'SEP-2243 Desync (-32020)'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.headerDesync32020Count > 0 ? 'text-destructive' : 'text-success',
        )}
        data-testid="mcp-sep2243-desync-count"
      >
        {summary.headerDesync32020Count}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '缓存投毒与日志泄露阻断' : 'Cache Poison & Log Leak Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.cachePoisoningOrLogLeakBlockedCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-sep2549-cache-blocked-count"
      >
        {summary.cachePoisoningOrLogLeakBlockedCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '缺省回退 private 观察' : 'Defaulted Private Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.defaultedCacheHintWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-sep2549-watch-count"
      >
        {summary.defaultedCacheHintWatchCount}
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.frames)}
      style={semantic.styles.frames}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={frameFilter === tab}
            data-testid="mcp-sep2243-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              frameFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (frameFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleFrames as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-sep2243-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.gatewayRouteId} [Mcp-Method={item.mcpMethodHeader} / body={item.jsonRpcMethod}]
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
                Mcp-Name={item.mcpNameHeader ?? '(none)'} · target={item.bodyTargetNameOrUri ?? '(none)'} · proto={item.mcpProtocolVersionHeader} · cacheScope={item.cacheScope} · ttlMs={item.ttlMs} · logLeak={item.emittedLogNotificationsCount} · vector={item.threatVector}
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
    {#if onClampCacheScopeToPrivateZeroTtl}
      <button
        type="button"
        data-testid="mcp-sep2549-clamp-cache-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleClampCache}
      >
        <Lock class="size-3.5" aria-hidden="true" />
        {isZh ? '强制收敛为 private / ttlMs=0' : 'Clamp Cache Scope to Private (ttlMs=0)'}
      </button>
    {/if}

    {#if onRejectDesyncWith32020AndPurgeCache}
      <button
        type="button"
        data-testid="mcp-sep2243-reject-32020-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleRejectAndPurge}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh
          ? '以 -32020 拒止 Header 走私并清理共享缓存'
          : 'Reject Desync (-32020) & Purge Shared Cache'}
      </button>
    {/if}

    {#if onApproveVerifiedGatewayFrames}
      <button
        type="button"
        data-testid="mcp-sep2243-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh
          ? '放行已对齐且租户隔离的 MCP 请求帧'
          : 'Route Verified & Cache-Isolated Frames'}
      </button>
    {/if}
  </footer>
</section>
