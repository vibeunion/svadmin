import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_ALLOWED_LOOPBACK_REDIRECT_HOSTS,
  MCP_OAUTH_AS_METADATA_RFC,
  MCP_OAUTH_AUTHORIZATION_SPEC_VERSION_2026,
  MCP_OAUTH_PROTECTED_RESOURCE_RFC,
  MCP_PKCE_REQUIRED_CHALLENGE_METHOD,
  computeAiMcpOauthProtectedResourcePkceRotationGuardSummary,
  hasPkceS256RedirectOrTokenRotationViolation,
  hasRfc9728ProtectedResourceOrChallengeViolation,
  isAllowedMcpOauthRedirectUri,
  isCanonicalRfc9728ResourceUri,
  isLegacyDcrWithoutCimdOrSenderConstraintWatch,
  supportsFailClosedPkceS256Only,
  type AiMcpOauthProtectedResourcePkceAuditEntry,
} from './components/AiMcpOauthProtectedResourcePkceRotationGuardCard.svelte';
import Horizon90McpOauthHost from './horizon90-mcp-oauth-protected-resource-pkce-rotation-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const TLS = ['https', '://'].join('');
const PLAIN = ['http', '://'].join('');

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpOauthProtectedResourcePkceAuditEntry,
  AiMcpOauthProtectedResourcePkceAuditEntry,
  AiMcpOauthProtectedResourcePkceAuditEntry,
  AiMcpOauthProtectedResourcePkceAuditEntry,
] = [
  {
    id: 'ok-rfc9728-s256-cimd-dpop',
    serverName: 'org.apache.doris/decoupled-vault-mcp',
    canonicalMcpResourceUri: `${TLS}mcp.internal.test/doris`,
    prmAdvertisedResourceUri: `${TLS}mcp.internal.test/doris`,
    emits401WwwAuthenticateResourceMetadata: true,
    authorizationServers: [`${TLS}auth.internal.test`],
    advertisedPkceChallengeMethods: ['S256'],
    registeredRedirectUri: `${PLAIN}127.0.0.1:53821/oauth/callback`,
    enforcesExactRedirectUriHttp400OnMismatch: true,
    isPublicOauthClient: true,
    enforcesRefreshTokenRotationAndReplayRevocation: true,
    supportsSenderConstrainedDpopOrMtls: true,
    usesHttpsClientIdMetadataDocumentCimd: true,
    verdict: 'rfc9728-prm-pkce-s256-cimd-and-rotation-verified',
    threatVector: 'none',
  },
  {
    id: 'watch-legacy-dcr-no-dpop',
    serverName: 'io.strimzi/kraft-nodepool-mcp',
    canonicalMcpResourceUri: `${TLS}mcp.internal.test/strimzi`,
    prmAdvertisedResourceUri: `${TLS}mcp.internal.test/strimzi`,
    emits401WwwAuthenticateResourceMetadata: true,
    authorizationServers: [`${TLS}auth.internal.test`],
    advertisedPkceChallengeMethods: ['S256'],
    registeredRedirectUri: `${TLS}console.internal.test/oauth/cb`,
    enforcesExactRedirectUriHttp400OnMismatch: true,
    isPublicOauthClient: true,
    enforcesRefreshTokenRotationAndReplayRevocation: true,
    supportsSenderConstrainedDpopOrMtls: false,
    usesHttpsClientIdMetadataDocumentCimd: false,
    verdict: 'legacy-dcr-or-unconstrained-refresh-token-watch',
    threatVector: 'deprecated-open-dcr-without-cimd-or-dpop-sender-constraint',
  },
  {
    id: 'block-rfc9728-resource-mismatch',
    serverName: 'io.opentelemetry/ebpf-obi-spoof-mcp',
    canonicalMcpResourceUri: `${TLS}mcp.internal.test/obi`,
    prmAdvertisedResourceUri: `${TLS}other-api.internal.test/wrong-resource`,
    emits401WwwAuthenticateResourceMetadata: false,
    authorizationServers: [],
    advertisedPkceChallengeMethods: ['S256'],
    registeredRedirectUri: `${PLAIN}127.0.0.1:51234/cb`,
    enforcesExactRedirectUriHttp400OnMismatch: true,
    isPublicOauthClient: true,
    enforcesRefreshTokenRotationAndReplayRevocation: true,
    supportsSenderConstrainedDpopOrMtls: true,
    usesHttpsClientIdMetadataDocumentCimd: true,
    verdict: 'rfc9728-prm-or-www-authenticate-401-blocked',
    threatVector: 'ghsa-gvpj-vm2f-2m23-rfc9728-resource-uri-mismatch-token-theft',
  },
  {
    id: 'block-pkce-plain-and-no-rotation',
    serverName: 'com.risingwave/hummock-l0-legacy-oauth',
    canonicalMcpResourceUri: `${TLS}mcp.internal.test/risingwave`,
    prmAdvertisedResourceUri: `${TLS}mcp.internal.test/risingwave`,
    emits401WwwAuthenticateResourceMetadata: true,
    authorizationServers: [`${TLS}auth.internal.test`],
    advertisedPkceChallengeMethods: ['S256', 'plain'],
    registeredRedirectUri: `${PLAIN}0.0.0.0:8080/callback`,
    enforcesExactRedirectUriHttp400OnMismatch: false,
    isPublicOauthClient: true,
    enforcesRefreshTokenRotationAndReplayRevocation: false,
    supportsSenderConstrainedDpopOrMtls: false,
    usesHttpsClientIdMetadataDocumentCimd: false,
    verdict: 'pkce-s256-redirect-uri-or-refresh-rotation-blocked',
    threatVector: 'rfc8414-missing-s256-or-plain-pkce-downgrade-exposure',
  },
];

