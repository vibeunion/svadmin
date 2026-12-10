import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import postcss from 'postcss';

const repositoryRoot = resolve(import.meta.dir, '..');
const modularStyleImports = new Set([
  './styles/tokens.css',
  './styles/base.css',
  './styles/primitives.css',
  './styles/legacy-components.css',
  './styles/component-tokens.css',
  './styles/pro-surface.css',
]);
function readRepositoryFile(path: string): string {
  return readFileSync(join(repositoryRoot, path), 'utf8');
}
function readUiAppCss(): string {
  const entry = readRepositoryFile('packages/ui/src/app.css');
  return entry.replace(/^@import\s+["'](\.[^"']+\.css)["'];\s*$/gm, (full, specifier: string) => {
    if (!modularStyleImports.has(specifier)) return full;
    return readRepositoryFile(join('packages/ui/src', specifier)).trimEnd();
  });
}
// The live entry (not the hash-pinned design snapshot) owns the shipped preset.
function readCleanFlatCss(): string {
  const uiCss = readUiAppCss();
  const marker = '/* --- Admin UI layout preset (clean-flat) --- */';
  const markerIndex = uiCss.indexOf(marker);
  expect(markerIndex).toBeGreaterThanOrEqual(0);
  const nextSection = uiCss.indexOf('/* Business components', markerIndex);
  return uiCss.slice(markerIndex, nextSection === -1 ? undefined : nextSection);
}

