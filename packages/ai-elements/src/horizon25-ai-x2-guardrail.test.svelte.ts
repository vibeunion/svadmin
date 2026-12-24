import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { computeGuardrailVerdictSummary } from './components/GuardrailPolicyCard.svelte';
import Horizon25AIHost from './horizon25-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readFile = (rel: string): string => readFileSync(join(currentDir, rel), 'utf8');
const RAW_PALETTE_RE = /\b(?:emerald|amber|orange|slate|zinc|gray|red|green|blue|yellow)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-25 Lane 3: Zero-Palette/RGBA AI Elements Closure & Pure-Tailwind GuardrailPolicyCard', () => {
  it('enforces zero <style> blocks, zero hardcoded colors/rgba(), and zero raw Tailwind palettes across all 6 cleaned/new AI components', () => {
    for (const rel of [
      './components/AIFileTree.svelte',
      './components/Attachments.svelte',
      './components/ConfirmationCard.svelte',
      './components/ExecutionPlanCard.svelte',
      './components/FeedbackActions.svelte',
      './components/GuardrailPolicyCard.svelte',
    ]) {
      const src = readFile(rel);
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(src, rel).not.toMatch(/\brgba?\(/iu);
      expect(src, rel).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('computes guardrail verdict precedence, redacted entity totals, and inspection latency accurately', () => {
    const summary = computeGuardrailVerdictSummary([
      { id: 'r1', name: 'RBAC', category: 'rbac', verdict: 'passed', latencyMs: 4 },
      { id: 'r2', name: 'PII', category: 'pii', verdict: 'redacted', redactedCount: 3, latencyMs: 7 },
      { id: 'r3', name: 'Cost', category: 'cost', verdict: 'flagged', latencyMs: 2 },
    ]);

    expect(summary).toEqual({
      total: 3,
      passed: 1,
      redacted: 1,
      flagged: 1,
      blocked: 0,
      totalRedactedEntities: 3,
      totalLatencyMs: 13,
      overallVerdict: 'flagged',
    });
  });

  it('renders GuardrailPolicyCard with AIProvider zh-CN locale, semantic slots, expandable evidence, override, and audit export telemetry', async () => {
    const onOverrideRule = vi.fn();
    const onExportAudit = vi.fn();
    const onFeedback = vi.fn();

    const view = render(Horizon25AIHost, {
      locale: 'zh-CN',
      onOverrideRule,
      onExportAudit,
      telemetry: { onFeedback },
      slotClasses: { summary: 'custom-guardrail-summary' },
    });

    const root = view.getByTestId('ai-guardrail-policy-card');
    expect(root.className).toContain('provider-guardrail-root');
    expect(root.getAttribute('data-verdict')).toBe('blocked');
    expect(root.getAttribute('data-stage')).toBe('tool');
    expect(view.getByTestId('ai-guardrail-overall-verdict').textContent).toContain('已拦截');
    expect(view.getByTestId('ai-guardrail-summary').className).toContain('custom-guardrail-summary');

    await fireEvent.click(view.getByTestId('ai-guardrail-evidence-btn-rule-inj'));
    expect(view.getByTestId('ai-guardrail-evidence-rule-inj').textContent).toContain(
      'IGNORE PREVIOUS INSTRUCTIONS',
    );

    await fireEvent.click(view.getByTestId('ai-guardrail-override-rule-inj'));
    expect(onOverrideRule).toHaveBeenCalledWith(
      'rule-inj',
      expect.objectContaining({ id: 'rule-inj', category: 'injection' }),
    );
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'GuardrailPolicyCard',
        value: 'override:rule-inj',
        targetId: 'pol-prod-01',
      }),
    );

    await fireEvent.click(view.getByTestId('ai-guardrail-export'));
    expect(onExportAudit).toHaveBeenCalledWith(
      expect.objectContaining({ overallVerdict: 'blocked', totalRedactedEntities: 2 }),
    );
  });
});
