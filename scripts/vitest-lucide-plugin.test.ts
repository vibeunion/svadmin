import { describe, expect, test } from 'bun:test';
import { lucideDirectImports } from './vitest-lucide-plugin';

function runTransform(code: string, id = '/repo/packages/ui/src/Sample.svelte'): string | null {
  const plugin = lucideDirectImports();
  const hook = typeof plugin.transform === 'function' ? plugin.transform : plugin.transform?.handler;
  if (!hook) throw new Error('Expected transform hook');
  const result = (hook as (code: string, id: string) => { code: string } | null)(code, id);
  return result?.code ?? null;
}

describe('vitest lucide direct imports plugin', () => {
  test('rewrites named and aliased @lucide/svelte icon imports to direct icon modules', () => {
    const output = runTransform("import { Check, Image as ImageIcon, Settings2 } from '@lucide/svelte';");
    expect(output).not.toBeNull();
    expect(output).toContain('import Check from "');
    expect(output).toContain('check.svelte');
    expect(output).toContain('import ImageIcon from "');
    expect(output).toContain('image.svelte');
    expect(output).toContain('import Settings2 from "');
    expect(output).toContain('settings-2.svelte');
    expect(output).not.toContain("from '@lucide/svelte'");
  });

  test('preserves non-icon and type-only specifiers from @lucide/svelte', () => {
    const output = runTransform("import { Check, type IconProps, defaultAttributes } from '@lucide/svelte';");
    expect(output).not.toBeNull();
    expect(output).toContain('import Check from "');
    expect(output).toContain("import { type IconProps, defaultAttributes } from '@lucide/svelte';");
  });

  test('skips files inside @lucide/svelte itself and unrelated modules', () => {
    expect(runTransform("import { Check } from '@lucide/svelte';", '/repo/node_modules/@lucide/svelte/dist/a.js')).toBeNull();
    expect(runTransform("import { Button } from './ui/button';")).toBeNull();
  });
});
