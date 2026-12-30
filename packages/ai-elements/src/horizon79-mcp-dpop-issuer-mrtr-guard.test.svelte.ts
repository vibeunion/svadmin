import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEP1932_MAX_DPOP_IAT_SKEW_SECONDS,
  computeAiMcpDpopProofIssuerMixupMrtrGuardSummary,
  hasSep1932DpopProofOrDowngradeViolation,
  isUnsafeMcpIssuerMixupOrMrtrStateEntry,
  type AiMcpDpopIssuerMrtrAuditEntry,
} from './components/AiMcpDpopProofIssuerMixupMrtrGuardCard.svelte';
import Horizon79McpDpopHost from './horizon79-mcp-dpop-issuer-mrtr-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpDpopIssuerMrtrAuditEntry,
  AiMcpDpopIssuerMrtrAuditEntry,
  AiMcpDpopIssuerMrtrAuditEntry,
] = [
  {
    id: 'dpop-ok-1',
    serverResourceUri: 'https://mcp.acme.internal/v1/ledger',
    methodOrToolName: 'tools/call:transfer_funds',
    authorizationScheme: 'DPoP',
    tokenIsDpopBoundCnfJkt: true,
    dpopProofTypIsDpopJwt: true,
    dpopSigningAlg: 'ES256',
    cnfJktMatchesProofPublicJwk: true,
    athMatchesAccessTokenSha256: true,
    htmAndHtuMatchObservedRequest: true,
    iatSkewSeconds: 12,
    jtiIsFreshNonReplayed: true,
    requiresServerDpopNonceRetry: false,
    authResponseIssMatchesDiscoveredAsIssuer: true,
    mrtrResultType: 'complete',
    mrtrRequestStateCryptographicallyBound: true,
    usesRemovedStatefulElicitationCompleteNotification: false,
    verdict: 'sep1932-dpop-sep2468-iss-and-sep2322-mrtr-verified',
    threatVector: 'none',
  },
  {
    id: 'dpop-bearer-downgrade-bad',
    serverResourceUri: 'https://mcp.acme.internal/v1/secrets',
    methodOrToolName: 'resources/read:vault_key',
    authorizationScheme: 'Bearer',
    tokenIsDpopBoundCnfJkt: true,
    dpopProofTypIsDpopJwt: false,
    dpopSigningAlg: 'HS256',
    cnfJktMatchesProofPublicJwk: false,
    athMatchesAccessTokenSha256: false,
    htmAndHtuMatchObservedRequest: true,
    iatSkewSeconds: 740,
    jtiIsFreshNonReplayed: false,
    requiresServerDpopNonceRetry: false,
    authResponseIssMatchesDiscoveredAsIssuer: true,
    mrtrResultType: 'complete',
    mrtrRequestStateCryptographicallyBound: true,
    usesRemovedStatefulElicitationCompleteNotification: false,
    verdict: 'sep1932-dpop-proof-or-bearer-downgrade-rejected',
    threatVector: 'dpop-bound-token-presented-as-bearer-downgrade',
  },
  {
    id: 'iss-mixup-mrtr-bad',
    serverResourceUri: 'https://mcp.partner.example/v1/payments',
    methodOrToolName: 'tools/call:confirm_wire',
    authorizationScheme: 'DPoP',
    tokenIsDpopBoundCnfJkt: true,
    dpopProofTypIsDpopJwt: true,
    dpopSigningAlg: 'EdDSA',
    cnfJktMatchesProofPublicJwk: true,
    athMatchesAccessTokenSha256: true,
    htmAndHtuMatchObservedRequest: true,
    iatSkewSeconds: 8,
    jtiIsFreshNonReplayed: true,
    requiresServerDpopNonceRetry: false,
    authResponseIssMatchesDiscoveredAsIssuer: false,
    mrtrResultType: 'input_required',
    mrtrRequestStateCryptographicallyBound: false,
    usesRemovedStatefulElicitationCompleteNotification: true,
    verdict: 'sep2468-issuer-mixup-or-sep2322-state-replay-blocked',
    threatVector: 'sep2468-oauth-issuer-iss-mismatch-idp-mixup',
  },
];

