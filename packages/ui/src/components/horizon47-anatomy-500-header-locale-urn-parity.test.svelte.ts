import { readFileSync, readdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HttpHeaderInput, {
  isSensitiveHttpHeaderName,
  validateHttpHeadersList,
  validateHttpHeadersMap,
} from './HttpHeaderInput.svelte';
import LocaleCodeInput, { validateBcp47LocaleTag } from './LocaleCodeInput.svelte';
import UrnResourceInput, { parseUrnResourceIdentifier } from './UrnResourceInput.svelte';
import {
  ProForm,
  ProFormHttpHeaders,
  ProFormLocaleCode,
  ProFormOtp,
  ProFormTags,
  ProFormTransfer,
  ProFormUrnResource,
} from './pro-form/index.js';
import * as ProSubpath from '../pro/index.js';

afterEach(() => cleanup());

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../../../..');

describe('Horizon-47 Wave 1: 100% (7/7) @svadmin/ui Anatomy <= 500L Convergence & Zero-Hex/RGB Stylesheet Audit', () => {
  it('converges all 7/7 @svadmin/ui anatomy stylesheets to <= 500L with zero #hex/rgb() and retires sibling BEM CSS', () => {
    const anatomyDir = resolve(repoRoot, 'packages/ui/src/styles/anatomy');
    const anatomyFiles = readdirSync(anatomyDir).filter((f) => f.endsWith('.css')).sort();
    expect(anatomyFiles).toHaveLength(7);

    for (const file of anatomyFiles) {
      const content = readFileSync(resolve(anatomyDir, file), 'utf8');
      const lineCount = content.split('\n').length - (content.endsWith('\n') ? 1 : 0);
      expect(lineCount, `${file} line count ${lineCount} should be <= 500`).toBeLessThanOrEqual(500);
      expect(content, `${file} zero #hex`).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
      expect(content, `${file} zero rgb()`).not.toMatch(/\brgba?\s*\(/iu);
    }

    const aiCss = readFileSync(resolve(repoRoot, 'packages/ai-elements/src/styles/ai-components.css'), 'utf8');
    const aiLines = aiCss.split('\n').length - (aiCss.endsWith('\n') ? 1 : 0);
    expect(aiLines).toBeLessThanOrEqual(190);
    expect(aiCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(aiCss).not.toMatch(/\brgba?\s*\(/iu);

    const chartCss = readFileSync(resolve(repoRoot, 'packages/charts/src/layerchart/svadmin-layerchart.css'), 'utf8');
    const chartLines = chartCss.split('\n').length - (chartCss.endsWith('\n') ? 1 : 0);
    expect(chartLines).toBeLessThanOrEqual(70);
    expect(chartCss).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(chartCss).not.toMatch(/\brgba?\s*\(/iu);
  });

  it('validates RFC 9110 HTTP headers, BCP 47 locales, RFC 8141 IAM URNs, and ProForm barrel parity', async () => {
    expect(isSensitiveHttpHeaderName('Authorization')).toBe(true);
    expect(isSensitiveHttpHeaderName('X-Tenant-Api-Token')).toBe(true);
    expect(isSensitiveHttpHeaderName('Accept-Language')).toBe(false);

    const okHeaders = validateHttpHeadersMap({
      'Content-Type': 'application/json',
      Authorization: 'Bearer sk_live_demo',
    });
    expect(okHeaders.valid).toBe(true);
    expect(okHeaders.posture).toBe('sensitive-masked');
    expect(okHeaders.sensitiveHeaders).toEqual(['authorization']);

    const hopHeaders = validateHttpHeadersList([
      { name: 'Transfer-Encoding', value: 'chunked' },
    ]);
    expect(hopHeaders.valid).toBe(true);
    expect(hopHeaders.posture).toBe('hop-by-hop-warning');

    const badHeaders = validateHttpHeadersList([
      { name: 'Bad HeaderSpace', value: 'v1' },
    ]);
    expect(badHeaders.valid).toBe(false);
    expect(badHeaders.posture).toBe('invalid');

    const dupHeaders = validateHttpHeadersList([
      { name: 'X-Trace', value: '1' },
      { name: 'x-trace', value: '2' },
    ]);
    expect(dupHeaders.valid).toBe(false);

    const zhLocale = validateBcp47LocaleTag('zh_hans_cn');
    expect(zhLocale.valid).toBe(true);
    expect(zhLocale.canonicalTag).toBe('zh-Hans-CN');
    expect(zhLocale.direction).toBe('ltr');

    const arLocale = validateBcp47LocaleTag('ar-AE');
    expect(arLocale.valid).toBe(true);
    expect(arLocale.direction).toBe('rtl');
    expect(validateBcp47LocaleTag('not_a_valid_locale_12345').valid).toBe(false);

    const exactUrn = parseUrnResourceIdentifier(
      'urn:enterprise:kms:ap-east-1:tenant-prod:key/signing-v2',
    );
    expect(exactUrn.valid).toBe(true);
    expect(exactUrn.blastRadius).toBe('exact');

    const scopedUrn = parseUrnResourceIdentifier(
      'urn:enterprise:storage:eu-central-1:tenant-prod:bucket/logs/*',
    );
    expect(scopedUrn.blastRadius).toBe('scoped');

    const critUrn = parseUrnResourceIdentifier('urn:enterprise:iam:*:tenant-prod:*');
    expect(critUrn.blastRadius).toBe('wildcard-critical');
    expect(parseUrnResourceIdentifier('invalid:resource').valid).toBe(false);

    const onHeaderChange = vi.fn();
    const hdrView = render(HttpHeaderInput, {
      props: {
        value: [{ name: 'Authorization', value: 'Bearer secret-123' }],
        onchange: onHeaderChange,
      },
    });
    const valInput = hdrView.getByTestId('svadmin-http-header-value-0') as HTMLInputElement;
    expect(valInput.type).toBe('password');
    await fireEvent.click(hdrView.getByTestId('svadmin-http-header-mask-toggle-0'));
    expect(valInput.type).toBe('text');
    await fireEvent.click(hdrView.getByTestId('svadmin-http-header-add'));
    expect(onHeaderChange).toHaveBeenCalled();

    const locView = render(LocaleCodeInput, { props: { value: 'ar-AE' } });
    expect(locView.getByTestId('svadmin-locale-direction-badge').textContent).toContain('RTL');

    const urnView = render(UrnResourceInput, {
      props: { value: 'urn:enterprise:iam:*:tenant-prod:*' },
    });
    expect(urnView.getByTestId('svadmin-urn-blast-badge').textContent).toContain(
      'CRITICAL WILDCARD',
    );

    expect(ProForm).toBeTruthy();
    expect(ProFormHttpHeaders).toBeTruthy();
    expect(ProFormLocaleCode).toBeTruthy();
    expect(ProFormUrnResource).toBeTruthy();
    expect(ProFormOtp).toBeTruthy();
    expect(ProFormTags).toBeTruthy();
    expect(ProFormTransfer).toBeTruthy();
    expect(ProSubpath.HttpHeaderInput).toBeTruthy();
    expect(ProSubpath.LocaleCodeInput).toBeTruthy();
    expect(ProSubpath.UrnResourceInput).toBeTruthy();
  });
});
