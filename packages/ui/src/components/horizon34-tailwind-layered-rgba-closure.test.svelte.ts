import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

const RAW_TAILWIND_PALETTE_RE =
  /\b(?:bg|text|border|ring|fill|stroke|from|via|to)-(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

describe('Horizon-34 Lane 1: Non-XYFlow Zero-<style> Closure, example-layout.css Retirement, @layer Encapsulation & Hardcoded rgba()/#hex Zeroing', () => {
  it('eliminates all 4 remaining non-XYFlow <style> blocks in @svadmin/ai-elements and zeroes all 12 #hex literals in mermaid-canvas-engine.ts', () => {
    const migratedAiComponents = [
      'packages/ai-elements/src/components/code-block/CodeBlockLine.svelte',
      'packages/ai-elements/src/components/terminal/TerminalContent.svelte',
      'packages/ai-elements/src/components/terminal/TerminalStatus.svelte',
      'packages/ai-elements/src/components/shimmer/Shimmer.svelte',
    ];

    for (const rel of migratedAiComponents) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero <style>`).not.toContain('<style');
      expect(src, `${rel} zero raw Tailwind palettes`).not.toMatch(RAW_TAILWIND_PALETTE_RE);
      expect(src, `${rel} zero hardcoded #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }

    const mermaidEngineSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/mermaid-canvas-engine.ts'),
      'utf8',
    );
    expect(mermaidEngineSrc).not.toMatch(HEX_OR_RGB_RE);
  });

  it('retires all 45 lines of custom CSS rules in example/src/example-layout.css and migrates Dashboard.svelte to pure Tailwind CSS v4', () => {
    const exampleLayoutCss = readFileSync(
      resolve(REPO_ROOT, 'example/src/example-layout.css'),
      'utf8',
    );
    expect(exampleLayoutCss.trim().split('\n').length).toBeLessThanOrEqual(5);
    expect(exampleLayoutCss).not.toContain('.dashboard-primary-grid');
    expect(exampleLayoutCss).not.toContain('.dashboard-support-grid');

    const dashboardSrc = readFileSync(
      resolve(REPO_ROOT, 'example/src/features/dashboard/Dashboard.svelte'),
      'utf8',
    );
    expect(dashboardSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(dashboardSrc).not.toContain('<style');
    expect(dashboardSrc).not.toMatch(RAW_TAILWIND_PALETTE_RE);
    expect(dashboardSrc).toContain('dashboard-primary-grid');
    expect(dashboardSrc).toContain('dashboard-support-grid');
    expect(dashboardSrc).toContain('grid-cols-[minmax(0,1fr)]');
    expect(dashboardSrc).toContain('min-[1200px]:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]');
  });

  it('encapsulates design/admin-ui/preview CSS and aliases.css in @layer and zeroes all 21 hardcoded rgba()/#hex literals across @svadmin/ui', () => {
    for (const previewRel of [
      'design/admin-ui/preview/preview.css',
      'design/admin-ui/preview/motion.css',
      'design/admin-ui/preview/scroll.css',
    ]) {
      const css = readFileSync(resolve(REPO_ROOT, previewRel), 'utf8');
      expect(css, `${previewRel} wrapped in @layer`).toContain('@layer ');
    }

    const tokensCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/tokens.css'),
      'utf8',
    );
    const tokensLayerBase = tokensCss.slice(tokensCss.indexOf('@layer base'));
    const aliasStart = tokensLayerBase.indexOf('--color-text-1:');
    expect(aliasStart).toBeGreaterThan(-1);
    const aliasRuleSlice = tokensLayerBase.slice(aliasStart, tokensLayerBase.indexOf('}', aliasStart));
    expect(tokensLayerBase).toContain('@layer base');
    expect(aliasRuleSlice).not.toMatch(HEX_OR_RGB_RE);

    const zeroColorLiteralFiles = [
      'packages/ui/src/components/AuditLogViewer.svelte',
      'packages/ui/src/components/SettingsPage.svelte',
      'packages/ui/src/components/ImageCropper.svelte',
      'packages/ui/src/components/InputPair.svelte',
      'packages/ui/src/components/PhoneInput.svelte',
      'packages/ui/stories/ChartsShowcaseStory.svelte',
      'packages/ui/src/component-tokens.ts',
    ];

    for (const rel of zeroColorLiteralFiles) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src.split('\n').length, `${rel} <= 800L`).toBeLessThanOrEqual(800);
      expect(src, `${rel} zero hardcoded #hex/rgb()`).not.toMatch(HEX_OR_RGB_RE);
    }
  });
});
