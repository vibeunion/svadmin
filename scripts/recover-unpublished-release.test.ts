import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildGhWorkflowDispatchArgs,
  defaultInspectTaggedRelease,
  defaultListFirstParentCommits,
  isReleaseMainCommitSubject,
  recoverUnpublishedRelease,
} from './recover-unpublished-release';

describe('unpublished tagged release recovery', () => {
  const sampleSha = '3d717d4d2fad81386d47200dea960637d52bf3f1';

  test('matches canonical release-please merge commit subjects only', () => {
    expect(isReleaseMainCommitSubject('release: release main (#1028)')).toBe(true);
    expect(isReleaseMainCommitSubject('release: release main')).toBe(true);
    expect(isReleaseMainCommitSubject('chore(ci): harden typecheck concurrency (#1029)')).toBe(
      false,
    );
    expect(isReleaseMainCommitSubject('feat(release): add release helper')).toBe(false);
  });

  test('builds canonical gh workflow run arguments for ci.yml publication recovery', () => {
    const args = buildGhWorkflowDispatchArgs(sampleSha, [
      { path: 'packages/core', tag: 'core-v0.92.2' },
    ]);
    expect(args).toEqual([
      'workflow',
      'run',
      'ci.yml',
      '--repo',
      'vibeunion/svadmin',
      '--ref',
      'main',
      '-f',
      `release_sha=${sampleSha}`,
      '-f',
      'release_manifest=[{"path":"packages/core","tag":"core-v0.92.2"}]',
      '-f',
      'publish=true',
    ]);
  });

  test('returns shouldRecover=true when any package from the latest release commit is missing on npm', async () => {
    const result = await recoverUnpublishedRelease({
      repositoryRoot: '/repo',
      listFirstParentCommits: () => [
        { sha: 'a'.repeat(40), subject: 'chore(ci): bound svelte-check concurrency (#1029)' },
        { sha: sampleSha, subject: 'release: release main (#1028)' },
      ],
      inspectTaggedRelease: (_root, sha) => ({
        releaseSha: sha,
        releaseManifest: [
          { path: 'packages/core', tag: 'core-v0.92.2' },
          { path: 'packages/ui', tag: 'ui-v0.150.2' },
        ],
        packages: [
          { path: 'packages/core', tag: 'core-v0.92.2', name: '@svadmin/core', version: '0.92.2' },
          { path: 'packages/ui', tag: 'ui-v0.150.2', name: '@svadmin/ui', version: '0.150.2' },
        ],
      }),
      checkPackageVersionStatus: async (name) =>
        name === '@svadmin/core' ? 'published' : 'missing',
    });

    expect(result.shouldRecover).toBe(true);
    expect(result.releaseSha).toBe(sampleSha);
    expect(result.releaseManifest).toEqual([
      { path: 'packages/core', tag: 'core-v0.92.2' },
      { path: 'packages/ui', tag: 'ui-v0.150.2' },
    ]);
    expect(result.unpublishedPackages.map((pkg) => pkg.name)).toEqual(['@svadmin/ui']);
  });

  test('returns shouldRecover=false when all packages from the latest release commit are already published', async () => {
    const result = await recoverUnpublishedRelease({
      repositoryRoot: '/repo',
      listFirstParentCommits: () => [{ sha: sampleSha, subject: 'release: release main (#1028)' }],
      inspectTaggedRelease: (_root, sha) => ({
        releaseSha: sha,
        releaseManifest: [{ path: 'packages/core', tag: 'core-v0.92.2' }],
        packages: [
          { path: 'packages/core', tag: 'core-v0.92.2', name: '@svadmin/core', version: '0.92.2' },
        ],
      }),
      checkPackageVersionStatus: async () => 'published',
    });

    expect(result.shouldRecover).toBe(false);
    expect(result.releaseSha).toBe(sampleSha);
    expect(result.unpublishedPackages).toEqual([]);
  });

  test('inspects an immutable tagged release commit even after main advances past it', async () => {
    const repoDir = mkdtempSync(join(tmpdir(), 'svadmin-recover-git-'));
    try {
      const git = (args: string[]) =>
        execFileSync('git', args, { cwd: repoDir, encoding: 'utf8' }).trim();

      git(['init', '-b', 'main']);
      git(['config', 'user.name', 'Test Bot']);
      git(['config', 'user.email', 'bot@example.com']);

      mkdirSync(join(repoDir, 'packages', 'core'), { recursive: true });
      writeFileSync(
        join(repoDir, 'release-please-config.json'),
        JSON.stringify({ packages: { 'packages/core': { component: 'core' } } }),
      );
      writeFileSync(
        join(repoDir, '.release-please-manifest.json'),
        JSON.stringify({ 'packages/core': '0.92.1' }),
      );
      writeFileSync(
        join(repoDir, 'packages', 'core', 'package.json'),
        JSON.stringify({ name: '@svadmin/core', version: '0.92.1' }),
      );
      writeFileSync(
        join(repoDir, 'packages', 'core', 'CHANGELOG.md'),
        '# Changelog\n\n## 0.92.1 (2026-12-20)\n\n### Bug Fixes\n\n* initial\n',
      );
      git(['add', '.']);
      git(['commit', '-m', 'chore: initial baseline']);
      git(['tag', 'core-v0.92.1']);

      writeFileSync(
        join(repoDir, '.release-please-manifest.json'),
        JSON.stringify({ 'packages/core': '0.92.2' }),
      );
      writeFileSync(
        join(repoDir, 'packages', 'core', 'package.json'),
        JSON.stringify({ name: '@svadmin/core', version: '0.92.2' }),
      );
      writeFileSync(
        join(repoDir, 'packages', 'core', 'CHANGELOG.md'),
        '# Changelog\n\n## [0.92.2](https://github.com/vibeunion/svadmin/compare/core-v0.92.1...core-v0.92.2) (2026-12-21)\n\n### Bug Fixes\n\n* next\n\n## 0.92.1 (2026-12-20)\n',
      );
      git(['add', '.']);
      git(['commit', '-m', 'release: release main (#1028)']);
      const releaseSha = git(['rev-parse', 'HEAD']);
      git(['tag', 'core-v0.92.2', releaseSha]);

      mkdirSync(join(repoDir, 'scripts'), { recursive: true });
      writeFileSync(join(repoDir, 'scripts', 'note.txt'), 'post-release ci fix\n');
      git(['add', '.']);
      git(['commit', '-m', 'chore(ci): post-release workflow hardening']);

      const result = await recoverUnpublishedRelease({
        repositoryRoot: repoDir,
        listFirstParentCommits: defaultListFirstParentCommits,
        inspectTaggedRelease: defaultInspectTaggedRelease,
        checkPackageVersionStatus: async () => 'missing',
      });

      expect(result.shouldRecover).toBe(true);
      expect(result.releaseSha).toBe(releaseSha);
      expect(result.releaseManifest).toEqual([{ path: 'packages/core', tag: 'core-v0.92.2' }]);
      expect(result.unpublishedPackages).toEqual([
        {
          path: 'packages/core',
          tag: 'core-v0.92.2',
          name: '@svadmin/core',
          version: '0.92.2',
        },
      ]);
    } finally {
      rmSync(repoDir, { recursive: true, force: true });
    }
  });
});
