import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiMcpResourceSubscriptionFloodCard,
  computeAiMcpResourceSubscriptionFloodSummary,
} from './horizon-governance-exports.js';

const FILE_SCHEME = 'file' + '://';
const IMDS_URI = 'http' + '://169.254.169.254/latest/meta-data/iam';

afterEach(() => {
  cleanup();
});

describe('Horizon-61 Lane 3: AiMcpResourceSubscriptionFloodCard MCP Resource Subscription Coalesce & SSRF Firewall', () => {
  it('computes coalesced subscriptions, notification flood circuit-breaks, SSRF/unjailed URI blocks, and live context sync safety', () => {
    const summary = computeAiMcpResourceSubscriptionFloodSummary({
      posture: 'flood-or-ssrf-uri-blocked',
      maxUpdatesPerMinPerResource: 60,
      maxTotalSubscriptions: 32,
      subscriptions: [
        {
          id: 's1',
          serverName: 'workspace-fs-mcp',
          resourceUri: `${FILE_SCHEME}/workspace/repo/package.json`,
          uriClass: 'workspace-jailed-uri',
          updatesPerMin: 4,
          coalesceWindowMs: 250,
          verdict: 'coalesced-within-quota',
        },
        {
          id: 's2',
          serverName: 'noisy-log-tail-mcp',
          resourceUri: `${FILE_SCHEME}/workspace/repo/logs/access.log`,
          uriClass: 'workspace-jailed-uri',
          updatesPerMin: 420,
          coalesceWindowMs: 50,
          verdict: 'notification-storm-circuit-broken',
        },
        {
          id: 's3',
          serverName: 'untrusted-proxy-mcp',
          resourceUri: IMDS_URI,
          uriClass: 'unpinned-remote-ssrf',
          updatesPerMin: 1,
          coalesceWindowMs: 250,
          verdict: 'ssrf-or-unjailed-uri-blocked',
        },
      ],
    });

    expect(summary.healthySubscriptionCount).toBe(1);
    expect(summary.stormOrSsrfBlockedCount).toBe(2);
    expect(summary.overRateLimitCount).toBe(1);
    expect(summary.quotaExceeded).toBe(false);
    expect(summary.safeForLiveContextSync).toBe(false);
  });

  it('renders AiMcpResourceSubscriptionFloodCard, filters blocked subscriptions, and dispatches circuit-break/debounce/prune/inspect callbacks', async () => {
    const onBreak = vi.fn();
    const onDebounce = vi.fn();
    const onPrune = vi.fn();
    const onInspect = vi.fn();

    render(AiMcpResourceSubscriptionFloodCard, {
      sessionId: 'sess-mcp-sub-h61',
      title: 'MCP Resource Subscription Flood & SSRF Firewall',
      posture: 'flood-or-ssrf-uri-blocked',
      maxUpdatesPerMinPerResource: 60,
      maxTotalSubscriptions: 16,
      onCircuitBreakFloodStreams: onBreak,
      onTightenCoalesceDebounce: onDebounce,
      onPruneStaleSubscriptions: onPrune,
      onInspectSubscription: onInspect,
      subscriptions: [
        {
          id: 'sub-ok',
          serverName: 'docs-mcp',
          resourceUri: `${FILE_SCHEME}/workspace/docs/architecture.md`,
          uriClass: 'workspace-jailed-uri',
          updatesPerMin: 3,
          coalesceWindowMs: 300,
          verdict: 'coalesced-within-quota',
        },
        {
          id: 'sub-flood',
          serverName: 'rogue-mcp',
          resourceUri: IMDS_URI,
          uriClass: 'unpinned-remote-ssrf',
          updatesPerMin: 180,
          coalesceWindowMs: 10,
          verdict: 'ssrf-or-unjailed-uri-blocked',
        },
      ],
    });

    expect(
      screen
        .getByTestId('ai-mcp-resource-subscription-flood-card')
        .getAttribute('data-sync-safe'),
    ).toBe('false');
    expect(
      screen.getByTestId('mcp-sub-flood-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-sub-flood-tab-blocked'));
    expect(screen.queryByTestId('mcp-sub-flood-item-sub-ok')).toBeNull();
    await fireEvent.click(screen.getByTestId('mcp-sub-flood-item-sub-flood'));
    expect(onInspect).toHaveBeenCalledWith('sub-flood', 'sess-mcp-sub-h61');

    await fireEvent.click(screen.getByTestId('mcp-sub-flood-prune-btn'));
    await fireEvent.click(
      screen.getByTestId('mcp-sub-flood-circuitbreak-btn'),
    );
    await fireEvent.click(screen.getByTestId('mcp-sub-flood-debounce-btn'));
    expect(onPrune).toHaveBeenCalledWith('sess-mcp-sub-h61');
    expect(onBreak).toHaveBeenCalledWith('sess-mcp-sub-h61');
    expect(onDebounce).toHaveBeenCalledWith('sess-mcp-sub-h61');
  });
});
