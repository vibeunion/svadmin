import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRawSnippet, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import AIProvider from './components/AIProvider.svelte';
import DlpRedactionAuditCard, {
  computeDlpRedactionSummary,
  type DlpRedactionSpanItem,
} from './components/DlpRedactionAuditCard.svelte';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /(?<![-\w])(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b|(?<![-\w])(?:bg|text|border)-(?:white|black)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

const LEAK_RISK_SPANS: readonly DlpRedactionSpanItem[] = [
  {
    id: 'sp-pan',
    entityType: 'CREDIT_CARD_PAN',
    detectorRule: 'luhn-pan-v3',
    direction: 'prompt-ingress',
    confidencePercent: 99,
    occurrenceCount: 2,
    action: 'tokenized',
    maskedSample: '4111-••••-••••-1111',
  },
  {
    id: 'sp-key',
    entityType: 'PRIVATE_API_SECRET',
    detectorRule: 'entropy-secret-v2',
    direction: 'tool-payload',
    confidencePercent: 97,
    occurrenceCount: 1,
    action: 'blocked',
    maskedSample: 'sk_live_••••••••9a2f',
  },
  {
    id: 'sp-email',
    entityType: 'PERSONAL_EMAIL',
    detectorRule: 'rfc5322-pii-v1',
    direction: 'response-egress',
    confidencePercent: 92,
    occurrenceCount: 3,
    action: 'passthrough',
    maskedSample: 'c•••@customer.example',
  },
];

const SANITIZED_SPANS: readonly DlpRedactionSpanItem[] = [
  {
    id: 'sp-phi-1',
    entityType: 'PATIENT_MRN',
    detectorRule: 'hipaa-mrn-v4',
    direction: 'prompt-ingress',
    confidencePercent: 98,
    occurrenceCount: 1,
    action: 'redacted',
    maskedSample: '[REDACTED_MRN]',
  },
  {
    id: 'sp-phi-2',
    entityType: 'PHONE_E164',
    detectorRule: 'hipaa-phone-v2',
    direction: 'response-egress',
    confidencePercent: 96,
    occurrenceCount: 2,
    action: 'tokenized',
    maskedSample: '<TOK_PHONE_84A1>',
  },
];

afterEach(() => {
  cleanup();
});

describe('Horizon-43 Wave 3: Zero-<style> Pure-Tailwind DlpRedactionAuditCard', () => {
  it('enforces zero-<style>, zero raw palette, zero hex/rgb, and <= 800L on DlpRedactionAuditCard.svelte', () => {
    const src = readFileSync(resolve(SRC_DIR, 'components/DlpRedactionAuditCard.svelte'), 'utf8');
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic sanitized/blocked/unredacted span counts, average confidence %, and egress safety', () => {
    const leakSummary = computeDlpRedactionSummary({
      posture: 'leak-risk',
      spans: LEAK_RISK_SPANS,
    });
    expect(leakSummary).toEqual({
      posture: 'leak-risk',
      totalSpans: 3,
      totalOccurrences: 6,
      sanitizedCount: 1,
      blockedCount: 1,
      unredactedLeakCount: 1,
      avgConfidencePercent: 96,
      egressSafe: false,
    });

    const sanitizedSummary = computeDlpRedactionSummary({
      posture: 'sanitized',
      spans: SANITIZED_SPANS,
    });
    expect(sanitizedSummary).toEqual({
      posture: 'sanitized',
      totalSpans: 2,
      totalOccurrences: 3,
      sanitizedCount: 2,
      blockedCount: 0,
      unredactedLeakCount: 0,
      avgConfidencePercent: 97,
      egressSafe: true,
    });
  });

  it('renders interactive span filters, quarantine/allow/export actions, and zh-CN RTL AIProvider telemetry', async () => {
    const onQuarantineTurn = vi.fn();
    const onAllowException = vi.fn();
    const onExportAuditLog = vi.fn();
    const onInspectSpan = vi.fn();

    const view = render(DlpRedactionAuditCard, {
      props: {
        traceId: 'dlp-turn-2026-8801',
        title: 'Prompt & Egress PII/Secret DLP Inspection',
        policyProfile: 'pci-dss-pan',
        channel: 'settlement-copilot',
        posture: 'leak-risk',
        spans: LEAK_RISK_SPANS,
        onQuarantineTurn,
        onAllowException,
        onExportAuditLog,
        onInspectSpan,
      },
    });

    expect(view.getByTestId('ai-dlp-sanitized-count').textContent).toContain('1');
    expect(view.getByTestId('ai-dlp-leak-count').textContent).toContain('1');

    await fireEvent.click(view.getByTestId('ai-dlp-filter-blocked'));
    expect(view.queryByTestId('ai-dlp-span-sp-key')).toBeTruthy();
    expect(view.queryByTestId('ai-dlp-span-sp-pan')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-dlp-filter-unredacted'));
    expect(view.queryByTestId('ai-dlp-span-sp-email')).toBeTruthy();
    expect(view.queryByTestId('ai-dlp-span-sp-key')).toBeNull();

    await fireEvent.click(view.getByTestId('ai-dlp-span-sp-email'));
    expect(onInspectSpan).toHaveBeenCalledWith('sp-email', 'dlp-turn-2026-8801');

    await fireEvent.click(view.getByTestId('ai-dlp-export-btn'));
    expect(onExportAuditLog).toHaveBeenCalledWith('dlp-turn-2026-8801');

    await fireEvent.click(view.getByTestId('ai-dlp-allow-btn'));
    expect(onAllowException).toHaveBeenCalledWith('dlp-turn-2026-8801');

    await fireEvent.click(view.getByTestId('ai-dlp-quarantine-btn'));
    expect(onQuarantineTurn).toHaveBeenCalledWith('dlp-turn-2026-8801');
    view.unmount();

    const onFeedback = vi.fn();
    const onZhExport = vi.fn();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const inst = mount(AIProvider, {
      target: host,
      props: {
        locale: 'zh-CN',
        dir: 'rtl',
        telemetry: { onFeedback },
        children: createRawSnippet(() => ({
          render: () => '<div id="dlp-audit-inner"></div>',
          setup: (el) => {
            const card = mount(DlpRedactionAuditCard, {
              target: el,
              props: {
                traceId: 'dlp-zh-sanitized',
                title: '医疗问诊隐私实体实时脱敏审计',
                policyProfile: 'hipaa-phi',
                posture: 'sanitized',
                spans: SANITIZED_SPANS,
                onExportAuditLog: onZhExport,
              },
            });
            return () => {
              void unmount(card);
            };
          },
        })),
      },
    });

    expect(host.textContent).toContain('已脱敏放行');
    expect(
      host.querySelector('[data-testid="ai-dlp-redaction-audit-card"]')?.getAttribute('dir'),
    ).toBe('rtl');
    const exportBtn = host.querySelector(
      '[data-testid="ai-dlp-export-btn"]',
    ) as HTMLButtonElement;
    await fireEvent.click(exportBtn);
    expect(onZhExport).toHaveBeenCalledWith('dlp-zh-sanitized');
    expect(onFeedback).toHaveBeenCalledWith(
      expect.objectContaining({
        component: 'DlpRedactionAuditCard',
        value: 'dlp_export_audit_log',
        targetId: 'dlp-zh-sanitized',
      }),
    );
    await unmount(inst);
    host.remove();
  });
});
