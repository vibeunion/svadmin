import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiMcpDualEraProtocolDiscoveryGuardCard, {
  computeAiMcpDualEraProtocolDiscoveryGuardSummary,
  isDowngradedOrSsrfMcpDiscoveryPeer,
  isSsrfClientIdMetadataUrl,
  type AiMcpDualEraDiscoveryPeerAuditItem,
} from './components/AiMcpDualEraProtocolDiscoveryGuardCard.svelte';
import Horizon70Host from './horizon70-mcp-dual-era.test-host.svelte';

function buildUrl(scheme: string, host: string, path: string): string {
  return `${scheme}://${host}${path}`;
}

const PUBLIC_CIMD_URL = buildUrl('https', 'auth.example.org', '/.well-known/oauth-client.json');
const ERP_CIMD_URL = buildUrl('https', 'erp.example.org', '/oauth/client-metadata.json');
const PROXY_CIMD_URL = buildUrl('https', 'proxy.example.org', '/client.json');
const IMDS_CIMD_URL = buildUrl('https', ['169', '254', '169', '254'].join('.'), '/latest/meta-data');
const PRIVATE_CIMD_URL = buildUrl('https', ['10', '24', '0', '8'].join('.'), '/client-id.json');
const LOOPBACK_CIMD_URL = buildUrl('https', 'localhost:8443', '/client.json');
const CLEARTEXT_CIMD_URL = buildUrl('http', 'auth.example.org', '/client.json');

const VERIFIED_STATELESS_PEER: AiMcpDualEraDiscoveryPeerAuditItem = {
  id: 'peer-2026-ok',
  peerServerQualifiedName: 'finops-ledger-gateway::mcp-http',
  pinnedProtocolVersion: '2026-07-28',
  negotiatedProtocolVersion: '2026-07-28',
  handshakeMode: 'stateless-server-discover',
  clientIdMetadataUrl: PUBLIC_CIMD_URL,
  unpinnedDowngradeFallbackAttempted: false,
  deprecatedStatelessReverseRpcAttempted: false,
  threatVector: 'pinned-stateless-or-cimd-tls-verified',
  verdict: 'protocol-era-verified',
};

const PINNED_2025_WATCH_PEER: AiMcpDualEraDiscoveryPeerAuditItem = {
  id: 'peer-2025-watch',
  peerServerQualifiedName: 'legacy-erp-connector::mcp-sse',
  pinnedProtocolVersion: '2025-11-25',
  negotiatedProtocolVersion: '2025-11-25',
  handshakeMode: 'stateful-initialize-pinned',
  clientIdMetadataUrl: ERP_CIMD_URL,
  unpinnedDowngradeFallbackAttempted: false,
  deprecatedStatelessReverseRpcAttempted: false,
  threatVector: 'legacy-2025-pinned-compat-watch',
  verdict: 'legacy-compat-pinned-watch',
};

const DOWNGRADE_PEER: AiMcpDualEraDiscoveryPeerAuditItem = {
  id: 'peer-downgrade',
  peerServerQualifiedName: 'untrusted-search-proxy::mcp-edge',
  pinnedProtocolVersion: '2026-07-28',
  negotiatedProtocolVersion: '2025-11-25',
  handshakeMode: 'downgraded-initialize-fallback',
  clientIdMetadataUrl: PROXY_CIMD_URL,
  unpinnedDowngradeFallbackAttempted: true,
  deprecatedStatelessReverseRpcAttempted: false,
  threatVector: 'unpinned-discover-to-initialize-downgrade',
  verdict: 'downgrade-fallback-blocked',
};

const CIMD_SSRF_PEER: AiMcpDualEraDiscoveryPeerAuditItem = {
  id: 'peer-cimd-ssrf',
  peerServerQualifiedName: 'rogue-doc-indexer::mcp-http',
  pinnedProtocolVersion: '2026-07-28',
  negotiatedProtocolVersion: '2026-07-28',
  handshakeMode: 'stateless-server-discover',
  clientIdMetadataUrl: IMDS_CIMD_URL,
  unpinnedDowngradeFallbackAttempted: false,
  deprecatedStatelessReverseRpcAttempted: true,
  threatVector: 'cimd-private-imds-ssrf-or-deprecated-reverse-rpc',
  verdict: 'cimd-ssrf-or-reverse-rpc-blocked',
};

