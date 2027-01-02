import { expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { checkPatchHealth } from './check-patch-health';

test('repository satisfies patch lifecycle bijection, clean hunks, template sync, and tsgo convergence', () => {
  const root = resolve(import.meta.dir, '..');
  const report = checkPatchHealth(root);
  expect(report.errors).toEqual([]);
  expect(report.total).toBe(16);
  expect(report.byCategory).toEqual({
    'security-advisory': 5,
    'strict-dts-packaging': 7,
    'runtime-and-contract': 4,
  });
});

test('rejects .orig backup hunks, template drift, stale entries, and legacy tsc script invocations', () => {
  const dir = mkdtempSync(join(tmpdir(), 'svadmin-patch-health-'));
  try {
    mkdirSync(join(dir, 'patches'), { recursive: true });
    mkdirSync(join(dir, 'scripts'), { recursive: true });
    mkdirSync(join(dir, 'packages/create-svadmin/template/patches'), { recursive: true });

    writeFileSync(
      join(dir, 'package.json'),
      JSON.stringify({ patchedDependencies: { 'demo@1.0.0': 'patches/demo@1.0.0.patch' } }),
    );
    writeFileSync(
      join(dir, 'bun.lock'),
      JSON.stringify({ patchedDependencies: { 'demo@1.0.0': 'patches/demo@1.0.0.patch' } }),
    );
    writeFileSync(
      join(dir, 'scripts/patch-lifecycle.json'),
      JSON.stringify([
        {
          key: 'demo@1.0.0',
          patch: 'patches/demo@1.0.0.patch',
          category: 'strict-dts-packaging',
          upstreamUnblock: 'Upstream fix',
          verification: 'test.ts',
        },
        {
          key: 'stale@0.1.0',
          patch: 'patches/stale@0.1.0.patch',
          category: 'strict-dts-packaging',
          upstreamUnblock: 'Removed',
          verification: 'test.ts',
        },
      ]),
    );
    writeFileSync(join(dir, 'scripts/security-patches.json'), '[]');
    writeFileSync(
      join(dir, 'patches/demo@1.0.0.patch'),
      'diff --git a/index.d.ts.orig b/index.d.ts.orig\nnew file mode 100644\n',
    );
    writeFileSync(join(dir, 'packages/create-svadmin/template/patches/demo@1.0.0.patch'), 'drifted\n');
    writeFileSync(join(dir, 'scripts/legacy.ts'), "const tsc = join(root, 'node_modules', 'typescript', 'bin', 'tsc');\n");

    const report = checkPatchHealth(dir);
    expect(report.errors.some((e) => e.includes('Retired patch stale@0.1.0'))).toBe(true);
    expect(report.errors.some((e) => e.includes('Backup artifact hunk (.orig/.rej)'))).toBe(true);
    expect(report.errors.some((e) => e.includes('Template patch drift detected'))).toBe(true);
    expect(report.errors.some((e) => e.includes('legacy typescript/bin/tsc'))).toBe(true);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
