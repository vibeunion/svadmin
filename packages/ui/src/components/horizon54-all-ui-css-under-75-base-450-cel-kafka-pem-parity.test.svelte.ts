import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CelPolicyExpressionInput,
  KafkaTopicPartitionUriInput,
  PemCertificateChainInput,
  ProFormCelPolicyExpression,
  ProFormKafkaTopicPartitionUri,
  ProFormPemCertificateChain,
  inspectPemCertificateChainSpec,
  parseCelPolicyExpressionSpec,
  parseKafkaTopicPartitionUriSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const anatomyDir = join(uiStylesDir, 'anatomy');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-54 Lane 1: base.css <= 450L, 100% (10/10) UI Hand-Authored Non-Token/Base CSS <= 75L & CEL/KafkaURI/PEM ProForm Parity', () => {
  it('converges base.css <= 450L, all 10/10 @svadmin/ui non-token/base stylesheets <= 75L (0 #hex, 0 rgb()), and sibling stylesheets <= 15L', () => {
    const baseCss = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
    expect(baseCss.trimEnd().split('\n').length).toBeLessThanOrEqual(450);
    expect(baseCss).not.toContain('data-print-hide');

    for (const rel of [
      join(uiSrcDir, 'tailwind.css'),
      join(uiStylesDir, 'aliases.css'),
      join(uiStylesDir, 'component-tokens.css'),
    ]) {
      const txt = readFileSync(rel, 'utf8');
      expect(txt.trimEnd().split('\n').length).toBeLessThanOrEqual(75);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(txt).not.toMatch(/\brgba?\s*\(/iu);
    }

    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css'));
    expect(anatomyFiles.length).toBe(7);
    for (const fn of anatomyFiles) {
      const content = readFileSync(join(anatomyDir, fn), 'utf8');
      expect(
        content.trimEnd().split('\n').length,
        `${fn} should be <= 75L`,
      ).toBeLessThanOrEqual(75);
      expect(content).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    for (const [sibRel, maxLines] of [
      ['packages/ai-elements/src/styles/ai-components.css', 15],
      ['packages/ai-elements/src/ai.css', 15],
      ['packages/flow/src/flow.css', 15],
      ['packages/charts/src/layerchart/svadmin-layerchart.css', 15],
      ['packages/surface/src/styles/editor.css', 15],
      ['docs/src/styles/custom.css', 12],
    ] as const) {
      const txt = readFileSync(join(repoRoot, sibRel), 'utf8');
      expect(
        txt.trimEnd().split('\n').length,
        `${sibRel} <= ${maxLines}L`,
      ).toBeLessThanOrEqual(maxLines);
      expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    }
  });

  it('validates and renders CelPolicyExpressionInput, KafkaTopicPartitionUriInput, PemCertificateChainInput and their ProForm wrappers', async () => {
    expect(
      parseCelPolicyExpressionSpec(
        'request.auth.claims.tid == resource.tenant_id',
      ).posture,
    ).toBe('deterministic-bounded-cel');
    expect(
      parseCelPolicyExpressionSpec(
        'a.exists(x, x.b.all(y, y.c.exists(z, z == 1)))',
      ).posture,
    ).toBe('nested-comprehension-watch');
    expect(parseCelPolicyExpressionSpec('true').posture).toBe(
      'tautology-or-unsafe-ident-risk',
    );
    expect(parseCelPolicyExpressionSpec('request.__proto__ == "x"').valid).toBe(
      false,
    );

    expect(
      parseKafkaTopicPartitionUriSpec(
        'kafka://prod-events-eu1/ledger.settlement.v2/12@849201',
      ).posture,
    ).toBe('pinned-partition-offset');
    expect(
      parseKafkaTopicPartitionUriSpec(
        'redpanda://streaming-core/telemetry.spans.v1@latest',
      ).posture,
    ).toBe('latest-tail-consumer-watch');
    expect(
      parseKafkaTopicPartitionUriSpec(
        'kafka://prod-events-eu1/__consumer_offsets/0@earliest',
      ).posture,
    ).toBe('earliest-replay-or-internal-risk');
    expect(
      parseKafkaTopicPartitionUriSpec('kafka://prod-events-eu1/__proto__/0@1')
        .valid,
    ).toBe(false);

    const leaf =
      'MIIBlTCCATugAwIBAgIUZUUIYQEB9/nv+gF6i5gec1o5JZAwCgYIKoZIzj0EAwIwIDEeMBwGA1UEAwwVbGVhZi5zdmFkbWluLmludGVybmFsMB4XDTI2MTIyODIzMzcxM1oXDTM2MTIyNTIzMzcxM1owIDEeMBwGA1UEAwwVbGVhZi5zdmFkbWluLmludGVybmFsMFkwEwYHKoZIzj0CAQYIKoZIzj0DAQcDQgAEYvceNLvDQaH7JMXQ943rv19QQhxLTYlrdxtUjuo98BA3+TiqIeT9HOf4+tVCO2V0Zv0TnG4iFwavYDH+vvUb4KNTMFEwHQYDVR0OBBYEFIvZzxxip3MRPlQm2cbIPB+4+RXmMB8GA1UdIwQYMBaAFIvZzxxip3MRPlQm2cbIPB+4+RXmMA8GA1UdEwEB/wQFMAMBAf8wCgYIKoZIzj0EAwIDSAAwRQIgItiKmocQGg6sgM5ZPRL5EGWVw3CdkJBMEqEMJ6k3/MACIQCVFfI2/Y9LX9sCF04Z+3g/qhAeGax/oO+xTMkAfnisEg==';
    const ca =
      'MIIBkTCCATegAwIBAgIUEmzA1Id2CSk7y/i8i7q/6tEKCE4wCgYIKoZIzj0EAwIwHjEcMBoGA1UEAwwTY2Euc3ZhZG1pbi5pbnRlcm5hbDAeFw0yNjEyMjgyMzM3MTNaFw0zNjEyMjUyMzM3MTNaMB4xHDAaBgNVBAMME2NhLnN2YWRtaW4uaW50ZXJuYWwwWTATBgcqhkjOPQIBBggqhkjOPQMBBwNCAAS1qt4eql1zmlcMOvDAtvNnCDulzLBAWtaJyttKDMGZkBDj+O56tQDCULqXukLBZ3e+9f4mRBqZY76EMjzD7DuXo1MwUTAdBgNVHQ4EFgQUzRoJH8AplV8CsVZTShu/gJ4ty68wHwYDVR0jBBgwFoAUzRoJH8AplV8CsVZTShu/gJ4ty68wDwYDVR0TAQH/BAUwAwEB/zAKBggqhkjOPQQDAgNIADBFAiAyOxjXze7lAt+qBnnpTTUKqnHaBElKc8CKBmFOUMcO5gIhAPfFBrIgC1UA9iTKcHDyhDpO8foOrE2LaOAxPZIsOp8L';
    expect(
      inspectPemCertificateChainSpec(
        `-----BEGIN CERTIFICATE-----\n${leaf}\n-----END CERTIFICATE-----\n-----BEGIN CERTIFICATE-----\n${ca}\n-----END CERTIFICATE-----`,
      ).posture,
    ).toBe('full-chain-public-pem');
    expect(
      inspectPemCertificateChainSpec(
        `-----BEGIN CERTIFICATE-----\n${leaf}\n-----END CERTIFICATE-----`,
      ).posture,
    ).toBe('single-leaf-unchained-watch');
    expect(
      inspectPemCertificateChainSpec(
        `-----BEGIN CERTIFICATE-----\n${'A'.repeat(64)}\n-----END CERTIFICATE-----`,
      ).valid,
    ).toBe(false);
    expect(
      inspectPemCertificateChainSpec(
        `-----BEGIN CERTIFICATE-----\n${leaf}\n-----END CERTIFICATE-----\n-----BEGIN PRIVATE KEY-----\nAAAA\n-----END PRIVATE KEY-----`,
      ).posture,
    ).toBe('private-key-leak-risk');

    const celView = render(CelPolicyExpressionInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-cel-preset-Tautology Allow-All Risk'),
    );
    expect(
      screen.getByTestId('svadmin-cel-posture-badge').textContent,
    ).toContain('TAUTOLOGY ALLOW-ALL');
    celView.unmount();

    const kafkaView = render(KafkaTopicPartitionUriInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-kafka-uri-preset-Internal Offsets Replay Risk'),
    );
    expect(
      screen.getByTestId('svadmin-kafka-uri-posture-badge').textContent,
    ).toContain('FULL REPLAY / INTERNAL RISK');
    kafkaView.unmount();

    const pemView = render(PemCertificateChainInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-pem-preset-Embedded Private Key Leak Risk'),
    );
    expect(
      screen.getByTestId('svadmin-pem-posture-badge').textContent,
    ).toContain('PRIVATE KEY LEAK');
    pemView.unmount();

    render(ProFormCelPolicyExpression, {
      name: 'admissionCel',
      label: 'Admission CEL',
    });
    render(ProFormKafkaTopicPartitionUri, {
      name: 'sourceTopicUri',
      label: 'Source Topic URI',
    });
    render(ProFormPemCertificateChain, {
      name: 'trustBundlePem',
      label: 'Trust Bundle PEM',
    });
    expect(screen.getByTestId('svadmin-cel-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-kafka-uri-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-pem-input-field')).toBeTruthy();
  });
});