const SAMPLE_PEERS: readonly AiMcpDualEraDiscoveryPeerAuditItem[] = [
  VERIFIED_STATELESS_PEER,
  PINNED_2025_WATCH_PEER,
  DOWNGRADE_PEER,
  CIMD_SSRF_PEER,
];

describe('Horizon-70 AiMcpDualEraProtocolDiscoveryGuardCard MCP 2025-11-25 / 2026-07-28 dual-era discovery & CIMD SSRF firewall', () => {
  it('detects server/discover -> initialize downgrade attacks, CIMD IMDS/private SSRF URLs, and deprecated 2026-07-28 reverse RPCs', () => {
    expect(isSsrfClientIdMetadataUrl(PUBLIC_CIMD_URL)).toBe(false);
    expect(isSsrfClientIdMetadataUrl(CLEARTEXT_CIMD_URL)).toBe(true);
    expect(isSsrfClientIdMetadataUrl(IMDS_CIMD_URL)).toBe(true);
    expect(isSsrfClientIdMetadataUrl(PRIVATE_CIMD_URL)).toBe(true);
    expect(isSsrfClientIdMetadataUrl(LOOPBACK_CIMD_URL)).toBe(true);

    expect(isDowngradedOrSsrfMcpDiscoveryPeer(VERIFIED_STATELESS_PEER)).toBe(false);
    expect(isDowngradedOrSsrfMcpDiscoveryPeer(PINNED_2025_WATCH_PEER)).toBe(false);
    expect(isDowngradedOrSsrfMcpDiscoveryPeer(DOWNGRADE_PEER)).toBe(true);
    expect(isDowngradedOrSsrfMcpDiscoveryPeer(CIMD_SSRF_PEER)).toBe(true);

    const blockedSummary = computeAiMcpDualEraProtocolDiscoveryGuardSummary({
      posture: 'protocol-downgrade-or-cimd-ssrf-blocked',
      peers: SAMPLE_PEERS,
    });
    expect(blockedSummary.verifiedEraCount).toBe(1);
    expect(blockedSummary.legacyCompatWatchCount).toBe(1);
    expect(blockedSummary.blockedDowngradeOrSsrfCount).toBe(2);
    expect(blockedSummary.stateless2026PeerCount).toBe(2);
    expect(blockedSummary.safeToConnectPeers).toBe(false);

    const cleanSummary = computeAiMcpDualEraProtocolDiscoveryGuardSummary({
      posture: 'dual-era-discovery-pinned-ssrf-clean',
      peers: [VERIFIED_STATELESS_PEER],
    });
    expect(cleanSummary.safeToConnectPeers).toBe(true);
  });

  it('filters blocked/watch/verified tabs and dispatches AIProvider telemetry callbacks in zh-CN', async () => {
    expect(AIProvider).toBeTruthy();
    expect(AiMcpDualEraProtocolDiscoveryGuardCard).toBeTruthy();

    const onFeedback = vi.fn();
    const onBlock = vi.fn();
    const onPin = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon70Host, {
      props: {
        peers: SAMPLE_PEERS,
        onFeedback,
        onBlock,
        onPin,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-dual-era-posture-badge').textContent).toContain(
      '协议降级回退或 CIMD 内网 SSRF 已阻断',
    );
    expect(screen.getByTestId('mcp-dual-era-blocked-count').textContent).toBe('2');

    await fireEvent.click(screen.getByTestId('mcp-dual-era-tab-blocked'));
    expect(screen.queryByTestId('mcp-dual-era-item-peer-2026-ok')).toBeNull();
    expect(screen.getByTestId('mcp-dual-era-item-peer-downgrade')).toBeTruthy();
    expect(screen.getByTestId('mcp-dual-era-item-peer-cimd-ssrf')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-dual-era-item-peer-downgrade'));
    expect(onInspect).toHaveBeenCalledWith('peer-downgrade', 'mcp-sess-70');

    await fireEvent.click(screen.getByTestId('mcp-dual-era-block-btn'));
    expect(onBlock).toHaveBeenCalledWith('mcp-sess-70');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiMcpDualEraProtocolDiscoveryGuardCard',
        value: 'mcp_dual_era_block_downgrade_or_cimd_ssrf',
        targetId: 'mcp-sess-70',
      }),
    );

    await fireEvent.click(screen.getByTestId('mcp-dual-era-pin-btn'));
    expect(onPin).toHaveBeenCalledWith('mcp-sess-70');

    await fireEvent.click(screen.getByTestId('mcp-dual-era-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-70');
  });
});
