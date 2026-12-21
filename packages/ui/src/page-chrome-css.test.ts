import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import postcss from 'postcss';
import selectorParser from 'postcss-selector-parser';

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
    expect(anatomyCss).toContain('var(--foreground)');
    expect(anatomyCss).toContain('var(--muted-foreground)');
  });

  it('keeps the layout skip link hidden until focus without utility coupling', () => {
    const combined = `${baseCss}\n${anatomyCss}`;
    expect(combined).toContain('[data-svadmin-skip-link]');
    expect(combined).toContain('transform: translateY(calc(-100% - var(--svadmin-space-4)));');
    expect(combined).toContain('[data-svadmin-skip-link]:focus');
    expect(combined).toContain('[data-svadmin-skip-link]:focus-visible');
    expect(combined).toContain('transform: translateY(0);');
  });

  it('defines selectors for the owned semantic classes', () => {
    const classes = new Set<string>();
    postcss.parse(anatomyCss).walkRules((rule) => {
      selectorParser((selectors) => {
        selectors.walkClasses((node) => {
          classes.add(node.value);
        });
      }).processSync(rule.selector);
    });
    for (const file of components) {
      const source = readFileSync(join(sourceDir, 'components', file), 'utf8');
      for (const [name] of source.matchAll(
        /svadmin-(?:page-header|filter-toolbar|breadcrumbs)(?:__[a-z-]+|--[a-z-]+)?/g,
      )) {
        expect(classes.has(name), `${file}: missing ${name}`).toBe(true);
      }
    }
  });
});
