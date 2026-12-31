import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  MCP_FORBIDDEN_WILDCARD_BIND_ADDRESSES,
  MCP_LOOPBACK_BIND_ALLOWLIST,
  MCP_STREAMABLE_HTTP_PROTOCOL_VERSION_2026,
  computeAiMcpLocalhostRebindingGuardSummary,
  hasJsonRpcArrayBatchOrSep2567MethodViolation,
  hasWildcardBindOrDnsRebindingOriginViolation,
  isLoopbackOnlyBindAddress,
  isUnauthenticatedLoopbackOrMissingCorsExposeWatch,
  type AiMcpLocalhostRebindingAuditEntry,
} from './components/AiMcpLocalhostRebindingJsonrpcBatchGuardCard.svelte';
import Horizon88McpRebindingHost from './horizon88-mcp-localhost-rebinding-jsonrpc-batch-guard.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

const SAMPLE_ENTRIES: readonly [
  AiMcpLocalhostRebindingAuditEntry,
  AiMcpLocalhostRebindingAuditEntry,
  AiMcpLocalhostRebindingAuditEntry,
  AiMcpLocalhostRebindingAuditEntry,
] = [
  {
    id: 'ok-loopback-pinned',
    serverName: 'io.fluid-cloudnative/dataset-fuse-mcp',
    bindAddress: '127.0.0.1',
    bindPort: 6281,
    validatesHostLoopbackAllowlist: true,
    enforcesOrigin403Rejection: true,
    requiresProxyOrSessionAuthToken: true,
    rejectsJsonRpcArrayBatchPayloads: true,
    rejectsClientJsonRpcResponsesOnPost: true,
    returns405OnLegacyGetSseAndDelete: true,
    exposesMcpSessionIdCorsHeader: true,
    verdict: 'loopback-origin-pinned-single-jsonrpc-and-sep2567-405-verified',
    threatVector: 'none',
  },
  {
    id: 'watch-unauth-loopback',
    serverName: 'org.apache.fluss/tablet-isr-mcp',
    bindAddress: '::1',
    bindPort: 6282,
    validatesHostLoopbackAllowlist: true,
    enforcesOrigin403Rejection: true,
    requiresProxyOrSessionAuthToken: false,
    rejectsJsonRpcArrayBatchPayloads: true,
    rejectsClientJsonRpcResponsesOnPost: true,
    returns405OnLegacyGetSseAndDelete: true,
    exposesMcpSessionIdCorsHeader: false,
    verdict: 'unauthenticated-loopback-dev-or-missing-cors-expose-watch',
    threatVector: 'unauthenticated-local-loopback-without-bearer-token',
  },
  {
    id: 'block-0000-cve-2025-49596',
    serverName: 'io.modelcontextprotocol/inspector-proxy-legacy',
    bindAddress: '0.0.0.0',
    bindPort: 6277,
    validatesHostLoopbackAllowlist: false,
    enforcesOrigin403Rejection: false,
    requiresProxyOrSessionAuthToken: false,
    rejectsJsonRpcArrayBatchPayloads: true,
    rejectsClientJsonRpcResponsesOnPost: true,
    returns405OnLegacyGetSseAndDelete: true,
    exposesMcpSessionIdCorsHeader: true,
    verdict: 'wildcard-0000-bind-or-dns-rebinding-origin-blocked',
    threatVector: 'cve-2025-49596-wildcard-0000-bind-or-missing-proxy-auth-rce',
  },
  {
    id: 'block-jsonrpc-batch-sep2567',
    serverName: 'io.opencost/focus-allocation-mcp',
    bindAddress: '127.0.0.1',
    bindPort: 6284,
    validatesHostLoopbackAllowlist: true,
    enforcesOrigin403Rejection: true,
    requiresProxyOrSessionAuthToken: true,
    rejectsJsonRpcArrayBatchPayloads: false,
    rejectsClientJsonRpcResponsesOnPost: false,
    returns405OnLegacyGetSseAndDelete: false,
    exposesMcpSessionIdCorsHeader: true,
    verdict: 'jsonrpc-array-batch-or-sep2567-legacy-method-blocked',
    threatVector: 'mcp-pr-416-forbidden-jsonrpc-array-batch-smuggling',
  },
];

