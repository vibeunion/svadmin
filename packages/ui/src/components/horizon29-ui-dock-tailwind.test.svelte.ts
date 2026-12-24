import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, '../../../..');

const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;

const HORIZON_29_ZERO_STYLE_TARGETS = [
  'packages/ui/src/components/ColorPicker.svelte',
  'packages/ui/src/components/DateRangePanel.svelte',
  'packages/ui/src/components/DataTableShell.svelte',
  'packages/ui/stories/AppShellPageExample.svelte',
  'packages/ui/stories/DesignSystemComponentStory.svelte',
  'packages/ui/stories/PagePatternExample.svelte',
  'packages/dock/src/components/DockLayout.svelte',
  'packages/dock/src/components/DockWorkspace.svelte',
  'packages/dock/src/components/SplitPane.svelte',
] as const;

describe('Horizon-29 Lane 1: @svadmin/ui & @svadmin/dock Pure-Tailwind CSS v4 Zero-<style> Closure', () => {
  it('eliminates <style> blocks and raw color palettes across all 9 Horizon-29 UI, Story, and Dock components', () => {
    for (const rel of HORIZON_29_ZERO_STYLE_TARGETS) {
      const abs = resolve(repoRoot, rel);
      expect(existsSync(abs), rel).toBe(true);
      const src = readFileSync(abs, 'utf8');
      expect(src, rel).not.toContain('<style');
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, rel).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('publishes CSS-first tailwind.css entry for @svadmin/dock', () => {
    const dockTailwind = resolve(repoRoot, 'packages/dock/src/tailwind.css');
    expect(existsSync(dockTailwind)).toBe(true);
    const css = readFileSync(dockTailwind, 'utf8');
    expect(css).toContain('@layer theme, base, components, utilities;');
    expect(css).toContain('@source "./components";');
  });
});
