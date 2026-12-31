import { describe, expect, it } from 'bun:test';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = resolve(import.meta.dir, '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('Admin UI design principles contract', () => {
  it('keeps repository and generated guidance synchronized', () => {
    expect(read('packages/create-svadmin/guidance/DESIGN.md')).toBe(read('DESIGN.md'));
    expect(read('DESIGN.md')).toContain('Clear by default');
    expect(read('DESIGN.md')).toContain('Accessible by construction');
    expect(read('DESIGN.md')).toContain('AI-ready and auditable');
    expect(read('DESIGN.md')).toContain('#165DFF');
    expect(read('DESIGN.md')).toContain('#00B42A');
    expect(read('DESIGN.md')).toContain('oklch(0.54 0.24 293)');
    expect(read('DESIGN.md')).not.toContain('oklch(0.51 0.16 151)');
    expect(read('DESIGN.md')).toContain("Don't set `font-family` to Inter");
    expect(read('DESIGN.md')).toContain('data-svadmin-demo-credentials');
    expect(read('PRODUCT.md')).toContain('headless Svelte 5 admin framework');
  });

  it('ships bilingual principle and content-component documentation', () => {
    for (const path of [
      'docs/src/content/docs/guides/design-principles.md',
      'docs/src/content/docs/zh-cn/guides/design-principles.md',
      'docs/src/content/docs/components/content-components.mdx',
      'docs/src/content/docs/zh-cn/components/content-components.mdx',
      'docs/src/content/docs/zh-cn/components/ai-components.md',
    ]) expect(existsSync(resolve(root, path))).toBe(true);

    const sidebar = read('docs/astro.config.mjs');
    expect(sidebar).toContain("{ slug: 'guides/design-principles' }");
    expect(sidebar).toContain("{ slug: 'components/content-components' }");
  });

  it('keeps the runnable workbench connected through the example resource contract', () => {
    expect(read('example/src/App.svelte')).toContain('DesignPrinciplesPage');
    expect(read('example/src/features/showcase/resources.ts')).toContain("name: 'design_principles'");
    expect(read('example/src/resources.ts')).toContain('...showcaseResources');
    expect(read('example/src/exampleMenuCatalog.ts')).toContain("'/design_principles'");
  });

  it('keeps documentation chrome aligned with the design contract', () => {
    const css = read('docs/src/styles/custom.css');
    expect(css).toMatch(/border-radius:\s*(?:8px|0?\.5rem)/u);
    expect(css).toMatch(/border:\s*1px solid/u);
    expect(css).not.toContain('!important');
    expect(css).not.toMatch(/letter-spacing:\s*0\.02em/u);
  });

  it('keeps the reference stack and runtime entry points aligned', () => {
    const design = read('DESIGN.md');
    for (const reference of ['svadmin', 'page patterns', 'shadcn/ui', 'Stripe style prompt', 'Runtime integration map']) {
      expect(design).toContain(reference);
    }
    const defaultTheme = read('packages/ui/src/default-theme.ts');
    expect(defaultTheme).toContain("export const DEFAULT_ADMIN_LAYOUT_PRESET: ThemeLayoutPreset = 'clean-flat'");
    expect(defaultTheme).toContain('config?.layoutPreset ?? DEFAULT_ADMIN_LAYOUT_PRESET');
    expect(read('example/src/App.svelte')).not.toContain('themeConfig=');
    expect(read('packages/create-svadmin/template/src/App.svelte')).not.toContain('themeConfig=');
    expect(read('design/admin-ui/preview/Preview.svelte')).toContain('data-theme="default"');
    expect(read('design/admin-ui/preview/preview.css')).not.toContain('var(--svadmin-grid-size, 40px)');
    expect(read('design/admin-ui/preview/preview.css')).toMatch(/background:\s*var\(--background\)/u);
  });
});
