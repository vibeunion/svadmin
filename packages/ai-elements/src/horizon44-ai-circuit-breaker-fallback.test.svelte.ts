import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import AiCircuitBreakerFallbackCard, {
  computeAiCircuitBreakerSummary,
  type AiUpstreamEndpointHealth,
} from './components/AiCircuitBreakerFallbackCard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const FAILOVER_UPSTREAMS: readonly AiUpstreamEndpointHealth[] = [
  {
    id: 'up-ap-primary',
    endpointName: 'inference-tier1-tokyo',
    regionCode: 'ap-northeast-1',
    priorityRank: 1,
    circuitState: 'open',
    errorRate5xxPercent: 14.2,
    rateLimit429Percent: 28.5,
    ttftP95Ms: 1850,
    cooldownRemainingSeconds: 45,
    activeTrafficPercent: 0,
  },
  {
    id: 'up-sg-standby',
    endpointName: 'inference-tier2-singapore',
    regionCode: 'ap-southeast-1',
    priorityRank: 2,
    circuitState: 'closed',
    errorRate5xxPercent: 0.2,
    rateLimit429Percent: 0.5,
    ttftP95Ms: 420,
    cooldownRemainingSeconds: 0,
    activeTrafficPercent: 85,
  },
  {
    id: 'up-eu-probe',
    endpointName: 'inference-tier3-frankfurt',
    regionCode: 'eu-central-1',
    priorityRank: 3,
    circuitState: 'half-open',
    errorRate5xxPercent: 1.5,
    rateLimit429Percent: 2.0,
    ttftP95Ms: 620,
    cooldownRemainingSeconds: 12,
    activeTrafficPercent: 15,
  },
];

const NOMINAL_UPSTREAMS: readonly AiUpstreamEndpointHealth[] = [
  {
    id: 'up-primary-ok',
    endpointName: 'inference-tier1-tokyo',
    regionCode: 'ap-northeast-1',
    priorityRank: 1,
    circuitState: 'closed',
    errorRate5xxPercent: 0.1,
    rateLimit429Percent: 0,
    ttftP95Ms: 310,
    cooldownRemainingSeconds: 0,
    activeTrafficPercent: 100,
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-44 Wave 3: Zero-<style> Pure-Tailwind AiCircuitBreakerFallbackCard', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L across AiCircuitBreakerFallbackCard & modularized exports', () => {
    for (const rel of [
      'components/AiCircuitBreakerFallbackCard.svelte',
      'horizon-governance-exports.ts',
      'horizon-exports.ts',
    ]) {
      const src = readFileSync(resolve(SRC_DIR, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src).not.toContain('<style');
      expect(src).not.toMatch(RAW_PALETTE_RE);
      expect(src).not.toMatch(HEX_OR_RGB_RE);
    }
  });

  it('computes deterministic circuit states, active primary endpoint, weighted TTFT P95, and healthy quorum', () => {
    const failoverSummary = computeAiCircuitBreakerSummary({
      posture: 'failover-active',
      upstreams: FAILOVER_UPSTREAMS,
    });
    expect(failoverSummary).toEqual({
      posture: 'failover-active',
      totalUpstreams: 3,
      closedCount: 1,
      halfOpenCount: 1,
      openTrippedCount: 1,
      activePrimaryEndpoint: 'inference-tier2-singapore',
      weightedTtftP95Ms: 450,
      maxErrorOrThrottlePercent: 42.7,
      healthyQuorum: true,
    });

    const nominalSummary = computeAiCircuitBreakerSummary({
      posture: 'nominal',
      upstreams: NOMINAL_UPSTREAMS,
    });
    expect(nominalSummary).toEqual({
      posture: 'nominal',
      totalUpstreams: 1,
      closedCount: 1,
      halfOpenCount: 0,
      openTrippedCount: 0,
      activePrimaryEndpoint: 'inference-tier1-tokyo',
      weightedTtftP95Ms: 310,
      maxErrorOrThrottlePercent: 0.1,
      healthyQuorum: true,
    });
  });

  it('renders interactive circuit state filters, failover/probe/export actions, and zh-CN RTL AIProvider telemetry', async () => {
    const onForceFailover = vi.fn();
    const onResetHalfOpen = vi.fn();
    const onExportHealthLog = vi.fn();
    const onInspectUpstream = vi.fn();

    const view = render(AiCircuitBreakerFallbackCard, {
      props: {
        gatewayId: 'gw-apac-reasoning',
        title: 'Multi-Region LLM Inference Circuit-Breaker & Failover',
        policyMode: 'latency-hedged',
        modelAlias: 'enterprise-reasoning-v4',
        posture: 'failover-active',
        upstreams: FAILOVER_UPSTREAMS,
        onForceFailover,
        onResetHalfOpen,
        onExportHealthLog,
        onInspectUpstream,
      },
    });

    expect(view.getByTestId('ai-cb-closed-count').textContent).toContain('1/3');
    expect(view.getByTestId('ai-cb-tripped-count').textContent).toContain('1');
    expect(view.getByTestId('ai-cb-active-primary').textContent).toContain(
      'inference-tier2-singapore',
    );

    await fireEvent.click(view.getByTestId('ai-cb-filter-tripped'));
    expect(view.queryByTestId('ai-cb-upstream-up-ap-primary')).toBeTruthy();
    expect(view.queryByTestId('ai-cb-upstream-up-sg-standby')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-cb-filter-degraded'));
    expect(view.queryByTestId('ai-cb-upstream-up-eu-probe')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-cb-upstream-up-eu-probe'));
    expect(onInspectUpstream).toHaveBeenCalledWith('up-eu-probe', 'gw-apac-reasoning');

    await fireEvent.click(view.getByTestId('ai-cb-export-btn'));
    expect(onExportHealthLog).toHaveBeenCalledWith('gw-apac-reasoning');

    await fireEvent.click(view.getByTestId('ai-cb-reset-btn'));
    expect(onResetHalfOpen).toHaveBeenCalledWith('gw-apac-reasoning');

    await fireEvent.click(view.getByTestId('ai-cb-failover-btn'));
    expect(onForceFailover).toHaveBeenCalledWith('gw-apac-reasoning');
    view.unmount();

    const onFeedback = vi.fn();
    const onZhFailover = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="cb-fallback-inner"></div>',
          setup: (el) => {
            const card = mount(AiCircuitBreakerFallbackCard, {
              target: el,
              props: {
                gatewayId: 'gw-zh-nominal',
                title: '多地域推理网关熔断与自动灾备调度',
                policyMode: 'regional-residency',
                posture: 'nominal',
                upstreams: NOMINAL_UPSTREAMS,
                onForceFailover: onZhFailover,
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });

    expect(host.textContent).toContain('主链路健康');
    expect(
      host.querySelector('[data-testid="ai-circuit-breaker-fallback-card"]')?.getAttribute('dir'),
    ).toBe('rtl');
    const failoverBtn = host.querySelector(
      '[data-testid="ai-cb-failover-btn"]',
    ) as HTMLButtonElement;
    await fireEvent.click(failoverBtn);
    expect(onZhFailover).toHaveBeenCalledWith('gw-zh-nominal');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'AiCircuitBreakerFallbackCard',
        value: 'cb_force_failover',
        targetId: 'gw-zh-nominal',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
