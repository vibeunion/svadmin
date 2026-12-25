import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import PolicyComplianceScorecard, {
  computePolicyComplianceSummary,
  type PolicyComplianceControlItem,
} from './components/PolicyComplianceScorecard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const BLOCKED_CONTROLS: readonly PolicyComplianceControlItem[] = [
  {
    id: 'ctrl-lineage',
    controlCode: 'ISO-42001-A.6.2',
    controlTitle: 'Training Corpus Provenance & Lineage Attestation',
    domain: 'data-lineage',
    status: 'passed',
    scorePercent: 98,
    requiredThresholdPercent: 95,
    evidenceCount: 4,
  },
  {
    id: 'ctrl-oversight',
    controlCode: 'EU-AI-ART-14',
    controlTitle: 'Human-in-the-Loop Override Gate Verification',
    domain: 'human-oversight',
    status: 'warning',
    scorePercent: 91,
    requiredThresholdPercent: 90,
    evidenceCount: 0,
  },
  {
    id: 'ctrl-drift',
    controlCode: 'NIST-MEASURE-2.7',
    controlTitle: 'Post-Deployment Distribution Drift Telemetry',
    domain: 'drift-monitoring',
    status: 'failed',
    scorePercent: 78,
    requiredThresholdPercent: 90,
    evidenceCount: 1,
  },
];

const READY_CONTROLS: readonly PolicyComplianceControlItem[] = [
  {
    id: 'ctrl-1',
    controlCode: 'ISO-42001-A.6.2',
    controlTitle: 'Dataset Lineage Signed Manifest',
    domain: 'data-lineage',
    status: 'passed',
    scorePercent: 99,
    requiredThresholdPercent: 95,
    evidenceCount: 3,
  },
  {
    id: 'ctrl-2',
    controlCode: 'SOC2-CC7.4',
    controlTitle: 'Regional Data Residency Isolation',
    domain: 'retention-privacy',
    status: 'passed',
    scorePercent: 97,
    requiredThresholdPercent: 95,
    evidenceCount: 2,
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-41 Wave 3: Zero-<style> Pure-Tailwind PolicyComplianceScorecard', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L on PolicyComplianceScorecard.svelte', () => {
    const src = readFileSync(resolve(SRC_DIR, 'components/PolicyComplianceScorecard.svelte'), 'utf8');
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic compliance control counts, missing evidence alerts, and release-gate readiness', () => {
    const blocked = computePolicyComplianceSummary({
      verdict: 'non-compliant',
      controls: BLOCKED_CONTROLS,
    });
    expect(blocked).toEqual({
      verdict: 'non-compliant',
      totalControls: 3,
      passedCount: 1,
      warningCount: 1,
      failedCount: 1,
      waivedCount: 0,
      overallScorePercent: 89,
      releaseReady: false,
      missingEvidenceCount: 1,
    });

    const ready = computePolicyComplianceSummary({
      verdict: 'compliant',
      controls: READY_CONTROLS,
    });
    expect(ready).toEqual({
      verdict: 'compliant',
      totalControls: 2,
      passedCount: 2,
      warningCount: 0,
      failedCount: 0,
      waivedCount: 0,
      overallScorePercent: 98,
      releaseReady: true,
      missingEvidenceCount: 0,
    });
  });

  it('renders interactive control filters, hold/export/sign-off actions, and zh-CN RTL AIProvider telemetry', async () => {
    const onHoldRelease = vi.fn();
    const onExportEvidence = vi.fn();
    const onInspectControl = vi.fn();

    const view = render(PolicyComplianceScorecard, {
      props: {
        auditId: 'aud-iso-2026-q4',
        title: 'ISO/IEC 42001 Production Release Attestation',
        modelVersion: 'enterprise-reasoner-v4.3',
        framework: 'iso-42001',
        riskTier: 'high-impact',
        verdict: 'non-compliant',
        controls: BLOCKED_CONTROLS,
        onHoldRelease,
        onExportEvidence,
        onInspectControl,
      },
    });

    expect(view.getByTestId('ai-policy-compliance-evidence-alert')).toBeTruthy();
    expect(view.getByTestId('ai-policy-compliance-gate-pill').textContent).toContain('GATE BLOCKED');

    await fireEvent.click(view.getByTestId('ai-policy-compliance-filter-missing-evidence'));
    expect(view.queryByTestId('ai-policy-compliance-ctrl-ctrl-oversight')).toBeTruthy();
    expect(view.queryByTestId('ai-policy-compliance-ctrl-ctrl-lineage')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-policy-compliance-inspect-ctrl-oversight'));
    expect(onInspectControl).toHaveBeenCalledWith('ctrl-oversight', 'aud-iso-2026-q4');

    await fireEvent.click(view.getByTestId('ai-policy-compliance-export-btn'));
    expect(onExportEvidence).toHaveBeenCalledWith('aud-iso-2026-q4');

    await fireEvent.click(view.getByTestId('ai-policy-compliance-hold-btn'));
    expect(onHoldRelease).toHaveBeenCalledWith('aud-iso-2026-q4');
    view.unmount();

    const onFeedback = vi.fn();
    const onApproveRelease = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="policy-inner"></div>',
          setup: (el) => {
            const card = mount(PolicyComplianceScorecard, {
              target: el,
              props: {
                auditId: 'aud-zh-ready',
                title: '企业模型发布治理门禁核验',
                framework: 'soc2-ai-controls',
                verdict: 'compliant',
                controls: READY_CONTROLS,
                onApproveRelease,
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });

    expect(host.textContent).toContain('合规放行');
    expect(host.textContent).toContain('准予上线');
    expect(
      host.querySelector('[data-testid="ai-policy-compliance-scorecard"]')?.getAttribute('dir'),
    ).toBe('rtl');
    const approveBtn = host.querySelector(
      '[data-testid="ai-policy-compliance-approve-btn"]',
    ) as HTMLButtonElement;
    await fireEvent.click(approveBtn);
    expect(onApproveRelease).toHaveBeenCalledWith('aud-zh-ready');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'PolicyComplianceScorecard',
        value: 'policy_compliance_approve_release',
        targetId: 'aud-zh-ready',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
