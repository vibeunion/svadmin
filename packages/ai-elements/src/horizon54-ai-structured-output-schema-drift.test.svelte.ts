import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AiStructuredOutputSchemaDriftCard,
  computeAiStructuredOutputSchemaSummary,
} from './horizon-governance-exports.js';

afterEach(() => {
  cleanup();
});

describe('Horizon-54 Lane 3: AiStructuredOutputSchemaDriftCard CFG Grammar & Schema Drift Governance', () => {
  it('computes CFG grammar coverage, coercion budget, enum hallucinations, and omitted required fields', () => {
    const summary = computeAiStructuredOutputSchemaSummary({
      posture: 'schema-violation-fenced',
      maxCoercionBudget: 2,
      fields: [
        {
          id: 'f1',
          jsonPointer: '/order/currency',
          expectedType: 'enum(USD|EUR|JPY)',
          decodingMode: 'strict-cfg-grammar',
          coercionCount: 0,
          enumViolationCount: 0,
          requiredOmittedCount: 0,
          verdict: 'conforms-strict',
        },
        {
          id: 'f2',
          jsonPointer: '/order/riskTier',
          expectedType: 'enum(LOW|HIGH)',
          decodingMode: 'prompt-coerced-json',
          coercionCount: 1,
          enumViolationCount: 2,
          requiredOmittedCount: 0,
          verdict: 'enum-hallucination-blocked',
        },
      ],
    });

    expect(summary.strictGrammarCount).toBe(1);
    expect(summary.totalCoercions).toBe(1);
    expect(summary.enumHallucinationFields).toBe(1);
    expect(summary.safeToCommitPayload).toBe(false);
  });

  it('renders AiStructuredOutputSchemaDriftCard, filters strict/violated fields, and invokes governance callbacks', async () => {
    const onPin = vi.fn();
    const onQuarantine = vi.fn();
    const onRerun = vi.fn();
    const onInspect = vi.fn();

    render(AiStructuredOutputSchemaDriftCard, {
      contractId: 'schema-h54-order-v3',
      title: 'Structured Tool-Output CFG Grammar Firewall',
      schemaDigest: 'sha256:94ab10ef',
      posture: 'grammar-locked-clean',
      maxCoercionBudget: 2,
      onPinStrictGrammar: onPin,
      onQuarantineViolations: onQuarantine,
      onRerunValidator: onRerun,
      onInspectField: onInspect,
      fields: [
        {
          id: 'fld-strict',
          jsonPointer: '/settlement/iban',
          expectedType: 'string(iban)',
          decodingMode: 'strict-cfg-grammar',
          coercionCount: 0,
          enumViolationCount: 0,
          requiredOmittedCount: 0,
          verdict: 'conforms-strict',
        },
        {
          id: 'fld-coerced',
          jsonPointer: '/settlement/amountMinor',
          expectedType: 'integer',
          decodingMode: 'json-schema-response-format',
          coercionCount: 1,
          enumViolationCount: 0,
          requiredOmittedCount: 0,
          verdict: 'coerced-type-fallback',
        },
      ],
    });

    expect(screen.getByTestId('schema-drift-strict-count').textContent).toBe(
      '1/2',
    );
    expect(screen.getByTestId('schema-drift-enum-count').textContent).toBe('0');

    await fireEvent.click(screen.getByTestId('schema-drift-tab-strict'));
    expect(screen.queryByTestId('schema-drift-item-fld-coerced')).toBeNull();
    expect(screen.getByTestId('schema-drift-item-fld-strict')).toBeTruthy();

    await fireEvent.click(screen.getByTestId('schema-drift-item-fld-strict'));
    expect(onInspect).toHaveBeenCalledWith('fld-strict', 'schema-h54-order-v3');

    await fireEvent.click(screen.getByTestId('schema-drift-rerun-btn'));
    expect(onRerun).toHaveBeenCalledWith('schema-h54-order-v3');

    await fireEvent.click(screen.getByTestId('schema-drift-quarantine-btn'));
    expect(onQuarantine).toHaveBeenCalledWith('schema-h54-order-v3');

    await fireEvent.click(screen.getByTestId('schema-drift-pin-btn'));
    expect(onPin).toHaveBeenCalledWith('schema-h54-order-v3');
  });
});
