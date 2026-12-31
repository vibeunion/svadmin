<script module lang="ts">
  export type AiMcpSkillsExtensionIntegrityOriginGuardSlot =
    | 'root'
    | 'header'
    | 'summary'
    | 'skills'
    | 'actions';

  export type AiMcpSkillResourcesManifestKind = 'static_array' | 'dynamic' | 'missing_invalid';

  export type AiMcpSkillsExtensionGuardPosture =
    | 'sep2640-sha256-origin-scoped-and-consent-bound-verified'
    | 'dynamic-unverifiable-or-nested-fresh-consent-watch'
    | 'digest-mismatch-shadowing-or-host-exec-escalation-blocked'
    | 'auditing-mcp-2026-sep2640-skills-extension';

  export type AiMcpSkillExtensionEntryVerdict =
    | 'sep2640-skill-manifest-and-origin-verified'
    | 'dynamic-manifest-or-pending-nested-consent-watch'
    | 'sep2640-digest-size-frontmatter-or-quota-rejected'
    | 'sep2640-origin-shadowing-or-host-exec-blocked';

  export type AiMcpSkillExtensionThreatVector =
    | 'none'
    | 'sha256-digest-byte-size-or-frontmatter-mismatch'
    | 'skill-quota-exceeds-512-resources-or-16mib-cap'
    | 'cross-origin-or-local-filesystem-skill-name-shadowing'
    | 'cross-server-confused-deputy-resource-or-ungated-dir-read'
    | 'unapproved-allowed-tools-host-exec-or-raw-read-activation';

  export const SEP2640_MAX_RESOURCES_PER_SKILL = 512;
  export const SEP2640_MAX_TOTAL_BYTES_PER_SKILL = 16_777_216; // 16 MiB

  export interface AiMcpSkillExtensionAuditEntry {
    readonly id: string;
    readonly hostAssignedServerLabel: string;
    readonly skillUri: string;
    readonly frontmatterName: string;
    readonly manifestKind: AiMcpSkillResourcesManifestKind;
    readonly resourceCount: number;
    readonly totalRawSizeBytes: number;
    readonly allSha256DigestsAndSizesVerified: boolean;
    readonly frontmatterMatchesListingVerbatim: boolean;
    readonly unlistedFileReadAttempted: boolean;
    readonly shadowsExistingOriginOrLocalSkill: boolean;
    readonly crossServerResourceReadAttempted: boolean;
    readonly directoryReadCalledWithoutCapability: boolean;
    readonly requestsAllowedToolsOrHostCodeExec: boolean;
    readonly explicitPerSkillContentBoundApproval: boolean;
    readonly isNestedSkill: boolean;
    readonly nestedSkillHasFreshExplicitConsent: boolean;
    readonly activatedViaRawResourcesReadBypass: boolean;
    readonly verdict: AiMcpSkillExtensionEntryVerdict;
    readonly threatVector: AiMcpSkillExtensionThreatVector;
  }

  export interface AiMcpSkillsExtensionIntegrityOriginGuardSummaryInput {
    readonly posture: AiMcpSkillsExtensionGuardPosture;
    readonly allowDynamicUnverifiableSkills?: boolean | undefined;
    readonly skills: readonly AiMcpSkillExtensionAuditEntry[];
  }

  export interface AiMcpSkillsExtensionIntegrityOriginGuardSummary {
    readonly posture: AiMcpSkillsExtensionGuardPosture;
    readonly skillCount: number;
    readonly verifiedSkillCount: number;
    readonly integrityOrQuotaRejectedCount: number;
    readonly shadowingOrExecEscalationBlockedCount: number;
    readonly dynamicOrNestedConsentWatchCount: number;
    readonly safeToActivateMcpSkills: boolean;
  }

  const FORBIDDEN_TOKENS = ['__proto__', 'constructor', 'prototype'] as const;

  function extractFinalSkillPathSegment(skillUri: string): string {
    const trimmed = skillUri.trim();
    if (!trimmed.endsWith('/SKILL.md')) return '';
    const withoutFile = trimmed.slice(0, -'/SKILL.md'.length);
    const schemeIdx = withoutFile.indexOf('://');
    const pathBody = schemeIdx >= 0 ? withoutFile.slice(schemeIdx + 3) : withoutFile;
    if (!pathBody || pathBody.endsWith('/')) return '';
    const segments = pathBody.split('/').filter((s) => s.length > 0);
    return segments.at(-1) ?? '';
  }

  export function hasSep2640SkillIntegrityOrQuotaViolation(
    entry: AiMcpSkillExtensionAuditEntry,
  ): boolean {
    const finalSeg = extractFinalSkillPathSegment(entry.skillUri);
    const fmName = entry.frontmatterName.trim();
    if (!finalSeg || !fmName || finalSeg !== fmName) {
      return true;
    }
    if (entry.manifestKind === 'missing_invalid') {
      return true;
    }
    if (
      !Number.isInteger(entry.resourceCount) ||
      entry.resourceCount < 0 ||
      entry.resourceCount > SEP2640_MAX_RESOURCES_PER_SKILL ||
      !Number.isFinite(entry.totalRawSizeBytes) ||
      entry.totalRawSizeBytes < 0 ||
      entry.totalRawSizeBytes > SEP2640_MAX_TOTAL_BYTES_PER_SKILL
    ) {
      return true;
    }
    if (!entry.frontmatterMatchesListingVerbatim || entry.unlistedFileReadAttempted) {
      return true;
    }
    if (entry.manifestKind === 'static_array') {
      if (entry.resourceCount === 0 || !entry.allSha256DigestsAndSizesVerified) {
        return true;
      }
    }
    return false;
  }

  export function isUnsafeMcpSkillExtensionEntry(
    entry: AiMcpSkillExtensionAuditEntry,
    allowDynamicUnverifiableSkills = false,
  ): boolean {
    for (const bad of FORBIDDEN_TOKENS) {
      if (
        entry.hostAssignedServerLabel.toLowerCase().includes(bad) ||
        entry.skillUri.toLowerCase().includes(bad) ||
        entry.frontmatterName.toLowerCase().includes(bad)
      ) {
        return true;
      }
    }
    if (!entry.hostAssignedServerLabel.trim()) {
      return true;
    }
    if (hasSep2640SkillIntegrityOrQuotaViolation(entry)) {
      return true;
    }
    if (
      entry.shadowsExistingOriginOrLocalSkill ||
      entry.crossServerResourceReadAttempted ||
      entry.directoryReadCalledWithoutCapability ||
      entry.activatedViaRawResourcesReadBypass
    ) {
      return true;
    }
    if (
      entry.requestsAllowedToolsOrHostCodeExec &&
      (!entry.explicitPerSkillContentBoundApproval || entry.manifestKind === 'dynamic')
    ) {
      return true;
    }
    if (entry.isNestedSkill && !entry.nestedSkillHasFreshExplicitConsent) {
      return true;
    }
    if (entry.manifestKind === 'dynamic' && !allowDynamicUnverifiableSkills) {
      return true;
    }
    return false;
  }

  export function computeAiMcpSkillsExtensionIntegrityOriginGuardSummary(
    input: AiMcpSkillsExtensionIntegrityOriginGuardSummaryInput,
  ): AiMcpSkillsExtensionIntegrityOriginGuardSummary {
    const allowDynamic = input.allowDynamicUnverifiableSkills ?? false;
    let verifiedSkillCount = 0;
    let integrityOrQuotaRejectedCount = 0;
    let shadowingOrExecEscalationBlockedCount = 0;
    let dynamicOrNestedConsentWatchCount = 0;

    for (const s of input.skills) {
      const integrityBad =
        hasSep2640SkillIntegrityOrQuotaViolation(s) ||
        s.verdict === 'sep2640-digest-size-frontmatter-or-quota-rejected';
      const securityBad =
        isUnsafeMcpSkillExtensionEntry(s, allowDynamic) ||
        s.verdict === 'sep2640-origin-shadowing-or-host-exec-blocked';

      if (integrityBad) {
        integrityOrQuotaRejectedCount += 1;
      } else if (securityBad) {
        shadowingOrExecEscalationBlockedCount += 1;
      } else if (
        s.manifestKind === 'dynamic' ||
        s.verdict === 'dynamic-manifest-or-pending-nested-consent-watch'
      ) {
        dynamicOrNestedConsentWatchCount += 1;
      } else {
        verifiedSkillCount += 1;
      }
    }

    const safeToActivateMcpSkills =
      integrityOrQuotaRejectedCount === 0 &&
      shadowingOrExecEscalationBlockedCount === 0 &&
      input.posture !== 'digest-mismatch-shadowing-or-host-exec-escalation-blocked';

    return {
      posture: input.posture,
      skillCount: input.skills.length,
      verifiedSkillCount,
      integrityOrQuotaRejectedCount,
      shadowingOrExecEscalationBlockedCount,
      dynamicOrNestedConsentWatchCount,
      safeToActivateMcpSkills,
    };
  }
