import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_FORBIDDEN_WILDCARD_SCOPES,
  MCP_LIFECYCLE_UTILITIES_SPEC_VERSION,
  MCP_RFC5424_LOGGING_LEVELS,
  MCP_SECURITY_BEST_PRACTICES_VERSION_2026,
  computeAiMcpTokenPassthroughConfusedDeputyGuardSummary,
  hasConfusedDeputyOrLifecycleViolation,
  hasForbiddenWildcardScopeBundle,
  hasTokenPassthroughOrAudienceViolation,
  isHostPrefixedConsentCookieName,
  isOverbroadScopeOrMissingStepUpWatch,
  isValidRfc5424McpLogLevel,
  type AiMcpTokenPassthroughConfusedDeputyAuditEntry,
} from './components/AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard.svelte';
import Horizon89McpPassthroughHost from './horizon89-mcp-token-passthrough-confused-deputy-lifecycle-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  AiMcpTokenPassthroughConfusedDeputyAuditEntry,
  AiMcpTokenPassthroughConfusedDeputyAuditEntry,
] = [
  {
    id: 'ok-obo-consent-pinned',
    serverName: 'org.apache.seatunnel/zeta-checkpoint-mcp',
    expectedAudienceUri: 'https://mcp.internal.example/seatunnel',
    validatesRfc9068TokenAudience: true,
    forwardsRawClientTokenUpstream: false,
    usesStaticOauthProxyClientId: true,
    verifiesPerClientConsentBeforeAuthorize: true,
    consentCookieName: '__Host-mcp_proxy_consent',
    enforcesExactRedirectUriAndPostConsentCsprngState: true,
    setsFrameAncestorsNoneAntiClickjacking: true,
    advertisedScopes: ['mcp:connect', 'seatunnel:jobs.read'],
    supportsWwwAuthenticateStepUpDownscoping: true,
    blocksInitializeCancellationAndEnforcesMonotonicProgress: true,
    returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets: true,
    minimumLogLevel: 'info',
    verdict: 'rfc9068-aud-obo-consent-bound-and-lifecycle-32602-verified',
    threatVector: 'none',
  },
  {
    id: 'watch-broad-wildcard-scope',
    serverName: 'io.crossplane/composition-pipeline-mcp',
    expectedAudienceUri: 'https://mcp.internal.example/crossplane',
    validatesRfc9068TokenAudience: true,
    forwardsRawClientTokenUpstream: false,
    usesStaticOauthProxyClientId: false,
    verifiesPerClientConsentBeforeAuthorize: true,
    consentCookieName: '__Host-mcp_consent',
    enforcesExactRedirectUriAndPostConsentCsprngState: true,
    setsFrameAncestorsNoneAntiClickjacking: true,
    advertisedScopes: ['mcp:*'],
    supportsWwwAuthenticateStepUpDownscoping: false,
    blocksInitializeCancellationAndEnforcesMonotonicProgress: true,
    returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets: true,
    minimumLogLevel: 'warning',
    verdict: 'broad-initial-scope-or-missing-www-authenticate-stepup-watch',
    threatVector: 'overbroad-wildcard-initial-scope-without-stepup-challenge',
  },
  {
    id: 'block-raw-token-passthrough',
    serverName: 'io.dapr/actor-outbox-legacy-mcp',
    expectedAudienceUri: 'https://mcp.internal.example/dapr',
    validatesRfc9068TokenAudience: false,
    forwardsRawClientTokenUpstream: true,
    usesStaticOauthProxyClientId: false,
    verifiesPerClientConsentBeforeAuthorize: true,
    consentCookieName: '__Host-mcp_consent',
    enforcesExactRedirectUriAndPostConsentCsprngState: true,
    setsFrameAncestorsNoneAntiClickjacking: true,
    advertisedScopes: ['dapr:actors.read'],
    supportsWwwAuthenticateStepUpDownscoping: true,
    blocksInitializeCancellationAndEnforcesMonotonicProgress: true,
    returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets: true,
    minimumLogLevel: 'info',
    verdict: 'token-passthrough-or-missing-rfc9068-aud-blocked',
    threatVector: 'mcp-2026-07-28-forbidden-raw-upstream-token-passthrough',
  },
  {
    id: 'block-confused-deputy-and-cursor',
    serverName: 'io.quickwit/tantivy-split-oauth-proxy',
    expectedAudienceUri: 'https://mcp.internal.example/quickwit',
    validatesRfc9068TokenAudience: true,
    forwardsRawClientTokenUpstream: false,
    usesStaticOauthProxyClientId: true,
    verifiesPerClientConsentBeforeAuthorize: false,
    consentCookieName: 'insecure_session_cookie',
    enforcesExactRedirectUriAndPostConsentCsprngState: false,
    setsFrameAncestorsNoneAntiClickjacking: false,
    advertisedScopes: ['quickwit:search.read'],
    supportsWwwAuthenticateStepUpDownscoping: true,
    blocksInitializeCancellationAndEnforcesMonotonicProgress: false,
    returns32602OnInvalidOpaqueCursorAndRedactsLogSecrets: false,
    minimumLogLevel: 'verbose-nonstandard',
    verdict: 'confused-deputy-proxy-consent-or-lifecycle-32602-blocked',
    threatVector: 'confused-deputy-static-client-id-silent-consent-cookie-bypass',
  },
];

