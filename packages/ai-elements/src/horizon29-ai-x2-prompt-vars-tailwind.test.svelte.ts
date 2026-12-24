import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  computePromptVariableSummary,
  extractPromptTemplateVariables,
  interpolatePromptTemplate,
  mergePromptVariableSchemas,
} from './components/PromptVariableFormCard.svelte';
import Horizon29AiTestHost from './horizon29-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

const ENGINE_STYLE_WHITELIST = new Set([
  'Canvas.svelte',
  'CodeBlockLine.svelte',
  'Connection.svelte',
  'Controls.svelte',
  'Animated.svelte',
  'Temporary.svelte',
  'Node.svelte',
  'Panel.svelte',
  'Shimmer.svelte',
  'TerminalContent.svelte',
  'TerminalStatus.svelte',
  'Toolbar.svelte',
]);

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte') && !entry.includes('.test')) {
      out.push(full);
    }
  }
  return out;
}

afterEach(() => {
  cleanup();
});

describe('Horizon-29 Lane 3: Full-Package @svadmin/ai-elements Zero-Palette & Internal Zero-<style> Closure + PromptVariableFormCard', () => {
  it('enforces 100% zero raw Tailwind palettes across ALL src/**/*.svelte files and zero <style> outside the 12 engine bridges (including internal/Tooltip.svelte)', () => {
    const allSvelte = collectSvelteFiles(currentDir);
    expect(allSvelte.length).toBeGreaterThanOrEqual(465);

    const styleBearers: string[] = [];
    for (const filePath of allSvelte) {
      const src = readFileSync(filePath, 'utf8');
      const base = filePath.split('/').at(-1) ?? '';
      if (src.includes('<style')) {
        styleBearers.push(base);
      }
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, filePath).not.toMatch(RAW_PALETTE_RE);
    }

    for (const bearer of styleBearers) {
      expect(ENGINE_STYLE_WHITELIST.has(bearer), `Unexpected <style> in ${bearer}`).toBe(true);
    }
    expect(styleBearers.length).toBeLessThanOrEqual(12);
    expect(readFileSync(join(currentDir, './internal/Tooltip.svelte'), 'utf8')).not.toContain(
      '<style',
    );
    expect(readFileSync(join(currentDir, './tailwind.css'), 'utf8')).toContain(
      '@source "./internal";',
    );
  });

  it('extracts, merges, summarizes, and interpolates {{variable}} prompt templates without prototype pollution', () => {
    const tpl = 'Compare {{candidate}} vs {{baseline}} on {{metric}} ({{candidate}}).';
    expect(extractPromptTemplateVariables(tpl)).toEqual(['candidate', 'baseline', 'metric']);
    expect(extractPromptTemplateVariables('Ignore {{__proto__}} and {{ok}}')).toEqual(['ok']);

    const schemas = mergePromptVariableSchemas(tpl, [
      { name: 'metric', label: 'Metric', defaultValue: 'p95_latency' },
    ]);
    expect(schemas).toHaveLength(3);

    const partial = computePromptVariableSummary(schemas, { candidate: 'v2' });
    expect(partial.readyToRun).toBe(false);
    expect(partial.missingRequiredNames).toEqual(['baseline']);

    const full = computePromptVariableSummary(schemas, { candidate: 'v2', baseline: 'v1' });
    expect(full.readyToRun).toBe(true);
    expect(
      interpolatePromptTemplate(tpl, { candidate: 'v2', baseline: 'v1' }, schemas),
    ).toBe('Compare v2 vs v1 on p95_latency (v2).');
  });

  it('renders PromptVariableFormCard with AIProvider zh-CN locale, gates submit until required fields are filled, applies presets, and emits telemetry', async () => {
    const onFeedback = vi.fn();
    const onApplyPrompt = vi.fn();
    const view = render(Horizon29AiTestHost, { onFeedback, onApplyPrompt });

    const root = view.getByTestId('ai-prompt-variable-card');
    expect(root.className).toContain('test-prompt-var-slot-root');

    const submitBtn = view.getByTestId('ai-prompt-submit') as HTMLButtonElement;
    expect(submitBtn.disabled).toBe(true);
    expect(view.getByTestId('ai-prompt-missing-hint').textContent).toContain('service');

    await fireEvent.click(view.getByTestId('ai-prompt-preset-payments-p1'));
    expect(submitBtn.disabled).toBe(false);
    expect(view.getByTestId('ai-prompt-preview').textContent).toBe(
      'Audit service payments-api in ap-northeast-1 with window 15m.',
    );
    expect(onFeedback).toHaveBeenCalledWith({
      component: 'PromptVariableFormCard',
      value: 'preset:payments-p1',
      targetId: 'tpl_sre_audit',
    });

    await fireEvent.click(submitBtn);
    expect(onApplyPrompt).toHaveBeenCalledWith(
      'Audit service payments-api in ap-northeast-1 with window 15m.',
      { service: 'payments-api', region: 'ap-northeast-1', windowMinutes: 15 },
    );

    await fireEvent.click(view.getByTestId('ai-prompt-reset'));
    expect(submitBtn.disabled).toBe(true);
  });
});
