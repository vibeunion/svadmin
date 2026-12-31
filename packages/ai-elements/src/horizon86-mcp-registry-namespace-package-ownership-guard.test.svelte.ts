import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_NPM_PACKAGE_NAME_FIELD,
  MCP_OCI_SERVER_NAME_LABEL_KEY,
  MCP_REGISTRY_MIN_FAIL_CLOSED_VERSION,
  MCP_REGISTRY_WELL_KNOWN_AUTH_PATH,
  MCP_WELL_KNOWN_DISCOVERY_PATH,
  computeAiMcpRegistryNamespaceOwnershipGuardSummary,
  hasPackageOwnershipOrFailOpenRegistryViolation,
  hasSafT1004NamespaceOr4TupleImpersonationViolation,
  isRegistryVersionFailClosedCompliant,
  isUnloggedRekorTransparencyOrMutableTagWatch,
  isValidReverseDnsMcpNamespace,
  type AiMcpRegistryNamespaceOwnershipAuditEntry,
} from './components/AiMcpRegistryNamespacePackageOwnershipGuardCard.svelte';
import Horizon86McpRegistryHost from './horizon86-mcp-registry-namespace-package-ownership-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpRegistryNamespaceOwnershipAuditEntry,
  AiMcpRegistryNamespaceOwnershipAuditEntry,
  AiMcpRegistryNamespaceOwnershipAuditEntry,
  AiMcpRegistryNamespaceOwnershipAuditEntry,
] = [
  {
    id: 'ok-4tuple-verified',
    reverseDnsNamespace: 'org.apache.amoro/lakehouse-optimizer-mcp',
    registryVersion: '1.7.9',
    packageRegistryType: 'oci',
    packageIdentifier: 'ghcr.io/apache/amoro-mcp@sha256:9f86d08',
    wellKnownNamespaceProofVerified: true,
    allowlistMatchedStrictlyBy4Tuple: true,
    ociServerNameLabelOrNpmMcpNameMatches: true,
    pinnedImmutableSha256Digest: true,
    registryVerificationStatus: 'verified',
    endpointMatchesExpectedTlsSanIdentity: true,
    hasRekorTransparencyLogProvenance: true,
    usesMutableFloatingSemverTagAlongsideDigest: false,
    verdict: 'namespace-verified-digest-pinned-and-4tuple-bound',
    threatVector: 'none',
  },
  {
    id: 'watch-missing-rekor',
    reverseDnsNamespace: 'sh.volcano.scheduling/hypernode-gang-mcp',
    registryVersion: '1.8.0',
    packageRegistryType: 'npm',
    packageIdentifier: '@volcano-sh/mcp-hypernode@1.11.0',
    wellKnownNamespaceProofVerified: true,
    allowlistMatchedStrictlyBy4Tuple: true,
    ociServerNameLabelOrNpmMcpNameMatches: true,
    pinnedImmutableSha256Digest: true,
    registryVerificationStatus: 'verified',
    endpointMatchesExpectedTlsSanIdentity: true,
    hasRekorTransparencyLogProvenance: false,
    usesMutableFloatingSemverTagAlongsideDigest: true,
    verdict: 'unlogged-rekor-transparency-or-tag-drift-watch',
    threatVector: 'missing-rekor-transparency-provenance',
  },
  {
    id: 'block-saf-t1004-collision',
    reverseDnsNamespace: 'kvrocks-official-lookalike',
    registryVersion: '1.7.9',
    packageRegistryType: 'npm',
    packageIdentifier: 'kvrocks-mcp-helper@0.1.0',
    wellKnownNamespaceProofVerified: false,
    allowlistMatchedStrictlyBy4Tuple: false,
    ociServerNameLabelOrNpmMcpNameMatches: true,
    pinnedImmutableSha256Digest: true,
    registryVerificationStatus: 'verified',
    endpointMatchesExpectedTlsSanIdentity: false,
    hasRekorTransparencyLogProvenance: false,
    usesMutableFloatingSemverTagAlongsideDigest: false,
    verdict: 'saf-t1004-namespace-or-display-name-impersonation-blocked',
    threatVector: 'saf-t1004-serverinfo-name-only-allowlist-collision',
  },
  {
    id: 'block-fail-open-skipped',
    reverseDnsNamespace: 'com.greptime.mito2/region-puffin-mcp',
    registryVersion: '1.7.8',
    packageRegistryType: 'oci',
    packageIdentifier: 'docker.io/untrusted/greptime-mcp:latest',
    wellKnownNamespaceProofVerified: true,
    allowlistMatchedStrictlyBy4Tuple: true,
    ociServerNameLabelOrNpmMcpNameMatches: false,
    pinnedImmutableSha256Digest: false,
    registryVerificationStatus: 'skipped',
    endpointMatchesExpectedTlsSanIdentity: true,
    hasRekorTransparencyLogProvenance: false,
    usesMutableFloatingSemverTagAlongsideDigest: true,
    verdict: 'package-ownership-or-fail-open-registry-blocked',
    threatVector: 'registry-429-timeout-fail-open-skipped-bypass',
  },
];

