import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const root = dirname(fileURLToPath(import.meta.url));
const read = (path: string) => readFileSync(join(root, path), 'utf8');

function block(source: string, selector: string): string {
  const start = source.indexOf(selector);
  expect(start, selector).toBeGreaterThan(-1);
  return source.slice(start, source.indexOf('}', start));
}

describe('Official panel metrics for calendar, date, image, and QR status', () => {
  it('uses the calendar panel circle, today dot, and text-4 disabled day', () => {
    const source = read('components/Calendar.svelte');
    expect(source).not.toContain('<style');
    expect(source).toContain('w-[min(100%,16.5625rem)]');
    expect(source).toContain('min-w-[24px]');
    expect(source).toContain('h-[24px]');
    expect(source).toContain('after:w-[4px]');
    expect(source).toContain('disabled:opacity-100');
    expect(source).toContain('text-[var(--svadmin-text-4)]');
    expect(source).not.toContain('opacity: 0.4');
    expect(source).not.toContain('opacity: 0.65');
    expect(source).toContain('font-medium');
    expect(source).toContain('text-[length:var(--svadmin-text-body)]');
  });

  it('uses the date panel day circle and a 32px trigger', () => {
    const source = read('components/DatePicker.svelte');
    const recipes = read('recipes.ts');
    expect(source).not.toContain('<style');
    expect(source).not.toContain('text-[0.6875rem]');
    expect(source).not.toContain('opacity: 0.35');
    expect(source).not.toContain('opacity: 0.55');
    expect(recipes).toContain('min-h-[var(--svadmin-control-h)]');
    expect(recipes).toContain('--border-radius-small');
    expect(recipes).toContain('data-[disabled=true]:opacity-100');
    expect(source).toContain('h-[24px]');
    expect(source).toContain('--svadmin-text-body');
    expect(source).toContain('--svadmin-text-4');
  });

  it('uses the outer image caption sizes and the shared mask', () => {
    const source = read('components/Image.svelte');
    expect(source).not.toContain('<style');
    expect(source).toContain('text-[length:var(--svadmin-text-section)]');
    expect(source).toContain('font-medium');
    expect(source).toContain('text-[length:var(--svadmin-text-body)]');
    expect(source).toContain('mt-[4px]');
    expect(source).toContain('bg-[var(--svadmin-mask,');
    expect(source).not.toContain('0.75rem');
  });

  it('keeps QR status copy on tokens and the locale catalog', () => {
    const source = read('components/QRCode.svelte');
    expect(source).not.toContain('<style');
    expect(source).not.toContain('0.8125rem');
    expect(source).not.toContain('二维码已失效');
    expect(source).toContain('qrCode.expired');
    expect(source).toContain('text-[length:var(--svadmin-text-body)]');
    expect(source).toContain('text-[length:var(--svadmin-text-caption)]');
    expect(source).not.toContain('backdrop-filter');
  });
});
