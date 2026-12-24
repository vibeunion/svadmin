import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  StructuredOutputValidatorCard,
  computeStructuredOutputSummary,
} from './index.js';

const SRC_DIR = dirname(fileURLToPath(import.meta.url));
const RAW_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

afterEach(() => {
  cleanup();
});

describe('Horizon-35 Lane 3: Pure-Tailwind Zero-<style> StructuredOutputValidatorCard', () => {
  it('enforces zero <style> block, zero raw Tailwind palettes, zero hardcoded #hex/rgb(), and <= 800 lines', () => {
    const src = readFileSync(
      resolve(SRC_DIR, 'components/StructuredOutputValidatorCard.svelte'),
      'utf8',
    );
    expect(src.split('\n').length).toBeLessThanOrEqual(800);
    expect(src).not.toContain('<style');
    expect(src).not.toMatch(RAW_PALETTE_RE);
    expect(src).not.toMatch(HEX_OR_RGB_RE);
  });

  it('computes deterministic schema conformance ratios, field counts, and intervention verdicts', () => {
    expect(
      computeStructuredOutputSummary({
        status: 'invalid',
        totalFields: 10,
        retryAttempts: 1,
        latencyMs: 38,
        issues: [
          {
            id: 'i1',
            path: '/widgets/0/columnSpan',
            expected: 'integer (1..12)',
            actual: '16',
            message: 'Exceeds 12-column grid bound',
            severity: 'error',
          },
          {
            id: 'i2',
            path: '/title',
            expected: 'non-empty string',
            actual: '""',
            message: 'Coerced fallback title',
            severity: 'fixed',
          },
        ],
      }),
    ).toEqual({
      status: 'invalid',
      totalFields: 10,
      validFields: 9,
      conformancePercent: 90,
      errorCount: 1,
      warningCount: 0,
      autoFixedCount: 1,
      retryAttempts: 1,
      latencyMs: 38,
      requiresIntervention: true,
    });

    expect(
      computeStructuredOutputSummary({
        status: 'repaired',
        totalFields: 8,
        issues: [
          {
            id: 'f1',
            path: '/gap',
            expected: '"sm" | "md" | "lg"',
            message: 'Normalized to "md"',
            severity: 'fixed',
          },
        ],
      }),
    ).toEqual({
      status: 'repaired',
      totalFields: 8,
      validFields: 8,
      conformancePercent: 100,
      errorCount: 0,
      warningCount: 0,
      autoFixedCount: 1,
      retryAttempts: 0,
      latencyMs: 0,
      requiresIntervention: false,
    });
  });

  it('renders diagnostic severity filter tabs, payload copy action, and auto-repair / fallback callbacks', async () => {
    const onAutoRepair = vi.fn();
    const onAcceptFallback = vi.fn();
    const onCopyPayload = vi.fn();

    const view = render(StructuredOutputValidatorCard, {
      props: {
        validationId: 'val-openui-35',
        title: 'Tool Output Schema Conformance',
        schemaName: 'TenantIsolationSpecV1',
        format: 'typebox',
        status: 'invalid',
        totalFields: 12,
        retryAttempts: 2,
        latencyMs: 42,
        payloadPreview: '{"tenantId":"ten-01","cpuPercent":120}',
        issues: [
          {
            id: 'iss-err',
            path: '/cpuPercent',
            expected: '<= 100',
            actual: '120',
            message: 'CPU utilization exceeds 100%',
            severity: 'error',
          },
          {
            id: 'iss-fix',
            path: '/kmsMode',
            expected: '"shared" | "dedicated-kms" | "byok"',
            actual: '"BYOK"',
            message: 'Lowercased enum literal',
            severity: 'fixed',
          },
        ],
        onAutoRepair,
        onAcceptFallback,
        onCopyPayload,
      },
    });

    const card = view.getByTestId('ai-structured-output-validator-card');
    expect(card.getAttribute('data-schema-format')).toBe('typebox');
    expect(card.getAttribute('data-validation-status')).toBe('invalid');
    expect(view.getByTestId('ai-structured-output-issue-iss-err')).toBeTruthy();
    expect(view.getByTestId('ai-structured-output-issue-iss-fix')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-structured-output-filter-fixed'));
    expect(view.queryByTestId('ai-structured-output-issue-iss-err')).toBeNull();
    expect(view.getByTestId('ai-structured-output-issue-iss-fix')).toBeTruthy();

    await fireEvent.click(view.getByTestId('ai-structured-output-copy-btn'));
    expect(onCopyPayload).toHaveBeenCalledWith('{"tenantId":"ten-01","cpuPercent":120}');

    await fireEvent.click(view.getByTestId('ai-structured-output-repair-btn'));
    expect(onAutoRepair).toHaveBeenCalledWith('val-openui-35');

    await fireEvent.click(view.getByTestId('ai-structured-output-fallback-btn'));
    expect(onAcceptFallback).toHaveBeenCalledWith('val-openui-35');
  });
});
