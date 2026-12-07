import { afterEach, describe, expect, it } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  computeBuildWaves,
  computePackageFingerprint,
  discoverWorkspacePackages,
  resolveFilteredTargets,
  type WorkspacePackageNode,
} from './build-packages.js';

const tempDirs: string[] = [];

afterEach(() => {
  while (tempDirs.length > 0) {
    const dir = tempDirs.pop();
    if (dir) rmSync(dir, { recursive: true, force: true });
  }
});

describe('build-packages DAG orchestrator', () => {
  it('computes topological build waves and detects cycles', () => {
    const graph = new Map<string, WorkspacePackageNode>([
      ['core', { dir: 'core', name: '@svadmin/core', path: '/tmp/core', hasBuild: false, workspaceDeps: [], buildableDeps: [] }],
      ['devtools-contract', { dir: 'devtools-contract', name: '@svadmin/devtools-contract', path: '/tmp/dc', hasBuild: true, workspaceDeps: [], buildableDeps: [] }],
      ['devtools', { dir: 'devtools', name: '@svadmin/devtools', path: '/tmp/dt', hasBuild: true, workspaceDeps: ['devtools-contract'], buildableDeps: ['devtools-contract'] }],
      ['ui', { dir: 'ui', name: '@svadmin/ui', path: '/tmp/ui', hasBuild: true, workspaceDeps: ['core', 'devtools', 'devtools-contract'], buildableDeps: ['devtools', 'devtools-contract'] }],
      ['surface', { dir: 'surface', name: '@svadmin/surface', path: '/tmp/sf', hasBuild: true, workspaceDeps: ['core', 'ui'], buildableDeps: ['ui'] }],
    ]);

    const waves = computeBuildWaves(graph, ['devtools-contract', 'devtools', 'ui', 'surface']);
    expect(waves).toEqual([
      ['devtools-contract'],
      ['devtools'],
      ['ui'],
      ['surface'],
    ]);

    expect(resolveFilteredTargets(graph, ['surface'])).toEqual([
      'devtools',
      'devtools-contract',
      'surface',
      'ui',
    ]);

    const cyclic = new Map(graph);
    cyclic.set('devtools-contract', {
      dir: 'devtools-contract',
      name: '@svadmin/devtools-contract',
      path: '/tmp/dc',
      hasBuild: true,
      workspaceDeps: ['surface'],
      buildableDeps: ['surface'],
    });
    expect(() => computeBuildWaves(cyclic, ['devtools-contract', 'devtools', 'ui', 'surface'])).toThrow(/cycle/i);
  });

  it('invalidates downstream fingerprints when non-built workspace deps change and ignores test files', () => {
    const root = mkdtempSync(join(tmpdir(), 'svadmin-build-dag-'));
    tempDirs.push(root);

    mkdirSync(join(root, 'packages/core/src'), { recursive: true });
    mkdirSync(join(root, 'packages/ui/src'), { recursive: true });
    writeFileSync(join(root, 'packages/core/package.json'), JSON.stringify({ name: '@svadmin/core' }));
    writeFileSync(join(root, 'packages/core/src/index.ts'), 'export const a = 1;\n');
    writeFileSync(
      join(root, 'packages/ui/package.json'),
      JSON.stringify({ name: '@svadmin/ui', scripts: { build: 'echo ok' }, peerDependencies: { '@svadmin/core': '*' } }),
    );
    writeFileSync(join(root, 'packages/ui/src/index.ts'), 'export const ui = 1;\n');
    writeFileSync(join(root, 'packages/ui/src/index.test.ts'), 'export const t = 1;\n');

    const graph = discoverWorkspacePackages(root);
    const memo1 = new Map<string, string>();
    const fpInitial = computePackageFingerprint('ui', graph, memo1);

    // Editing a test file must not invalidate production build fingerprint
    writeFileSync(join(root, 'packages/ui/src/index.test.ts'), 'export const t = 2;\n');
    const memo2 = new Map<string, string>();
    expect(computePackageFingerprint('ui', graph, memo2)).toBe(fpInitial);

    // Editing upstream @svadmin/core must invalidate @svadmin/ui fingerprint
    writeFileSync(join(root, 'packages/core/src/index.ts'), 'export const a = 2;\n');
    const memo3 = new Map<string, string>();
    expect(computePackageFingerprint('ui', graph, memo3)).not.toBe(fpInitial);
  });
});
