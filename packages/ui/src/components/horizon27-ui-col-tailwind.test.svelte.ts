import { cleanup, render } from '@testing-library/svelte';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import Col from './Col.svelte';

const currentDir = dirname(fileURLToPath(import.meta.url));

afterEach(() => {
  cleanup();
});

describe('Horizon-27 Lane 1: Pure-Tailwind 6-Breakpoint Col.svelte Grid Closure', () => {
  it('enforces zero <style> blocks and zero hardcoded color literals on Col.svelte', () => {
    const src = readFileSync(join(currentDir, './Col.svelte'), 'utf8');
    expect(src).not.toContain('<style');
    const tpl = src.split('</script>').at(-1) ?? '';
    expect(tpl).not.toMatch(/#[0-9a-fA-F]{3,8}\b/u);
    expect(tpl).not.toMatch(/\brgba?\(/iu);
  });

  it('renders responsive sm..2xl arbitrary flex-basis classes and breakpoint CSS variables', () => {
    const view = render(Col, {
      xs: 24,
      sm: { span: 12, offset: 2 },
      lg: { span: 8, offset: 0 },
      xxl: 6,
      push: 2,
      order: 3,
    });

    const el = view.container.querySelector('.svadmin-col');
    expect(el).not.toBeNull();
    expect(el?.className).toContain('sm:[flex:0_0_calc(var(--svadmin-col-sm');
    expect(el?.className).toContain('2xl:[flex:0_0_calc(var(--svadmin-col-xxl');
    const inlineStyle = (el?.getAttribute('style') ?? '').replace(/\s+/gu, '');
    expect(inlineStyle).toContain('--svadmin-col-span:24');
    expect(inlineStyle).toContain('--svadmin-col-sm:12');
    expect(inlineStyle).toContain('--svadmin-col-sm-offset:2');
    expect(inlineStyle).toContain('--svadmin-col-lg:8');
    expect(inlineStyle).toContain('--svadmin-col-xxl:6');
    expect(inlineStyle).toContain('order:3');
  });
});
