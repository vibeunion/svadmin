import { readFileSync } from 'node:fs';
import { readResolvedCssFile } from '../test/read-resolved-css.js';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import postcss from 'postcss';

const currentDir = dirname(fileURLToPath(import.meta.url));

const modularStyleFiles = [
  'styles/tokens.css',
  'styles/base.css',
  'styles/component-tokens.css',
  'styles/anatomy.css',
  'styles/aliases.css',
] as const;

// src/tailwind.css is the single published CSS-first entry.
// src/components.css is a hash-pinned historical snapshot used by the offline
// design contract, so assertions must never read it as if it were shipped CSS.
function readTailwindEntry(): string {
  return readFileSync(join(currentDir, 'tailwind.css'), 'utf8');
}

function readAppCss(): string {
  return modularStyleFiles.map((specifier) => readResolvedCssFile(join(currentDir, specifier)).trimEnd()).join('\n');
}

function readCleanFlatCss(): string {
  const baseCss = readFileSync(join(currentDir, 'styles', 'base.css'), 'utf8');
  const anatomyCss = readResolvedCssFile(join(currentDir, 'styles', 'anatomy.css'));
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

/** Literal palette values are only allowed when defining a token. */
function hardcodedColors(css: string): string[] {
  const offenders: string[] = [];
  postcss.parse(css).walkRules((rule) => {
    rule.walkDecls((decl) => {
      if (decl.prop.startsWith('--')) return;
      for (const match of decl.value.matchAll(/#[\da-f]{3,8}\b|\b(?:rgba?|hsla?|oklab|oklch)\(/gi)) {
        offenders.push(`${rule.selector}: ${decl.prop}: ${match[0]}`);
      }
    });
  });
  return offenders;
}

function readPublishedAppCss(): string {
  return readAppCss();
}

function readSidebar(): string {
  return readFileSync(join(currentDir, 'components', 'Sidebar.svelte'), 'utf8');
}

function readAppShellCss(): string {
  return readResolvedCssFile(join(currentDir, 'styles', 'anatomy.css'));
}

describe('native component CSS', () => {
  it('preserves a semantic keyboard focus outline without color-mix support', () => {
    const css = postcss.parse(readAppCss());
    const outlines: string[] = [];
    css.walkRules((rule) => {
      if (!rule.selector.includes('.sidebar-menu-item:focus-visible')) return;
      rule.walkDecls('outline', (decl) => {
        outlines.push(decl.value);
      });
    });
    expect(outlines).toEqual([
      'var(--svadmin-focus-width) solid var(--ring)',
      'var(--svadmin-focus-width) solid color-mix(in oklch, var(--ring) 48%, transparent)',
    ]);
  });

  it('isolates Tailwind v4 @theme directives strictly inside tailwind.css while keeping modular stylesheets standard CSS', () => {
    const css = readAppCss();
    const entry = readTailwindEntry();

    expect(css).not.toContain('@theme');
    expect(css).not.toContain('@apply');
    expect(entry).toContain('@theme inline');
    expect(entry).not.toContain('--color-*: initial');
  });

  it('uses the semantic border token in the global reset', () => {
    const css = readAppCss();

    const values: string[] = [];
    postcss.parse(css).walkRules((rule) => {
      if (rule.selector.replace(/\s+/g, ' ').trim() !== '*, ::after, ::before') return;
      rule.walkDecls('border-color', (decl) => {
        values.push(decl.value);
      });
    });
    expect(values).toEqual(['var(--color-border, var(--border))']);
  });

  it('declares explicit @source scanning targets in tailwind.css while keeping modular stylesheets free of @source', () => {
    const css = readAppCss();
    const entry = readTailwindEntry();

    expect(css).not.toContain('@source');
    expect(entry).toContain('@source "./components";');
    expect(entry).toContain('@source "./recipes.ts";');
  });

  it('scopes collapsed container defenses to svadmin-owned state hooks', () => {
    const css = readAppCss();

    expect(css).toContain('details.svadmin-collapsible:not([open])');
    expect(css).toContain('[data-svadmin-collapsible]:not([data-open="true"])');
    expect(css).toContain('[data-svadmin-filter-toolbar] .svadmin-filter-toolbar-advanced[hidden]');
    expect(css).not.toMatch(/^\s*details:not\(\[open\]\)/m);
  });

  it('keeps clean-flat as a semantic Admin UI compatibility preset', () => {
    const cleanFlatCss = readCleanFlatCss();

    expect(cleanFlatCss).toContain('--svadmin-surface: var(--card);');
    expect(cleanFlatCss).toContain('--svadmin-surface-shadow: var(--shadow-surface);');
    expect(cleanFlatCss).toContain('background: var(--primary);');
    expect(cleanFlatCss).toContain('--svadmin-focus-ring: var(--ring);');
    expect(hardcodedColors(cleanFlatCss)).toEqual([]);
    expect(cleanFlatCss).not.toContain('!important');
    expect(cleanFlatCss).not.toContain('linear-gradient(');
    expect(cleanFlatCss).not.toContain('[class*=');
    expect(cleanFlatCss).not.toContain(':has(');
    expect(cleanFlatCss).not.toMatch(/letter-spacing:\s*-/);
  });

  it('scopes clean-flat structural selectors to svadmin-owned nodes', () => {
    const cleanFlatCss = readCleanFlatCss();

    expect(cleanFlatCss).not.toMatch(/\.layout-clean-flat\s+(?:aside|main|th|td|tr)(?=[\s:>,.{])/);
    expect(cleanFlatCss).not.toMatch(/\.layout-clean-flat\s+(?:\[data-svadmin-layout-scope\]\s+)?\.bg-card/);
    expect(cleanFlatCss).toContain('.layout-clean-flat [data-svadmin-main]');
    expect(cleanFlatCss).toContain('.layout-clean-flat [data-svadmin-sidebar]');
    expect(cleanFlatCss).toContain('.layout-clean-flat [data-svadmin-table-head] [data-slot="table-head"]');
    expect(cleanFlatCss).toContain('.layout-clean-flat [data-svadmin-table-row] [data-slot="table-cell"]');
    expect(cleanFlatCss).toContain('.layout-clean-flat [data-svadmin-table-row]:hover [data-slot="table-cell"]');
    expect(cleanFlatCss).toContain('.layout-clean-flat [data-svadmin-content-page] {');
    expect(cleanFlatCss).not.toMatch(/^\s*\[data-svadmin-content-page\]/m);
    expect(readSidebar()).toMatch(/<aside\s+data-svadmin-sidebar/);
  });

  it('leaves content-page stack spacing to ContentPageShell recipes', () => {
    const css = readPublishedAppCss();

    expect(css).not.toContain('.layout-clean-flat [data-svadmin-content-page] > :is(div, section, form)');
    expect(css).not.toContain('.layout-clean-flat [data-svadmin-content-page] > :is(div, section, form):last-child');
  });

  it('keeps clean-flat svadmin surface rules behind the layout preset', () => {
    const cleanFlatCss = readCleanFlatCss();

    expect(cleanFlatCss).not.toMatch(/^\s*\[data-svadmin-/m);
    expect(cleanFlatCss).not.toMatch(/^\.dark \[data-svadmin-/m);
    for (const selector of [
      '[data-svadmin-table-head] [data-slot="table-head"]',
      '[data-svadmin-table-row]',
      '[data-svadmin-table-row] [data-slot="table-cell"]',
      '[data-svadmin-table-row]:hover [data-slot="table-cell"]',
      '[data-svadmin-form-row]',
    ]) {
      expect(cleanFlatCss).toContain(`.layout-clean-flat ${selector}`);
    }
  });

  it('keeps the default controls aligned with the shared interaction reference', () => {
    const baseCss = readFileSync(join(currentDir, 'styles', 'base.css'), 'utf8');
    const anatomyCss = readResolvedCssFile(join(currentDir, 'styles', 'anatomy.css'));
    const baseRefStart = baseCss.indexOf('.layout-clean-flat[data-theme="default"] {');
    const baseRefEnd = baseCss.indexOf(":root[data-svadmin-radius='compact']", baseRefStart);
    const anatRefStart = anatomyCss.indexOf('.layout-clean-flat[data-theme="default"] [data-svadmin-metric-card]');
    const anatRefEnd = anatomyCss.indexOf(
      '[data-slot="tabs-list"][data-variant="line"] [data-slot="tabs-trigger"][data-state="active"]::after',
      anatRefStart,
    );
    const defaultRefinement = `${baseCss.slice(baseRefStart, baseRefEnd === -1 ? undefined : baseRefEnd)}\n${anatomyCss.slice(anatRefStart, anatRefEnd === -1 ? undefined : anatRefEnd + 160)}`;

    expect(defaultRefinement).toContain('--svadmin-shadow-control: 0 1px 3px rgb(0 0 0 / 0.08);');
    expect(defaultRefinement).toContain('--svadmin-shadow-control: 0 1px 3px rgb(0 0 0 / 0.24);');
    expect(defaultRefinement).toContain('font-weight: 400;');
    expect(defaultRefinement).toContain('transition: transform 100ms cubic-bezier(0, 0, 1, 1)');
    expect(defaultRefinement).toContain('transform: none;');
    expect(defaultRefinement).not.toContain('translateY(-0.125rem)');
    expect(defaultRefinement).not.toContain('scale(0.98)');
    expect(defaultRefinement).toContain(
      'border-color: var(--svadmin-input-border-color, transparent);\n  background-color: var(--svadmin-input-bg, var(--svadmin-fill-2, var(--muted)));\n  box-shadow: none;',
    );
    expect(defaultRefinement).toContain(
      '[data-svadmin-table-head] [data-slot="table-head"] {\n  background: var(--muted);\n  font-weight: 500;',
    );
    expect(defaultRefinement).toContain('[data-slot="tabs-list"][data-variant="line"]');
    expect(defaultRefinement).toContain('min-height: 2.25rem;');
  });

  it('documents svadmin as the visual authority and Metronic as capability reference only', () => {
    const designContract = readFileSync(join(currentDir, '../../../DESIGN.md'), 'utf8');

    expect(designContract).toContain('Admin UI');
    expect(designContract).toContain('Metronic is a capability reference only');
  });

  it('normalizes collapsible details and filter containers', () => {
    const css = readAppCss();
    expect(css).not.toMatch(/^details:not\(\[open\]\)/m);
    expect(css).toContain('details[data-svadmin-filter]:not([open]) > :not(summary)');
    expect(css).toContain('details.svadmin-collapsible-filter:not([open]) > :not(summary)');
  });

  it('keeps collapsible triggers dense without dropping focus or scoped hooks', () => {
    for (const css of [readAppCss(), readPublishedAppCss()]) {
      expect(css).toContain('details.svadmin-collapsible > summary');
      expect(css).toContain('details.svadmin-collapsible-filter > summary');
      expect(css).toContain('details[data-svadmin-filter] > summary');
      expect(css).toContain('[data-svadmin-collapsible] > summary');
      expect(css).toContain('padding: var(--svadmin-space-2) 0;');
      expect(css).toContain('list-style: none;');
      expect(css).toContain('::-webkit-details-marker');
      expect(css).toContain('summary::marker');
      expect(css).toContain('border-bottom: 1px solid var(--border);');
      expect(css).toContain('[data-svadmin-collapsible][data-open="true"]');
      expect(css).toContain('[data-svadmin-sidebar] .svadmin-collapsible-trigger');
      expect(css).toContain('[data-svadmin-sidebar] .svadmin-collapsible-trigger:focus-visible');
      expect(css).toContain('outline: var(--svadmin-focus-width) solid var(--ring);');
      expect(css).toContain('padding-block: 0.375rem;');
      expect(css).not.toMatch(/^\s*details:not\(\[open\]\)/m);
    }
  });

  it('keeps sidebar geometry explicit across desktop, mobile and RTL layouts', () => {
    const css = readAppCss();
    const sidebar = readSidebar();

    expect(sidebar).toContain('class:svadmin-sidebar-expanded={!collapsed}');
    expect(sidebar).toContain('class:svadmin-sidebar-collapsed={collapsed}');
    expect(css).toContain('.svadmin-sidebar-expanded {\n  --svadmin-sidebar-width: 252px;');
    expect(css).toContain('.svadmin-sidebar-collapsed {\n  --svadmin-sidebar-width: 70px;');
    expect(css).toContain('.svadmin-sidebar-content-expanded {\n    margin-inline-start: 252px;');
    expect(css).toContain('.svadmin-sidebar-content-collapsed {\n    margin-inline-start: 70px;');
    expect(css).toContain(
      '[dir="rtl"] .svadmin-sidebar-content-expanded {\n    margin-inline-start: 252px;\n    margin-inline-end: 0;',
    );
    expect(css).toContain(
      '[dir="rtl"] .svadmin-sidebar-content-collapsed {\n    margin-inline-start: 70px;\n    margin-inline-end: 0;',
    );
    expect(css).toMatch(/@media \(min-width: 768px\) \{[\s\S]*?\.svadmin-sidebar-content-expanded/);
    expect(css).not.toContain('class:w-[252px]');
    expect(css).not.toContain('class:w-[70px]');
  });

  it('disables sidebar offset transitions only below the desktop breakpoint', () => {
    const overrides: string[][] = [];
    postcss.parse(readAppCss()).walkRules((rule) => {
      if (!rule.selectors.includes('.svadmin-sidebar-content-expanded')) return;
      rule.walkDecls('transition-property', (declaration) => {
        expect(declaration.value).toBe('none');
        const media = rule.parent;
        expect(media?.type).toBe('atrule');
        if (media?.type === 'atrule') expect(media.params).toBe('(max-width: 767px)');
        overrides.push(rule.selectors);
      });
    });

    expect(overrides).toEqual([
      [
        '.svadmin-sidebar-content-expanded',
        '.svadmin-sidebar-content-collapsed',
        '.sidebar-content-expanded',
        '.sidebar-content-collapsed',
      ],
    ]);
  });

  it('mirrors the mobile app-shell drawer in RTL layouts', () => {
    const css = readAppShellCss();
    expect(css).toContain('[dir="rtl"] .svadmin-app-shell__sidebar');
    expect(css).toContain('transform: translateX(100%);');
  });

  it('supports class and data-color-scheme dark mode contracts independently from brand themes', () => {
    const css = readAppCss();
    expect(css).toContain(':is(.dark, [data-color-scheme="dark"]) {');
    expect(css).toContain(':is(.dark, [data-color-scheme="dark"])[data-theme="neutral"]');
    expect(css).toContain(':is(.dark, [data-color-scheme="dark"]) [data-theme="neutral"]');
    expect(css).toContain(':is(.dark, [data-color-scheme="dark"]).layout-clean-flat[data-theme="default"]');
    expect(css).not.toMatch(/^\.dark\[data-theme=/m);
  });

  it('tokenizes switch sizing and exposes a coarse-pointer hit area', () => {
    const css = readAppCss();
    expect(css).toContain('--svadmin-switch-width: 2.5rem; /* 40px，官方 default */');
    expect(css).toContain('--svadmin-switch-height: 1.5rem; /* 24px */');
    expect(css).toContain('--svadmin-switch-width-sm: 1.75rem; /* 28px，small */');
    expect(css).toContain('--svadmin-switch-height-sm: 1rem; /* 16px */');
    expect(css).toContain('--svadmin-switch-hit-area: 0.5rem;');
    expect(css).toContain('width: var(--svadmin-switch-width);');
    expect(css).toContain('inset: calc(-1 * var(--svadmin-switch-hit-area));');
    expect(css).toMatch(/@media \(pointer: coarse\) \{[\s\S]*?--svadmin-switch-hit-area: 0\.75rem;/);
  });

  it('exposes invalid and forced-colors state contracts for native controls', () => {
    const css = readAppCss();
    expect(css).toContain('.svadmin-switch[aria-invalid="true"]');
    expect(css).toMatch(
      /@media \(forced-colors: active\) \{[\s\S]*?\.svadmin-switch \{[\s\S]*?border-color: ButtonText;/,
    );
    expect(css).toContain('outline: var(--svadmin-focus-width) solid Highlight;');
    expect(css).toContain('.svadmin-button, .svadmin-input, .svadmin-select, .svadmin-textarea, .svadmin-switch');
  });

  it('includes mobile safe-area insets, 100vh/100dvh fallbacks, horizontal scroll containment, and coarse-pointer input zoom protection', () => {
    const shellCss = readAppShellCss();
    expect(shellCss).toMatch(/\.svadmin-app-shell\s*\{[\s\S]*?min-height:\s*100vh;[\s\S]*?min-height:\s*100dvh;/);
    expect(shellCss).toContain('env(safe-area-inset-top, 0px)');
    expect(shellCss).toContain('env(safe-area-inset-bottom, 0px)');
    expect(shellCss).toContain(
      '.svadmin-app-shell__body:has(> .svadmin-app-shell__content > [data-svadmin-component="PageContainer"])',
    );

    const css = readAppCss();
    expect(css).toMatch(/\.svadmin-dialog-content\s*\{[\s\S]*?max-height:\s*100vh;[\s\S]*?max-height:\s*100dvh;/);
    expect(css).toContain('-webkit-backdrop-filter: blur(4px);');
    expect(css).toContain('overscroll-behavior-x: contain;');
    expect(css).toContain('-webkit-overflow-scrolling: touch;');
    expect(css).toMatch(
      /@media \(max-width: 48rem\) and \(hover: none\) and \(pointer: coarse\) \{[\s\S]*?font-size: 1rem;/,
    );
  });

  it('reserves DetailDrawer header close-button clearance in component CSS instead of split px/pr utilities', () => {
    const css = readAppCss();
    const drawer = readFileSync(join(currentDir, 'components', 'DetailDrawer.svelte'), 'utf8');
    const headerRules: { media: string | null; decls: Record<string, string> }[] = [];

    postcss.parse(css).walkRules((rule) => {
      if (
        rule.selector.trim() !==
        '.svadmin-sheet-panel[data-svadmin-component="DetailDrawer"] .svadmin-detail-drawer__header'
      )
        return;
      const decls: Record<string, string> = {};
      rule.walkDecls((decl) => {
        decls[decl.prop] = decl.value;
      });
      const parent = rule.parent;
      const media = parent?.type === 'atrule' && parent.name === 'media' ? parent.params : null;
      headerRules.push({ media, decls });
    });

    expect(drawer).not.toMatch(/svadmin-detail-drawer__header[^"]*\bpx-6\b/);
    expect(headerRules).toEqual([
      {
        media: null,
        decls: {
          'padding-block': 'var(--svadmin-space-4, 1rem)',
          'padding-inline-start': 'var(--svadmin-space-5, 1.5rem)',
          'padding-inline-end': '3rem',
        },
      },
      {
        media: '(max-width: 26.25rem)',
        decls: {
          'padding-block': '.75rem',
          'padding-inline-start': '.75rem',
          'padding-inline-end': '3rem',
        },
      },
    ]);
  });
});
