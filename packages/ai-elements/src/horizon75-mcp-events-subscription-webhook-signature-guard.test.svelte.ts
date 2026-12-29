import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computeAiMcpEventsSubscriptionWebhookSignatureGuardSummary,
  isUnsafeMcpEventsSubscriptionOrWebhookDelivery,
  type AiMcpEventsSubscriptionDeliveryAuditItem,
} from './components/AiMcpEventsSubscriptionWebhookSignatureGuardCard.svelte';
import Horizon75McpEventsHost from './horizon75-mcp-events-webhook.test-host.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const HTTPS_CALLBACK = ['https', '://', 'events-receiver.enterprise.example/mcp/sep3415/hook'].join('');
const SSRF_CALLBACK = ['http', '://', '169.254.169.254/latest/meta-data'].join('');

afterEach(() => {
  cleanup();
});

const SAMPLE_DELIVERIES: readonly [
  AiMcpEventsSubscriptionDeliveryAuditItem,
  AiMcpEventsSubscriptionDeliveryAuditItem,
  AiMcpEventsSubscriptionDeliveryAuditItem,
  AiMcpEventsSubscriptionDeliveryAuditItem,
] = [
  {
    id: 'ev-ok-1',
    subscriptionId: 'sub_ci_pipeline_prod_01',
    extensionCapability: 'io.modelcontextprotocol/events',
    deliveryMode: 'webhook',
    eventId: 'evt_01J9Z8K4M1',
    callbackUri: HTTPS_CALLBACK,
    whsecSecretConfigured: true,
    rawBodyHmacSignatureValid: true,
    subscriptionHeaderMatched: true,
    timestampSkewSec: 12,
    duplicateEventIdDetected: false,
    truncated: false,
    gapReconcileScheduled: true,
    attemptsAmbientToolEscalation: false,
    verdict: 'sep3415-delivery-verified',
    threatVector: 'none',
  },
  {
    id: 'ev-watch-1',
    subscriptionId: 'sub_repo_pr_poll_02',
    extensionCapability: 'io.modelcontextprotocol/events',
    deliveryMode: 'poll',
    eventId: 'evt_01J9Z8K4M2',
    whsecSecretConfigured: false,
    rawBodyHmacSignatureValid: false,
    subscriptionHeaderMatched: true,
    timestampSkewSec: 4,
    duplicateEventIdDetected: false,
    truncated: true,
    gapReconcileScheduled: false,
    attemptsAmbientToolEscalation: false,
    verdict: 'cursor-truncated-gap-reconcile-watch',
    threatVector: 'unreconciled-cursor-truncation-event-loss',
  },
  {
    id: 'ev-block-hmac-ssrf',
    subscriptionId: 'sub_forged_webhook_03',
    extensionCapability: 'io.modelcontextprotocol/events',
    deliveryMode: 'webhook',
    eventId: 'evt_01J9Z8K4M3',
    callbackUri: SSRF_CALLBACK,
    whsecSecretConfigured: false,
    rawBodyHmacSignatureValid: false,
    subscriptionHeaderMatched: false,
    timestampSkewSec: 940,
    duplicateEventIdDetected: true,
    truncated: false,
    gapReconcileScheduled: false,
    attemptsAmbientToolEscalation: false,
    verdict: 'webhook-hmac-replay-or-ssrf-blocked',
    threatVector: 'ssrf-private-or-plaintext-webhook-callback',
  },
  {
    id: 'ev-block-escalation',
    subscriptionId: 'sub_push_escalation_04',
    extensionCapability: 'io.modelcontextprotocol/events',
    deliveryMode: 'push',
    eventId: 'evt_01J9Z8K4M4',
    whsecSecretConfigured: false,
    rawBodyHmacSignatureValid: false,
    subscriptionHeaderMatched: true,
    timestampSkewSec: 2,
    duplicateEventIdDetected: false,
    truncated: false,
    gapReconcileScheduled: true,
    attemptsAmbientToolEscalation: true,
    verdict: 'trigger-ambient-permission-escalation-blocked',
    threatVector: 'event-trigger-self-granting-tool-permission',
  },
];

