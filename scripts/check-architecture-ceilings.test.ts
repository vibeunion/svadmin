import { describe, expect, it } from 'bun:test';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import policy from './architecture-boundaries.json';
import {
  checkForbiddenLegacyPaths,
  checkHandAuthoredCssLineLengths,
  checkSurfaceAreaCeilings,
} from './check-architecture.ts';

const repoRoot = resolve(import.meta.dir, '..');

function withTempRepo(fn: (dir: string) => void): void {
  const dir = mkdtempSync(join(tmpdir(), 'svadmin-arch-'));
  try {
    fn(dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

describe('architecture ceilings and CSS readability gates', () => {
  it('blocks retired legacy UI stylesheet paths with remediation', () => {
    withTempRepo((dir) => {
      mkdirSync(join(dir, 'packages/ui/src/styles/anatomy'), { recursive: true });
      writeFileSync(join(dir, 'packages/ui/src/styles/anatomy.css'), '/* resurrected */\n');
      const issues = checkForbiddenLegacyPaths(dir, policy.forbiddenLegacyUiStylePaths);
      expect(issues.length).toBeGreaterThanOrEqual(2);
      expect(issues.join('\n')).toContain('Fix:');
      expect(issues.join('\n')).toContain('packages/ui/src/styles/anatomy.css');
    });
  });

  it('blocks minified single-line hand-authored CSS with remediation', () => {
    withTempRepo((dir) => {
      mkdirSync(join(dir, 'packages/ui/src/styles'), { recursive: true });
      writeFileSync(
        join(dir, 'packages/ui/src/styles/base.css'),
        `.a{${'color:var(--foreground);'.repeat(20)}}\n`,
      );
      const issues = checkHandAuthoredCssLineLengths(
        dir,
        ['packages/ui/src/styles/base.css'],
        policy.maxHandAuthoredCssLineLength,
      );
      expect(issues).toHaveLength(1);
      expect(issues[0]).toContain('exceeds readable CSS limit 240');
      expect(issues[0]).toContain('Fix:');
    });
  });

  it('blocks surface-area growth above frozen ceilings with remediation', () => {
    withTempRepo((dir) => {
      const targetDir = join(dir, 'packages/surface/src');
      mkdirSync(targetDir, { recursive: true });
      writeFileSync(join(targetDir, 'openui-a-stdlib.ts'), 'export {};\n');
      writeFileSync(join(targetDir, 'openui-b-stdlib.ts'), 'export {};\n');
      const issues = checkSurfaceAreaCeilings(dir, [
        {
          directory: 'packages/surface/src',
          pattern: '^openui-.*-stdlib\\.ts$',
          maxCount: 1,
          remediation: 'Inject custom stdlib functions from host.',
        },
      ]);
      expect(issues).toHaveLength(1);
      expect(issues[0]).toContain('2 files exceeds frozen ceiling 1');
      expect(issues[0]).toContain('Fix: Inject custom stdlib functions from host.');
    });
  });

  it('keeps repository surface areas within frozen ceilings', () => {
    expect(checkSurfaceAreaCeilings(repoRoot, policy.surfaceAreaCeilings)).toEqual([]);
  });
});
