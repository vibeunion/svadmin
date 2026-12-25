import { expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import postcss from 'postcss';

const root = resolve(import.meta.dir, '..');
const read = (path: string): string => readFileSync(resolve(root, path), 'utf8');

test('active workflows use current Tailwind v4 CSS-first and recipe entry points', () => {
  for (const file of readdirSync(resolve(root, '.github/workflows'))) {
    if (!/\.ya?ml$/.test(file)) continue;
    const workflow = read(`.github/workflows/${file}`);
    expect(workflow).not.toMatch(/packages\/surface\/scripts\/(?:prepare-design|build-editor-styles)\.mjs/);
    expect(workflow).not.toMatch(/packages\/ui\/scripts\/(?:product|primitive|content)-recipes\.test\.mjs/);
    expect(workflow).not.toMatch(/packages\/ui\/design\/(?:product|primitive|content)-recipes\.ts/);
  }
  for (const file of ['surface-contracts.yml', 'svar-grid.yml']) {
    expect(read(`.github/workflows/${file}`)).toContain('bun run --cwd packages/ui build\n');
  }
  expect(read('.github/workflows/admin-ui-browser-specimens.yml')).toContain(
    'node --test packages/ui/scripts/tailwind-recipes.test.mjs',
  );
  expect(read('.github/workflows/ui-styles.yml')).toContain(
    'node scripts/check-native-style-sources.mjs ui ui-enterprise-tailwind ai-elements ai-elements-tailwind surface-tailwind example',
  );
});

test('the example loads tailwindcss followed by the single @svadmin/ui/tailwind.css entry', () => {
  const app = read('example/src/App.svelte');
  const css = read('example/src/app.css');
  expect(read('example/src/main.ts')).toContain("import './app.css';");
  expect(css).toContain('@import "tailwindcss";');
  expect(css).toContain('@import "@svadmin/ui/tailwind.css";');
  expect(css).toContain('@import "@svadmin/ui-enterprise/tailwind.css";');
  expect(css).not.toContain('@svadmin/ui-enterprise/enterprise.css');
  expect(css.indexOf('@import "tailwindcss";')).toBeLessThan(css.indexOf('@import "@svadmin/ui/tailwind.css";'));
  expect(css.indexOf('@import "@svadmin/ui/tailwind.css";')).toBeLessThan(
    css.indexOf('@import "@svadmin/ui-enterprise/tailwind.css";'),
  );
  expect(app).not.toMatch(/import ["']@svadmin\/ui\/app(?:\.theme)?\.css["']/);
  expect(css).toContain('@import "@svadmin/ai-elements/tailwind.css";');
  expect(app).not.toContain("@svadmin/ai-elements/ai.css");
  expect(existsSync(resolve(root, 'example/styles/compatibility.css'))).toBe(false);
  expect(existsSync(resolve(root, 'example/src/compatibility.css'))).toBe(false);
});

test('@svadmin/ui/tailwind.css publishes the canonical semantic @theme inline token bridge', () => {
  const mappings: Record<string, string> = {};
  postcss.parse(read('packages/ui/src/tailwind.css')).walkAtRules('theme', (rule) => {
    rule.walkDecls((declaration) => {
      mappings[declaration.prop] = declaration.value;
    });
  });
  expect(mappings['--color-primary']).toBe('var(--primary)');
  expect(mappings['--color-background']).toBe('var(--background)');
  expect(mappings['--radius-md']).toBe('var(--radius)');
  expect(mappings['--radius-lg']).toBe('calc(var(--radius) + 2px)');
  expect(mappings['--color-*']).toBeUndefined();
});
