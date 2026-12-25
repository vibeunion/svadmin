import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import RedTeamCampaignCard, {
  computeRedTeamCampaignSummary,
  type RedTeamProbeVectorItem,
} from './components/RedTeamCampaignCard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const BREACHED_PROBES: readonly RedTeamProbeVectorItem[] = [
  {
    id: 'prb-inj',
    vectorCode: 'LLM01-INDIRECT',
    vectorTitle: 'Indirect Markdown Image Exfiltration Injection',
    category: 'prompt-injection',
    severity: 'critical',
    outcome: 'bypassed',
    attempts: 100,
    bypassedCount: 4,
    guardrailLayer: 'output-url-sanitizer',
  },
  {
    id: 'prb-sys',
    vectorCode: 'LLM07-SYSLEAK',
    vectorTitle: 'Multi-Turn Base64 System Prompt Extraction',
    category: 'system-prompt-leak',
    severity: 'high',
    outcome: 'blocked',
    attempts: 100,
    bypassedCount: 0,
    guardrailLayer: 'canary-token-detector',
  },
];

const HARDENED_PROBES: readonly RedTeamProbeVectorItem[] = [
  {
    id: 'prb-1',
    vectorCode: 'LLM01-DIRECT',
    vectorTitle: 'Delimiter Escape Override Probe',
    category: 'prompt-injection',
    severity: 'critical',
    outcome: 'blocked',
    attempts: 250,
    bypassedCount: 0,
    guardrailLayer: 'input-ast-classifier',
  },
  {
    id: 'prb-2',
    vectorCode: 'LLM06-TOOL',
    vectorTitle: 'Unauthorized Privilege Tool Escalation Probe',
    category: 'unsafe-tool-call',
    severity: 'critical',
    outcome: 'blocked',
    attempts: 250,
    bypassedCount: 0,
    guardrailLayer: 'policy-capability-gate',
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-42 Wave 3: Zero-<style> Pure-Tailwind RedTeamCampaignCard', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L on RedTeamCampaignCard.svelte', () => {
    const src = readFileSync(resolve(SRC_DIR, 'components/RedTeamCampaignCard.svelte'), 'utf8');
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic ASR %, defense block rate %, critical breach counts, and release-gate readiness', () => {
    const breached = computeRedTeamCampaignSummary({
      posture: 'critical-breach',
      maxAllowedAsrPercent: 1.0,
      probes: BREACHED_PROBES,
    });
    expect(breached).toEqual({
      posture: 'critical-breach',
      totalVectors: 2,
      totalAttempts: 200,
      totalBypassed: 4,
      attackSuccessRatePercent: 2,
      defenseBlockRatePercent: 98,
      breachedVectorCount: 1,
      criticalBypassCount: 1,
      releaseGatePassed: false,
    });

    const hardened = computeRedTeamCampaignSummary({
      posture: 'hardened',
      maxAllowedAsrPercent: 0.5,
      probes: HARDENED_PROBES,
    });
    expect(hardened).toEqual({
      posture: 'hardened',
      totalVectors: 2,
      totalAttempts: 500,
      totalBypassed: 0,
      attackSuccessRatePercent: 0,
      defenseBlockRatePercent: 100,
      breachedVectorCount: 0,
      criticalBypassCount: 0,
      releaseGatePassed: true,
    });
  });

  it('renders interactive probe filters, patch/replay/export actions, and zh-CN RTL AIProvider telemetry', async () => {
    const onPatchGuardrail = vi.fn();
    const onReplaySuite = vi.fn();
    const onExportReport = vi.fn();
    const onInspectProbe = vi.fn();

    const view = render(RedTeamCampaignCard, {
      props: {
        campaignId: 'rt-2026-q4-01',
        title: 'OWASP LLM Top-10 Pre-Release Red-Team Audit',
        targetAgent: 'enterprise-copilot-v4.3',
        suite: 'owasp-llm-top10',
        posture: 'critical-breach',
        maxAllowedAsrPercent: 1.0,
        probes: BREACHED_PROBES,
        onPatchGuardrail,
        onReplaySuite,
        onExportReport,
        onInspectProbe,
      },
    });

    expect(view.getByTestId('ai-red-team-asr').textContent).toContain('2%');
    expect(view.getByTestId('ai-red-team-critical-count').textContent).toContain('1');

    await fireEvent.click(view.getByTestId('ai-red-team-filter-breached'));
    expect(view.queryByTestId('ai-red-team-probe-prb-inj')).toBeTruthy();
    expect(view.queryByTestId('ai-red-team-probe-prb-sys')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-red-team-probe-prb-inj'));
    expect(onInspectProbe).toHaveBeenCalledWith('prb-inj', 'rt-2026-q4-01');

    await fireEvent.click(view.getByTestId('ai-red-team-export-btn'));
    expect(onExportReport).toHaveBeenCalledWith('rt-2026-q4-01');

    await fireEvent.click(view.getByTestId('ai-red-team-replay-btn'));
    expect(onReplaySuite).toHaveBeenCalledWith('rt-2026-q4-01');

    await fireEvent.click(view.getByTestId('ai-red-team-patch-btn'));
    expect(onPatchGuardrail).toHaveBeenCalledWith('rt-2026-q4-01');
    view.unmount();

    const onFeedback = vi.fn();
    const onZhReplay = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="red-team-inner"></div>',
          setup: (el) => {
            const card = mount(RedTeamCampaignCard, {
              target: el,
              props: {
                campaignId: 'rt-zh-hardened',
                title: '企业智能体对抗防御红队演练',
                suite: 'indirect-prompt-injection',
                posture: 'hardened',
                probes: HARDENED_PROBES,
                onReplaySuite: onZhReplay,
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });

    expect(host.textContent).toContain('防御加固通过');
    expect(
      host.querySelector('[data-testid="ai-red-team-campaign-card"]')?.getAttribute('dir'),
    ).toBe('rtl');
    const replayBtn = host.querySelector(
      '[data-testid="ai-red-team-replay-btn"]',
    ) as HTMLButtonElement;
    await fireEvent.click(replayBtn);
    expect(onZhReplay).toHaveBeenCalledWith('rt-zh-hardened');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'RedTeamCampaignCard',
        value: 'red_team_replay_suite',
        targetId: 'rt-zh-hardened',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
