import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, '../../../..');

const RAW_PALETTE_RE =
  /\b(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b|\btext-white\b|\bbg-black\b/u;
const HARDCODED_COLOR_RE = /#[0-9a-fA-F]{3,8}\b|\brgba?\s*\(/u;

const HORIZON_30_ZERO_STYLE_TARGETS = [
  'packages/ui/src/components/AppShellPage.svelte',
  'packages/ui/src/components/DataTable.svelte',
  'packages/ui/src/components/Image.svelte',
  'packages/ui/src/components/QRCode.svelte',
  'packages/ui/src/components/ImagePreview.svelte',
  'packages/ui/src/components/DateRangeInput.svelte',
  'packages/ui/src/components/RadioGroup.svelte',
  'packages/ui/src/components/Calendar.svelte',
  'packages/create-svadmin/blueprints/product-workspace/src/ProductSurfacePage.svelte',
  'packages/create-svadmin/blueprints/customer-workspace/src/features/customers/Detail.svelte',
  'packages/create-svadmin/blueprints/customer-workspace/src/features/customers/Settings.svelte',
] as const;

function collectSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    if (entry === 'node_modules' || entry === 'dist' || entry === '.svelte-kit') continue;
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...collectSvelteFiles(full));
    } else if (entry.endsWith('.svelte')) {
      out.push(full);
    }
  }
  return out;
}

describe('Horizon-30 Lane 1: @svadmin/create-svadmin 100% Zero-<style> Closure & @svadmin/ui 8-Component (835L CSS) Pure-Tailwind Migration', () => {
  it('eliminates <style> blocks, hardcoded #hex/rgb()/rgba(), and raw Tailwind palettes across all 11 Horizon-30 UI & scaffold blueprint components', () => {
    for (const rel of HORIZON_30_ZERO_STYLE_TARGETS) {
      const abs = resolve(repoRoot, rel);
      expect(existsSync(abs), rel).toBe(true);
      const src = readFileSync(abs, 'utf8');
      expect(src, rel).not.toContain('<style');
      expect(src, rel).not.toContain('@apply');
      expect(src, rel).not.toMatch(HARDCODED_COLOR_RE);
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, rel).not.toMatch(RAW_PALETTE_RE);
    }
  });

  it('enforces 100% package-wide zero-<style> and zero-raw-palette closure across all .svelte files in @svadmin/create-svadmin', () => {
    const createPkgDir = resolve(repoRoot, 'packages/create-svadmin');
    const allCreateSvelte = collectSvelteFiles(createPkgDir);
    expect(allCreateSvelte.length).toBeGreaterThanOrEqual(12);
    for (const filePath of allCreateSvelte) {
      const src = readFileSync(filePath, 'utf8');
      expect(src, filePath).not.toContain('<style');
      expect(src, filePath).not.toMatch(HARDCODED_COLOR_RE);
      const withoutVars = src.replace(/--[A-Za-z0-9_-]+/gu, '');
      expect(withoutVars, filePath).not.toMatch(RAW_PALETTE_RE);
    }
  });
});
