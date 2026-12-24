import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

const RAW_TAILWIND_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

function collectComponentFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectComponentFiles(full));
    } else if (entry.name.endsWith('.svelte') || entry.name.endsWith('.astro')) {
      out.push(full);
    }
  }
  return out.sort();
}

describe('Horizon-33 Lane 1: Unlayered Custom CSS Retirement, 100% Zero-<style> docs/src/components & LayerChart Tokenization', () => {
  it('retires 600L office.css and 98L workspace-tabs.css while migrating example views to pure Tailwind CSS v4', () => {
    expect(existsSync(resolve(REPO_ROOT, 'example/src/office/office.css'))).toBe(false);
    expect(
      existsSync(resolve(REPO_ROOT, 'example/src/features/workspace/workspace-tabs.css')),
    ).toBe(false);

    const migratedExampleFiles = [
      'example/src/office/OfficeWorkspace.svelte',
      'example/src/features/workspace/WorkspaceTabsPage.svelte',
      'example/src/features/workspace/WorkspaceTabsView.svelte',
      'example/src/features/workspace/WorkspaceResourceEditor.svelte',
    ];

    for (const rel of migratedExampleFiles) {
      const full = resolve(REPO_ROOT, rel);
      const src = readFileSync(full, 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero office.css / workspace-tabs.css import`).not.toMatch(
        /office\.css|workspace-tabs\.css/u,
      );
      expect(src, `${rel} zero raw Tailwind palette`).not.toMatch(RAW_TAILWIND_PALETTE_RE);
      expect(src, `${rel} zero hardcoded #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }

    // Verify E2E structural hook classes on WorkspaceTabsView & WorkspaceResourceEditor remain intact
    const tabsViewSrc = readFileSync(
      resolve(REPO_ROOT, 'example/src/features/workspace/WorkspaceTabsView.svelte'),
      'utf8',
    );
    expect(tabsViewSrc).toContain('workspace-tabs__toolbar');
    expect(tabsViewSrc).toContain('workspace-tabs__panes');
    expect(tabsViewSrc).toContain('workspace-tabs__empty');
    expect(tabsViewSrc).toContain('grid-cols-[minmax(0,1fr)]');
    expect(tabsViewSrc).toContain('[overflow-wrap:break-word]');
  });

  it('achieves 100% zero-<style> across every .svelte and .astro component in docs/src/components/**', () => {
    const docsComponentsDir = resolve(REPO_ROOT, 'docs/src/components');
    const files = collectComponentFiles(docsComponentsDir);
    expect(files.length).toBeGreaterThanOrEqual(11);

    for (const file of files) {
      const src = readFileSync(file, 'utf8');
      expect(src, `${file} must have zero <style> blocks`).not.toContain('<style');
      expect(src, `${file} must have zero raw Tailwind palettes`).not.toMatch(
        RAW_TAILWIND_PALETTE_RE,
      );
    }

    const richDemoSrc = readFileSync(
      resolve(REPO_ROOT, 'docs/src/components/RichContentDemo.astro'),
      'utf8',
    );
    expect(richDemoSrc).not.toMatch(HEX_OR_RGB_RE);
  });

  it('enforces @layer components encapsulation and zero hardcoded #hex/rgb() across LayerChart v2 stylesheet, config, and heatmap', () => {
    const layerCss = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(layerCss).toContain('@layer components');
    expect(layerCss).not.toMatch(HEX_OR_RGB_RE);

    const layerConfig = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/config.ts'),
      'utf8',
    );
    expect(layerConfig).not.toMatch(HEX_OR_RGB_RE);

    const layerHeatmap = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/LayerHeatmapChart.svelte'),
      'utf8',
    );
    expect(layerHeatmap).not.toContain('<style');
    expect(layerHeatmap).not.toMatch(HEX_OR_RGB_RE);
  });
});
