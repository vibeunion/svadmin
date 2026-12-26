import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import CurrencyCodeInput, {
  validateIso4217CurrencyCode,
} from './CurrencyCodeInput.svelte';
import HashDigestInput, {
  validateHashDigestSpec,
} from './HashDigestInput.svelte';
import MimeTypeInput, { parseMimeTypeSpec } from './MimeTypeInput.svelte';
import {
  ProForm,
  ProFormCurrencyCode,
  ProFormHashDigest,
  ProFormMimeType,
} from './pro-form/index.js';
import * as ProSubpath from '../pro/index.js';

afterEach(() => cleanup());

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

describe('Horizon-48 Wave 1: 100% (8/8) @svadmin/ui <= 600L & 7/7 Anatomy <= 400L Convergence + MIME/Digest/Currency Parity', () => {
  it('converges component-tokens.css to <= 600L, all 7/7 anatomy stylesheets to <= 400L, and retires sibling custom BEM CSS with zero #hex/rgb()', () => {
    const compTokens = readFileSync(
      resolve(repoRoot, 'packages/ui/src/styles/component-tokens.css'),
      'utf8',
    );
    const compLines =
      compTokens.split('\n').length - (compTokens.endsWith('\n') ? 1 : 0);
    expect(compLines).toBeLessThanOrEqual(600);
    expect(compTokens).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(compTokens).not.toMatch(/\brgba?\s*\(/iu);

    const anatomyDir = resolve(repoRoot, 'packages/ui/src/styles/anatomy');
    const anatomyFiles = readdirSync(anatomyDir)
      .filter((f) => f.endsWith('.css'))
      .sort();
    expect(anatomyFiles).toHaveLength(7);

    for (const file of anatomyFiles) {
      const content = readFileSync(resolve(anatomyDir, file), 'utf8');
      const lineCount =
        content.split('\n').length - (content.endsWith('\n') ? 1 : 0);
      expect(
        lineCount,
        `${file} line count ${lineCount} should be <= 400`,
      ).toBeLessThanOrEqual(400);
      expect(content, `${file} zero #hex`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content, `${file} zero rgb()`).not.toMatch(/\brgba?\s*\(/iu);
    }

    for (const [rel, maxLines] of [
      ['packages/surface/src/styles/editor.css', 60],
      ['packages/ai-elements/src/styles/ai-components.css', 110],
      ['packages/ui-enterprise/styles/enterprise-components.css', 30],
    ] as const) {
      const css = readFileSync(resolve(repoRoot, rel), 'utf8');
      const ln = css.split('\n').length - (css.endsWith('\n') ? 1 : 0);
      expect(ln, `${rel} <= ${maxLines}L`).toBeLessThanOrEqual(maxLines);
      expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(css).not.toMatch(/\brgba?\s*\(/iu);
    }
  });

  it('validates RFC 6838 MIME media types, cryptographic hash digests, ISO 4217 currency codes, and ProForm wrappers', async () => {
    const jsonMime = parseMimeTypeSpec('Application/Vnd.Api+JSON; Charset="utf-8"');
    expect(jsonMime.valid).toBe(true);
    expect(jsonMime.posture).toBe('safe-structured');
    expect(jsonMime.structuredSuffix).toBe('json');
    expect(jsonMime.parameters['charset']).toBe('utf-8');

    expect(parseMimeTypeSpec('image/*').posture).toBe('wildcard-media');
    expect(parseMimeTypeSpec('image/svg+xml').posture).toBe('active-content-risk');
    expect(parseMimeTypeSpec('*/*').posture).toBe('active-content-risk');
    expect(parseMimeTypeSpec('not-a-mime').valid).toBe(false);

    const sha256 = validateHashDigestSpec(
      'SHA-256:E3B0C44298FC1C149AFBF4C8996FB92427AE41E4649B934CA495991B7852B855',
    );
    expect(sha256.valid).toBe(true);
    expect(sha256.posture).toBe('fips-strong');
    expect(sha256.bitLength).toBe(256);

    const sha1 = validateHashDigestSpec(
      'sha1:da39a3ee5e6b4b0d3255bfef95601890afd80709',
    );
    expect(sha1.valid).toBe(true);
    expect(sha1.posture).toBe('legacy-weak-deprecated');
    expect(validateHashDigestSpec('sha256:deadbeef').valid).toBe(false);

    const jpy = validateIso4217CurrencyCode('jpy');
    expect(jpy.valid).toBe(true);
    expect(jpy.canonicalCode).toBe('JPY');
    expect(jpy.minorUnits).toBe(0);

    const kwd = validateIso4217CurrencyCode('KWD');
    expect(kwd.valid).toBe(true);
    expect(kwd.minorUnits).toBe(3);
    expect(validateIso4217CurrencyCode('ZZZ').valid).toBe(false);

    const onMimeChange = vi.fn();
    const mimeView = render(MimeTypeInput, {
      props: { value: 'image/svg+xml', onchange: onMimeChange },
    });
    expect(mimeView.getByTestId('svadmin-mime-posture-badge').textContent).toContain(
      'ACTIVE CONTENT RISK',
    );
    await fireEvent.click(mimeView.getByTestId('svadmin-mime-preset-PDF Report'));
    expect(onMimeChange).toHaveBeenCalled();

    const digestView = render(HashDigestInput, {
      props: {
        value: 'sha1:da39a3ee5e6b4b0d3255bfef95601890afd80709',
      },
    });
    expect(
      digestView.getByTestId('svadmin-digest-posture-badge').textContent,
    ).toContain('COLLISION-WEAK');

    const curView = render(CurrencyCodeInput, { props: { value: 'SGD' } });
    expect(
      curView.getByTestId('svadmin-currency-minor-badge').textContent,
    ).toContain('SGD');

    expect(ProForm).toBeTruthy();
    expect(ProFormMimeType).toBeTruthy();
    expect(ProFormHashDigest).toBeTruthy();
    expect(ProFormCurrencyCode).toBeTruthy();
    expect(ProSubpath.MimeTypeInput).toBeTruthy();
    expect(ProSubpath.HashDigestInput).toBeTruthy();
    expect(ProSubpath.CurrencyCodeInput).toBeTruthy();
  });
});
