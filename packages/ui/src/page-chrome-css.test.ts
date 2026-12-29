import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import postcss from 'postcss';

const sourceDir = dirname(fileURLToPath(import.meta.url));
const components = ['PageHeader.svelte', 'Breadcrumbs.svelte', 'content/FilterToolbar.svelte'];
const anatomyCss = readResolvedCssFile(join(sourceDir, 'styles', 'anatomy.css'));
const baseCss = readFileSync(join(sourceDir, 'styles', 'base.css'), 'utf8');

describe('semantic page chrome', () => {
  it.each(components)('%s never depends on hashed utility aliases', (file) => {
    const source = readFileSync(join(sourceDir, 'components', file), 'utf8');
    expect(source).not.toContain('svadmin-u-');
    expect(source).not.toContain('tailwind-merge');
  });

  it('ships layered CSS in @layer components through tailwind.css', () => {
    expect(readFileSync(join(sourceDir, 'tailwind.css'), 'utf8')).toContain('@import "./styles/anatomy.css";');
    const root = postcss.parse(anatomyCss);
    const unlayeredRules: string[] = [];
    root.each((node) => {
      if (node.type === 'rule') unlayeredRules.push(node.selector);
    });
    expect(unlayeredRules).toEqual([]);
    expect(anatomyCss).toContain('@layer components');
    expect(baseCss).toContain('--foreground:');
    expect(baseCss).toContain('--muted-foreground:');
  });

  it('keeps the layout skip link hidden until focus via Tailwind utilities', () => {
    const layoutSource = readFileSync(join(sourceDir, 'components', 'Layout.svelte'), 'utf8');
    expect(layoutSource).toContain('data-svadmin-skip-link');
    expect(layoutSource).toContain('-translate-y-[calc(100%+var(--svadmin-space-4))]');
    expect(layoutSource).toContain('focus:translate-y-0');
    expect(layoutSource).toContain('focus-visible:translate-y-0');
  });

  it('keeps owned semantic class hooks after Tailwind migration', () => {
    for (const file of components) {
      const source = readFileSync(join(sourceDir, 'components', file), 'utf8');
      const hooks = [
        ...source.matchAll(/svadmin-(?:page-header|filter-toolbar|breadcrumbs)(?:__[a-z-]+|--[a-z-]+)?/g),
      ];
      expect(hooks.length, `${file}: semantic class hooks`).toBeGreaterThan(0);
      expect(source, `${file}: retired <style>`).not.toContain('<style');
    }
  });
});
