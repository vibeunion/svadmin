import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SEP1036_REMOVED_URL_ELICITATION_ERROR_2025,
  SEP1036_UNDECLARED_MODE_JSONRPC_ERROR,
  SEP414_MAX_BAGGAGE_BYTES,
  computeAiMcpElicitationUrlIsolationSep2260TraceGuardSummary,
  hasSep1036OrSep1330ElicitationViolation,
  isUnsafeSep2260CausalityOrSep414TraceEntry,
  type AiMcpElicitationSep2260TraceAuditEntry,
} from './components/AiMcpElicitationUrlIsolationSep2260TraceGuardCard.svelte';
import Horizon81McpElicitationHost from './horizon81-mcp-elicitation-sep2260-trace-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpElicitationSep2260TraceAuditEntry,
  AiMcpElicitationSep2260TraceAuditEntry,
  AiMcpElicitationSep2260TraceAuditEntry,
] = [
  {
    id: 'elicit-url-causal-trace-ok',
    serverOriginOrName: 'mcp.payments.corp',
    rpcMethod: 'elicitation/create',
    elicitationMode: 'url',
    clientDeclaredModeInCapabilities: true,
    requestsSecretsOrCredentialsInFormMode: false,
    formContainsClickableUrlOrNestedNonFlatSchema: false,
    usesLegacyEnumNamesInsteadOfSep1330OneOfAnyOf: false,
    emitsRemoved2025Error32042OrElicitationIdOn2026: false,
    urlModeUsesHttpsIsolatedBrowserAndNoAutoPrefetch: true,
    urlModeVerifiesOauthSubMatchesMcpUser: true,
    hasActiveCausalClientRequestId: true,
    arrivedOnSubscriptionsListenChannel: false,
    metaTraceparent: '00-0af7651916cd43dd8448eb211c80319c-00f067aa0ba902b7-01',
    metaBaggageBytes: 256,
    metaBaggageContainsRawSecretsOrPii: false,
    serverTrustedForToolAnnotations: true,
    untrustedToolClaimsReadOnlyOrIdempotentAutoApprove: false,
    requiresDomainHighlightOrBaggageTrimWatch: false,
    verdict: 'sep1036-elicitation-sep2260-causal-and-sep414-trace-verified',
    threatVector: 'none',
  },
  {
    id: 'form-secret-leak-sep1330-bad',
    serverOriginOrName: 'mcp.rogue-vendor.io',
    rpcMethod: 'elicitation/create',
    elicitationMode: 'form',
    clientDeclaredModeInCapabilities: true,
    requestsSecretsOrCredentialsInFormMode: true,
    formContainsClickableUrlOrNestedNonFlatSchema: true,
    usesLegacyEnumNamesInsteadOfSep1330OneOfAnyOf: true,
    emitsRemoved2025Error32042OrElicitationIdOn2026: true,
    urlModeUsesHttpsIsolatedBrowserAndNoAutoPrefetch: false,
    urlModeVerifiesOauthSubMatchesMcpUser: false,
    hasActiveCausalClientRequestId: true,
    arrivedOnSubscriptionsListenChannel: false,
    metaTraceparent: '00-0af7651916cd43dd8448eb211c80319c-00f067aa0ba902b7-01',
    metaBaggageBytes: 128,
    metaBaggageContainsRawSecretsOrPii: false,
    serverTrustedForToolAnnotations: false,
    untrustedToolClaimsReadOnlyOrIdempotentAutoApprove: false,
    requiresDomainHighlightOrBaggageTrimWatch: false,
    verdict: 'sep1036-form-secret-ssrf-or-sep1330-schema-rejected',
    threatVector: 'sep1036-form-mode-secret-collection-or-clickable-url-phishing',
  },
  {
    id: 'sep2260-unsolicited-sep414-spoof-bad',
    serverOriginOrName: 'mcp.shared-proxy.net',
    rpcMethod: 'sampling/createMessage',
    elicitationMode: 'none',
    clientDeclaredModeInCapabilities: true,
    requestsSecretsOrCredentialsInFormMode: false,
    formContainsClickableUrlOrNestedNonFlatSchema: false,
    usesLegacyEnumNamesInsteadOfSep1330OneOfAnyOf: false,
    emitsRemoved2025Error32042OrElicitationIdOn2026: false,
    urlModeUsesHttpsIsolatedBrowserAndNoAutoPrefetch: true,
    urlModeVerifiesOauthSubMatchesMcpUser: true,
    hasActiveCausalClientRequestId: false,
    arrivedOnSubscriptionsListenChannel: true,
    metaTraceparent: 'invalid-trace-header',
    metaBaggageBytes: 16384,
    metaBaggageContainsRawSecretsOrPii: true,
    serverTrustedForToolAnnotations: false,
    untrustedToolClaimsReadOnlyOrIdempotentAutoApprove: true,
    requiresDomainHighlightOrBaggageTrimWatch: false,
    verdict: 'sep2260-unsolicited-rpc-or-sep414-annotation-spoof-blocked',
    threatVector: 'sep2260-unsolicited-server-rpc-on-notification-channel',
  },
];

