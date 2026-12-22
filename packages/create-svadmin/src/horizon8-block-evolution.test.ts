import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { planAddBlock, writeAddBlock } from './blocks';
import {
  diffInstalledRegistryBlock,
  exportBlockRegistryManifest,
  inspectInstalledBlocksStatus,
  type BlockRegistryManifest,
} from './block-registry';

describe('Horizon-8 P2 (@svadmin/cli): h8-10 Block Material Evolution & Drift Inspection', () => {
  it('audits installed blocks for up-to-date, locally-modified, outdated, and missing package dependencies', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-h8-blocks-'));
    try {
      // Write a project package.json intentionally missing @svadmin/ui at first
      fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify({ name: 'demo-consumer', private: true, dependencies: {} }, null, 2),
        'utf8',
      );

      const plan = planAddBlock(tmpDir, 'dashboard');
      writeAddBlock(plan);

      const baseManifest = exportBlockRegistryManifest();
      const initialStatus = inspectInstalledBlocksStatus(tmpDir, baseManifest);
      expect(initialStatus).toHaveLength(1);
      expect(initialStatus[0]?.status).toBe('up-to-date');
      expect(initialStatus[0]?.missingDependencies).toContain('@svadmin/ui');

      // Satisfy @svadmin/ui in package.json and simulate an upstream v1.1.0 bump
      fs.writeFileSync(
        path.join(tmpDir, 'package.json'),
        JSON.stringify({ name: 'demo-consumer', private: true, dependencies: { '@svadmin/ui': '^0.150.0' } }, null, 2),
        'utf8',
      );
      const bumpedManifest: BlockRegistryManifest = {
        ...baseManifest,
        blocks: baseManifest.blocks.map((b) =>
          b.name === 'dashboard' ? { ...b, version: '1.1.0' } : b,
        ),
      };
      const outdatedStatus = inspectInstalledBlocksStatus(tmpDir, bumpedManifest);
      expect(outdatedStatus[0]?.status).toBe('outdated');
      expect(outdatedStatus[0]?.missingDependencies).toEqual([]);

      // Locally edit Dashboard.svelte -> status transitions to locally-modified & unified diff shows hunk
      const dashFile = path.join(tmpDir, 'src/features/dashboard/Dashboard.svelte');
      const original = fs.readFileSync(dashFile, 'utf8');
      fs.writeFileSync(
        dashFile,
        original.replace('Operations dashboard', 'Custom Finance Operations Dashboard'),
        'utf8',
      );

      const modifiedStatus = inspectInstalledBlocksStatus(tmpDir, bumpedManifest);
      expect(modifiedStatus[0]?.status).toBe('locally-modified');
      expect(modifiedStatus[0]?.modifiedFiles).toEqual(['src/features/dashboard/Dashboard.svelte']);

      const diffs = diffInstalledRegistryBlock(tmpDir, baseManifest, 'dashboard');
      expect(diffs).toHaveLength(1);
      expect(diffs[0]?.status).toBe('locally-modified');
      expect(diffs[0]?.unifiedDiff).toContain('Custom Finance Operations Dashboard');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
