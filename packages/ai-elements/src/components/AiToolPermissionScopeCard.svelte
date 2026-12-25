<script module lang="ts">
  export type AiToolPermissionSemanticSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'grants'
    | 'actions';

  export type AiToolResourceDomain =
    | 'filesystem'
    | 'network-egress'
    | 'database-sql'
    | 'secrets-vault'
    | 'shell-exec';

  export type AiToolAccessLevel =
    | 'read-only'
    | 'scoped-write'
    | 'unrestricted-admin';

  export type AiToolPermissionPosture =
    | 'least-privilege'
    | 'over-privileged'
    | 'unapproved-escalation'
    | 'revoked';

  export interface AiToolCapabilityGrant {
    readonly id: string;
    readonly toolName: string;
    readonly resourceDomain: AiToolResourceDomain;
    readonly accessLevel: AiToolAccessLevel;
    readonly scopePattern: string;
    readonly approvalRequired: boolean;
    readonly invokedCount: number;
    readonly escalatedViolation: boolean;
    readonly ttlRemainingSeconds: number;
  }

  export interface AiToolPermissionSummaryInput {
    readonly posture: AiToolPermissionPosture;
    readonly grants?: readonly AiToolCapabilityGrant[] | undefined;
  }

  export interface AiToolPermissionSummary {
    readonly posture: AiToolPermissionPosture;
    readonly totalGrants: number;
    readonly readOnlyCount: number;
    readonly writeCapableCount: number;
    readonly unrestrictedAdminCount: number;
    readonly escalatedViolationCount: number;
    readonly leastPrivilegePercent: number;
    readonly totalInvocations: number;
    readonly zeroTrustCompliant: boolean;
  }

  export function computeAiToolPermissionSummary(
    input: AiToolPermissionSummaryInput,
  ): AiToolPermissionSummary {
    const grants = input.grants ?? [];
    let readOnlyCount = 0;
    let writeCapableCount = 0;
    let unrestrictedAdminCount = 0;
    let escalatedViolationCount = 0;
    let compliantCount = 0;
    let totalInvocations = 0;

    for (const g of grants) {
      if (g.accessLevel === 'read-only') {
        readOnlyCount += 1;
      } else {
        writeCapableCount += 1;
        if (g.accessLevel === 'unrestricted-admin') {
          unrestrictedAdminCount += 1;
        }
      }

      if (g.escalatedViolation) {
        escalatedViolationCount += 1;
      }

      const isBounded =
        !g.escalatedViolation &&
        (g.accessLevel === 'read-only' ||
          (g.accessLevel === 'scoped-write' && g.approvalRequired));
      if (isBounded) {
        compliantCount += 1;
      }

      totalInvocations += Math.max(0, Math.trunc(g.invokedCount));
    }

    const leastPrivilegePercent =
      grants.length > 0
        ? Number(((compliantCount / grants.length) * 100).toFixed(1))
        : 100;

    return {
      posture: input.posture,
      totalGrants: grants.length,
      readOnlyCount,
      writeCapableCount,
      unrestrictedAdminCount,
      escalatedViolationCount,
      leastPrivilegePercent,
      totalInvocations,
      zeroTrustCompliant:
        escalatedViolationCount === 0 &&
        unrestrictedAdminCount === 0 &&
        input.posture === 'least-privilege',
    };
  }

  export interface AiToolPermissionScopeCardProps {
    sessionId?: string | undefined;
    title: string;
    agentRole?: string | undefined;
    posture: AiToolPermissionPosture;
    grants?: readonly AiToolCapabilityGrant[] | undefined;
    collapsible?: boolean | undefined;
    defaultExpanded?: boolean | undefined;
    onRevokeEscalation?: ((sessionId: string | undefined) => void) | undefined;
    onDowngradeReadOnly?: ((sessionId: string | undefined) => void) | undefined;
    onExportPolicyManifest?: ((sessionId: string | undefined) => void) | undefined;
    onInspectGrant?: ((grantId: string, sessionId: string | undefined) => void) | undefined;
    classNames?: Partial<Readonly<Record<AiToolPermissionSemanticSlot, string>>> | undefined;
    styles?: Partial<Readonly<Record<AiToolPermissionSemanticSlot, string>>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
  }
</script>

