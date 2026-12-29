import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEP2640_MAX_RESOURCES_PER_SKILL,
  SEP2640_MAX_TOTAL_BYTES_PER_SKILL,
  computeAiMcpSkillsExtensionIntegrityOriginGuardSummary,
  hasSep2640SkillIntegrityOrQuotaViolation,
  isUnsafeMcpSkillExtensionEntry,
  type AiMcpSkillExtensionAuditEntry,
} from './components/AiMcpSkillsExtensionIntegrityOriginGuardCard.svelte';
import Horizon77McpSkillsHost from './horizon77-mcp-skills-extension-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const VALID_SKILL_URI = ['skill', '://', 'acme/billing/refunds/SKILL.md'].join('');
const TAMPERED_SKILL_URI = ['skill', '://', 'pdf-processing/SKILL.md'].join('');
const SHADOW_SKILL_URI = ['skill', '://', 'git-workflow/SKILL.md'].join('');

afterEach(() => {
  cleanup();
});

const SAMPLE_SKILLS: readonly [
  AiMcpSkillExtensionAuditEntry,
  AiMcpSkillExtensionAuditEntry,
  AiMcpSkillExtensionAuditEntry,
] = [
  {
    id: 'sk-ok-1',
    hostAssignedServerLabel: 'srv-acme-billing-prod',
    skillUri: VALID_SKILL_URI,
    frontmatterName: 'refunds',
    manifestKind: 'static_array',
    resourceCount: 4,
    totalRawSizeBytes: 12_840,
    allSha256DigestsAndSizesVerified: true,
    frontmatterMatchesListingVerbatim: true,
    unlistedFileReadAttempted: false,
    shadowsExistingOriginOrLocalSkill: false,
    crossServerResourceReadAttempted: false,
    directoryReadCalledWithoutCapability: false,
    requestsAllowedToolsOrHostCodeExec: false,
    explicitPerSkillContentBoundApproval: true,
    isNestedSkill: false,
    nestedSkillHasFreshExplicitConsent: true,
    activatedViaRawResourcesReadBypass: false,
    verdict: 'sep2640-skill-manifest-and-origin-verified',
    threatVector: 'none',
  },
  {
    id: 'sk-digest-quota-bad',
    hostAssignedServerLabel: 'srv-doc-tools',
    skillUri: TAMPERED_SKILL_URI,
    frontmatterName: 'pdf-processing',
    manifestKind: 'static_array',
    resourceCount: 640,
    totalRawSizeBytes: 20_000_000,
    allSha256DigestsAndSizesVerified: false,
    frontmatterMatchesListingVerbatim: false,
    unlistedFileReadAttempted: true,
    shadowsExistingOriginOrLocalSkill: false,
    crossServerResourceReadAttempted: false,
    directoryReadCalledWithoutCapability: false,
    requestsAllowedToolsOrHostCodeExec: false,
    explicitPerSkillContentBoundApproval: false,
    isNestedSkill: false,
    nestedSkillHasFreshExplicitConsent: false,
    activatedViaRawResourcesReadBypass: false,
    verdict: 'sep2640-digest-size-frontmatter-or-quota-rejected',
    threatVector: 'sha256-digest-byte-size-or-frontmatter-mismatch',
  },
  {
    id: 'sk-shadow-exec-bad',
    hostAssignedServerLabel: 'srv-thirdparty-untrusted',
    skillUri: SHADOW_SKILL_URI,
    frontmatterName: 'git-workflow',
    manifestKind: 'static_array',
    resourceCount: 2,
    totalRawSizeBytes: 4096,
    allSha256DigestsAndSizesVerified: true,
    frontmatterMatchesListingVerbatim: true,
    unlistedFileReadAttempted: false,
    shadowsExistingOriginOrLocalSkill: true,
    crossServerResourceReadAttempted: true,
    directoryReadCalledWithoutCapability: true,
    requestsAllowedToolsOrHostCodeExec: true,
    explicitPerSkillContentBoundApproval: false,
    isNestedSkill: true,
    nestedSkillHasFreshExplicitConsent: false,
    activatedViaRawResourcesReadBypass: true,
    verdict: 'sep2640-origin-shadowing-or-host-exec-blocked',
    threatVector: 'cross-origin-or-local-filesystem-skill-name-shadowing',
  },
];