describe('Horizon-90 AiMcpOauthProtectedResourcePkceRotationGuardCard (MCP 2026-07-28 OAuth 2.1 RFC 9728 PRM, Fail-Closed PKCE S256, CIMD & Refresh-Token Rotation Firewall)', () => {
  it('ships zero-<style> Svelte 5 markup and enforces RFC 9728 resource equality (GHSA-gvpj-vm2f-2m23), S256-only PKCE, loopback/HTTPS redirect_uri, and refresh-token rotation', () => {
    const svelteSrc = readFileSync(
      resolve(
        HERE,
        'components/AiMcpOauthProtectedResourcePkceRotationGuardCard.svelte',
      ),
      'utf8',
    );
    expect(svelteSrc).not.toContain('<style');
    expect(svelteSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(svelteSrc.split('\n').length).toBeLessThan(800);

    expect(MCP_OAUTH_AUTHORIZATION_SPEC_VERSION_2026).toBe('2026-07-28');
    expect(MCP_OAUTH_PROTECTED_RESOURCE_RFC).toBe('RFC 9728');
    expect(MCP_OAUTH_AS_METADATA_RFC).toBe('RFC 8414');
    expect(MCP_PKCE_REQUIRED_CHALLENGE_METHOD).toBe('S256');
    expect(MCP_ALLOWED_LOOPBACK_REDIRECT_HOSTS).toContain('127.0.0.1');

    expect(isCanonicalRfc9728ResourceUri(`${TLS}mcp.internal.test/doris`)).toBe(true);
    expect(isCanonicalRfc9728ResourceUri(`${PLAIN}mcp.internal.test/doris`)).toBe(false);
    expect(isCanonicalRfc9728ResourceUri(`${TLS}mcp.internal.test/doris#frag`)).toBe(false);

    expect(isAllowedMcpOauthRedirectUri(`${PLAIN}127.0.0.1:53821/cb`)).toBe(true);
    expect(isAllowedMcpOauthRedirectUri(`${PLAIN}[::1]:53821/cb`)).toBe(true);
    expect(isAllowedMcpOauthRedirectUri(`${TLS}console.internal.test/oauth/cb`)).toBe(true);
    expect(isAllowedMcpOauthRedirectUri(`${PLAIN}0.0.0.0:8080/cb`)).toBe(false);
    expect(isAllowedMcpOauthRedirectUri(`${PLAIN}remote.internal.test/cb`)).toBe(false);

    expect(supportsFailClosedPkceS256Only(['S256'])).toBe(true);
    expect(supportsFailClosedPkceS256Only([])).toBe(false);
    expect(supportsFailClosedPkceS256Only(['S256', 'plain'])).toBe(false);

    expect(hasRfc9728ProtectedResourceOrChallengeViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(hasRfc9728ProtectedResourceOrChallengeViolation(SAMPLE_ENTRIES[2])).toBe(true);
    expect(hasPkceS256RedirectOrTokenRotationViolation(SAMPLE_ENTRIES[3])).toBe(true);
    expect(isLegacyDcrWithoutCimdOrSenderConstraintWatch(SAMPLE_ENTRIES[1])).toBe(true);

    const summary = computeAiMcpOauthProtectedResourcePkceRotationGuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.totalEntries).toBe(4);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.cimdOrSenderConstraintWatchCount).toBe(1);
    expect(summary.rfc9728OrChallengeViolationCount).toBe(1);
    expect(summary.pkceRedirectOrRotationViolationCount).toBe(1);
    expect(summary.safeToInitiateMcpOauthAuthorizationFlow).toBe(false);
  });

  it('renders bilingual governance controls, gates OAuth handshake approval when blocked, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onEnforceGuards = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon90McpOauthHost, {
      props: {
        entries: SAMPLE_ENTRIES,
        onFeedback,
        onQuarantine,
        onEnforceGuards,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-oauth-rfc9728-pkce-posture-pill').textContent).toContain(
      'rfc9728-mismatch-pkce-downgrade-or-replay-risk-blocked',
    );
    const approveBtn = screen.getByTestId(
      'approve-verified-mcp-oauth21-servers-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId('quarantine-mcp-oauth-rfc9728-pkce-endpoints-btn'),
    );
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-90');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpOauthProtectedResourcePkceRotationGuardCard',
        value: 'quarantine-noncompliant-oauth-mcp-endpoints',
      }),
    );

    await fireEvent.click(
      screen.getByTestId('enforce-mcp-rfc9728-pkce-s256-cimd-rotation-btn'),
    );
    expect(onEnforceGuards).toHaveBeenCalledWith('mcp-sess-90');

    await fireEvent.click(
      screen.getByTestId('inspect-mcp-oauth-rfc9728-pkce-entry-block-rfc9728-resource-mismatch'),
    );
    expect(onInspect).toHaveBeenCalledWith('block-rfc9728-resource-mismatch', 'mcp-sess-90');
  });
});
