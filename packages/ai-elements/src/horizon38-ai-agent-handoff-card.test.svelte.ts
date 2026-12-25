import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AgentHandoffCard,
  computeAgentHandoffCardSummary,
} from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-38 Lane 3: Pure-Tailwind Zero-<style> AgentHandoffCard', () => {
  it('enforces zero <style> block, zero raw Tailwind palettes, zero hardcoded #hex/rgb(), and <= 800 lines', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/AgentHandoffCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic compression ratio, redaction counts, duration, and HITL gate posture', () => {
    expect(
      computeAgentHandoffCardSummary({
        status: 'pending-approval',
        sourceContextTokens: 10000,
        transferredTokens: 2500,
        hops: [
          { id: 'h1', fromAgent: 'planner', toAgent: 'sanitizer', transferredTokens: 4000, latencyMs: 120, redactedKeys: 3 },
          { id: 'h2', fromAgent: 'sanitizer', toAgent: 'deployer', transferredTokens: 2500, latencyMs: 280, gated: true },
        ],
      }),
    ).toEqual({
      status: 'pending-approval',
      totalHops: 2,
      gatedCount: 1,
      totalRedactedKeys: 3,
      totalDurationMs: 400,
      compressionRatioPercent: 75,
      requiresApproval: true,
    });
  });

  it('renders hop filter tabs, HITL GATE badge, and approve/intercept/inspect callbacks', async () => {
    const onApproveHandoff = vi.fn();
    const onInterceptHandoff = vi.fn();
    const onInspectHop = vi.fn();

    const view = render(AgentHandoffCard, {
      props: {
        handoffId: 'hf-38',
        title: 'Production Release Agent Delegation',
        protocol: 'a2a-jsonrpc',
        status: 'pending-approval',
        sourceAgent: 'release-planner',
        targetAgent: 'infra-deployer',
        sourceContextTokens: 8000,
        transferredTokens: 2000,
        hops: [
          {
            id: 'hop-san',
            fromAgent: 'release-planner',
            toAgent: 'secret-scrubber',
            transferredTokens: 3200,
            latencyMs: 90,
            redactedKeys: 2,
            summary: 'Stripped API keys and session cookies',
          },
          {
            id: 'hop-dep',
            fromAgent: 'secret-scrubber',
            toAgent: 'infra-deployer',
            transferredTokens: 2000,
            latencyMs: 150,
            gated: true,
            summary: 'Awaiting operator sign-off',
          },
        ],
        onApproveHandoff,
        onInterceptHandoff,
        onInspectHop,
      },
    });

    const card = view.getByTestId('ai-agent-handoff-card');
    expect(card.getAttribute('data-handoff-protocol')).toBe('a2a-jsonrpc');
    expect(view.getByTestId('ai-handoff-gate-badge').textContent?.trim()).toContain('HITL GATE');

    await fireEvent.click(view.getByTestId('ai-handoff-filter-gated'));
    expect(view.queryByTestId('ai-handoff-hop-hop-san')).toBeNull();
    expect(view.getByTestId('ai-handoff-hop-hop-dep')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-handoff-filter-redacted'));
    expect(view.getByTestId('ai-handoff-hop-hop-san')).toBeTruthy();
    expect(view.queryByTestId('ai-handoff-hop-hop-dep')).toBeNull();

    const hopBtn = view.getByTestId('ai-handoff-hop-hop-san').querySelector('button');
    if (!hopBtn) throw new Error('Expected hop button');
    await fireEvent.click(hopBtn);
    expect(onInspectHop).toHaveBeenCalledWith('hop-san', 'hf-38');

    await fireEvent.click(view.getByTestId('ai-handoff-intercept-btn'));
    expect(onInterceptHandoff).toHaveBeenCalledWith('hf-38');

    await fireEvent.click(view.getByTestId('ai-handoff-approve-btn'));
    expect(onApproveHandoff).toHaveBeenCalledWith('hf-38');
  });
});