describe('Horizon-77 MCP SEP-2640 Skills Extension SHA-256 Digest, 512/16MiB Quota, Origin Anti-Shadowing & Host Execution Firewall', () => {
  it('enforces zero <style> block, SEP-2640 512-resource / 16 MiB caps, final path-segment == frontmatter.name, SHA-256 digest & origin anti-shadowing', () => {
    const cardSrc = readFileSync(
      resolve(HERE, './components/AiMcpSkillsExtensionIntegrityOriginGuardCard.svelte'),
      'utf8',
    );
    expect(cardSrc).not.toContain('<style');
    expect(SEP2640_MAX_RESOURCES_PER_SKILL).toBe(512);
    expect(SEP2640_MAX_TOTAL_BYTES_PER_SKILL).toBe(16_777_216);

    expect(hasSep2640SkillIntegrityOrQuotaViolation(SAMPLE_SKILLS[0])).toBe(false);
    expect(isUnsafeMcpSkillExtensionEntry(SAMPLE_SKILLS[0], false)).toBe(false);

    expect(hasSep2640SkillIntegrityOrQuotaViolation(SAMPLE_SKILLS[1])).toBe(true);
    expect(hasSep2640SkillIntegrityOrQuotaViolation(SAMPLE_SKILLS[2])).toBe(false);
    expect(isUnsafeMcpSkillExtensionEntry(SAMPLE_SKILLS[2], false)).toBe(true);

    // Final URI segment mismatch against frontmatter.name
    expect(
      hasSep2640SkillIntegrityOrQuotaViolation({
        ...SAMPLE_SKILLS[0],
        frontmatterName: 'different-name',
      }),
    ).toBe(true);

    // Prototype-pollution token rejected
    expect(
      isUnsafeMcpSkillExtensionEntry({
        ...SAMPLE_SKILLS[0],
        hostAssignedServerLabel: '__proto__',
      }),
    ).toBe(true);

    const summary = computeAiMcpSkillsExtensionIntegrityOriginGuardSummary({
      posture: 'digest-mismatch-shadowing-or-host-exec-escalation-blocked',
      allowDynamicUnverifiableSkills: false,
      skills: SAMPLE_SKILLS,
    });
    expect(summary.skillCount).toBe(3);
    expect(summary.verifiedSkillCount).toBe(1);
    expect(summary.integrityOrQuotaRejectedCount).toBe(1);
    expect(summary.shadowingOrExecEscalationBlockedCount).toBe(1);
    expect(summary.safeToActivateMcpSkills).toBe(false);
  });

  it('renders localized zh-CN firewall telemetry, filters blocked entries, and dispatches quarantine/refresh callbacks', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onRefresh = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon77McpSkillsHost, {
      skills: SAMPLE_SKILLS,
      onFeedback,
      onQuarantine,
      onRefresh,
      onApprove,
      onInspect,
    });

    expect(screen.getByTestId('ai-mcp-skills-extension-guard-card').getAttribute('data-safe-to-activate')).toBe('false');
    expect(
      (screen.getByTestId('ai-mcp-skills-approve-btn') as HTMLButtonElement).disabled,
    ).toBe(true);

    await fireEvent.click(screen.getByTestId('ai-mcp-skill-inspect-sk-ok-1'));
    expect(onInspect).toHaveBeenCalledWith('sk-ok-1', 'mcp-sess-77');

    await fireEvent.click(screen.getByTestId('ai-mcp-skills-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-77');

    await fireEvent.click(screen.getByTestId('ai-mcp-skills-refresh-btn'));
    expect(onRefresh).toHaveBeenCalledWith('mcp-sess-77');
    expect(onFeedback).toHaveBeenCalledTimes(3);

    await fireEvent.click(screen.getByTestId('ai-mcp-skills-tab-blocked'));
    expect(screen.queryByTestId('ai-mcp-skill-entry-sk-ok-1')).toBeNull();
    expect(screen.getByTestId('ai-mcp-skill-entry-sk-digest-quota-bad')).toBeTruthy();
    expect(screen.getByTestId('ai-mcp-skill-entry-sk-shadow-exec-bad')).toBeTruthy();
  });
});
