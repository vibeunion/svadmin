import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpStreamableHttpSessionGuardCard,
  computeAiMcpStreamableHttpSessionGuardSummary,
  isUnsafeStreamableHttpSession,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-66 Lane 3: AiMcpStreamableHttpSessionGuardCard MCP Streamable HTTP Transport Origin & SSE Resumability Guard', () => {
  it('flags untrusted Origin headers, low-entropy Mcp-Session-Id tokens, cross-tenant Last-Event-ID cursors, and excessive SSE streams', () => {
    expect(
      isUnsafeStreamableHttpSession(
        {
          originHeaderState: 'allowlisted-origin-verified',
          sessionIdEntropyBits: 160,
          activeSseStreams: 2,
          lastEventIdTenantMatched: true,
        },
        128,
        4,
      ),
    ).toBe(false);
    expect(
      isUnsafeStreamableHttpSession(
        {
          originHeaderState: 'untrusted-origin-mismatch',
          sessionIdEntropyBits: 160,
          activeSseStreams: 1,
          lastEventIdTenantMatched: true,
        },
        128,
        4,
      ),
    ).toBe(true);
    expect(
      isUnsafeStreamableHttpSession(
        {
          originHeaderState: 'allowlisted-origin-verified',
          sessionIdEntropyBits: 64,
          activeSseStreams: 9,
          lastEventIdTenantMatched: false,
        },
        128,
        4,
      ),
    ).toBe(true);

    const summary = computeAiMcpStreamableHttpSessionGuardSummary({
      posture: 'untrusted-origin-or-replay-session-blocked',
      minRequiredEntropyBits: 128,
      maxConcurrentSseStreams: 4,
      sessions: [
        {
          id: 't1',
          endpointName: 'catalog-mcp /mcp',
          originHeaderState: 'allowlisted-origin-verified',
          sessionIdEntropyBits: 160,
          activeSseStreams: 2,
          lastEventIdTenantMatched: true,
          threatVector: 'pinned-origin-high-entropy-session',
          verdict: 'streamable-session-verified',
        },
        {
          id: 't2',
          endpointName: 'local-bridge-mcp /mcp',
          originHeaderState: 'untrusted-origin-mismatch',
          sessionIdEntropyBits: 48,
          activeSseStreams: 1,
          lastEventIdTenantMatched: true,
          threatVector: 'untrusted-origin-or-low-entropy-session-id',
          verdict: 'origin-or-session-blocked',
        },
        {
          id: 't3',
          endpointName: 'events-stream-mcp /mcp',
          originHeaderState: 'missing-origin-nonbrowser',
          sessionIdEntropyBits: 160,
          activeSseStreams: 3,
          lastEventIdTenantMatched: false,
          threatVector: 'cross-tenant-last-event-id-replay-mismatch',
          verdict: 'sse-replay-cursor-rejected',
        },
      ],
    });

    expect(summary.verifiedSessionCount).toBe(1);
    expect(summary.blockedOriginOrReplayCount).toBe(2);
    expect(summary.totalActiveSseStreams).toBe(6);
    expect(summary.safeToAcceptTransportStream).toBe(false);
  });

  it('renders AiMcpStreamableHttpSessionGuardCard, filters blocked sessions, and dispatches rotate/terminate/approve/inspect callbacks', async () => {
    const onTerminate = vi.fn();
    const onRotate = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpStreamableHttpSessionGuardCard, {
      sessionId: 'sess-mcp-http-h66',
      title: 'MCP Streamable HTTP Session & Origin Guard',
      posture: 'untrusted-origin-or-replay-session-blocked',
      minRequiredEntropyBits: 128,
      maxConcurrentSseStreams: 4,
      onTerminateUntrustedSessions: onTerminate,
      onRotateSessionIdentifiers: onRotate,
      onApproveVerifiedSessions: onApprove,
      onInspectTransportSession: onInspect,
      sessions: [
        {
          id: 'http-ok',
          endpointName: 'search-mcp /mcp',
          originHeaderState: 'allowlisted-origin-verified',
          sessionIdEntropyBits: 192,
          activeSseStreams: 1,
          lastEventIdTenantMatched: true,
          threatVector: 'pinned-origin-high-entropy-session',
          verdict: 'streamable-session-verified',
        },
        {
          id: 'http-bad',
          endpointName: 'external-origin-mcp /mcp',
          originHeaderState: 'untrusted-origin-mismatch',
          sessionIdEntropyBits: 64,
          activeSseStreams: 7,
          lastEventIdTenantMatched: false,
          threatVector: 'untrusted-origin-or-low-entropy-session-id',
          verdict: 'origin-or-session-blocked',
        },
      ],
    });

    expect(
      screen
        .getByTestId('ai-mcp-streamable-http-session-guard-card')
        .getAttribute('data-transport-safe'),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-streamable-http-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(
      screen.getByTestId('mcp-streamable-http-tab-blocked'),
    );
    expect(screen.queryByTestId('mcp-streamable-http-item-http-ok')).toBeNull();
    await fireEvent.click(
      screen.getByTestId('mcp-streamable-http-item-http-bad'),
    );
    expect(onInspect).toHaveBeenCalledWith('http-bad', 'sess-mcp-http-h66');

    await fireEvent.click(screen.getByTestId('mcp-streamable-http-rotate-btn'));
    await fireEvent.click(
      screen.getByTestId('mcp-streamable-http-terminate-btn'),
    );
    await fireEvent.click(
      screen.getByTestId('mcp-streamable-http-approve-btn'),
    );
    expect(onRotate).toHaveBeenCalledWith('sess-mcp-http-h66');
    expect(onTerminate).toHaveBeenCalledWith('sess-mcp-http-h66');
    expect(onApprove).toHaveBeenCalledWith('sess-mcp-http-h66');
  });
});