describe('Horizon-88 AiMcpLocalhostRebindingJsonrpcBatchGuardCard (CVE-2025-49596, PR #416 & SEP-2567 405 Firewall)', () => {
  it('ships zero-<style> Svelte 5 markup and enforces loopback-only bind, Origin 403, single JSON-RPC frame, and SEP-2567 405 invariants', () => {
    const svelteSrc = readFileSync(
      resolve(HERE, 'components/AiMcpLocalhostRebindingJsonrpcBatchGuardCard.svelte'),
      'utf8',
    );
    expect(svelteSrc).not.toContain('<style');
    expect(svelteSrc.split('\n').length).toBeLessThan(800);

    expect(MCP_STREAMABLE_HTTP_PROTOCOL_VERSION_2026).toBe('2026-07-28');
    expect(MCP_LOOPBACK_BIND_ALLOWLIST).toContain('127.0.0.1');
    expect(MCP_FORBIDDEN_WILDCARD_BIND_ADDRESSES).toContain('0.0.0.0');

    expect(isLoopbackOnlyBindAddress('127.0.0.1')).toBe(true);
    expect(isLoopbackOnlyBindAddress('::1')).toBe(true);
    expect(isLoopbackOnlyBindAddress('0.0.0.0')).toBe(false);
    expect(isLoopbackOnlyBindAddress('::')).toBe(false);

    expect(hasWildcardBindOrDnsRebindingOriginViolation(SAMPLE_ENTRIES[0])).toBe(false);
    expect(hasWildcardBindOrDnsRebindingOriginViolation(SAMPLE_ENTRIES[2])).toBe(true);
    expect(hasJsonRpcArrayBatchOrSep2567MethodViolation(SAMPLE_ENTRIES[3])).toBe(true);
    expect(isUnauthenticatedLoopbackOrMissingCorsExposeWatch(SAMPLE_ENTRIES[1])).toBe(true);

    const summary = computeAiMcpLocalhostRebindingGuardSummary({ entries: SAMPLE_ENTRIES });
    expect(summary.totalEntries).toBe(4);
    expect(summary.verifiedEntryCount).toBe(1);
    expect(summary.loopbackAuthOrCorsWatchCount).toBe(1);
    expect(summary.wildcardBindOrDnsRebindingViolationCount).toBe(1);
    expect(summary.jsonRpcBatchOrSep2567MethodViolationCount).toBe(1);
    expect(summary.safeToExposeLocalStreamableHttpEndpoints).toBe(false);
  });

  it('renders bilingual governance controls, filters blocked endpoints, gates approval when blocked, and emits AIProvider telemetry', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onEnforceFirewall = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon88McpRebindingHost, {
      props: {
        entries: SAMPLE_ENTRIES,
        onFeedback,
        onQuarantine,
        onEnforceFirewall,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-localhost-rebinding-posture-pill').textContent).toContain(
      'wildcard-bind-dns-rebinding-jsonrpc-batch-or-legacy-sse-blocked',
    );
    const approveBtn = screen.getByTestId(
      'approve-verified-mcp-local-http-endpoints-btn',
    ) as HTMLButtonElement;
    expect(approveBtn.disabled).toBe(true);

    await fireEvent.click(screen.getByTestId('quarantine-mcp-wildcard-or-batch-endpoints-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-88');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpLocalhostRebindingJsonrpcBatchGuardCard',
        value: 'quarantine-wildcard-or-batch-smuggling-endpoints',
      }),
    );

    await fireEvent.click(screen.getByTestId('enforce-mcp-loopback-origin403-and-sep2567-btn'));
    expect(onEnforceFirewall).toHaveBeenCalledWith('mcp-sess-88');

    await fireEvent.click(
      screen.getByTestId('inspect-mcp-localhost-rebinding-entry-block-0000-cve-2025-49596'),
    );
    expect(onInspect).toHaveBeenCalledWith('block-0000-cve-2025-49596', 'mcp-sess-88');
  });
});
