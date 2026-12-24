import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import type { AIProviderFeedbackEvent } from './ai-provider-context.js';
import {
  computeToolApprovalBatchSummary,
  type ToolApprovalBatchDecision,
  type ToolApprovalBatchItem,
} from './horizon-exports.js';
import Horizon31AiTestHost from './horizon31-ai.test-host.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = resolve(currentDir, '..');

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

const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

function collectSvelteFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      results.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte') && !entry.includes('.test')) {
      results.push(full);
    }
  }
  return results;
}

describe('Horizon-31 @svadmin/ai-elements repo-wide zero-palette closure & ToolApprovalBatchCard HITL governance', () => {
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

  it('enforces 100% zero raw Tailwind palettes across ALL 472 src/ and vendor/streamdown/ Svelte files and strict 12-engine <style> cap', () => {
    const srcSvelte = collectSvelteFiles(currentDir);
    const vendorSvelte = collectSvelteFiles(join(PACKAGE_ROOT, 'vendor/streamdown'));
    expect(srcSvelte.length).toBeGreaterThanOrEqual(472);
    expect(vendorSvelte.length).toBeGreaterThanOrEqual(8);

    const styleBearers: string[] = [];
    for (const file of srcSvelte) {
      const base = file.split('/').at(-1) ?? '';
      const content = readFileSync(file, 'utf8');
      const withoutVars = content.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, `${file} must have zero raw Tailwind color palettes`).not.toMatch(RAW_PALETTE_RE);
      expect(content.split('\n').length, `${file} must stay <= 800 lines`).toBeLessThanOrEqual(800);
      if (content.includes('<style')) styleBearers.push(base);
    }
    for (const bearer of styleBearers) {
      expect(ENGINE_STYLE_WHITELIST.has(bearer), `Unexpected <style> in ${bearer}`).toBe(true);
    }
    expect(styleBearers.length).toBeLessThanOrEqual(12);
    expect(
      readFileSync(join(currentDir, './components/ToolApprovalBatchCard.svelte'), 'utf8'),
    ).not.toContain('<style');

    for (const file of vendorSvelte) {
      const content = readFileSync(file, 'utf8');
      const withoutVars = content.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(content, `${file} must have zero <style>`).not.toContain('<style');
      expect(withoutVars, `${file} must have zero raw Tailwind color palettes`).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('computes batch approval risk counts and drives interactive select-safe, JSON args preview, audit note, confirm & telemetry', () => {
    const sampleItems: readonly ToolApprovalBatchItem[] = [
      {
        id: 'call_read',
        toolName: 'query_cluster_metrics',
        serverName: 'prometheus-mcp',
        description: '读取近 15 分钟网关延迟指标',
        riskLevel: 'low',
        arguments: { window: '15m', cluster: 'ap-sg-1' },
      },
      {
        id: 'call_scale',
        toolName: 'scale_worker_pool',
        serverName: 'k8s-mcp',
        description: '将推理节点副本数从 4 扩容至 6',
        riskLevel: 'medium',
        arguments: { deployment: 'llm-worker', replicas: 6 },
      },
      {
        id: 'call_drop',
        toolName: 'purge_dlq_stream',
        serverName: 'redis-mcp',
        description: '清空死信队列历史消息（不可逆）',
        riskLevel: 'high',
        arguments: { stream: 'jobs:dlq', force: true },
      },
    ];

    expect(
      computeToolApprovalBatchSummary(sampleItems, new Set(['call_read', 'call_scale', 'call_drop'])),
    ).toEqual({
      totalCount: 3,
      selectedCount: 3,
      rejectedCount: 0,
      highRiskCount: 1,
      highRiskSelectedCount: 1,
    });

    const decisions: ToolApprovalBatchDecision[] = [];
    const telemetryEvents: AIProviderFeedbackEvent[] = [];
    const host = document.createElement('div');
    document.body.appendChild(host);
    const instance = mount(Horizon31AiTestHost, {
      target: host,
      props: {
        items: sampleItems,
        onConfirmBatch: (d) => decisions.push(d),
        onTelemetry: (ev) => telemetryEvents.push(ev),
      },
    });
    flushSync();
    mounted.push({ instance: instance as Record<string, unknown>, host });

    expect(host.querySelector('[data-testid="ai-tool-batch-count-badge"]')?.textContent).toContain('2/3');

    (host.querySelector('[data-testid="ai-tool-batch-select-all"]') as HTMLButtonElement).click();
    flushSync();
    expect(host.querySelector('[data-testid="ai-tool-batch-count-badge"]')?.textContent).toContain('3/3');

    (host.querySelector('[data-testid="ai-tool-batch-select-safe"]') as HTMLButtonElement).click();
    flushSync();
    expect(host.querySelector('[data-testid="ai-tool-batch-count-badge"]')?.textContent).toContain('2/3');

    (host.querySelector('[data-testid="ai-tool-batch-args-btn-call_scale"]') as HTMLButtonElement).click();
    flushSync();
    expect(host.querySelector('[data-testid="ai-tool-batch-args-call_scale"]')?.textContent).toContain('llm-worker');

    const noteInput = host.querySelector('[data-testid="ai-tool-batch-note"]') as HTMLInputElement;
    noteInput.value = '放行只读与扩容，拦截死信清空';
    noteInput.dispatchEvent(new Event('input', { bubbles: true }));
    flushSync();

    (host.querySelector('[data-testid="ai-tool-batch-confirm"]') as HTMLButtonElement).click();
    flushSync();

    expect(decisions).toEqual([
      {
        approvedIds: ['call_read', 'call_scale'],
        rejectedIds: ['call_drop'],
        note: '放行只读与扩容，拦截死信清空',
      },
    ]);
    expect(telemetryEvents.map((e) => e.value)).toEqual(['select_safe_only', 'confirm:2/3']);
  });
});
