import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpServerTrustCard,
  computeAiMcpServerTrustSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-50 Milestone Lane 3: AiMcpServerTrustCard Enterprise MCP Supply-Chain & Rug-Pull Governance', () => {
  it('computes verified vs drifted manifest digests, quarantined servers, and invocation gating', () => {
    const summary = computeAiMcpServerTrustSummary({
      posture: 'untrusted-fenced',
      servers: [
        {
          id: 's1',
          serverName: 'mcp-github-readonly',
          transport: 'streamable-http-mtls',
          oauthAudienceBound: true,
          pinnedManifestHash: 'sha256:aaaa1111bbbb2222',
          liveManifestHash: 'sha256:aaaa1111bbbb2222',
          exposedToolCount: 8,
          privilegedShellAccess: false,
          verdict: 'pinned-verified',
        },
        {
          id: 's2',
          serverName: 'mcp-community-shell',
          transport: 'remote-sse-unverified',
          oauthAudienceBound: false,
          pinnedManifestHash: 'sha256:1111222233334444',
          liveManifestHash: 'sha256:9999888877776666',
          exposedToolCount: 5,
          privilegedShellAccess: true,
          verdict: 'rugpull-quarantined',
        },
      ],
    });

    expect(summary.verifiedCount).toBe(1);
    expect(summary.quarantinedCount).toBe(1);
    expect(summary.privilegedShellCount).toBe(1);
    expect(summary.totalExposedTools).toBe(13);
    expect(summary.invocationAllowed).toBe(false);
  });

  it('renders AiMcpServerTrustCard, filters drifted/privileged servers, and invokes governance callbacks', async () => {
    const onPin = vi.fn();
    const onQuarantine = vi.fn();
    const onReverify = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpServerTrustCard, {
      registryId: 'reg-prod-broker',
      title: 'Enterprise MCP Broker Supply-Chain Trust',
      posture: 'schema-drift-review',
      onPinVerifiedDigests: onPin,
      onQuarantineDriftedServers: onQuarantine,
      onReverifyAttestations: onReverify,
      onInspectServer: onInspect,
      servers: [
        {
          id: 'srv-ok',
          serverName: 'mcp-postgres-audit',
          transport: 'stdio-sandboxed',
          oauthAudienceBound: true,
          pinnedManifestHash: 'sha256:abcd1234ef00',
          liveManifestHash: 'sha256:abcd1234ef00',
          exposedToolCount: 6,
          privilegedShellAccess: false,
          verdict: 'pinned-verified',
        },
        {
          id: 'srv-drift',
          serverName: 'mcp-fs-admin',
          transport: 'stdio-sandboxed',
          oauthAudienceBound: true,
          pinnedManifestHash: 'sha256:1111aaaa0000',
          liveManifestHash: 'sha256:2222bbbb9999',
          exposedToolCount: 4,
          privilegedShellAccess: true,
          verdict: 'schema-digest-drifted',
        },
      ],
    });

    expect(screen.getByTestId('mcp-trust-verified-count').textContent).toBe('1/2');
    expect(screen.getByTestId('mcp-trust-drifted-count').textContent).toBe('1');
    expect(screen.getByTestId('mcp-trust-tools-count').textContent).toBe('10');

    await fireEvent.click(screen.getByTestId('mcp-trust-tab-privileged'));
    expect(screen.queryByTestId('mcp-trust-item-srv-ok')).toBeNull();
    expect(screen.getByTestId('mcp-trust-item-srv-drift')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-trust-item-srv-drift'));
    expect(onInspect).toHaveBeenCalledWith('srv-drift', 'reg-prod-broker');

    await fireEvent.click(screen.getByTestId('mcp-trust-reverify-btn'));
    expect(onReverify).toHaveBeenCalledWith('reg-prod-broker');

    await fireEvent.click(screen.getByTestId('mcp-trust-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('reg-prod-broker');

    await fireEvent.click(screen.getByTestId('mcp-trust-pin-btn'));
    expect(onPin).toHaveBeenCalledWith('reg-prod-broker');
  });
});
