import { describe, expect, test } from 'bun:test';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import {
  buildGhWorkflowDispatchArgs,
  defaultInspectTaggedRelease,
  defaultListFirstParentCommits,
  discoverUnpublishedCurrentReleaseBatches,
  isReleaseMainCommitSubject,
  parseRecoverReleaseArgs,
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

  test('discovers oldest-first active-HEAD unpublished batches while excluding superseded historical versions', async () => {
    const sha1135 = '5ce664fc0c333dd593643fd15f22a3e704bab0a9';
    const sha1142 = '6300c41e195c6b407ef37fb23f37bc55ff2967e9';
    const sha1144 = '802fd59204fb5ac3187d0debd60af6c6e286d0c7';

    const batches = await discoverUnpublishedCurrentReleaseBatches({
      repositoryRoot: '/repo',
      readCurrentTargets: () => [
        { path: 'packages/core', name: '@svadmin/core', version: '0.96.0' },
        { path: 'packages/charts', name: '@svadmin/charts', version: '0.17.0' },
        { path: 'packages/devtools', name: '@svadmin/devtools', version: '0.11.0' },
        { path: 'packages/ui', name: '@svadmin/ui', version: '0.177.0' },
        { path: 'packages/mcp', name: '@svadmin/mcp', version: '0.33.0' },
      ],
      listFirstParentCommits: () => [
        { sha: sha1144, subject: 'release: release main (#1144)' },
        { sha: '14b6344c0db14e7042b34a6b878c4aebb9e34e0d', subject: 'feat(horizon-88): merge' },
        { sha: sha1142, subject: 'release: release main (#1142)' },
        { sha: sha1135, subject: 'release: release main (#1135)' },
      ],
      inspectTaggedRelease: (_root, sha) => {
        if (sha === sha1144) {
          return {
            releaseSha: sha1144,
            releaseManifest: [
              { path: 'packages/ui', tag: 'ui-v0.177.0' },
              { path: 'packages/mcp', tag: 'mcp-v0.33.0' },
            ],
            packages: [
              { path: 'packages/ui', tag: 'ui-v0.177.0', name: '@svadmin/ui', version: '0.177.0' },
              { path: 'packages/mcp', tag: 'mcp-v0.33.0', name: '@svadmin/mcp', version: '0.33.0' },
            ],
          };
        }
        if (sha === sha1142) {
          return {
            releaseSha: sha1142,
            releaseManifest: [
              { path: 'packages/devtools', tag: 'devtools-v0.11.0' },
              { path: 'packages/ui', tag: 'ui-v0.176.0' },
            ],
            packages: [
              { path: 'packages/devtools', tag: 'devtools-v0.11.0', name: '@svadmin/devtools', version: '0.11.0' },
              { path: 'packages/ui', tag: 'ui-v0.176.0', name: '@svadmin/ui', version: '0.176.0' },
            ],
          };
        }
        return {
          releaseSha: sha1135,
          releaseManifest: [
            { path: 'packages/charts', tag: 'charts-v0.17.0' },
            { path: 'packages/ui', tag: 'ui-v0.174.0' },
          ],
          packages: [
            { path: 'packages/charts', tag: 'charts-v0.17.0', name: '@svadmin/charts', version: '0.17.0' },
            { path: 'packages/ui', tag: 'ui-v0.174.0', name: '@svadmin/ui', version: '0.174.0' },
          ],
        };
      },
      checkPackageVersionStatus: async (name) =>
        name === '@svadmin/core' ? 'published' : 'missing',
    });

    expect(batches.map((b) => b.releaseSha)).toEqual([sha1135, sha1142, sha1144]);
    expect(batches[0]?.releaseManifest).toEqual([{ path: 'packages/charts', tag: 'charts-v0.17.0' }]);
    expect(batches[1]?.releaseManifest).toEqual([{ path: 'packages/devtools', tag: 'devtools-v0.11.0' }]);
    expect(batches[2]?.releaseManifest).toEqual([
      { path: 'packages/ui', tag: 'ui-v0.177.0' },
      { path: 'packages/mcp', tag: 'mcp-v0.33.0' },
    ]);

    const parsed = parseRecoverReleaseArgs([
      '--all-current',
      '--json',
      '--dispatch',
      '--e2e-sha',
      sha1144,
      '--force-publish',
    ]);
    expect(parsed.allCurrent).toBe(true);
    expect(parsed.json).toBe(true);
    expect(parsed.forcePublish).toBe(true);
    expect(parsed.e2eSha).toBe(sha1144);

    const dispatchArgs = buildGhWorkflowDispatchArgs(
      sha1135,
      batches[0]?.releaseManifest ?? [],
      'vibeunion/svadmin',
      'main',
      {
        e2eSha: sha1144,
        forcePublish: true,
      },
    );
    expect(dispatchArgs).toContain(`e2e_sha=${sha1144}`);
    expect(dispatchArgs).toContain('force_publish=true');
  });
});