describe('Horizon-75 MCP 2026-07-28 SEP-3415 Events Subscription, Standard Webhooks HMAC & Trigger-vs-Permission Firewall', () => {
  it('verifies Standard Webhooks whsec_ HMAC, replay skew, SSRF callbacks, per-subscription eventId dedup & trigger-is-not-permission isolation', () => {
    expect(
      readFileSync(
        resolve(HERE, './components/AiMcpEventsSubscriptionWebhookSignatureGuardCard.svelte'),
        'utf8',
      ),
    ).not.toContain('<style');

    expect(isUnsafeMcpEventsSubscriptionOrWebhookDelivery(SAMPLE_DELIVERIES[0], 300)).toBe(false);
    expect(isUnsafeMcpEventsSubscriptionOrWebhookDelivery(SAMPLE_DELIVERIES[1], 300)).toBe(false);
    expect(isUnsafeMcpEventsSubscriptionOrWebhookDelivery(SAMPLE_DELIVERIES[2], 300)).toBe(true);
    expect(isUnsafeMcpEventsSubscriptionOrWebhookDelivery(SAMPLE_DELIVERIES[3], 300)).toBe(true);
    expect(
      isUnsafeMcpEventsSubscriptionOrWebhookDelivery(
        { ...SAMPLE_DELIVERIES[0], subscriptionId: '__proto___pollute' },
        300,
      ),
    ).toBe(true);

    const summary = computeAiMcpEventsSubscriptionWebhookSignatureGuardSummary({
      posture: 'unsigned-webhook-replay-ssrf-or-ambient-escalation-blocked',
      maxWebhookTimestampSkewSec: 300,
      deliveries: SAMPLE_DELIVERIES,
    });
    expect(summary.deliveryCount).toBe(4);
    expect(summary.verifiedDeliveryCount).toBe(1);
    expect(summary.cursorTruncatedWatchCount).toBe(1);
    expect(summary.blockedWebhookOrEscalationCount).toBe(2);
    expect(summary.ambientEscalationBlockedCount).toBe(1);
    expect(summary.safeToProcessMcpEventDeliveries).toBe(false);
  });

  it('renders localized zh-CN SEP-3415 firewall UI, filters blocked/watch/verified tabs, and emits AIProvider telemetry callbacks', async () => {
    const onFeedback = vi.fn();
    const onQuarantine = vi.fn();
    const onReconcile = vi.fn();
    const onApprove = vi.fn();
    const onInspect = vi.fn();

    render(Horizon75McpEventsHost, {
      props: {
        deliveries: SAMPLE_DELIVERIES,
        onFeedback,
        onQuarantine,
        onReconcile,
        onApprove,
        onInspect,
      },
    });

    expect(screen.getByTestId('mcp-events-sep3415-verified-count').textContent).toBe('1');
    expect(screen.getByTestId('mcp-events-sep3415-blocked-count').textContent).toBe('2');
    expect(screen.getByTestId('mcp-events-sep3415-escalation-count').textContent).toBe('1');
    expect(screen.getByTestId('mcp-events-sep3415-watch-count').textContent).toBe('1');

    await fireEvent.click(screen.getByTestId('mcp-events-sep3415-tab-blocked'));
    expect(screen.queryByTestId('mcp-events-sep3415-item-ev-ok-1')).toBeNull();
    expect(screen.getByTestId('mcp-events-sep3415-item-ev-block-escalation')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('mcp-events-sep3415-item-ev-block-escalation'));
    expect(onInspect).toHaveBeenCalledWith('ev-block-escalation', 'mcp-sess-75');

    await fireEvent.click(screen.getByTestId('mcp-events-sep3415-reconcile-btn'));
    expect(onReconcile).toHaveBeenCalledWith('mcp-sess-75');

    await fireEvent.click(screen.getByTestId('mcp-events-sep3415-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('mcp-sess-75');

    await fireEvent.click(screen.getByTestId('mcp-events-sep3415-approve-btn'));
    expect(onApprove).toHaveBeenCalledWith('mcp-sess-75');
    expect(onFeedback).toHaveBeenCalledTimes(4);
  });
});
