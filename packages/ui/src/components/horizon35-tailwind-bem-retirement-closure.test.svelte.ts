import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const REPO_ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');

const RETIRED_AI_BEM_RE =
  /\bsvadmin-ai__(?:surface|muted|button(?:--ghost|--danger)?|icon-button(?:--close)?|input|select|textarea|sr-only)\b/u;
const HEX_OR_RGB_RE = /#[0-9a-fA-F]{3,8}\b|rgba?\s*\(/u;

function walkSvelteFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    const st = statSync(full);
    if (st.isDirectory()) {
      out.push(...walkSvelteFiles(full));
    } else if (entry.endsWith('.svelte')) {
      out.push(full);
    }
  }
  return out;
}

describe('Horizon-35 Lane 1: Bespoke .svadmin-ai__* BEM Custom CSS Retirement (147L Across 58 Components) & @svadmin/ui Semantic Token Closure', () => {
  it('retires all 11 bespoke .svadmin-ai__* UI primitive BEM rules from ai-components.css and eliminates all references across every component in @svadmin/ai-elements', () => {
    const aiComponentsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(aiComponentsCss.split('\n').length).toBeLessThanOrEqual(275);
    expect(aiComponentsCss).toContain('@layer components');
    expect(aiComponentsCss).not.toMatch(RETIRED_AI_BEM_RE);
    expect(aiComponentsCss).not.toMatch(HEX_OR_RGB_RE);
    // Dynamic Markdown prose rules moved to Response.svelte Tailwind v4 utilities in Horizon-63; XYFlow bridge stays in CSS
    const responseSvelte = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/components/Response.svelte'),
      'utf8',
    );
    expect(responseSvelte).toContain('svadmin-ai__markdown leading-[1.65]');
    expect(aiComponentsCss).not.toContain('.svadmin-ai__markdown');
    expect(aiComponentsCss).not.toContain('.svadmin-ai-canvas.svelte-flow');
    const canvasSvelte = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/components/canvas/Canvas.svelte'),
      'utf8',
    );
    expect(canvasSvelte).toContain('svadmin-ai-canvas');
    expect(canvasSvelte).toContain('[--xy-background-color:var(--sidebar');

    const aiCompDir = resolve(REPO_ROOT, 'packages/ai-elements/src/components');
    const svelteFiles = walkSvelteFiles(aiCompDir);
    expect(svelteFiles.length).toBeGreaterThanOrEqual(150);

    for (const file of svelteFiles) {
      const src = readFileSync(file, 'utf8');
      expect(src, `${file} must not reference retired .svadmin-ai__* BEM primitives`).not.toMatch(
        RETIRED_AI_BEM_RE,
      );
    }
  });

  it('eliminates remaining #1D2129 hex literals in actions-and-badges.css, bare --color-white & inline mask style in avatar.svelte, and hardcoded rgba() in WatermarkContainer.svelte', () => {
    const actionsCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/styles/anatomy/actions-and-badges.css'),
      'utf8',
    );
    expect(actionsCss.split('\n').length).toBeLessThanOrEqual(800);
    expect(actionsCss).toContain('@layer components');
    expect(actionsCss).not.toMatch(HEX_OR_RGB_RE);
    const recipesSrc = readFileSync(resolve(REPO_ROOT, 'packages/ui/src/recipes.ts'), 'utf8');
    expect(recipesSrc).toContain('dark:text-[var(--svadmin-color-dark-on-danger,var(--background))]');

    const avatarSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/ui/avatar/avatar.svelte'),
      'utf8',
    );
    expect(avatarSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(avatarSrc).not.toContain('<style');
    expect(avatarSrc).not.toContain('--color-white');
    expect(avatarSrc).not.toContain('style="background: var(--svadmin-mask)');
    expect(avatarSrc).toContain('text-[var(--svadmin-text-white,Canvas)]');

    const watermarkContainerSrc = readFileSync(
      resolve(REPO_ROOT, 'packages/ui/src/components/WatermarkContainer.svelte'),
      'utf8',
    );
    expect(watermarkContainerSrc.split('\n').length).toBeLessThanOrEqual(800);
    expect(watermarkContainerSrc).not.toContain('<style');
    expect(watermarkContainerSrc).not.toMatch(HEX_OR_RGB_RE);
    expect(watermarkContainerSrc).toContain("color = 'currentColor'");
  });
});
