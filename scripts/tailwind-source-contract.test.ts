import { describe, expect, it } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import postcss from 'postcss';
import { readResolvedCssFile } from '../packages/ui/test/read-resolved-css.js';

const repositoryRoot = resolve(import.meta.dir, '..');
const modularStyleFiles = [
  'styles/tokens.css',
  'styles/base.css',
  'styles/component-tokens.css',
  'styles/anatomy.css',
  'styles/aliases.css',
] as const;

function readRepositoryFile(path: string): string {
  return path.startsWith('packages/ui/src/styles/')
    ? readResolvedCssFile(join(repositoryRoot, path))
    : readFileSync(join(repositoryRoot, path), 'utf8');
}

function readUiAppCss(): string {
  return modularStyleFiles
    .map((specifier) => readRepositoryFile(join('packages/ui/src', specifier)).trimEnd())
    .join('\n');
}

function readCleanFlatCss(): string {
  const baseCss = readRepositoryFile('packages/ui/src/styles/base.css');
  const anatomyCss = readRepositoryFile('packages/ui/src/styles/anatomy.css');
  const startBase = baseCss.indexOf('.layout-clean-flat {');
  const endBase = baseCss.indexOf('.layout-clean-flat[data-theme="default"]', startBase);
  expect(startBase).toBeGreaterThanOrEqual(0);
  const baseSlice = baseCss.slice(startBase, endBase === -1 ? undefined : endBase);

  const startAnatomy = anatomyCss.indexOf('.layout-clean-flat [data-svadmin-main]');
  const endAnatomy = anatomyCss.indexOf('.svadmin-activity-feed {', startAnatomy);
  expect(startAnatomy).toBeGreaterThanOrEqual(0);
  const anatomySlice = anatomyCss.slice(startAnatomy, endAnatomy === -1 ? undefined : endAnatomy);
  return `${baseSlice}\n${anatomySlice}`;
}

describe('@svadmin/ui Tailwind v4 CSS-first stylesheet contract', () => {
  it('concentrates Tailwind v4 directives in src/tailwind.css while keeping modular stylesheets standard CSS', () => {
    const entry = readRepositoryFile('packages/ui/src/tailwind.css');
    expect(entry).toContain('@layer theme, base, components, utilities;');
    expect(entry).toContain('@custom-variant dark');
    expect(entry).toContain('@source "./components";');
    expect(entry).toContain('@source "./recipes.ts";');
    expect(entry).toContain('@theme inline');
    expect(entry).not.toContain('--color-*: initial');

    for (const specifier of modularStyleFiles) {
      const css = readRepositoryFile(join('packages/ui/src', specifier));
      expect(css).not.toMatch(/@(?:source|theme|apply|tailwind|utility|custom-variant)\b/);
      expect(css).not.toMatch(/@import\s+["'](?:tailwindcss|tw-animate-css)/);
    }
  });

  it('wires Vite + Tailwind v4 cleanly in example, template, and blueprints', () => {
    for (const path of [
      'example/src/app.css',
      'packages/create-svadmin/template/src/app.css',
      'packages/create-svadmin/blueprints/customer-workspace/src/app.css',
      'packages/create-svadmin/blueprints/product-workspace/src/app.css',
    ]) {
      const css = readRepositoryFile(path);
      expect(css).toContain('@import "tailwindcss";');
      expect(css).toContain('@import "@svadmin/ui/tailwind.css";');
      expect(css).not.toContain('@svadmin/ui/app.css');
      expect(css).not.toContain('@svadmin/ui/app.theme.css');
      expect(css).not.toMatch(/--primary\s*:/);
    }
    const config = readRepositoryFile('example/vite.config.ts');
    expect(config).toContain('tailwindcss(');
    expect(config).toContain("cssMinify: 'lightningcss'");
    expect(readRepositoryFile('example/src/App.svelte')).not.toContain('themeConfig=');
    expect(readRepositoryFile('packages/create-svadmin/template/src/App.svelte')).not.toContain('themeConfig=');
    const scaffoldLogin = readRepositoryFile('packages/create-svadmin/template/src/pages/Login.svelte');
    expect(scaffoldLogin).not.toMatch(/bg-gradient|backdrop-blur|rounded-(?:xl|2xl|3xl)|shadow-xl/);
  });

  it('keeps clean-flat semantic and bounded across layered stylesheets', () => {
    const cleanFlatCss = readCleanFlatCss();
    expect(cleanFlatCss).toContain('.layout-clean-flat');
    expect(cleanFlatCss).toContain('background: var(--primary);');
    expect(cleanFlatCss).toContain('--svadmin-focus-ring: var(--ring);');
    expect(cleanFlatCss).toContain('--svadmin-border: var(--border);');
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
    expect(css).toMatch(/--primary:\s*oklch\(0\.54 0\.24 293\);/u);
    expect(css).toMatch(/--ring:\s*(?:oklch\(0\.54 0\.24 293\)|var\(--primary\));/u);
    expect(readRepositoryFile('packages/core/src/theme.svelte.ts')).toContain("return stored ? stored : 'default';");
    expect(css).toContain('.layout-clean-flat[data-theme="default"]');
    expect(css).toContain('--primary: #165DFF;');
    expect(css).toContain('.layout-clean-flat[data-theme="stripe"]');
    expect(css).toContain('--svadmin-grid-size: 40px;');
    expect(css).not.toContain('background-size: var(--svadmin-grid-size) var(--svadmin-grid-size);');
    expect(css).toContain('--svadmin-shadow-control: 0 1px 2px rgb(15 23 42 / 0.04), 0 0 0 1px rgb(15 23 42 / 0.02);');
    expect(css).not.toContain('inset 0 1px 0 rgb(255 255 255 / 0.2)');
    expect(css).not.toContain('0 2px 5px color-mix(in oklch, var(--primary) 40%, transparent)');
    const sidebarItemSrc = readRepositoryFile('packages/ui/src/components/SidebarItem.svelte');
    expect(sidebarItemSrc).toContain('[.layout-clean-flat[data-theme=default]_&]:min-h-10');
    expect(sidebarItemSrc).toContain('transition-colors');
    expect(css).not.toContain('.layout-default[data-theme="stripe"]');
  });

  it('keeps auth and table shells free of nested-card chrome', () => {
    const css = readUiAppCss();
    expect(css).not.toContain('border-radius: 1rem');
    expect(css).not.toContain('border-radius: 0.875rem');
    expect(css).not.toContain('text-transform: uppercase');
    const loginPageSrc = readRepositoryFile('packages/ui/src/components/LoginPage.svelte');
    expect(loginPageSrc).toContain('data-svadmin-demo-credentials');
    expect(loginPageSrc).toContain('[.layout-clean-flat_&]:border-b');
    expect(readRepositoryFile('packages/ui/src/components/templates/LoginTemplate.svelte')).toContain(
      'data-svadmin-demo-credentials',
    );
    const authShell = readRepositoryFile('packages/ui/src/components/AuthPageShell.svelte');
    expect(authShell).toContain('[.layout-clean-flat_&]:mb-8');
    expect(authShell).toContain('data-svadmin-auth-card');
    const recipesSrc = readRepositoryFile('packages/ui/src/recipes.ts');
    expect(recipesSrc).toContain('productToolbarRecipeStyles');
    expect(recipesSrc).toContain('[.layout-clean-flat[data-theme=default]_&]:border-border');
    expect(recipesSrc).toContain('[.layout-clean-flat_&]:shadow-none');
  });
});
