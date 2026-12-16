import { describe, expect, test } from 'bun:test';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { planReleasePublication } from './plan-release-publication';
import { verifyReleaseManifest } from './verify-release-manifest';

interface FixturePackage {
  path: string;
  name: string;
  version: string;
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}

function createRepositoryFixture(
  packages: FixturePackage[],
  releaseConfigPackages?: string[],
): string {
  const root = mkdtempSync(join(tmpdir(), 'svadmin-release-publication-'));
  if (releaseConfigPackages) {
    writeFileSync(
      join(root, 'release-please-config.json'),
      JSON.stringify({
        packages: Object.fromEntries(
          releaseConfigPackages.map((packagePath) => [
            packagePath,
            { 'release-type': 'node', component: packagePath.slice('packages/'.length) },
          ]),
        ),
      }),
    );
  }
  for (const packageDefinition of packages) {
    const packageDirectory = join(root, packageDefinition.path);
    mkdirSync(packageDirectory, { recursive: true });
    writeFileSync(
      join(packageDirectory, 'package.json'),
      JSON.stringify({
        name: packageDefinition.name,
        version: packageDefinition.version,
        dependencies: packageDefinition.dependencies,
        devDependencies: packageDefinition.devDependencies,
      }),
    );
  }
  return root;
}

const refineAdapter: FixturePackage = {
  path: 'packages/refine-adapter',
  name: '@svadmin/refine-adapter',
  version: '0.10.0',
};

const supabase: FixturePackage = {
  path: 'packages/supabase',
  name: '@svadmin/supabase',
  version: '0.11.8',
  dependencies: { '@svadmin/refine-adapter': 'workspace:*' },
};

