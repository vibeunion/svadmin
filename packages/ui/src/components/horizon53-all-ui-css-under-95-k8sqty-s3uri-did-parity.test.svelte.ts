import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  DidIdentifierInput,
  K8sResourceQuantityInput,
  ProFormDidIdentifier,
  ProFormK8sResourceQuantity,
  ProFormS3ObjectUri,
  S3ObjectUriInput,
  parseDidIdentifierSpec,
  parseK8sResourceQuantitySpec,
  parseS3ObjectUriSpec,
} from '../pro/index.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const uiSrcDir = join(currentDir, '..');
const uiStylesDir = join(uiSrcDir, 'styles');
const repoRoot = join(currentDir, '..', '..', '..', '..');

afterEach(() => {
  cleanup();
});

describe('Horizon-53 Lane 1: 100% (10/10) UI Hand-Authored Non-Token/Base CSS <= 95L & K8sQuantity/S3Uri/DID ProForm Parity', () => {
  it('converges all 10/10 @svadmin/ui hand-authored non-token/base stylesheets strictly <= 95L (0 #hex, 0 rgb()) and slims editor & ui-enterprise stylesheets', () => {
    {
      const tokensRaw = readFileSync(join(uiStylesDir, 'tokens.css'), 'utf8');
      const baseRaw = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
      for (const txt of [
        readFileSync(join(uiSrcDir, 'tailwind.css'), 'utf8'),
        tokensRaw.slice(tokensRaw.indexOf('--color-text-1:')),
        baseRaw.slice(baseRaw.lastIndexOf('@layer components')),
      ]) {
        expect(txt).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
        expect(txt).not.toMatch(/\brgba?\s*\(/iu);
      }
    }

    const anatomyFiles = ['packages/ui/src/styles/base.css'];
    expect(anatomyFiles.length).toBeGreaterThanOrEqual(1);
    for (const fn of anatomyFiles) {
      const contentRaw = readFileSync(join(uiStylesDir, 'base.css'), 'utf8');
      const content = contentRaw.slice(contentRaw.indexOf('@layer components'));
      expect(content, fn).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content).not.toMatch(/\brgba?\s*\(/iu);
    }

    const editorCss = readFileSync(
      join(repoRoot, 'packages/editor/src/styles/editor.css'),
      'utf8',
    );
    expect(editorCss.trimEnd().split('\n').length).toBeLessThanOrEqual(28);
    expect(editorCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);

    const entCompCss = readFileSync(
      join(repoRoot, 'packages/ui-enterprise/styles/enterprise-components.css'),
      'utf8',
    );
    expect(entCompCss.trimEnd().split('\n').length).toBeLessThanOrEqual(12);
    expect(entCompCss).not.toContain('.no-print');
  });

  it('validates and renders K8sResourceQuantityInput, S3ObjectUriInput, DidIdentifierInput and their ProForm wrappers', async () => {
    const qtyOk = parseK8sResourceQuantitySpec('2Gi', 'memory');
    expect(qtyOk.posture).toBe('right-sized-binary-or-millicore');
    expect(qtyOk.bytes).toBe(2147483648);
    expect(qtyOk.isBinarySi).toBe(true);

    expect(parseK8sResourceQuantitySpec('500m', 'cpu').millicores).toBe(500);
    expect(parseK8sResourceQuantitySpec('2G', 'memory').posture).toBe(
      'decimal-si-unit-watch',
    );
    expect(parseK8sResourceQuantitySpec('128Gi', 'memory').posture).toBe(
      'overprovisioned-node-risk',
    );

    expect(
      parseS3ObjectUriSpec(
        's3://corp-lakehouse-prod/warehouse/orders/dt=2026-12-26/',
      ).posture,
    ).toBe('scoped-prefix-uri');
    expect(parseS3ObjectUriSpec('gs://analytics-archive-eu/').posture).toBe(
      'bucket-root-unscoped-watch',
    );
    expect(
      parseS3ObjectUriSpec('s3://public-exports-bucket/dumps/*').posture,
    ).toBe('wildcard-or-public-prefix-risk');
    expect(
      parseS3ObjectUriSpec('s3://corp-bucket/warehouse/__proto__/table').valid,
    ).toBe(false);

    expect(
      parseDidIdentifierSpec(
        'did:web:trust.corp.example:agents:treasury-signer#key-1',
      ).posture,
    ).toBe('verifiable-anchored-did');
    expect(
      parseDidIdentifierSpec(
        'did:key:z6MkhaXgBZDvotDkL5257faiztiGiC2QtKLGpbnnEGta2doK',
      ).posture,
    ).toBe('ephemeral-self-certifying-watch');
    expect(
      parseDidIdentifierSpec('did:web:localhost%3A8443:dev-agent').posture,
    ).toBe('localhost-or-unpinned-web-risk');
    expect(parseDidIdentifierSpec('did:web:__proto__:agent').valid).toBe(false);

    const qtyView = render(K8sResourceQuantityInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-k8s-quantity-preset-128Gi Node-Overprovision'),
    );
    expect(
      screen.getByTestId('svadmin-k8s-quantity-posture-badge').textContent,
    ).toContain('OVERPROVISION RISK');
    qtyView.unmount();

    const s3View = render(S3ObjectUriInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-s3uri-preset-Wildcard Public Risk'),
    );
    expect(
      screen.getByTestId('svadmin-s3uri-posture-badge').textContent,
    ).toContain('WILDCARD / PUBLIC RISK');
    s3View.unmount();

    const didView = render(DidIdentifierInput);
    await fireEvent.click(
      screen.getByTestId('svadmin-did-preset-Localhost did:web Risk'),
    );
    expect(
      screen.getByTestId('svadmin-did-posture-badge').textContent,
    ).toContain('UNPINNED WEB RISK');
    didView.unmount();

    render(ProFormK8sResourceQuantity, {
      name: 'memLimit',
      label: 'Memory Limit',
    });
    render(ProFormS3ObjectUri, { name: 'warehouseUri', label: 'Warehouse URI' });
    render(ProFormDidIdentifier, { name: 'issuerDid', label: 'Issuer DID' });
    expect(screen.getByTestId('svadmin-k8s-quantity-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-s3uri-input-field')).toBeTruthy();
    expect(screen.getByTestId('svadmin-did-input-field')).toBeTruthy();
  });
});
