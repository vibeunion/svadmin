import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { flushSync, mount, unmount } from 'svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiquidChart from '../../../charts/src/components/LiquidChart.svelte';

const REPO_ROOT = resolve(import.meta.dirname, '../../../..');

const HORIZON32_DOCS_DEMOS = [
  'ButtonsShowcaseDemo.svelte',
  'ComponentCatalogDemo.svelte',
  'ControlsDemo.svelte',
  'DataDisplayDemo.svelte',
  'FeedbackOverlayDemo.svelte',
  'LiveUiSandbox.svelte',
  'LiveUiSandboxExtended.svelte',
  'ProWorkflowDemo.svelte',
  'ThemeStudioLive.svelte',
  'ThemeTokensDemo.svelte',
] as const;

const HORIZON32_EXAMPLE_VIEWS = [
  'components/CrmStageProgress.svelte',
  'components/LazyTemplateGallery.svelte',
  'components/LazyWorkspaceDock.svelte',
  'components/SurfaceCodegenToolbar.svelte',
  'features/templates/DockPanelContent.svelte',
  'features/dashboard/DashboardWorkspace.svelte',
  'features/generative-workbench/WorkbenchSurgicalPanel.svelte',
  'features/generative-workbench/GenerativeWorkbenchPage.svelte',
  'features/generative-workbench/WorkbenchOpenUIDevtoolsSection.svelte',
  'features/ecosystem-showcase/EcosystemShowcasePage.svelte',
  'features/ecosystem-showcase/EcosystemV4Section.svelte',
  'features/ecosystem-showcase/EcosystemV5Section.svelte',
  'features/ecosystem-showcase/EcosystemV7Section.svelte',
  'features/ecosystem-showcase/EcosystemV8Section.svelte',
] as const;

const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

const HARDCODED_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/u;

describe('Horizon-32 pure-Tailwind v4 closure across @svadmin/charts (LiquidChart), docs (10/10 demos), example (14/14 clean views) & core CSS', () => {
  const mounted: Array<{ instance: Record<string, unknown>; host: HTMLElement }> = [];

  afterEach(() => {
    while (mounted.length > 0) {
      const entry = mounted.pop();
      if (entry) {
        unmount(entry.instance);
        entry.host.remove();
      }
    }
  });

  it('migrates @svadmin/charts LiquidChart to pure Tailwind @theme keyframes and renders SVG waves cleanly', () => {
    const liquidSrc = readFileSync(
      join(REPO_ROOT, 'packages/charts/src/components/LiquidChart.svelte'),
      'utf8',
    );
    expect(liquidSrc).not.toMatch(/<style\b/iu);
    expect(liquidSrc).not.toContain('@apply');
    expect(liquidSrc).toContain('animate-sv-liquid-wave-front');
    expect(liquidSrc).toContain('animate-sv-liquid-wave-back');
    expect(liquidSrc.replace(/--[A-Za-z0-9_-]+/gu, '')).not.toMatch(RAW_PALETTE_RE);

    const uiTailwind = readFileSync(join(REPO_ROOT, 'packages/ui/src/tailwind.css'), 'utf8');
    expect(uiTailwind).not.toContain('@source "../../charts/src/components";');
    expect(uiTailwind).toContain(
      '@source inline("relative inline-flex max-w-full flex-col items-center gap-1 w-full justify-end h-auto tabular-nums animate-sv-liquid-wave-front animate-sv-liquid-wave-back motion-reduce:animate-none");',
    );
    expect(uiTailwind).toContain('--animate-sv-liquid-wave-front');
    expect(uiTailwind).toContain('--animate-sv-liquid-wave-back');
    expect(uiTailwind).toContain('@keyframes svadmin-liquid-shift');

    const host = document.createElement('div');
    document.body.appendChild(host);
    const instance = mount(LiquidChart, {
      target: host,
      props: { percent: 0.76, size: 180 },
    });
    flushSync();
    mounted.push({ instance: instance as Record<string, unknown>, host });

    expect(host.querySelector('[data-svadmin-component="LiquidChart"]')).toBeTruthy();
    expect(host.querySelector('.animate-sv-liquid-wave-front')).toBeTruthy();
    expect(host.querySelector('.animate-sv-liquid-wave-back')).toBeTruthy();
    expect(host.textContent).toContain('76%');
  });

  it('eliminates <style>, @apply, and raw Tailwind palettes across all 10 docs demos and all 14 clean example views', () => {
    expect(HORIZON32_DOCS_DEMOS.length).toBe(10);
    for (const demo of HORIZON32_DOCS_DEMOS) {
      const full = join(REPO_ROOT, 'docs/src/components/demos', demo);
      const src = readFileSync(full, 'utf8');
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(src, `${demo} must not contain <style>`).not.toMatch(/<style\b/iu);
      expect(src, `${demo} must not contain @apply`).not.toContain('@apply');
      expect(src.split('\n').length, `${demo} must stay <= 800 lines`).toBeLessThanOrEqual(800);
      expect(withoutVars, `${demo} must not contain raw Tailwind color palettes`).not.toMatch(
        RAW_PALETTE_RE,
      );
    }

    expect(HORIZON32_EXAMPLE_VIEWS.length).toBe(14);
    for (const viewRel of HORIZON32_EXAMPLE_VIEWS) {
      const full = join(REPO_ROOT, 'example/src', viewRel);
      const src = readFileSync(full, 'utf8');
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(src, `${viewRel} must not contain <style>`).not.toMatch(/<style\b/iu);
      expect(src, `${viewRel} must not contain @apply`).not.toContain('@apply');
      expect(src.split('\n').length, `${viewRel} must stay <= 800 lines`).toBeLessThanOrEqual(800);
      expect(withoutVars, `${viewRel} must not contain raw Tailwind color palettes`).not.toMatch(
        RAW_PALETTE_RE,
      );
    }
  });

  it('eliminates hardcoded #hex, rgb(), and rgba() across surface editor.css, ai-elements ai.css, and docs custom.css', () => {
    const surfaceEditorCss = readFileSync(
      join(REPO_ROOT, 'packages/surface/src/styles/editor.css'),
      'utf8',
    );
    expect(surfaceEditorCss).not.toMatch(HARDCODED_COLOR_RE);
    const surfaceEditorTs = readFileSync(
      join(REPO_ROOT, 'packages/surface/src/styles/editor.ts'),
      'utf8',
    );
    expect(surfaceEditorTs).toContain('bg-[var(--card,Canvas)]');
    expect(surfaceEditorTs).toContain('text-[var(--foreground,CanvasText)]');
    expect(surfaceEditorTs).toContain('forced-colors:border-[ButtonText]');

    const aiCss = readFileSync(join(REPO_ROOT, 'packages/ai-elements/src/ai.css'), 'utf8');
    expect(aiCss).toContain('@layer theme, base, components, utilities;');
    expect(aiCss).toContain('@import "./styles/ai-components.css"');
    expect(aiCss).not.toMatch(HARDCODED_COLOR_RE);
    expect(readFileSync(join(REPO_ROOT, 'packages/ai-elements/src/components/Response.svelte'), 'utf8')).toContain('color-mix(in_srgb,var(--primary,currentColor)_12%,transparent)');

    const docsCustomCss = readFileSync(join(REPO_ROOT, 'docs/src/styles/custom.css'), 'utf8');
    expect(docsCustomCss).toContain('@source "../components";');
    expect(docsCustomCss).toContain('@layer components');
    expect(docsCustomCss).not.toMatch(HARDCODED_COLOR_RE);
  });
});
