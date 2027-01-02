import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('component style source contract', () => {
  it('bans legacy svadmin-u-* hashed utility aliases across all active Svelte and TypeScript sources', () => {
    const srcRoot = resolve(process.cwd(), 'src');
    const offenders: string[] = [];
    for (const entry of readdirSync(srcRoot, { recursive: true })) {
      const rel = String(entry);
      if (!rel.endsWith('.svelte') && !rel.endsWith('.ts')) continue;
      if (rel.endsWith('.test.ts') || rel.endsWith('.test.svelte.ts')) continue;
      const content = readFileSync(resolve(srcRoot, rel), 'utf8');
      if (/svadmin-u-[a-f0-9]{12}/u.test(content)) {
        offenders.push(rel);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('enforces the single Tailwind v4 CSS-first entry and removes retired static CSS shims', () => {
    const tailwindCss = readFileSync(resolve(process.cwd(), 'src/tailwind.css'), 'utf8');
    expect(tailwindCss).toContain('@layer theme, base, components, utilities;');
    expect(tailwindCss).toContain('@source "./components";');
    expect(tailwindCss).toContain('@source "./recipes.ts";');
    expect(tailwindCss).toContain('@import "./styles/tokens.css";');
    expect(tailwindCss).toContain('@import "./styles/base.css";');
    expect(existsSync(resolve(process.cwd(), 'src/app.css'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/styles/compatibility.prelude.css'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/styles/anatomy.css'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/styles/aliases.css'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/styles/component-tokens.css'))).toBe(false);
    expect(existsSync(resolve(process.cwd(), 'src/class-properties.generated.ts'))).toBe(false);
  });
});
