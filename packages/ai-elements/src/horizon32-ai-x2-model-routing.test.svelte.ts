import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { AIProviderFeedbackEvent } from './ai-provider-context.js';
import {
  computeModelRoutingSummary,
  type ModelRouteCandidate,
} from './horizon-exports.js';
import Horizon32AiTestHost from './horizon32-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(currentDir, '..');

const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;
const HARDCODED_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/u;

describe('Horizon-32 @svadmin/ai-elements zero-rgba ai.css closure & ModelRoutingCard multi-gateway governance', () => {
  const mounted: Array<{ instance: Record<string, unknown>; host: HTMLElement }> = [];

  afterEach(() => {
    while (mounted.length > 0) {
      const entry = mounted.pop();
      if (entry) {
        unmount(entry.instance);
        entry.host.remove();
      }
    }
  });

  it('enforces pure semantic Tailwind v4 in ModelRoutingCard.svelte and @layer components color-mix in ai.css', () => {
    const cardSrc = readFileSync(
      join(currentDir, './components/ModelRoutingCard.svelte'),
      'utf8',
    );
    const withoutVars = cardSrc.replace(/--[A-Za-z0-9_-]+/gu, '');
    expect(cardSrc).not.toContain('<style');
    expect(cardSrc).not.toContain('@apply');
    expect(withoutVars).not.toMatch(RAW_PALETTE_RE);
    expect(withoutVars).not.toMatch(HARDCODED_COLOR_RE);
    expect(cardSrc.split('\n').length).toBeLessThanOrEqual(800);

    const aiCss = readFileSync(join(PACKAGE_ROOT, 'src/ai.css'), 'utf8');
    const aiCompCss = readFileSync(join(PACKAGE_ROOT, 'src/styles/ai-components.css'), 'utf8');
    expect(`${aiCss}\n${aiCompCss}`).toContain('@layer components');
    expect(aiCss).not.toMatch(HARDCODED_COLOR_RE);
    expect(aiCompCss).not.toMatch(HARDCODED_COLOR_RE);
  });

  it('computes routing fallback summary and drives manual model pinning, re-probe & AIProvider telemetry', () => {
    const sampleCandidates: readonly ModelRouteCandidate[] = [
      {
        id: 'primary',
        modelId: 'claude-4-sonnet',
        provider: 'anthropic-ap',
        status: 'rate-limited',
        ttftMs: 1420,
        reason: 'HTTP 429 TPM burst threshold reached on primary pool',
      },
      {
        id: 'fallback_1',
        modelId: 'gemini-3-pro',
        provider: 'vertex-sg',
        status: 'selected',
        ttftMs: 310,
        estimatedCostUsd: 0.0042,
        score: 0.96,
        reason: 'Selected automatically by fallback-chain with 310ms TTFT',
      },
      {
        id: 'standby_2',
        modelId: 'gpt-5-mini',
        provider: 'openai-east',
        status: 'standby',
        ttftMs: 240,
        estimatedCostUsd: 0.0011,
        score: 0.89,
      },
      {
        id: 'tripped_3',
        modelId: 'deepseek-r2',
        provider: 'self-hosted',
        status: 'circuit-open',
        reason: 'Circuit breaker open after 3 consecutive upstream timeouts',
      },
    ];

    expect(computeModelRoutingSummary(sampleCandidates)).toEqual({
      totalCandidates: 4,
      healthyCandidates: 2,
      degradedCandidates: 2,
      selectedModelId: 'gemini-3-pro',
      fallbackTriggered: true,
    });

    const pinned: ModelRouteCandidate[] = [];
    const retriedIds: Array<string | undefined> = [];
    const telemetryEvents: AIProviderFeedbackEvent[] = [];

    const host = document.createElement('div');
    document.body.appendChild(host);
    const instance = mount(Horizon32AiTestHost, {
      target: host,
      props: {
        candidates: sampleCandidates,
        onPinModel: (cand) => pinned.push(cand),
        onRetryFallback: (reqId) => retriedIds.push(reqId),
        onTelemetry: (ev) => telemetryEvents.push(ev),
      },
    });
    flushSync();
    mounted.push({ instance: instance as Record<string, unknown>, host });

    expect(
      host.querySelector('[data-testid="ai-model-routing-selected-badge"]')?.textContent,
    ).toContain('gemini-3-pro');
    expect(host.querySelector('[data-testid="ai-model-routing-fallback-flag"]')).toBeTruthy();
    expect(host.querySelector('[data-testid="ai-model-routing-pin-tripped_3"]')).toBeNull();

    (host.querySelector('[data-testid="ai-model-routing-pin-standby_2"]') as HTMLButtonElement).click();
    flushSync();

    expect(pinned.map((c) => c.modelId)).toEqual(['gpt-5-mini']);
    expect(
      host.querySelector('[data-testid="ai-model-routing-selected-badge"]')?.textContent,
    ).toContain('gpt-5-mini');

    (host.querySelector('[data-testid="ai-model-routing-retry"]') as HTMLButtonElement).click();
    flushSync();

    expect(retriedIds).toEqual(['req-h32-router-01']);
    expect(telemetryEvents.map((e) => e.value)).toEqual([
      'pin:gpt-5-mini',
      'retry_fallback',
    ]);
  });
});
