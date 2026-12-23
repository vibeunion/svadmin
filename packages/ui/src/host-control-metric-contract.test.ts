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

describe('Host control metrics for newly landed APIs', () => {
  it('lays horizontal radios out in a row with the official 20px gap', () => {
    const source = read('components/RadioGroup.svelte');
    const vertical = source.indexOf('.svadmin-radio-group__options {');
    const horizontal = source.indexOf('.svadmin-radio-group__options--horizontal {');
    expect(horizontal).toBeGreaterThan(vertical);
    const rule = block(source, '.svadmin-radio-group__options--horizontal {');
    expect(rule).toContain('display: flex');
    expect(rule).toContain('gap: 20px');
    expect(source).not.toContain('gap-4');
  });

  it('keeps tag entry on the default control height and the official small radius', () => {
    const source = read('components/TagsInput.svelte');
    expect(source).not.toContain('<style');
    expect(source).toContain('rounded-[2px] border px-1.5 py-0.5 text-sm');
    expect(source).toContain("size === 'mini' ? 'min-h-6 text-xs' : size === 'small' ? 'min-h-7 text-xs' : size === 'large' ? 'min-h-9 text-sm' : 'min-h-8 text-sm'");
    expect(source).toContain("size === 'mini' ? 'h-[18px]' : size === 'small' ? 'h-5' : size === 'large' ? 'h-[26px]' : 'h-6'");
    expect(source).toContain('svadmin-tags-input__tag-edit');
  });

  it('uses the official statistic extra size and empty description body size', () => {
    const statistic = read('components/Statistic.svelte');
    expect(statistic).not.toContain('<style');
    expect(statistic).toContain('svadmin-statistic__extra mt-2 text-sm text-muted-foreground');
    const empty = read('components/EmptyState.svelte');
    expect(empty).not.toContain('<style');
    expect(empty).toContain('mt-1 mb-0 leading-[1.5715] text-muted-foreground');
    expect(empty).toContain("isSimpleVariant ? 'text-xs' : 'text-sm'");
    expect(empty).not.toContain('--svadmin-text-label');
  });

  it('stacks slider marks under the native track at the official label size', () => {
    const slider = read('components/Slider.svelte');
    expect(block(slider, '.svadmin-slider {')).toContain('flex-direction: column');
    expect(slider).toContain('svadmin-slider__mark');
    expect(slider).toContain('slotMap.classes.mark');
    expect(slider).not.toContain('text-[11px]');
    const range = read('components/RangeSlider.svelte');
    expect(block(range, '.svadmin-range-slider {')).toContain('flex-direction: column');
    expect(range).not.toContain('text-[11px]');
  });
});