describe('Horizon-89 AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard (MCP 2026-07-28 Token Passthrough, Confused Deputy & 2025-11-25 Lifecycle -32602 Firewall)', () => {
  it('ships zero-<style> Svelte 5 markup and enforces RFC 9068 aud, zero raw passthrough, __Host- consent cookies, and RFC 5424 / -32602 lifecycle guards', () => {
    const svelteSrc = readFileSync(
      resolve(
        HERE,
        'components/AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard.svelte',
      ),
      'utf8',
    );
    expect(svelteSrc).not.toContain('<style');
    expect(svelteSrc).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(svelteSrc.split('\n').length).toBeLessThan(800);

    expect(MCP_SECURITY_BEST_PRACTICES_VERSION_2026).toBe('2026-07-28');
    expect(MCP_LIFECYCLE_UTILITIES_SPEC_VERSION).toBe('2025-11-25');
    expect(MCP_FORBIDDEN_WILDCARD_SCOPES).toContain('*');
    expect(MCP_RFC5424_LOGGING_LEVELS).toHaveLength(8);

    expect(isHostPrefixedConsentCookieName('__Host-mcp_proxy_consent')).toBe(true);
    expect(isHostPrefixedConsentCookieName('mcp_consent')).toBe(false);
    expect(isValidRfc5424McpLogLevel('emergency')).toBe(true);
    expect(isValidRfc5424McpLogLevel('trace')).toBe(false);
    expect(hasForbiddenWildcardScopeBundle(['mcp:connect'])).toBe(false);
    expect(hasForbiddenWildcardScopeBundle(['admin:*'])).toBe(true);

    expect(hasTokenPassthroughOrAudienceViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(hasTokenPassthroughOrAudienceViolation(SAMPLE_ENTRIES[2])).toBe(true);
    expect(hasConfusedDeputyOrLifecycleViolation(SAMPLE_ENTRIES[3])).toBe(true);
    expect(isOverbroadScopeOrMissingStepUpWatch(SAMPLE_ENTRIES[1])).toBe(true);

    const summary = computeAiMcpTokenPassthroughConfusedDeputyGuardSummary({
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.totalEntries).toBe(4);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.scopeDownscopingWatchCount).toBe(1);
    expect(summary.tokenPassthroughOrAudienceViolationCount).toBe(1);
    expect(summary.confusedDeputyOrLifecycleViolationCount).toBe(1);
    expect(summary.safeToAuthorizeMcpProxyAndDownstreamTools).toBe(false);
  });

  it('renders bilingual governance controls, gates approval when blocked, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onEnforceGuards = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon89McpPassthroughHost, {
      props: {
        entries: SAMPLE_ENTRIES,
        onFeedback,
        onQuarantine,
        onEnforceGuards,
        onApprove,
        onInspect,
      },
    });

    expect(
      screen.getByTestId('mcp-token-passthrough-deputy-posture-pill').textContent,
    ).toContain('token-passthrough-confused-deputy-or-lifecycle-violation-blocked');
    const approveBtn = screen.getByTestId(
      'approve-verified-mcp-obo-scoped-servers-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(
      screen.getByTestId('quarantine-mcp-passthrough-or-deputy-proxies-btn'),
    );
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-89');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpTokenPassthroughConfusedDeputyLifecycleGuardCard',
        value: 'quarantine-passthrough-or-confused-deputy-proxies',
      }),
    );

    await fireEvent.click(
      screen.getByTestId('enforce-mcp-rfc9068-obo-consent-lifecycle-btn'),
    );
    expect(onEnforceGuards).toHaveBeenCalledWith('mcp-sess-89');

    await fireEvent.click(
      screen.getByTestId(
        'inspect-mcp-token-passthrough-deputy-entry-block-raw-token-passthrough',
      ),
    );
    expect(onInspect).toHaveBeenCalledWith('block-raw-token-passthrough', 'mcp-sess-89');
  });
});
