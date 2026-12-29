import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeAiMcpHeaderRoutingCacheScopeGuardSummary,
  hasSep2243HeaderBodyDesync,
  isMismatchedHeaderOrUnsafeCacheMcpFrame,
  type AiMcpHeaderRoutingCacheAuditFrame,
} from './components/AiMcpHeaderRoutingCacheScopeGuardCard.svelte';
import Horizon76McpHeadersHost from './horizon76-mcp-header-routing-cache.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const RES_URI = ['file', '://', '/workspace/tenant-a/ledger.sql'].join('');
const SMUGGLED_URI = ['file', '://', '/workspace/public/readme.md'].join('');

afterEach(() => {
  cleanup();
});

const SAMPLE_FRAMES: readonly [
  AiMcpHeaderRoutingCacheAuditFrame,
  AiMcpHeaderRoutingCacheAuditFrame,
  AiMcpHeaderRoutingCacheAuditFrame,
  AiMcpHeaderRoutingCacheAuditFrame,
] = [
  {
    id: 'fr-ok-1',
    gatewayRouteId: 'gw-envoy-mcp-prod-01',
    jsonRpcMethod: 'tools/call',
    mcpMethodHeader: 'tools/call',
    bodyTargetNameOrUri: 'billing.query_invoices',
    mcpNameHeader: 'billing.query_invoices',
    mcpProtocolVersionHeader: '2026-07-28',
    metaProtocolVersion: '2026-07-28',
    cacheScope: 'private',
    ttlMs: 0,
    tenantFilteredOrConfidentialPayload: true,
    metaLogLevelRequested: true,
    emittedLogNotificationsCount: 1,
    rejectedWith32020: false,
    verdict: 'sep2243-and-sep2549-frame-verified',
    threatVector: 'none',
  },
  {
    id: 'fr-watch-1',
    gatewayRouteId: 'gw-envoy-mcp-prod-02',
    jsonRpcMethod: 'server/discover',
    mcpMethodHeader: 'server/discover',
    mcpProtocolVersionHeader: '2026-07-28',
    metaProtocolVersion: '2026-07-28',
    cacheScope: 'omitted',
    ttlMs: 0,
    tenantFilteredOrConfidentialPayload: false,
    metaLogLevelRequested: false,
    emittedLogNotificationsCount: 0,
    rejectedWith32020: false,
    verdict: 'cache-hint-defaulted-private-zero-ttl-watch',
    threatVector: 'none',
  },
  {
    id: 'fr-desync-32020',
    gatewayRouteId: 'gw-smuggled-waf-bypass-03',
    jsonRpcMethod: 'resources/read',
    mcpMethodHeader: 'resources/read',
    bodyTargetNameOrUri: RES_URI,
    mcpNameHeader: SMUGGLED_URI,
    mcpProtocolVersionHeader: '2026-07-28',
    metaProtocolVersion: '2025-11-25',
    cacheScope: 'private',
    ttlMs: 0,
    tenantFilteredOrConfidentialPayload: true,
    metaLogLevelRequested: false,
    emittedLogNotificationsCount: 0,
    rejectedWith32020: true,
    verdict: 'sep2243-header-body-desync-32020-rejected',
    threatVector: 'mcp-name-header-target-uri-or-tool-mismatch',
  },
  {
    id: 'fr-cache-poison-log-leak',
    gatewayRouteId: 'gw-cdn-shared-catalog-04',
    jsonRpcMethod: 'tools/list',
    mcpMethodHeader: 'tools/list',
    mcpProtocolVersionHeader: '2026-07-28',
    metaProtocolVersion: '2026-07-28',
    cacheScope: 'public',
    ttlMs: 600000,
    tenantFilteredOrConfidentialPayload: true,
    metaLogLevelRequested: false,
    emittedLogNotificationsCount: 4,
    rejectedWith32020: false,
    verdict: 'sep2549-cross-tenant-cache-or-sep2575-log-leak-blocked',
    threatVector: 'tenant-scoped-payload-marked-public-cache-poisoning',
  },
];

describe('Horizon-76 AiMcpHeaderRoutingCacheScopeGuardCard (MCP 2026-07-28 SEP-2243 & SEP-2549 / SEP-2575)', () => {
  it('enforces zero-<style> pure Tailwind markup and detects SEP-2243 -32020 header-body desync, SEP-2549 cache poisoning, and SEP-2575 log leaks', () => {
    const src = readFileSync(
      resolve(HERE, './components/AiMcpHeaderRoutingCacheScopeGuardCard.svelte'),
      'utf8',
    );
    expect(src).not.toContain('<style');

    expect(hasSep2243HeaderBodyDesync(SAMPLE_FRAMES[0])).toBe(false);
    expect(hasSep2243HeaderBodyDesync(SAMPLE_FRAMES[2])).toBe(true);
    expect(isMismatchedHeaderOrUnsafeCacheMcpFrame(SAMPLE_FRAMES[0])).toBe(false);
    expect(isMismatchedHeaderOrUnsafeCacheMcpFrame(SAMPLE_FRAMES[2])).toBe(true);
    expect(isMismatchedHeaderOrUnsafeCacheMcpFrame(SAMPLE_FRAMES[3])).toBe(true);

    const sum = computeAiMcpHeaderRoutingCacheScopeGuardSummary({
      posture: 'header-body-desync-32020-or-public-cache-poisoning-blocked',
      frames: SAMPLE_FRAMES,
    });
    expect(sum.frameCount).toBe(4);
    expect(sum.verifiedFrameCount).toBe(1);
    expect(sum.defaultedCacheHintWatchCount).toBe(1);
    expect(sum.headerDesync32020Count).toBe(1);
    expect(sum.cachePoisoningOrLogLeakBlockedCount).toBe(1);
    expect(sum.safeToRouteMcpGatewayFrames).toBe(false);
  });

  it('renders zh-CN AIProvider localization, tab filters, and telemetry callbacks', async () => {
    const onFeedback = vi.fn();
    const onReject = vi.fn();
    const onClamp = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon76McpHeadersHost, {
      frames: SAMPLE_FRAMES,
      onFeedback,
      onReject,
      onClamp,
      onApprove,
      onInspect,
    });

    expect(screen.getByTestId('mcp-sep2243-verified-count').textContent).toBe('1/4');
    expect(screen.getByTestId('mcp-sep2243-desync-count').textContent).toBe('1');
    expect(screen.getByTestId('mcp-sep2549-cache-blocked-count').textContent).toBe('1');
    expect(screen.getByTestId('mcp-sep2549-watch-count').textContent).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-sep2243-tab-blocked'));
    expect(screen.getByTestId('mcp-sep2243-item-fr-desync-32020')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-sep2243-item-fr-desync-32020'));
    expect(onInspect).toHaveBeenCalledWith('fr-desync-32020', 'mcp-sess-76');

    await fireEvent.click(screen.getByTestId('mcp-sep2243-reject-32020-btn'));
    expect(onReject).toHaveBeenCalledWith('mcp-sess-76');

    await fireEvent.click(screen.getByTestId('mcp-sep2549-clamp-cache-btn'));
    expect(onClamp).toHaveBeenCalledWith('mcp-sess-76');

    await fireEvent.click(screen.getByTestId('mcp-sep2243-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-76');
    expect(onFeedback).toHaveBeenCalledTimes(4);
  });
});