describe('release publication planning', () => {
  test('rejects release paths that could inject output or JavaScript', () => {
    const root = createRepositoryFixture([supabase]);
    try {
      for (const maliciousPath of [
        'packages/supabase\nSVADMIN_RELEASE_PATHS',
        "packages/supabase');process.exit(0)",
      ]) {
        expect(() =>
          planReleasePublication({
            repositoryRoot: root,
            releaseManifest: JSON.stringify([{ path: maliciousPath }]),
            isPackageVersionPublished: () => true,
          }),
        ).toThrow(`Invalid release package path: ${maliciousPath}`);
      }
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects a workspace dependency that is neither released nor published', () => {
    const root = createRepositoryFixture([refineAdapter, supabase]);
    try {
      expect(() =>
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([{ path: supabase.path, tag: 'supabase-v0.11.8' }]),
          isPackageVersionPublished: () => false,
        }),
      ).toThrow(
        '@svadmin/supabase@0.11.8 depends on unpublished workspace package @svadmin/refine-adapter@0.10.0',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('includes workspace dev dependencies in the release closure', () => {
    const releaseTool: FixturePackage = {
      path: 'packages/release-tool',
      name: '@svadmin/release-tool',
      version: '0.1.0',
      devDependencies: { '@svadmin/refine-adapter': 'workspace:*' },
    };
    const root = createRepositoryFixture([refineAdapter, releaseTool]);
    try {
      expect(() =>
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([{ path: releaseTool.path }]),
          isPackageVersionPublished: () => false,
        }),
      ).toThrow(
        '@svadmin/release-tool@0.1.0 depends on unpublished workspace package @svadmin/refine-adapter@0.10.0',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('accepts a workspace dependency whose exact version is already published', () => {
    const root = createRepositoryFixture([refineAdapter, supabase]);
    const lookups: string[] = [];
    try {
      expect(
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([{ path: supabase.path, tag: 'supabase-v0.11.8' }]),
          isPackageVersionPublished: (name, version) => {
            lookups.push(`${name}@${version}`);
            return true;
          },
        }),
      ).toEqual([supabase.path]);
      expect(lookups).toEqual(['@svadmin/refine-adapter@0.10.0']);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('orders a same-batch workspace dependency before its dependent', () => {
    const root = createRepositoryFixture([refineAdapter, supabase]);
    try {
      expect(
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([
            { path: supabase.path, tag: 'supabase-v0.11.8' },
            { path: refineAdapter.path, tag: 'refine-adapter-v0.10.0' },
          ]),
          isPackageVersionPublished: () => {
            throw new Error('same-batch dependencies must not query npm');
          },
        }),
      ).toEqual([refineAdapter.path, supabase.path]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('orders the scaffold package after its implicit UI version dependency', () => {
    const ui: FixturePackage = {
      path: 'packages/ui',
      name: '@svadmin/ui',
      version: '0.147.1',
    };
    const create: FixturePackage = {
      path: 'packages/create-svadmin',
      name: '@svadmin/create',
      version: '0.68.2',
    };
    const root = createRepositoryFixture([ui, create]);
    try {
      expect(
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([
            { path: create.path, tag: 'create-svadmin-v0.68.2' },
            { path: ui.path, tag: 'ui-v0.147.1' },
          ]),
          isPackageVersionPublished: () => {
            throw new Error('same-batch dependencies must not query npm');
          },
        }),
      ).toEqual([ui.path, create.path]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects a scaffold release whose required UI version is not published or included', () => {
    const ui: FixturePackage = {
      path: 'packages/ui',
      name: '@svadmin/ui',
      version: '0.147.1',
    };
    const create: FixturePackage = {
      path: 'packages/create-svadmin',
      name: '@svadmin/create',
      version: '0.68.2',
    };
    const root = createRepositoryFixture([ui, create]);
    try {
      expect(() =>
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([{ path: create.path, tag: 'create-svadmin-v0.68.2' }]),
          isPackageVersionPublished: () => false,
        }),
      ).toThrow(
        '@svadmin/create@0.68.2 depends on unpublished workspace package @svadmin/ui@0.147.1',
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects circular workspace dependencies in the release batch', () => {    const cyclicAdapter: FixturePackage = {
      ...refineAdapter,
      dependencies: { '@svadmin/supabase': 'workspace:*' },
    };
    const root = createRepositoryFixture([cyclicAdapter, supabase]);
    try {
      expect(() =>
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([
            { path: supabase.path, tag: 'supabase-v0.11.8' },
            { path: refineAdapter.path, tag: 'refine-adapter-v0.10.0' },
          ]),
          isPackageVersionPublished: () => true,
        }),
      ).toThrow('Circular workspace dependencies in release manifest');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('repairs versions that were released but never published', () => {
    const missingPackage: FixturePackage = {
      path: 'packages/lite',
      name: '@svadmin/lite',
      version: '0.25.3',
      dependencies: { '@svadmin/supabase': 'workspace:*' },
    };
    const root = createRepositoryFixture(
      [refineAdapter, { ...supabase, version: '0.11.9' }, missingPackage],
      [refineAdapter.path, supabase.path, missingPackage.path],
    );
    const published = new Set([
      '@svadmin/refine-adapter@0.10.0',
      '@svadmin/supabase@0.11.9',
    ]);
    try {
      expect(
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: JSON.stringify([{ path: supabase.path, tag: 'supabase-v0.11.9' }]),
          includeMissingVersions: true,
          isPackageVersionPublished: (name, version) => published.has(`${name}@${version}`),
        }),
      ).toEqual([supabase.path, missingPackage.path]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('requires explicit approval before a discovered missing version can be published', () => {
    const root = createRepositoryFixture(
      [refineAdapter, supabase],
      [refineAdapter.path, supabase.path],
    );
    const releaseSha = 'a'.repeat(40);
    const releaseManifest = JSON.stringify([{ path: supabase.path, tag: 'supabase-v0.11.8' }]);
    try {
      const releasePaths = planReleasePublication({
        repositoryRoot: root,
        releaseManifest,
        includeMissingVersions: true,
        isPackageVersionPublished: () => false,
      });
      expect(releasePaths).toEqual([refineAdapter.path, supabase.path]);
      expect(() => verifyReleaseManifest({
        repositoryRoot: root,
        releaseSha,
        releaseManifest,
        releasePaths,
        resolveTagSha: () => releaseSha,
      })).toThrow('Publication plan includes packages/refine-adapter outside the approved release manifest');
      expect(verifyReleaseManifest({
        repositoryRoot: root,
        releaseSha,
        releaseManifest: JSON.stringify([
          { path: supabase.path, tag: 'supabase-v0.11.8' },
          { path: refineAdapter.path, tag: 'refine-adapter-v0.10.0' },
        ]),
        releasePaths,
        resolveTagSha: () => releaseSha,
      })).toHaveLength(2);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('recovers an explicit target without unrelated historical missing versions', () => {
    const root = createRepositoryFixture(
      [refineAdapter, supabase],
      [refineAdapter.path, supabase.path],
    );
    try {
      expect(planReleasePublication({
        repositoryRoot: root,
        releaseManifest: JSON.stringify([
          { path: refineAdapter.path, tag: 'refine-adapter-v0.10.0' },
        ]),
        isPackageVersionPublished: () => {
          throw new Error('unrelated historical versions must not be queried');
        },
      })).toEqual([refineAdapter.path]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('repairs missing versions even without a fresh release manifest', () => {
    const missingPackage: FixturePackage = {
      path: 'packages/dock',
      name: '@svadmin/dock',
      version: '0.2.0',
    };
    const root = createRepositoryFixture([missingPackage], [missingPackage.path]);
    try {
      expect(
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: '[]',
          includeMissingVersions: true,
          isPackageVersionPublished: () => false,
        }),
      ).toEqual([missingPackage.path]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('still requires a release manifest when version repair is disabled', () => {
    const root = createRepositoryFixture([supabase], [supabase.path]);
    try {
      expect(() =>
        planReleasePublication({
          repositoryRoot: root,
          releaseManifest: '[]',
          isPackageVersionPublished: () => false,
        }),
      ).toThrow('release-please returned no release manifest');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
