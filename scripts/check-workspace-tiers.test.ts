import { afterEach, describe, expect, test } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import {
  buildWorkspaceTierRegistryCatalog,
  checkWorkspaceTiers,
  type WorkspaceTierPolicy,
} from './check-workspace-tiers';

const repoRoot = resolve(import.meta.dir, '..');
const tempRoots: string[] = [];

function createSyntheticWorkspace(
  packages: Record<string, { name: string; deps?: Record<string, string>; peers?: Record<string, string> }>,
): string {
  const root = mkdtempSync(join(tmpdir(), 'svadmin-tiers-'));
  tempRoots.push(root);
  for (const [dir, meta] of Object.entries(packages)) {
    const pkgDir = join(root, 'packages', dir);
    mkdirSync(pkgDir, { recursive: true });
    writeFileSync(
      join(pkgDir, 'package.json'),
      JSON.stringify({
        name: meta.name,
        version: '0.1.0',
        ...(meta.deps ? { dependencies: meta.deps } : {}),
        ...(meta.peers ? { peerDependencies: meta.peers } : {}),
      }),
      'utf8',
    );
  }
  return root;
}

afterEach(() => {
  while (tempRoots.length > 0) {
    const dir = tempRoots.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('workspace 4-tier governance', () => {
  test('passes on the real repository and catalogs all 49 packages across 4 tiers', () => {
    expect(checkWorkspaceTiers(repoRoot)).toEqual([]);
    const catalog = buildWorkspaceTierRegistryCatalog(repoRoot);
    expect(catalog.totalPackages).toBe(49);
    expect(catalog.tierCounts['tier-0-kernel']).toBe(5);
    expect(catalog.tierCounts['tier-1-targets']).toBe(8);
    expect(catalog.tierCounts['tier-2-capabilities']).toBe(8);
    expect(catalog.tierCounts['tier-3-providers']).toBe(28);
  });

  test('reports unclassified, ghost, duplicate, and illegal upward dependencies', () => {
    const syntheticRoot = createSyntheticWorkspace({
      core: { name: '@svadmin/core', deps: { '@svadmin/ui': 'workspace:*' } },
      ui: { name: '@svadmin/ui', peers: { '@svadmin/core': 'workspace:*' } },
      charts: { name: '@svadmin/charts', deps: { '@svadmin/ui': 'workspace:*' } },
      rest: { name: '@svadmin/rest', deps: { '@svadmin/ui': 'workspace:*' } },
      extra: { name: '@svadmin/extra' },
    });

    const policy: WorkspaceTierPolicy = {
      schemaVersion: 1,
      tiers: {
        'tier-0-kernel': {
          description: 'kernel',
          allowedRuntimeDependencyTiers: ['tier-0-kernel'],
          packages: ['@svadmin/core', '@svadmin/ghost'],
        },
        'tier-1-targets': {
          description: 'targets',
          allowedRuntimeDependencyTiers: ['tier-0-kernel', 'tier-1-targets', 'tier-2-capabilities'],
          packages: ['@svadmin/ui'],
        },
        'tier-2-capabilities': {
          description: 'capabilities',
          allowedRuntimeDependencyTiers: ['tier-0-kernel', 'tier-2-capabilities'],
          packages: ['@svadmin/charts', '@svadmin/ghost'],
        },
        'tier-3-providers': {
          description: 'providers',
          allowedRuntimeDependencyTiers: ['tier-0-kernel', 'tier-2-capabilities', 'tier-3-providers'],
          packages: ['@svadmin/rest'],
        },
      },
    };

    const issues = checkWorkspaceTiers(syntheticRoot, policy);
    expect(issues.some((m) => m.includes('duplicate package "@svadmin/ghost"'))).toBe(true);
    expect(issues.some((m) => m.includes('ghost package "@svadmin/ghost"'))).toBe(true);
    expect(issues.some((m) => m.includes('unclassified package "@svadmin/extra"'))).toBe(true);
    expect(issues.some((m) => m.includes('illegal dependency "@svadmin/core" (tier-0-kernel) -> "@svadmin/ui" (tier-1-targets)'))).toBe(true);
    expect(issues.some((m) => m.includes('illegal dependency "@svadmin/charts" (tier-2-capabilities) -> "@svadmin/ui" (tier-1-targets)'))).toBe(true);
    expect(issues.some((m) => m.includes('illegal dependency "@svadmin/rest" (tier-3-providers) -> "@svadmin/ui" (tier-1-targets)'))).toBe(true);
  });
});