describe('Horizon-86 AiMcpRegistryNamespacePackageOwnershipGuardCard', () => {
  it('enforces zero-<style> Tailwind v4 contract and pure SAF-T1004 / Registry 1.7.9+ fail-closed evaluators', () => {
    const src = readFileSync(
      resolve(
        HERE,
        './components/AiMcpRegistryNamespacePackageOwnershipGuardCard.svelte',
      ),
      'utf8',
    );
    expect(src).not.toContain('<style');
    expect(MCP_REGISTRY_MIN_FAIL_CLOSED_VERSION).toBe('1.7.9');
    expect(MCP_REGISTRY_WELL_KNOWN_AUTH_PATH).toBe(
      '/.well-known/mcp-registry-auth',
    );
    expect(MCP_WELL_KNOWN_DISCOVERY_PATH).toBe('/.well-known/mcp.json');
    expect(MCP_OCI_SERVER_NAME_LABEL_KEY).toBe(
      'io.modelcontextprotocol.server.name',
    );
    expect(MCP_NPM_PACKAGE_NAME_FIELD).toBe('mcpName');

    expect(
      isValidReverseDnsMcpNamespace('org.apache.kvrocks/cluster-mcp'),
    ).toBe(true);
    expect(isValidReverseDnsMcpNamespace('bare-unscoped-name')).toBe(false);
    expect(isRegistryVersionFailClosedCompliant('1.7.9')).toBe(true);
    expect(isRegistryVersionFailClosedCompliant('1.8.0')).toBe(true);
    expect(isRegistryVersionFailClosedCompliant('1.7.8')).toBe(false);

    expect(
      hasSafT1004NamespaceOr4TupleImpersonationViolation(SAMPLE_ENTRIES[0]),
    ).toBe(false);
    expect(
      hasSafT1004NamespaceOr4TupleImpersonationViolation(SAMPLE_ENTRIES[2]),
    ).toBe(true);
    expect(
      hasPackageOwnershipOrFailOpenRegistryViolation(SAMPLE_ENTRIES[0]),
    ).toBe(false);
    expect(
      hasPackageOwnershipOrFailOpenRegistryViolation(SAMPLE_ENTRIES[3]),
    ).toBe(true);
    expect(
      isUnloggedRekorTransparencyOrMutableTagWatch(SAMPLE_ENTRIES[1]),
    ).toBe(true);

    const summary = computeAiMcpRegistryNamespaceOwnershipGuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary).toEqual({
      posture: 'saf-t1004-impersonation-or-fail-open-registry-blocked',
      totalEntries: 4,
      verifiedEntryCount: 1,
      transparencyOrTagWatchCount: 1,
      namespaceOrAllowlistImpersonationCount: 1,
      packageOwnershipOrFailOpenViolationCount: 1,
      safeToInstallAndConnectMcpServers: false,
    });
  });

  it('renders interactive tabs, blocks approval when SAF-T1004 or fail-open violations exist, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onEnforcePin = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon86McpRegistryHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onQuarantine,
      onEnforcePin,
      onApprove,
      onInspect,
    });

    const card = screen.getByTestId(
      'ai-mcp-registry-namespace-package-ownership-guard-card',
    );
    expect(card.getAttribute('data-safe-to-install')).toBe('false');

    const approveBtn = screen.getByTestId(
      'approve-verified-mcp-registry-servers-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId(
        'inspect-mcp-registry-ownership-entry-block-saf-t1004-collision',
      ),
    );
    expect(onInspect).toHaveBeenCalledWith(
      'block-saf-t1004-collision',
      'mcp-sess-86',
    );

    await fireEvent.click(
      screen.getByTestId('quarantine-mcp-impersonated-packages-btn'),
    );
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-86');

    await fireEvent.click(
      screen.getByTestId('enforce-mcp-registry-fail-closed-4tuple-btn'),
    );
    expect(onEnforcePin).toHaveBeenCalledWith('mcp-sess-86');

    await fireEvent.click(screen.getByRole('tab', { name: 'verified' }));
    expect(
      screen.queryByTestId(
        'inspect-mcp-registry-ownership-entry-block-saf-t1004-collision',
      ),
    ).toBeNull();
    expect(
      screen.getByTestId(
        'inspect-mcp-registry-ownership-entry-ok-4tuple-verified',
      ),
    ).toBeTruthy();
    expect(onFeedback).toHaveBeenCalled();
  });
});