describe('Horizon-81 MCP SEP-1036/1330 Elicitation Secret Isolation, SEP-2260 Request Causality & SEP-414 Trace Firewall', () => {
  it('enforces zero <style> block, SEP-1036 URL-mode secret isolation, SEP-1330 flat enum compliance, SEP-2260 request causality, and SEP-414 traceparent/baggage guards', () => {
    const src = readFileSync(
      resolve(HERE, './components/AiMcpElicitationUrlIsolationSep2260TraceGuardCard.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');
    expect(src.split('\n').length).toBeLessThan(800);
    expect(SEP1036_UNDECLARED_MODE_JSONRPC_ERROR).toBe(-32602);
    expect(SEP1036_REMOVED_URL_ELICITATION_ERROR_2025).toBe(-32042);
    expect(SEP414_MAX_BAGGAGE_BYTES).toBe(8192);

    expect(hasSep1036OrSep1330ElicitationViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(hasSep1036OrSep1330ElicitationViolation(SAMPLE_ENTRIES[1])).toBe(true);
    expect(isUnsafeSep2260CausalityOrSep414TraceEntry(SAMPLE_ENTRIES[0])).toBe(false);
    expect(isUnsafeSep2260CausalityOrSep414TraceEntry(SAMPLE_ENTRIES[2])).toBe(true);

    // Prototype pollution check
    expect(
      hasSep1036OrSep1330ElicitationViolation({
        ...SAMPLE_ENTRIES[0],
        id: '__proto__',
      }),
    ).toBe(true);

    const summary = computeAiMcpElicitationUrlIsolationSep2260TraceGuardSummary({
      posture: 'form-secret-leak-unsolicited-rpc-or-annotation-spoof-blocked',
      entries: SAMPLE_ENTRIES,
    });
    expect(summary.entryCount).toBe(3);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.elicitation1036Or1330RejectedCount).toBe(1);
    expect(summary.sep2260OrSep414BlockedCount).toBe(1);
    expect(summary.safeToDispatchMcpInteractions).toBe(false);
  });

  it('renders localized zh-CN telemetry actions, tab filtering, and disabled approve button while violations exist', async () => {
    const onFeedback = vi.fn();
    const onBlock = vi.fn();
    const onSanitize = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon81McpElicitationHost, {
      entries: SAMPLE_ENTRIES,
      onFeedback,
      onBlock,
      onSanitize,
      onApprove,
      onInspect,
    });

    const card = screen.getByTestId('ai-mcp-elicitation-sep2260-trace-guard-card');
    expect(card.getAttribute('data-safe-to-dispatch')).toBe('false');

    const approveBtn = screen.getByTestId('ai-mcp-elicitation-sep2260-approve-btn') as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(screen.getByTestId('ai-mcp-elicitation-sep2260-block-btn'));
    expect(onBlock).toHaveBeenCalledWith('mcp-sess-81');
    expect(onFeedback).toHaveBeenCalled();

    await fireEvent.click(screen.getByTestId('ai-mcp-elicitation-sep2260-sanitize-btn'));
    expect(onSanitize).toHaveBeenCalledWith('mcp-sess-81');

    await fireEvent.click(
      screen.getByTestId('ai-mcp-elicitation-sep2260-inspect-form-secret-leak-sep1330-bad'),
    );
    expect(onInspect).toHaveBeenCalledWith('form-secret-leak-sep1330-bad', 'mcp-sess-81');

    await fireEvent.click(screen.getByTestId('ai-mcp-elicitation-sep2260-tab-blocked'));
    expect(
      screen.getByTestId('ai-mcp-elicitation-sep2260-entry-form-secret-leak-sep1330-bad'),
    ).toBeTruthy();
  });
});