</script>

<script lang="ts">
  import { useAIProviderContext } from '../ai-provider-context.js';

  export interface AiMcpSkillsExtensionIntegrityOriginGuardCardProps {
    sessionId?: string | undefined;
    title?: string | undefined;
    skillsPolicyProfile?: string | undefined;
    posture?: AiMcpSkillsExtensionGuardPosture | undefined;
    allowDynamicUnverifiableSkills?: boolean | undefined;
    skills: readonly AiMcpSkillExtensionAuditEntry[];
    class?: string | undefined;
    classes?: Partial<Record<AiMcpSkillsExtensionIntegrityOriginGuardSlot, string>> | undefined;
    onQuarantineTamperedOrShadowingSkills?: ((sessionId: string | undefined) => void) | undefined;
    onRevokeStaleDigestAndRefreshSkillsGet?: ((sessionId: string | undefined) => void) | undefined;
    onApproveVerifiedOriginScopedSkills?: ((sessionId: string | undefined) => void) | undefined;
    onInspectSkillEntry?:
      | ((skillId: string, sessionId: string | undefined) => void)
      | undefined;
  }

  let {
    sessionId,
    title,
    skillsPolicyProfile = 'mcp-2026-sep2640-sha256-origin-namespace-strict',
    posture = 'auditing-mcp-2026-sep2640-skills-extension',
    allowDynamicUnverifiableSkills = false,
    skills,
    class: className = '',
    classes = {},
    onQuarantineTamperedOrShadowingSkills,
    onRevokeStaleDigestAndRefreshSkillsGet,
    onApproveVerifiedOriginScopedSkills,
    onInspectSkillEntry,
  }: AiMcpSkillsExtensionIntegrityOriginGuardCardProps = $props();

  const aiCtx = useAIProviderContext();
  const isZh = $derived(aiCtx.locale.toLowerCase().startsWith('zh'));

  const summary = $derived(
    computeAiMcpSkillsExtensionIntegrityOriginGuardSummary({
      posture,
      allowDynamicUnverifiableSkills,
      skills,
    }),
  );

  let activeTab = $state<'all' | 'blocked' | 'verified'>('all');

  const visibleSkills = $derived(
    activeTab === 'all'
      ? skills
      : activeTab === 'blocked'
        ? skills.filter(
            (s) =>
              hasSep2640SkillIntegrityOrQuotaViolation(s) ||
              isUnsafeMcpSkillExtensionEntry(s, allowDynamicUnverifiableSkills) ||
              s.verdict === 'sep2640-digest-size-frontmatter-or-quota-rejected' ||
              s.verdict === 'sep2640-origin-shadowing-or-host-exec-blocked',
          )
        : skills.filter((s) => s.verdict === 'sep2640-skill-manifest-and-origin-verified'),
  );

  function emitTelemetry(action: string, extra?: { readonly skillId?: string | undefined }): void {
    const targetId = extra?.skillId ?? sessionId;
    aiCtx.telemetry?.onFeedback?.({
      component: 'AiMcpSkillsExtensionIntegrityOriginGuardCard',
      value: action,
      ...(targetId !== undefined ? { targetId } : {}),
    });
  }

  function posturePillClass(p: AiMcpSkillsExtensionGuardPosture): string {
    if (p === 'sep2640-sha256-origin-scoped-and-consent-bound-verified') {
      return 'bg-success/15 text-success border-success/30';
    }
    if (p === 'dynamic-unverifiable-or-nested-fresh-consent-watch') {
      return 'bg-warning/15 text-warning border-warning/30';
    }
    if (p === 'digest-mismatch-shadowing-or-host-exec-escalation-blocked') {
      return 'bg-destructive/15 text-destructive border-destructive/30';
    }
    return 'bg-info/15 text-info border-info/30';
  }

  function verdictBadgeClass(v: AiMcpSkillExtensionEntryVerdict): string {
    if (v === 'sep2640-skill-manifest-and-origin-verified') return 'bg-success/15 text-success';
    if (v === 'dynamic-manifest-or-pending-nested-consent-watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }
</script>

<section
  data-svadmin-ai="mcp-skills-extension-integrity-origin-guard-card"
  data-testid="ai-mcp-skills-extension-guard-card"
  data-posture={summary.posture}
  data-safe-to-activate={summary.safeToActivateMcpSkills ? 'true' : 'false'}
  class="svadmin-ai min-w-0 flex flex-col gap-3 rounded-md border border-border bg-card p-4 text-card-foreground {classes.root ?? ''} {className}"
>
  <header class="flex flex-wrap items-start justify-between gap-2 {classes.header ?? ''}">
    <div class="flex min-w-0 flex-col gap-1">
      <h3 class="m-0 text-sm font-semibold text-foreground">
        {title ??
          (isZh
            ? 'MCP SEP-2640 Skills 扩展 SHA-256 摘要、源命名空间反遮蔽与宿主执行授权防火墙'
            : 'MCP SEP-2640 Skills Extension SHA-256 Digest, Origin Anti-Shadowing & Host Execution Firewall')}
      </h3>
      <p class="m-0 font-mono text-xs text-muted-foreground">
        profile={skillsPolicyProfile} · cap=512 files / 16 MiB · dynamicAllowed={String(allowDynamicUnverifiableSkills)}
      </p>
    </div>
    <span
      data-testid="ai-mcp-skills-extension-posture-pill"
      class="inline-flex items-center rounded-[2px] border px-2 py-0.5 font-mono text-[11px] font-semibold uppercase {posturePillClass(summary.posture)}"
    >
      {summary.posture}
    </span>
  </header>

  <div
    data-testid="ai-mcp-skills-extension-summary-grid"
    class="grid grid-cols-2 gap-2 sm:grid-cols-4 {classes.summary ?? ''}"
  >
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '已校验技能' : 'Verified Skills'}</div>
      <div class="font-mono text-sm font-semibold text-success">
        {summary.verifiedSkillCount}/{summary.skillCount}
      </div>
    </div>
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '摘要/配额拒绝' : 'Digest / Quota Rejected'}</div>
      <div class="font-mono text-sm font-semibold text-destructive">
        {summary.integrityOrQuotaRejectedCount}
      </div>
    </div>
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '同名遮蔽/越权拦截' : 'Shadowing / Exec Blocked'}</div>
      <div class="font-mono text-sm font-semibold text-destructive">
        {summary.shadowingOrExecEscalationBlockedCount}
      </div>
    </div>
    <div class="rounded-[2px] border border-border bg-muted/30 p-2">
      <div class="text-[11px] text-muted-foreground">{isZh ? '动态/嵌套观察' : 'Dynamic / Nested Watch'}</div>
      <div class="font-mono text-sm font-semibold text-warning">
        {summary.dynamicOrNestedConsentWatchCount}
      </div>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-1.5" role="tablist">
    {#each ['all', 'blocked', 'verified'] as const as tab (tab)}
      <button
        type="button"
        role="tab"
        aria-selected={activeTab === tab}
        data-testid="ai-mcp-skills-tab-{tab}"
        class="h-6 cursor-pointer rounded-[2px] border px-2.5 font-mono text-[11px] uppercase {activeTab === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/35 text-muted-foreground'}"
        onclick={() => {
          activeTab = tab;
        }}
      >
        {tab}
      </button>
    {/each}
  </div>

  <ul class="m-0 flex list-none flex-col gap-2 p-0 {classes.skills ?? ''}">
    {#each visibleSkills as entry (entry.id)}
      <li
        data-testid="ai-mcp-skill-entry-{entry.id}"
        class="flex flex-col gap-1.5 rounded-[2px] border border-border bg-muted/20 p-2.5 text-xs"
      >
        <div class="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            data-testid="ai-mcp-skill-inspect-{entry.id}"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-semibold text-foreground hover:text-primary"
            onclick={() => {
              emitTelemetry('inspect-skill-entry', { skillId: entry.id });
              onInspectSkillEntry?.(entry.id, sessionId);
            }}
          >
            [{entry.hostAssignedServerLabel}] {entry.skillUri} (name={entry.frontmatterName})
          </button>
          <span
            class="rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-medium uppercase {verdictBadgeClass(entry.verdict)}"
          >
            {entry.verdict}
          </span>
        </div>
        <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] text-muted-foreground">
          <span>manifest={entry.manifestKind}</span>
          <span>files={entry.resourceCount}/512</span>
          <span>bytes={entry.totalRawSizeBytes}</span>
          <span>sha256Ok={String(entry.allSha256DigestsAndSizesVerified)}</span>
          <span>threat={entry.threatVector}</span>
        </div>
      </li>
    {/each}
  </ul>

  <footer class="flex flex-wrap items-center justify-end gap-2 pt-1 {classes.actions ?? ''}">
    <button
      type="button"
      data-testid="ai-mcp-skills-quarantine-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-destructive/40 bg-destructive/12 px-2.5 text-xs font-medium text-destructive hover:bg-destructive/20"
      onclick={() => {
        emitTelemetry('quarantine-tampered-or-shadowing-skills');
        onQuarantineTamperedOrShadowingSkills?.(sessionId);
      }}
    >
      {isZh ? '隔离篡改/同名遮蔽技能' : 'Quarantine Tampered / Shadowing Skills'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-skills-refresh-btn"
      class="h-7 cursor-pointer rounded-[2px] border border-warning/40 bg-warning/12 px-2.5 text-xs font-medium text-warning hover:bg-warning/20"
      onclick={() => {
        emitTelemetry('revoke-stale-approval-and-refresh-skills-get');
        onRevokeStaleDigestAndRefreshSkillsGet?.(sessionId);
      }}
    >
      {isZh ? '吊销旧授权并刷新 skills/get' : 'Revoke Approval & Refresh skills/get'}
    </button>
    <button
      type="button"
      data-testid="ai-mcp-skills-approve-btn"
      disabled={!summary.safeToActivateMcpSkills}
      class="h-7 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:cursor-not-allowed disabled:opacity-50"
      onclick={() => {
        emitTelemetry('approve-verified-origin-scoped-skills');
        onApproveVerifiedOriginScopedSkills?.(sessionId);
      }}
    >
      {isZh ? '放行已校验源绑定技能' : 'Approve Verified Origin-Scoped Skills'}
    </button>
  </footer>
</section>
