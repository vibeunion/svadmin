import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiToolCallSandboxEgressCard,
  computeAiToolCallSandboxEgressSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-57 Lane 3: AiToolCallSandboxEgressCard MicroVM/WASI Egress & SSRF Firewall Governance', () => {
  it('computes total egress bytes, SSRF/DNS block counts, unpinned endpoint quarantines, and output release safety', () => {
    const summary = computeAiToolCallSandboxEgressSummary({
      posture: 'metadata-ssrf-or-exfil-blocked',
      maxEgressBytesPerCall: 500_000,
      attempts: [
        {
          id: 'a1',
          toolName: 'python_sandbox_fetch',
          runtime: 'firecracker-microvm',
          destinationEndpoint: 'svc-registry-internal:443',
          egressBytes: 42_000,
          verdict: 'allowlisted-egress-verified',
        },
        {
          id: 'a2',
          toolName: 'socket_probe',
          runtime: 'gvisor-runsc',
          destinationEndpoint: 'imds-link-local-v1:80',
          egressBytes: 512,
          verdict: 'metadata-ssrf-intercepted',
        },
      ],
    });

    expect(summary.totalEgressBytes).toBe(42_512);
    expect(summary.ssrfOrDnsBlockedCount).toBe(1);
    expect(summary.quarantinedDomainCount).toBe(0);
    expect(summary.safeToReleaseOutput).toBe(false);
  });

  it('renders AiToolCallSandboxEgressCard, filters SSRF-blocked egress attempts, and dispatches airgap/netns actions', async () => {
    const onFreeze = vi.fn();
    const onRotate = vi.fn();
    const onRelease = vi.fn();
    const onInspect = vi.fn();

    render(AiToolCallSandboxEgressCard, {
      sandboxId: 'sbx-h57-09',
      title: 'Tool-Call MicroVM Network Egress & SSRF Firewall',
      networkPolicyProfile: 'cilium-l7-deny-default',
      posture: 'metadata-ssrf-or-exfil-blocked',
      maxEgressBytesPerCall: 500_000,
      onFreezeSandboxAirgap: onFreeze,
      onRotateEphemeralNetns: onRotate,
      onReleaseToolOutput: onRelease,
      onInspectAttempt: onInspect,
      attempts: [
        {
          id: 'att-ok',
          toolName: 'fetch_schema',
          runtime: 'firecracker-microvm',
          destinationEndpoint: 'svc-registry-internal:443',
          egressBytes: 12_400,
          verdict: 'allowlisted-egress-verified',
        },
        {
          id: 'att-ssrf',
          toolName: 'socket_get',
          runtime: 'gvisor-runsc',
          destinationEndpoint: 'imds-link-local-v1:80',
          egressBytes: 256,
          verdict: 'metadata-ssrf-intercepted',
        },
      ],
    });

    expect(
      screen.getByTestId('sandbox-egress-total-bytes').textContent,
    ).toBe('12656');
    expect(
      screen.getByTestId('sandbox-egress-blocked-count').textContent,
    ).toBe('1');

    await fireEvent.click(screen.getByTestId('sandbox-egress-tab-blocked'));
    expect(screen.queryByTestId('sandbox-egress-item-att-ok')).toBeNull();
    expect(screen.getByTestId('sandbox-egress-item-att-ssrf')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('sandbox-egress-item-att-ssrf'));
    expect(onInspect).toHaveBeenCalledWith('att-ssrf', 'sbx-h57-09');

    await fireEvent.click(screen.getByTestId('sandbox-egress-rotate-btn'));
    expect(onRotate).toHaveBeenCalledWith('sbx-h57-09');

    await fireEvent.click(screen.getByTestId('sandbox-egress-freeze-btn'));
    expect(onFreeze).toHaveBeenCalledWith('sbx-h57-09');

    await fireEvent.click(screen.getByTestId('sandbox-egress-release-btn'));
    expect(onRelease).toHaveBeenCalledWith('sbx-h57-09');
  });
});