<script lang="ts">
  import { ChevronDown, Download, KeyRound, Lock, ShieldOff } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { resolveAISemanticContext, useAIProviderContext } from '../ai-provider-context.js';
  import { cn } from '../utils.js';

  let {
    sessionId,
    title,
    agentRole = 'autonomous-ops-agent',
    posture,
    grants = [],
    collapsible = true,
    defaultExpanded = true,
    onRevokeEscalation,
    onDowngradeReadOnly,
    onExportPolicyManifest,
    onInspectGrant,
    classNames,
    styles,
    class: className = '',
    style,
  }: AiToolPermissionScopeCardProps = $props();

  const aiContext = useAIProviderContext();
  const semantic = $derived(
    resolveAISemanticContext<AiToolPermissionSemanticSlot>(
      aiContext,
      'AiToolPermissionScopeCard',
      classNames,
      styles,
    ),
  );
  const isZh = $derived(aiContext.locale === 'zh-CN');

  let expanded = $state(untrack(() => defaultExpanded));
  let grantFilter = $state<'all' | 'escalated' | 'write-capable'>('all');

  const summary = $derived(
    computeAiToolPermissionSummary({
      posture,
      grants,
    }),
  );

  const visibleGrants = $derived(
    grantFilter === 'all'
      ? grants
      : grantFilter === 'escalated'
        ? grants.filter((g) => g.escalatedViolation || g.accessLevel === 'unrestricted-admin')
        : grants.filter((g) => g.accessLevel !== 'read-only'),
  );

  function postureBadgeClass(p: AiToolPermissionPosture): string {
    if (p === 'least-privilege') return 'bg-success/15 text-success';
    if (p === 'over-privileged') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function postureLabel(p: AiToolPermissionPosture): string {
    if (!isZh) return p;
    if (p === 'least-privilege') return '最小权限合规';
    if (p === 'over-privileged') return '权限范围偏宽';
    if (p === 'unapproved-escalation') return '未授权越权告警';
    return '已吊销会话授权';
  }

  function accessBadgeClass(level: AiToolAccessLevel, escalated: boolean): string {
    if (escalated || level === 'unrestricted-admin') return 'bg-destructive/15 text-destructive';
    if (level === 'scoped-write') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function handleRevokeEscalation(): void {
    onRevokeEscalation?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolPermissionScopeCard',
      value: 'perm_revoke_escalation',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleDowngradeReadOnly(): void {
    onDowngradeReadOnly?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolPermissionScopeCard',
      value: 'perm_downgrade_read_only',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleExport(): void {
    onExportPolicyManifest?.(sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolPermissionScopeCard',
      value: 'perm_export_policy_manifest',
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
    });
  }

  function handleInspectGrant(grantId: string): void {
    onInspectGrant?.(grantId, sessionId);
    aiContext.telemetry.onFeedback?.({
      component: 'AiToolPermissionScopeCard',
      value: `perm_inspect_grant:${grantId}`,
      ...(sessionId !== undefined ? { targetId: sessionId } : {}),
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
  data-svadmin-component="AiToolPermissionScopeCard"
  data-slot="tool-permission-root"
  data-perm-role={agentRole}
  data-perm-posture={posture}
  data-testid="ai-tool-permission-scope-card"
>
  <header
    class={cn('flex flex-wrap items-start justify-between gap-2', semantic.classes['header'])}
    style={semantic.styles['header']}
    data-slot="tool-permission-header"
  >
    <div class="flex min-w-0 flex-1 items-center gap-2">
      <KeyRound
        class={cn(
          'size-4 shrink-0',
          !summary.zeroTrustCompliant ? 'text-destructive' : 'text-primary',
        )}
        aria-hidden="true"
      />
      <div class="flex flex-wrap items-center gap-1.5">
        <h4 class="m-0 truncate text-sm font-semibold text-foreground">{title}</h4>
        {#if agentRole}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
            {agentRole}
          </code>
        {/if}
        <span
          data-testid="ai-perm-posture-badge"
          class={cn(
            'rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
            postureBadgeClass(posture),
          )}
        >
          {postureLabel(posture)}
        </span>
      </div>
    </div>

    {#if collapsible}
      <button
        type="button"
        aria-expanded={expanded}
        aria-label={expanded
          ? (isZh ? '收起工具最小权限矩阵卡片' : 'Collapse AI tool permission scope card')
          : (isZh ? '展开工具最小权限矩阵卡片' : 'Expand AI tool permission scope card')}
        data-testid="ai-perm-toggle"
        class="inline-flex size-6 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        onclick={() => {
          expanded = !expanded;
        }}
      >
        <ChevronDown
          class={cn('size-4 transition-transform', !expanded && '-rotate-90')}
          aria-hidden="true"
        />
      </button>
    {/if}
  </header>

  {#if expanded}
    <div
      class={cn(
        'grid grid-cols-2 gap-2 rounded-md border border-border bg-muted/35 p-2.5 sm:grid-cols-4',
        semantic.classes['summary'],
      )}
      style={semantic.styles['summary']}
      data-slot="tool-permission-summary"
      data-testid="ai-perm-summary"
    >
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '只读受限授权' : 'Read-Only Grants'}</span>
        <span data-testid="ai-perm-read-only-count" class="font-mono text-sm font-semibold tabular-nums text-success">
          {summary.readOnlyCount}/{summary.totalGrants}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '越权违规数' : 'Escalated Violations'}</span>
        <span
          data-testid="ai-perm-escalated-count"
          class={cn(
            'font-mono text-sm font-semibold tabular-nums',
            summary.escalatedViolationCount === 0 ? 'text-success' : 'text-destructive',
          )}
        >
          {summary.escalatedViolationCount}
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '最小权限覆盖率' : 'Least-Privilege %'}</span>
        <span data-testid="ai-perm-least-privilege-pct" class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.leastPrivilegePercent}%
        </span>
      </div>
      <div class="flex flex-col gap-0.5">
        <span class="text-[11px] text-muted-foreground">{isZh ? '工具调用总次数' : 'Total Invocations'}</span>
        <span class="font-mono text-sm font-semibold tabular-nums text-foreground">
          {summary.totalInvocations}
        </span>
      </div>
    </div>

    <div
      class={cn('flex flex-col gap-2', semantic.classes['grants'])}
      style={semantic.styles['grants']}
      data-slot="tool-permission-grants"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <span class="text-xs font-medium text-muted-foreground">
          {isZh ? `MCP / 工具能力授权范围 (${visibleGrants.length}/${grants.length})` : `MCP & Tool Capability Grants (${visibleGrants.length}/${grants.length})`}
        </span>
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label={isZh ? '工具权限筛选' : 'Tool permission filter'}>
          {#each [
            { key: 'all', label: isZh ? '全部' : 'All' },
            { key: 'escalated', label: isZh ? '越权 / 高危' : 'Escalated' },
            { key: 'write-capable', label: isZh ? '可写权限' : 'Write-Capable' },
          ] as tab (tab.key)}
            <button
              type="button"
              role="tab"
              aria-selected={grantFilter === tab.key}
              data-testid="ai-perm-filter-{tab.key}"
              class={cn(
                'cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium transition-colors',
                grantFilter === tab.key
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:text-foreground',
              )}
              onclick={() => {
                grantFilter = tab.key as 'all' | 'escalated' | 'write-capable';
              }}
            >
              {tab.label}
            </button>
          {/each}
        </div>
      </div>

      <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
        {#each visibleGrants as g (g.id)}
          <li>
            <button
              type="button"
              disabled={!onInspectGrant}
              data-testid="ai-perm-grant-{g.id}"
              class={cn(
                'flex w-full flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-background px-2.5 py-2 text-start text-xs transition-colors',
                onInspectGrant ? 'cursor-pointer hover:border-primary/60' : 'cursor-default',
              )}
              onclick={() => handleInspectGrant(g.id)}
            >
              <div class="flex min-w-0 flex-wrap items-center gap-1.5">
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                  {g.resourceDomain}
                </code>
                <span class="font-mono text-xs font-semibold text-foreground">{g.toolName}</span>
                <span class="rounded-[2px] bg-muted/70 px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                  {g.scopePattern}
                </span>
              </div>
              <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
                <span class="text-muted-foreground">
                  {g.invokedCount} calls · {g.approvalRequired ? 'HITL gated' : 'auto'} · TTL {g.ttlRemainingSeconds}s
                </span>
                <span class={cn('rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase', accessBadgeClass(g.accessLevel, g.escalatedViolation))}>
                  {g.escalatedViolation ? `${g.accessLevel} · ESCALATED` : g.accessLevel}
                </span>
              </div>
            </button>
          </li>
        {/each}
      </ul>
    </div>

    {#if onRevokeEscalation || onDowngradeReadOnly || onExportPolicyManifest}
      <footer
        class={cn('flex flex-wrap items-center justify-end gap-2 border-t border-border pt-2.5', semantic.classes['actions'])}
        style={semantic.styles['actions']}
        data-slot="tool-permission-actions"
      >
        {#if onExportPolicyManifest}
          <button
            type="button"
            data-testid="ai-perm-export-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleExport}
          >
            <Download class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '导出授权清单' : 'Export Policy Manifest'}</span>
          </button>
        {/if}
        {#if onDowngradeReadOnly && summary.writeCapableCount > 0}
          <button
            type="button"
            data-testid="ai-perm-downgrade-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-muted px-2.5 text-xs font-medium text-foreground transition-colors hover:text-primary"
            onclick={handleDowngradeReadOnly}
          >
            <Lock class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '降级为只读沙箱' : 'Downgrade to Read-Only'}</span>
          </button>
        {/if}
        {#if onRevokeEscalation}
          <button
            type="button"
            data-testid="ai-perm-revoke-btn"
            class="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[2px] border-0 bg-destructive px-2.5 text-xs font-medium text-destructive-foreground transition-opacity hover:opacity-90"
            onclick={handleRevokeEscalation}
          >
            <ShieldOff class="size-3.5" aria-hidden="true" />
            <span>{isZh ? '吊销越权令牌' : 'Revoke Escalated Grants'}</span>
          </button>
        {/if}
      </footer>
    {/if}
  {/if}
</section>
