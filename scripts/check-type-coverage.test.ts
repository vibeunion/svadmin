import { describe, expect, test } from 'bun:test';
import { assertContentMapperCoverage, assertCoverage, assertRuntimeImports, assertStrictOptions, assertVendorDeclarationBridges, checkWorkspaceCoverage } from './check-type-coverage';

describe('strict checking coverage', () => {
  test('rejects missing strict flags, skipped declarations and explicit strict subflag overrides', () => {
    const strict = {
      strict: true, noUncheckedIndexedAccess: true, exactOptionalPropertyTypes: true,
      noImplicitOverride: true, noPropertyAccessFromIndexSignature: true,
      noFallthroughCasesInSwitch: true, skipLibCheck: false,
    };
    expect(() => assertStrictOptions('valid', strict)).not.toThrow();
    expect(() => assertStrictOptions('incomplete', {})).toThrow('noUncheckedIndexedAccess');
    expect(() => assertStrictOptions('skipped', { ...strict, skipLibCheck: true })).toThrow('skipLibCheck');
    expect(() => assertStrictOptions('overridden', { ...strict, strictNullChecks: false })).toThrow('strictNullChecks');
    expect(() => assertStrictOptions('overridden', { ...strict, noImplicitAny: false })).toThrow('noImplicitAny');
  });
  test('rejects omitted maintained sources', () => {
    expect(() => assertCoverage(['src.ts', 'source.test.ts'], ['src.ts'], []))
      .toThrow('source.test.ts');
    expect(() => assertCoverage(['src.ts', 'source.test.ts'], ['src.ts'], ['source.test.ts']))
      .not.toThrow();
  });

  test('rejects workspace Svelte files outside content mapper patterns', () => {
    const patterns = ['packages/*/src/**/*.svelte'];
    expect(() => assertContentMapperCoverage(patterns, ['packages/ui/src/A.svelte'])).not.toThrow();
    expect(() => assertContentMapperCoverage(patterns, ['packages/ui/test/A.svelte']))
      .toThrow('packages/ui/test/A.svelte');
    expect(() => assertContentMapperCoverage([], []))
      .toThrow('contentMappers.include');
  });

  test('rejects vendor Svelte files without sibling declaration bridges', () => {
    const files = ['packages/ai-elements/vendor/a.svelte', 'packages/ai-elements/vendor/b.svelte'];
    expect(() => assertVendorDeclarationBridges(files, file => file.endsWith('a.svelte')))
      .toThrow('b.svelte');
    expect(() => assertVendorDeclarationBridges(files, () => true)).not.toThrow();
  });

  test('does not mistake import-looking comments or strings for runtime imports', () => {
    assertRuntimeImports('source.ts', '// import x from "bun:test";', 'browser');
    assertRuntimeImports('source.ts', 'const text = "from bun:test";', 'browser');
  });

  test('rejects imports and reference directives from the other runtime', () => {
    expect(() => assertRuntimeImports('source.ts', 'import { test } from "bun:test";', 'browser')).toThrow('bun:test');
    expect(() => assertRuntimeImports('source.ts', '/// <reference types="bun" />', 'browser')).toThrow('bun');
    expect(() => assertRuntimeImports('source.ts', '/// <reference types="@types/bun" />', 'browser')).toThrow('@types/bun');
    expect(() => assertRuntimeImports('test.ts', 'import { test } from "vitest";', 'bun')).toThrow('vitest');
    expect(() => assertRuntimeImports('test.ts', '/// <reference types="vite/client" />', 'bun')).toThrow('vite/client');
  });

  test('covers every root TypeScript and Svelte source in the checkout', () => {
    checkWorkspaceCoverage();
  });
});