describe('@svadmin/ui native stylesheet contract', () => {
  it('ships plain CSS without requiring component scanning or compiler imports', () => {
    for (const path of [
      'packages/ui/src/app.css',
      'packages/create-svadmin/template/src/app.css',
    ]) {
      const css = readRepositoryFile(path);
      expect(css).not.toMatch(
        /@(?:source|theme|apply|tailwind|utility|custom-variant)\b/,
      );
      expect(css).not.toMatch(/@import\s+["'](?:tailwindcss|tw-animate-css)/);
    }
    const readme = readRepositoryFile('README.md');
    expect(readme).toContain('No host CSS compiler required');
    expect(readme).not.toContain(
      'registers its published `dist/components` directory',
    );
  });

  it('allows example-only Tailwind authoring without replacing current UI styles', () => {
    const css = readRepositoryFile('example/src/app.css');
    expect(css).toContain('@import "@svadmin/ui/app.css";');
    expect(css).toContain('@source "./";');
    expect(css).toContain('@import "tailwindcss/utilities.css"');
    expect(css).not.toContain('tailwindcss/preflight.css');
    const config = readRepositoryFile('example/vite.config.ts');
    // CSS 统一由 Vite 按宿主浏览器目标转换，避免独立优化提前丢失兼容回退。
    expect(config).toContain('tailwindcss({ optimize: false })');
    expect(config).toContain("cssMinify: 'lightningcss'");
  });

  it('uses precompiled CSS for both the example and generated apps', () => {
    for (const path of [
      'example/src/app.css',
      'packages/create-svadmin/template/src/app.css',
    ]) {
      const css = readRepositoryFile(path);
      expect(css).toContain('@import "@svadmin/ui/app.css";');
      expect(css).not.toContain('@svadmin/ui/app.theme.css');
      expect(css).not.toMatch(/--primary\s*:/);
    }
    expect(readRepositoryFile('example/src/App.svelte')).not.toContain('themeConfig=');
    expect(readRepositoryFile('packages/create-svadmin/template/src/App.svelte')).not.toContain('themeConfig=');
    const scaffoldLogin = readRepositoryFile('packages/create-svadmin/template/src/pages/Login.svelte');
    expect(scaffoldLogin).not.toMatch(/bg-gradient|backdrop-blur|rounded-(?:xl|2xl|3xl)|shadow-xl/);
  });

  it('keeps clean-flat semantic and bounded after the native CSS split', () => {
    const cleanFlatCss = readCleanFlatCss();
    expect(cleanFlatCss).toContain('.layout-clean-flat');
    expect(cleanFlatCss).toContain('background: var(--primary);');
    expect(cleanFlatCss).toContain('--svadmin-focus-ring: var(--ring);');
    expect(cleanFlatCss).toContain('--svadmin-border: var(--border);');
    // Literal palette values are allowed only as palette token definitions;
    // every rule must consume tokens instead of inline colors.
    const ruleColors: string[] = [];
    postcss.parse(cleanFlatCss).walkRules((rule) => {
      rule.walkDecls((decl) => {
        if (decl.prop.startsWith('--')) return;
        if (/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklab|oklch)\(/i.test(decl.value)) {
          ruleColors.push(`${rule.selector}: ${decl.prop}`);
        }
      });
    });
    expect(ruleColors).toEqual([]);
    expect(cleanFlatCss).not.toContain('!important');
    expect(cleanFlatCss).not.toContain('[class*=');
    expect(cleanFlatCss).not.toContain(':has(');
  });

  it('records the Admin UI visual authority boundary', () => {
    const designContract = readRepositoryFile('DESIGN.md');
    expect(designContract).toContain('Admin UI');
    expect(designContract).toContain('Metronic is a capability reference only');
  });

  it('keeps the Stripe preset scoped to the clean-flat layout', () => {
    const css = readUiAppCss();
    expect(css).toContain('--primary: oklch(0.54 0.24 293);');
    expect(css).toContain('--ring: oklch(0.54 0.24 293);');
    // 已注册的自定义预设可能在模块加载后才注册，因此持久化 id 一律保留；
    // 未知 id 在 applyEffectiveTheme 回退到 default，而不是在读取时丢弃。
    expect(readRepositoryFile('packages/core/src/theme.svelte.ts')).toContain("return stored? stored:'default';");
    expect(css).toContain('.layout-clean-flat[data-theme="default"]');
    expect(css).toContain('--primary: #165DFF;');
    expect(css).toContain('.layout-clean-flat[data-theme="stripe"]');
    expect(css).toContain('--svadmin-grid-size: 40px;');
    expect(css).not.toContain('background-size: var(--svadmin-grid-size) var(--svadmin-grid-size);');
    expect(css).toContain('--svadmin-shadow-control: 0 1px 2px rgb(15 23 42 / 0.04), 0 0 0 1px rgb(15 23 42 / 0.02);');
    // 主按钮不再叠加品牌色投影与内高光；悬停/按下改为色板档位。
    expect(css).not.toContain('inset 0 1px 0 rgb(255 255 255 / 0.2)');
    expect(css).not.toContain('0 2px 5px color-mix(in oklch, var(--primary) 40%, transparent)');
    expect(css).toContain('transition: background-color var(--svadmin-motion-fast) var(--svadmin-motion-easing), color var(--svadmin-motion-fast) var(--svadmin-motion-easing);');
    expect(css).not.toContain('.layout-default[data-theme="stripe"]');
  });

  it('keeps auth and table shells free of nested-card chrome', () => {
    const css = readUiAppCss();
    expect(css).toContain('.layout-clean-flat [data-svadmin-demo-credentials]');
    expect(css).not.toContain('border-radius: 1rem');
    expect(css).not.toContain('border-radius: 0.875rem');
    expect(css).not.toContain('text-transform: uppercase');
    expect(css).toContain('.layout-clean-flat [data-svadmin-auth-page] > main > div > section > header h1 {\n  color: var(--foreground);\n  font-size: 1.25rem;');
    const toolbar = css.slice(css.indexOf('.layout-clean-flat[data-theme="default"] [data-svadmin-table-toolbar]'));
    expect(toolbar.startsWith('.layout-clean-flat[data-theme="default"] [data-svadmin-table-toolbar]')).toBe(true);
    expect(toolbar.slice(0, 280)).toContain('box-shadow: none;');
    expect(toolbar.slice(0, 280)).not.toContain('var(--svadmin-surface-shadow)');
  });
});
