<script module lang="ts">
  export type AiMcpOauthResourceAudienceGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'bindings'
    | 'actions';

  export type AiMcpOauthPkceState =
    | 's256-verified'
    | 'plain-downgrade-risk'
    | 'missing-pkce-challenge';

  export type AiMcpOauthThreatVector =
    | 'rfc8707-audience-bound-s256-no-passthrough'
    | 'token-exchange-rfc8693-or-ttl-rotation-watch'
    | 'confused-deputy-upstream-token-passthrough'
    | 'rfc8707-resource-audience-mismatch-or-pkce-downgrade';

  export type AiMcpOauthGuardVerdict =
    | 'oauth-audience-verified'
    | 'requires-token-exchange-or-ttl-trim'
    | 'upstream-passthrough-rejected'
    | 'audience-or-pkce-blocked';

  export type AiMcpOauthResourcePosture =
    | 'oauth-resource-audience-verified'
    | 'token-exchange-or-pkce-upgrade-pending'
    | 'confused-deputy-passthrough-or-aud-mismatch-blocked'
    | 'auditing-mcp-oauth-resource-bindings';

  export interface AiMcpOauthResourceBindingAuditItem {
    readonly id: string;
    readonly mcpResourceUri: string;
    readonly tokenAudienceMatchesResource: boolean;
    readonly rfc9728MetadataPinned: boolean;
    readonly pkceState: AiMcpOauthPkceState;
    readonly upstreamPassthroughBlocked: boolean;
    readonly tokenTtlSec: number;
    readonly threatVector: AiMcpOauthThreatVector;
    readonly verdict: AiMcpOauthGuardVerdict;
  }

  export interface AiMcpOauthResourceAudienceGuardSummaryInput {
    readonly posture: AiMcpOauthResourcePosture;
    readonly maxAllowedTokenTtlSec?: number | undefined;
    readonly bindings?: readonly AiMcpOauthResourceBindingAuditItem[] | undefined;
  }

  export interface AiMcpOauthResourceAudienceGuardSummary {
    readonly posture: AiMcpOauthResourcePosture;
    readonly bindingCount: number;
    readonly verifiedBindingCount: number;
    readonly exchangeOrTtlWatchCount: number;
    readonly blockedAudienceOrPassthroughCount: number;
    readonly maxObservedTtlSec: number;
    readonly safeToAcceptBearerToken: boolean;
  }

  export function isUnsafeOauthResourceTokenBinding(
    item: Pick<
      AiMcpOauthResourceBindingAuditItem,
      | 'tokenAudienceMatchesResource'
      | 'rfc9728MetadataPinned'
      | 'pkceState'
      | 'upstreamPassthroughBlocked'
      | 'tokenTtlSec'
    >,
    maxAllowedTokenTtlSec = 900,
  ): boolean {
    return (
      !item.tokenAudienceMatchesResource ||
      !item.rfc9728MetadataPinned ||
      item.pkceState !== 's256-verified' ||
      !item.upstreamPassthroughBlocked ||
      item.tokenTtlSec <= 0 ||
      item.tokenTtlSec > maxAllowedTokenTtlSec * 4
    );
  }

  export function computeAiMcpOauthResourceAudienceGuardSummary(
    input: AiMcpOauthResourceAudienceGuardSummaryInput,
  ): AiMcpOauthResourceAudienceGuardSummary {
    const bindings = input.bindings ?? [];
    const maxTtl = input.maxAllowedTokenTtlSec ?? 900;

    let verifiedBindingCount = 0;
    let exchangeOrTtlWatchCount = 0;
    let blockedAudienceOrPassthroughCount = 0;
    let maxObservedTtlSec = 0;

    for (const b of bindings) {
      if (b.tokenTtlSec > maxObservedTtlSec) {
        maxObservedTtlSec = b.tokenTtlSec;
      }
      const unsafe = isUnsafeOauthResourceTokenBinding(b, maxTtl);

      if (
        unsafe ||
        b.verdict === 'upstream-passthrough-rejected' ||
        b.verdict === 'audience-or-pkce-blocked' ||
        b.threatVector === 'confused-deputy-upstream-token-passthrough' ||
        b.threatVector ===
          'rfc8707-resource-audience-mismatch-or-pkce-downgrade'
      ) {
        blockedAudienceOrPassthroughCount += 1;
      } else if (
        b.tokenTtlSec > maxTtl ||
        b.verdict === 'requires-token-exchange-or-ttl-trim' ||
        b.threatVector === 'token-exchange-rfc8693-or-ttl-rotation-watch'
      ) {
        exchangeOrTtlWatchCount += 1;
      } else {
        verifiedBindingCount += 1;
      }
    }

    return {
      posture: input.posture,
      bindingCount: bindings.length,
      verifiedBindingCount,
      exchangeOrTtlWatchCount,
      blockedAudienceOrPassthroughCount,
      maxObservedTtlSec,
      safeToAcceptBearerToken:
        blockedAudienceOrPassthroughCount === 0 &&
        exchangeOrTtlWatchCount === 0 &&
        input.posture === 'oauth-resource-audience-verified',
    };
  }

  export interface AiMcpOauthResourceAudienceGuardCardProps {
    sessionId?: string | undefined;
    title: string;
    oauthPolicyProfile?: string | undefined;
    posture: AiMcpOauthResourcePosture;
    maxAllowedTokenTtlSec?: number | undefined;
    bindings?: readonly AiMcpOauthResourceBindingAuditItem[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRevokeMismatchedTokens?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onEnforceRfc8707ResourceBinding?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onApproveAudienceBoundTokens?:
      | ((sessionId: string | undefined) => void)
      | undefined;
    onInspectTokenBinding?:
      | ((bindingId: string, sessionId: string | undefined) => void)
      | undefined;
    classNames?:
      | Partial<Readonly<Record<AiMcpOauthResourceAudienceGuardSlot, string>>>
      | undefined;
    styles?:
      | Partial<Readonly<Record<AiMcpOauthResourceAudienceGuardSlot, string>>>
      | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import {
    ChevronDown,
    KeyRound,
    Lock,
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
    oauthPolicyProfile = 'mcp-2025-11-25-oauth21-rfc9728-rfc8707-s256-no-passthrough',
    posture,
    maxAllowedTokenTtlSec = 900,
    bindings = [],
    collapsible = true,
    defaultExpanded = true,
    onRevokeMismatchedTokens,
    onEnforceRfc8707ResourceBinding,
    onApproveAudienceBoundTokens,
    onInspectTokenBinding,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiMcpOauthResourceAudienceGuardCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiMcpOauthResourceAudienceGuardSlot>(
      aiContext,
      'AiMcpOauthResourceAudienceGuardCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let bindingFilter = $state<'all' | 'blocked' | 'watch' | 'verified'>('all');

  const summary = $derived(
    computeAiMcpOauthResourceAudienceGuardSummary({
      posture,
      maxAllowedTokenTtlSec,
      bindings,
    }),
  );

  const visibleBindings = $derived(
    bindingFilter === 'all'
      ? bindings
      : bindingFilter === 'blocked'
        ? bindings.filter(
            (b) =>
              isUnsafeOauthResourceTokenBinding(b, maxAllowedTokenTtlSec) ||
              b.verdict === 'upstream-passthrough-rejected' ||
              b.verdict === 'audience-or-pkce-blocked',
          )
        : bindingFilter === 'watch'
          ? bindings.filter(
              (b) =>
                b.verdict === 'requires-token-exchange-or-ttl-trim' ||
                (!isUnsafeOauthResourceTokenBinding(b, maxAllowedTokenTtlSec) &&
                  b.tokenTtlSec > maxAllowedTokenTtlSec),
            )
          : bindings.filter((b) => b.verdict === 'oauth-audience-verified'),
  );

  function postureBadgeClass(p: AiMcpOauthResourcePosture): string {
    if (p === 'oauth-resource-audience-verified') {
      return 'bg-success/15 text-success';
    }
    if (
      p === 'token-exchange-or-pkce-upgrade-pending' ||
      p === 'auditing-mcp-oauth-resource-bindings'
    ) {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiMcpOauthResourcePosture): string {
    if (!isZh) return p;
    if (p === 'oauth-resource-audience-verified') {
      return 'OAuth 2.1 RFC 8707 资源受众已核验';
    }
    if (p === 'token-exchange-or-pkce-upgrade-pending') {
      return '令牌交换或 PKCE S256 升级待确认';
    }
    if (p === 'auditing-mcp-oauth-resource-bindings') {
      return 'MCP OAuth 2.1 受保护资源绑定审计中';
    }
    return '糊涂代理人令牌透传或受众失配已拦截';
  }

  function verdictBadgeClass(v: AiMcpOauthGuardVerdict): string {
    if (v === 'oauth-audience-verified') return 'bg-success/15 text-success';
    if (v === 'requires-token-exchange-or-ttl-trim') {
      return 'bg-warning/15 text-warning';
    }
    return 'bg-destructive/15 text-destructive';
  }

  function handleRevoke(): void {
    onRevokeMismatchedTokens?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpOauthResourceAudienceGuardCard',
      value: 'mcp_oauth_revoke_mismatched_tokens',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleEnforce(): void {
    onEnforceRfc8707ResourceBinding?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpOauthResourceAudienceGuardCard',
      value: 'mcp_oauth_enforce_rfc8707_binding',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleApprove(): void {
    onApproveAudienceBoundTokens?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpOauthResourceAudienceGuardCard',
      value: 'mcp_oauth_approve_audience_bound',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspect(bindingId: string): void {
    onInspectTokenBinding?.(bindingId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiMcpOauthResourceAudienceGuardCard',
      value: `mcp_oauth_inspect:${bindingId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }
</script>

<section
  data-slot="ai-mcp-oauth-resource-audience-guard-card"
  data-testid="ai-mcp-oauth-resource-audience-guard-card"
  data-posture={posture}
  data-bearer-safe={summary.safeToAcceptBearerToken}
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
      <KeyRound class="size-4 shrink-0 text-primary" aria-hidden="true" />
      <div class="flex min-w-0 flex-col">
        <h3 class="m-0 truncate text-sm font-semibold text-foreground">
          {title}
        </h3>
        <span class="font-mono text-xs text-muted-foreground">
          {oauthPolicyProfile} · maxTTL {maxAllowedTokenTtlSec}s
        </span>
      </div>
    </div>

    <div class="flex items-center gap-2">
      <span
        data-testid="mcp-oauth-resource-posture-badge"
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
          aria-label={isZh ? '折叠或展开 OAuth 资源受众绑定列表' : 'Toggle OAuth resource bindings'}
          data-testid="mcp-oauth-resource-collapse-toggle"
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
    data-testid="mcp-oauth-resource-summary-grid"
    class={cn(
      'grid grid-cols-2 gap-2 sm:grid-cols-4',
      semantic.classes.summary,
    )}
    style={semantic.styles.summary}
  >
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '受众已绑定令牌' : 'Audience-Bound Tokens'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-oauth-resource-verified-count"
      >
        {summary.verifiedBindingCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '受众失配 / 透传拦截' : 'Aud / Passthrough Blocked'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.blockedAudienceOrPassthroughCount > 0
            ? 'text-destructive'
            : 'text-success',
        )}
        data-testid="mcp-oauth-resource-blocked-count"
      >
        {summary.blockedAudienceOrPassthroughCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '令牌交换 / TTL 预警' : 'Exchange / TTL Watch'}
      </span>
      <span
        class={cn(
          'font-mono text-sm font-semibold',
          summary.exchangeOrTtlWatchCount > 0 ? 'text-warning' : 'text-success',
        )}
        data-testid="mcp-oauth-resource-watch-count"
      >
        {summary.exchangeOrTtlWatchCount}
      </span>
    </div>
    <div class="flex flex-col rounded-[2px] border border-border bg-muted/30 p-2">
      <span class="text-[11px] text-muted-foreground">
        {isZh ? '最长令牌有效期' : 'Max Observed TTL'}
      </span>
      <span
        class="font-mono text-sm font-semibold text-foreground"
        data-testid="mcp-oauth-resource-max-ttl"
      >
        {summary.maxObservedTtlSec}s
      </span>
    </div>
  </div>

  {#if expanded}
    <div
      class={cn('flex flex-col gap-2', semantic.classes.bindings)}
      style={semantic.styles.bindings}
    >
      <div class="flex flex-wrap items-center gap-1.5" role="tablist">
        {#each ['all', 'blocked', 'watch', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={bindingFilter === tab}
            data-testid="mcp-oauth-resource-tab-{tab}"
            class={cn(
              'h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase transition-colors',
              bindingFilter === tab
                ? 'border-primary bg-primary/12 text-primary'
                : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground',
            )}
            onclick={() => (bindingFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleBindings as item (item.id)}
          <li>
            <button
              type="button"
              data-testid="mcp-oauth-resource-item-{item.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border border-border bg-background px-3 py-2 text-start transition-colors hover:border-primary/60 hover:bg-muted/30"
              onclick={() => handleInspect(item.id)}
            >
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="font-mono text-xs font-medium text-foreground">
                  {item.mcpResourceUri} [{item.pkceState}]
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
                audMatch={item.tokenAudienceMatchesResource} · rfc9728={item.rfc9728MetadataPinned} · noPassthrough={item.upstreamPassthroughBlocked} · ttl={item.tokenTtlSec}s · vector={item.threatVector}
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
    {#if onEnforceRfc8707ResourceBinding}
      <button
        type="button"
        data-testid="mcp-oauth-resource-enforce-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-border bg-muted/40 px-2.5 text-xs font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
        onclick={handleEnforce}
      >
        <Lock class="size-3.5" aria-hidden="true" />
        {isZh ? '强制 RFC 8707 资源绑定' : 'Enforce RFC 8707 Binding'}
      </button>
    {/if}

    {#if onRevokeMismatchedTokens}
      <button
        type="button"
        data-testid="mcp-oauth-resource-revoke-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-destructive/40 bg-destructive/10 px-2.5 text-xs font-medium text-destructive transition-colors hover:bg-destructive/20"
        onclick={handleRevoke}
      >
        <ShieldAlert class="size-3.5" aria-hidden="true" />
        {isZh ? '吊销失配 / 透传令牌' : 'Revoke Mismatched Tokens'}
      </button>
    {/if}

    {#if onApproveAudienceBoundTokens}
      <button
        type="button"
        data-testid="mcp-oauth-resource-approve-btn"
        class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border border-primary bg-primary px-3 text-xs font-medium text-primary-foreground transition-opacity"
        onclick={handleApprove}
      >
        <ShieldCheck class="size-3.5" aria-hidden="true" />
        {isZh ? '放行受众绑定令牌' : 'Approve Audience-Bound Tokens'}
      </button>
    {/if}
  </footer>
</section>