describe('Horizon-79 MCP SEP-1932 DPoP Proof-of-Possession, SEP-2468 OAuth Issuer Mix-Up & SEP-2322 Stateless MRTR Firewall', () => {
  it('enforces zero <style> block, SEP-1932 RFC 9449 cnf.jkt/ath/ES256/±300s proof checks & Bearer downgrade block, SEP-2468 iss validation, and SEP-2322 stateless MRTR requestState binding', () => {
    const cardSrc = readFileSync(
      resolve(HERE, './components/AiMcpDpopProofIssuerMixupMrtrGuardCard.svelte'),
      'utf8',
    );
    expect(cardSrc).not.toContain('<style');
    expect(cardSrc.split('\n').length).toBeLessThan(800);
    expect(SEP1932_MAX_DPOP_IAT_SKEW_SECONDS).toBe(300);

    expect(hasSep1932DpopProofOrDowngradeViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(isUnsafeMcpIssuerMixupOrMrtrStateEntry(SAMPLE_ENTRIES[0])).toBe(false);

    expect(hasSep1932DpopProofOrDowngradeViolation(SAMPLE_ENTRIES[1])).toBe(true);
    expect(hasSep1932DpopProofOrDowngradeViolation(SAMPLE_ENTRIES[2])).toBe(false);
    expect(isUnsafeMcpIssuerMixupOrMrtrStateEntry(SAMPLE_ENTRIES[2])).toBe(true);

    // Prototype-pollution token rejected
    expect(
      isUnsafeMcpIssuerMixupOrMrtrStateEntry({
        ...SAMPLE_ENTRIES[0],
        serverResourceUri: '__proto__',
      }),
    ).toBe(true);

    const summary = computeAiMcpDpopProofIssuerMixupMrtrGuardSummary({
      posture: 'bearer-downgrade-cnf-mismatch-issuer-mixup-or-mrtr-replay-blocked',
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.entryCount).toBe(3);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.dpopProofOrDowngradeRejectedCount).toBe(1);
    expect(summary.issuerMixupOrMrtrReplayBlockedCount).toBe(1);
    expect(summary.safeToDispatchProtectedMcpRequests).toBe(false);
  });

  it('renders localized zh-CN firewall telemetry, filters blocked entries, and dispatches reject/nonce-challenge callbacks', async () => {
    const onFeedback = vi.fn();
    const onReject = vi.fn();
    const onNonceChallenge = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon79McpDpopHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onReject,
      onNonceChallenge,
      onApprove,
      onInspect,
    });

    expect(
      screen.getByTestId('ai-mcp-dpop-issuer-mrtr-guard-card').getAttribute('data-safe-to-dispatch'),
    ).toBe('false');
    expect(
      (screen.getByTestId('ai-mcp-dpop-guard-approve-btn') as HTMLButtonElement).disabled,
    ).toBe(true);

    await fireEvent.click(screen.getByTestId('ai-mcp-dpop-guard-inspect-dpop-ok-1'));
    expect(onInspect).toHaveBeenCalledWith('dpop-ok-1', 'mcp-sess-79');

    await fireEvent.click(screen.getByTestId('ai-mcp-dpop-guard-reject-btn'));
    expect(onReject).toHaveBeenCalledWith('mcp-sess-79');

    await fireEvent.click(screen.getByTestId('ai-mcp-dpop-guard-nonce-btn'));
    expect(onNonceChallenge).toHaveBeenCalledWith('mcp-sess-79');
    expect(onFeedback).toHaveBeenCalledTimes(3);

    await fireEvent.click(screen.getByTestId('ai-mcp-dpop-guard-tab-blocked'));
    expect(screen.queryByTestId('ai-mcp-dpop-guard-entry-dpop-ok-1')).toBeNull();
    expect(screen.getByTestId('ai-mcp-dpop-guard-entry-dpop-bearer-downgrade-bad')).toBeTruthy();
    expect(screen.getByTestId('ai-mcp-dpop-guard-entry-iss-mixup-mrtr-bad')).toBeTruthy();
  });
});
