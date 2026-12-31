import { describe, expect, test } from 'bun:test';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { MIN_CLI_PROPAGATION_WAIT_SECONDS } from './npm-package-version';
import { verifyReleaseManifest } from './verify-release-manifest';

const repositoryRoot = resolve(import.meta.dir, '..');

function readWorkflow(name: string): string {
  return readFileSync(resolve(repositoryRoot, '.github', 'workflows', name), 'utf8');
}

interface ReleasePullRequest {
  number: number;
  base: { ref: string };
  head: { ref: string; repo?: { full_name: string } | null };
}

interface ReleasePrResolverResult {
  failures: string[];
  infos: string[];
  outputs: Record<string, string>;
  query?: Record<string, unknown>;
}

function readReleasePrResolverScript(): string {
  const workflow = Bun.YAML.parse(readWorkflow('release.yml')) as {
    jobs?: {
      'release-please'?: {
        steps?: Array<{ id?: string; with?: { script?: string } }>;
      };
    };
  };
  const script = workflow.jobs?.['release-please']?.steps?.find(
    (step) => step.id === 'release-pr',
  )?.with?.script;

  if (!script) throw new Error('release.yml must define the release-pr github-script step');
  return script;
}

async function runReleasePrResolver(
  pulls: ReleasePullRequest[],
): Promise<ReleasePrResolverResult> {
  const result: ReleasePrResolverResult = { failures: [], infos: [], outputs: {} };
  const list = () => undefined;
  const github = {
    rest: { pulls: { list } },
    paginate: async (endpoint: unknown, query: Record<string, unknown>) => {
      expect(endpoint).toBe(list);
      result.query = query;
      return pulls;
    },
  };
  const context = { repo: { owner: 'vibeunion', repo: 'svadmin' } };
  const core = {
    setFailed: (message: string) => result.failures.push(message),
    setOutput: (name: string, value: string) => {
      result.outputs[name] = value;
    },
    info: (message: string) => result.infos.push(message),
  };
  const AsyncFunction = Object.getPrototypeOf(async function () {}).constructor as new (
    ...args: string[]
  ) => (...values: unknown[]) => Promise<void>;

  await new AsyncFunction('github', 'context', 'core', readReleasePrResolverScript())(
    github,
    context,
    core,
  );
  return result;
}

function canonicalReleasePull(number: number): ReleasePullRequest {
  return {
    number,
    base: { ref: 'main' },
    head: {
      ref: 'release-please--branches--main',
      repo: { full_name: 'vibeunion/svadmin' },
    },
  };
}

function readPackageJson(path = 'package.json'): {
  name?: string;
  version?: string;
  packageManager?: string;
  repository?: {
    type?: string;
    url?: string;
    directory?: string;
  };
  devDependencies?: Record<string, string>;
  peerDependencies?: Record<string, string>;
} {
  return JSON.parse(readFileSync(resolve(repositoryRoot, path), 'utf8'));
}

function findIncompatibleWorkspacePeers(dependencyName: string, dependencyVersion: string): string[] {
  return readdirSync(resolve(repositoryRoot, 'packages'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((entry) => {
      const packageJson = readPackageJson(`packages/${entry.name}/package.json`);
      const peerRange = packageJson.peerDependencies?.[dependencyName];
      if (!peerRange || peerRange.startsWith('workspace:')) return [];

      return Bun.semver.satisfies(dependencyVersion, peerRange)
        ? []
        : [`${packageJson.name ?? entry.name}: ${peerRange}`];
    });
}

function readReleasePleaseConfig(): {
  'changelog-sections': Array<{ type: string; hidden?: boolean }>;
  packages: Record<string, { component?: string; 'extra-files'?: unknown[] }>;
  plugins?: Array<{ type?: string; updatePeerDependencies?: boolean }>;
  'group-pull-request-title-pattern'?: string;
  'pull-request-title-pattern'?: string;
} {
  return JSON.parse(readFileSync(resolve(repositoryRoot, 'release-please-config.json'), 'utf8'));
}

function readReleasePleaseManifest(): Record<string, string> {
  return JSON.parse(readFileSync(resolve(repositoryRoot, '.release-please-manifest.json'), 'utf8'));
}

describe('npm trusted-publishing workflow contract', () => {
  test('uses canonical git repository URLs in every published package', () => {
    const packagePaths = readdirSync(resolve(repositoryRoot, 'packages'), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `packages/${entry.name}/package.json`);

    for (const packagePath of ['package.json', ...packagePaths]) {
      const packageJson = readPackageJson(packagePath);
      expect(packageJson.repository?.type).toBe('git');
      expect(packageJson.repository?.url).toBe('git+https://github.com/vibeunion/svadmin.git');
    }
  });

  test('pins one Bun toolchain version across local development and CI', () => {
    const rootPackage = readPackageJson();
    const bunVersion = rootPackage.packageManager?.match(/^bun@(.+)$/)?.[1];
    expect(readFileSync(resolve(repositoryRoot, '.bun-version'), 'utf8').trim()).toBe(bunVersion);
    expect(bunVersion).toBeDefined();

    const ciWorkflow = readWorkflow('ci.yml');
    const ciVersions = [...ciWorkflow.matchAll(/bun-version: "([^"]+)"/g)].map(
      ([, version]) => version,
    );
    expect(ciVersions).toEqual([bunVersion, bunVersion, bunVersion]);

    for (const packagePath of [
      'package.json',
      'packages/core/package.json',
      'packages/lite/package.json',
      'packages/ai-elements/package.json',
    ]) {
      const packageJson = readPackageJson(packagePath);
      expect(packageJson.devDependencies?.['@types/bun']).toBe(`^${bunVersion}`);
      expect(packageJson.dependencies?.['bun-types']).toBeUndefined();
      expect(packageJson.devDependencies?.['bun-types']).toBeUndefined();
    }
  });

  test('keeps current svadmin releases inside explicit workspace peer ranges', () => {
    for (const packagePath of ['packages/core/package.json', 'packages/ui/package.json']) {
      const dependencyPackage = readPackageJson(packagePath);
      if (!dependencyPackage.name || !dependencyPackage.version) {
        throw new Error(`${packagePath} must define a package name and version`);
      }

      expect(
        findIncompatibleWorkspacePeers(dependencyPackage.name, dependencyPackage.version),
      ).toEqual([]);
    }
  });

  test('keeps the published surface compatibility line aligned with its package version', () => {
    const surfacePackage = readPackageJson('packages/surface/package.json');
    const uiPackage = readPackageJson('packages/ui/package.json');
    const compatibility = JSON.parse(
      readFileSync(resolve(repositoryRoot, 'packages/surface/compatibility.json'), 'utf8'),
    ) as { surface?: string; minimumSupported?: { '@svadmin/ui'?: string } };
    const releaseLine = surfacePackage.version?.match(/^(\d+\.\d+)\./)?.[1];
    const uiVersion = uiPackage.version;
    const uiPeerRange = surfacePackage.peerDependencies?.['@svadmin/ui'];
    const minimumUiVersion = compatibility.minimumSupported?.['@svadmin/ui'];

    if (!uiVersion || !uiPeerRange || !minimumUiVersion) {
      throw new Error('Surface compatibility requires current, minimum, and peer UI versions');
    }
    const [uiMajor, uiMinor] = uiVersion.split('.').map(Number);
    const nextUiMinor = `${uiMajor}.${uiMinor + 1}.0`;

    expect(releaseLine).toBeDefined();
    expect(compatibility.surface).toBe(`${releaseLine}.x`);
    expect(Bun.semver.satisfies(minimumUiVersion, uiPeerRange)).toBe(true);
    expect(Bun.semver.satisfies(uiVersion, uiPeerRange)).toBe(true);
    expect(Bun.semver.satisfies(nextUiMinor, uiPeerRange)).toBe(false);
  });

  test('keeps the optional flow package in the release and publication chain', () => {
    const flowPackage = readPackageJson('packages/flow/package.json');
    const releaseConfig = readReleasePleaseConfig();
    const releaseManifest = readReleasePleaseManifest();

    expect(releaseConfig.packages['packages/flow']?.component).toBe('flow');
    expect(releaseManifest['packages/flow']).toBe(flowPackage.version);
  });

  test('keeps the AI Elements package in the release and scaffold chain', () => {
    const aiElementsPackage = readPackageJson('packages/ai-elements/package.json');
    const releaseConfig = readReleasePleaseConfig();
    const releaseManifest = readReleasePleaseManifest();

    expect(releaseConfig.packages['packages/ai-elements']?.component).toBe('ai-elements');
    expect(releaseManifest['packages/ai-elements']).toBe(aiElementsPackage.version);
  });

  test('continues publishing after a package failure and reports the aggregate result', () => {
    const ciWorkflow = readWorkflow('ci.yml');
    const publishStep = ciWorkflow.slice(ciWorkflow.indexOf('      - name: Publish released packages'));

    expect(publishStep).toContain('set -u');
    expect(publishStep).toContain('failed=0');
    expect(publishStep).toContain('failed=1');
    expect(publishStep).toContain('continue');
    expect(publishStep).toContain('One or more release packages failed to publish');
  });

  test('dispatches ci.yml as the top-level publishing workflow', () => {
    const releaseWorkflow = readWorkflow('release.yml');

    expect(releaseWorkflow).toContain('trigger-publish:');
    expect(releaseWorkflow).toContain('uses: actions/github-script@v9');
    expect(releaseWorkflow).toContain('actions: write');
    expect(releaseWorkflow).toContain("workflow_id: 'ci.yml'");
    expect(releaseWorkflow).toContain('const releaseSha = process.env.RELEASE_SHA;');
    expect(releaseWorkflow).toContain('const releaseManifest = process.env.RELEASE_MANIFEST;');
    expect(releaseWorkflow).toContain('release_sha: releaseSha');
    expect(releaseWorkflow).toContain('release_manifest: releaseManifest');
    expect(releaseWorkflow).toContain("publish: 'true'");
    expect(releaseWorkflow).not.toContain('uses: ./.github/workflows/ci.yml');
  });

  test('reconciles version deltas before dispatching the immutable release manifest', () => {
    const releaseWorkflow = readWorkflow('release.yml');

    expect(releaseWorkflow).toContain('id: release-manifest');
    expect(releaseWorkflow).toContain('ref: ${{ steps.release-ref.outputs.sha }}');
    expect(releaseWorkflow).toContain('fetch-tags: true');
    expect(releaseWorkflow).toContain('bun scripts/reconcile-release-manifest.ts');
    expect(releaseWorkflow).toContain('steps.release-manifest.outputs.release_manifest');
    expect(releaseWorkflow).toContain('steps.release-manifest.outputs.missing_releases');
    expect(releaseWorkflow).toContain('github.rest.git.createRef');
    expect(releaseWorkflow).toContain("existingRef.data.object.type !== 'commit'");
    expect(releaseWorkflow).toContain('existingRef.data.object.sha !== releaseSha');
    expect(releaseWorkflow).toContain('github.rest.repos.createRelease');
    expect(releaseWorkflow).toContain('target_commitish: releaseSha');
  });

  test('synchronizes generated release pull request metadata without exposing the PAT to branch code', () => {
    const releaseWorkflow = readWorkflow('release.yml');

    expect(releaseWorkflow).toContain('group: release-please-${{ github.repository }}');
    expect(releaseWorkflow).toContain('cancel-in-progress: false');
    expect(releaseWorkflow).toContain('id: release-pr');
    expect(releaseWorkflow).toContain('uses: actions/github-script@v9');
    expect(releaseWorkflow).toContain("const branch = 'release-please--branches--main';");
    expect(releaseWorkflow).toContain('github.rest.pulls.list');
    expect(releaseWorkflow).toContain("if: steps.release-pr.outputs.branch != ''");
    expect(releaseWorkflow).not.toContain('steps.release.outputs.prs_created');
    expect(releaseWorkflow).not.toContain('steps.release.outputs.pr');
    const toolchainVersion = readFileSync(resolve(repositoryRoot, '.bun-version'), 'utf8').trim();
    expect(releaseWorkflow).toContain(`bun-version: "${toolchainVersion}"`);
    expect(releaseWorkflow).toContain('persist-credentials: false');
    expect(releaseWorkflow).toContain(
      'git checkout origin/main -- scripts/sync-release-pr.ts',
    );
    expect(releaseWorkflow).toContain('git checkout origin/main -- bun.lock');
    expect(releaseWorkflow).toContain(
      'bun scripts/sync-release-pr.ts --base-ref origin/main',
    );
    expect(releaseWorkflow).toContain('bun install --ignore-scripts');
    expect(releaseWorkflow).toContain('git add .release-please-manifest.json bun.lock');
    expect(releaseWorkflow).toContain('git commit --no-verify');
    expect(releaseWorkflow).toContain("steps.release-sync.outputs.changed == 'true'");
    expect(releaseWorkflow).toContain('RELEASE_PAT: ${{ secrets.RELEASE_PAT }}');
    expect(releaseWorkflow).toContain('core.hooksPath=/dev/null');
    expect(releaseWorkflow).toContain('push --no-verify');
    expect(releaseWorkflow).toContain('HEAD:${RELEASE_BRANCH}');
  });

  test('queries and resolves the only canonical open release pull request', async () => {
    const result = await runReleasePrResolver([canonicalReleasePull(316)]);

    expect(result.query).toEqual({
      owner: 'vibeunion',
      repo: 'svadmin',
      state: 'open',
      base: 'main',
      head: 'vibeunion:release-please--branches--main',
      per_page: 100,
    });
    expect(result.failures).toEqual([]);
    expect(result.outputs).toEqual({
      branch: 'release-please--branches--main',
      number: '316',
    });
  });

  test('leaves synchronization disabled when there is no open release pull request', async () => {
    const result = await runReleasePrResolver([]);

    expect(result.failures).toEqual([]);
    expect(result.outputs).toEqual({});
    expect(result.infos).toContain('No open release PR found');
  });

  test('fails closed when the release pull request query is ambiguous', async () => {
    const result = await runReleasePrResolver([
      canonicalReleasePull(316),
      canonicalReleasePull(319),
    ]);

    expect(result.failures).toEqual(['Expected at most one open release PR, found 2']);
    expect(result.outputs).toEqual({});
  });

  test('fails closed when the release pull request query returns a non-canonical result', async () => {
    const invalidPulls: ReleasePullRequest[] = [
      { ...canonicalReleasePull(316), base: { ref: 'next' } },
      {
        ...canonicalReleasePull(317),
        head: { ...canonicalReleasePull(317).head, ref: 'release-please--branches--next' },
      },
      {
        ...canonicalReleasePull(318),
        head: {
          ...canonicalReleasePull(318).head,
          repo: { full_name: 'someone/svadmin' },
        },
      },
    ];

    for (const pull of invalidPulls) {
      const result = await runReleasePrResolver([pull]);
      expect(result.failures).toEqual([
        'Release PR query returned 1 non-canonical result(s)',
      ]);
      expect(result.outputs).toEqual({});
    }
  });

  test('release recovery uses the immutable workflow pack verifier without replacing release packages', () => {
    const workflow = readWorkflow('ci.yml');
    const verifierStep = [
      '        env:',
      '          VERIFIER_SHA: ${{ github.sha }}',
      '        run: |',
      '          git fetch --no-tags origin "$VERIFIER_SHA"',
      '          git restore --source="$VERIFIER_SHA" --worktree -- scripts/check-package-packs.ts',
    ].join('\n');
    expect(workflow.split(verifierStep)).toHaveLength(3);
    expect(workflow).toContain(
      "- name: Use workflow revision pack verifier\n" +
      "        if: github.event_name == 'workflow_dispatch' && inputs.release_sha != ''\n" +
      verifierStep,
    );
    for (const name of ['Verify npm tarballs and consumer imports', 'Verify publish tarballs and consumer imports']) {
      expect(workflow).toContain(`${verifierStep}\n\n      - name: ${name}\n        run: bun run pack:check`);
    }
    expect(workflow).toContain('ref: ${{ inputs.release_sha || github.sha }}');
    expect(workflow).toContain('ref: ${{ inputs.release_sha }}');
    expect(workflow).not.toContain('git restore --source="$VERIFIER_SHA" --worktree -- packages');
  });

  test('publishes from an explicit ci.yml workflow dispatch with OIDC only', () => {
    const ciWorkflow = readWorkflow('ci.yml');

    expect(ciWorkflow).toContain('workflow_dispatch:');
    expect(ciWorkflow).not.toContain('workflow_call:');
    expect(ciWorkflow).toContain('e2e_sha:');
    expect(ciWorkflow).toContain('Invalid E2E SHA');
    expect(ciWorkflow).toContain('ref: ${{ inputs.e2e_sha || inputs.release_sha || github.sha }}');
    expect(ciWorkflow).toContain('always() &&');
    expect(ciWorkflow).toContain(
      "github.event_name == 'workflow_dispatch' && inputs.publish && inputs.release_sha != ''",
    );
    expect(ciWorkflow).toContain('run: bun scripts/verify-release-manifest.ts');
    expect(ciWorkflow).toContain('ref: ${{ github.sha }}');
    expect(ciWorkflow).toContain('ref: ${{ inputs.release_sha }}');
    expect(ciWorkflow).toContain('group: npm-publish-${{ inputs.release_sha }}');
    expect(ciWorkflow).toContain('id-token: write');
    expect(ciWorkflow).not.toContain('bootstrap_publish');
    expect(ciWorkflow).not.toContain('secrets.NPM_TOKEN');
    expect(ciWorkflow).not.toContain('NPM_BOOTSTRAP_TOKEN');
    expect(ciWorkflow).not.toContain('NODE_AUTH_TOKEN=');
    expect(ciWorkflow).toContain('PUBLISH_ARGS=(--provenance --access public)');
    expect(ciWorkflow).toContain('PUBLISH_ARGS+=(--tag "$NPM_PUBLISH_TAG")');
    expect(ciWorkflow).toContain('npm publish "${PUBLISH_ARGS[@]}"');
    expect(ciWorkflow).toContain('NPM_PUBLISH_TAG: ${{ inputs.publish_tag }}');
    expect(ciWorkflow).toContain('bun scripts/plan-release-publication.ts');
    expect(ciWorkflow).toContain('id: release_plan');
    expect(ciWorkflow).toContain('RELEASE_DIRS: ${{ steps.release_plan.outputs.paths }}');
    expect(ciWorkflow).toContain(
      "['dependencies', 'devDependencies', 'optionalDependencies', 'peerDependencies']",
    );
    expect(ciWorkflow).not.toContain('PUBLISH_FAILED=0');
    expect(ciWorkflow).not.toContain('|| echo ""');
    expect(ciWorkflow).toContain(
      'if ! NPM_STATUS=$(bun scripts/npm-package-version.ts "$NAME" "$LOCAL_VER"); then',
    );
    expect(ciWorkflow).toContain('if [ "$NPM_STATUS" = "missing" ]; then');
    expect(ciWorkflow).toContain('elif [ "$NPM_STATUS" = "published" ]; then');
    expect(ciWorkflow).toContain('require(process.argv[1])');
    expect(ciWorkflow).not.toContain("require('./$PKG_JSON')");

    const verifier = readFileSync(resolve(repositoryRoot, 'scripts', 'verify-release-manifest.ts'), 'utf8');
    expect(verifier).toContain('refs/tags/${tag}^{commit}');
  });

  test('rejects dependency resolution that changes the committed lockfile', () => {
    const ciWorkflow = readWorkflow('ci.yml');
    const allInstalls = ciWorkflow.match(/\bbun install\b/g) ?? [];
    const guardedInstalls =
      ciWorkflow.match(/bun install\n\s+git diff --exit-code -- bun\.lock/g) ?? [];

    expect(ciWorkflow).not.toContain('bun install --frozen-lockfile');
    expect(guardedInstalls).toHaveLength(2);
    expect(allInstalls).toHaveLength(guardedInstalls.length + 1);
  });

  test('publishes from a normalized lockfile instead of refusing stale release metadata', () => {
    const ciWorkflow = readWorkflow('ci.yml');
    const publishJob = ciWorkflow.slice(ciWorkflow.indexOf('\n  publish:\n'));

    expect(publishJob).toContain('bun scripts/verify-workspace-lockfile.ts');
    expect(publishJob).toContain("echo '::error::Publishing worktree changed outside bun.lock'");
    expect(publishJob).not.toContain('git diff --exit-code -- bun.lock');
    // 恢复的校验脚本本身会出现在 git status 里，必须排除，否则回填会自己挡住自己。
    expect(publishJob).toContain(
      "allowed='^(bun\\.lock|scripts/(verify-workspace-lockfile|plan-release-publication|verify-release-manifest|npm-package-version)\\.ts)$'",
    );
    expect(publishJob).not.toContain("grep -v ' bun\\.lock$'");
  });

  test('binds the complete publication plan to the approved immutable release manifest', () => {
    const workflow = Bun.YAML.parse(readWorkflow('ci.yml')) as {
      jobs: { publish: { steps: Array<{ id?: string; env?: Record<string, string>; run?: string }> } };
    };
    const planStep = workflow.jobs.publish.steps.find((step) => step.id === 'release_plan');
    expect(planStep?.env?.RELEASE_SHA).toBe('${{ inputs.release_sha }}');
    expect(planStep?.env?.RELEASE_MANIFEST).toBe('${{ inputs.release_manifest }}');
    expect(planStep?.env?.RELEASE_INCLUDE_MISSING).toBe('false');
    expect(planStep?.run).toContain('bun scripts/plan-release-publication.ts');
    expect(planStep?.run).not.toContain('--include-missing');

    const planner = readFileSync(resolve(repositoryRoot, 'scripts/plan-release-publication.ts'), 'utf8');
    expect(planner).toContain('verifyReleaseManifest({');
    expect(planner.indexOf('verifyReleaseManifest({')).toBeLessThan(
      planner.indexOf('console.info(releasePath)'),
    );
  });

  test('explains how to bootstrap a package that is not on npm yet', () => {
    const ciWorkflow = readWorkflow('ci.yml');
    const publishStep = ciWorkflow.slice(ciWorkflow.indexOf('      - name: Publish released packages'));

    expect(publishStep).toContain('E404');
    expect(publishStep).toContain('either the package does not exist on npm yet');
    expect(publishStep).toContain('is not its trusted publisher');
    expect(publishStep).toContain('npm publish --access public');
    expect(publishStep).toContain('Manually publish a placeholder once as a scope owner');
    expect(publishStep).toContain('CI never falls back to a long-lived token');
    expect(publishStep).not.toContain('unpublished=');
  });

  test('waits through npm propagation lag before skipping the scaffold package', () => {
    const publishStep = readWorkflow('ci.yml').slice(
      readWorkflow('ci.yml').indexOf('      - name: Publish released packages'),
    );

    expect(publishStep).toContain(
      `bun scripts/npm-package-version.ts "@svadmin/ui" "$SCAFFOLD_UI_VERSION" --wait ${MIN_CLI_PROPAGATION_WAIT_SECONDS}`,
    );
    expect(publishStep).toContain(
      `is not published after a ${MIN_CLI_PROPAGATION_WAIT_SECONDS}s bounded wait`,
    );
    // 等待必须有上限，且只能由 registry 的 missing 状态触发重试。
    expect(publishStep).not.toContain('--wait 0');
    const waiter = readFileSync(resolve(repositoryRoot, 'scripts', 'npm-package-version.ts'), 'utf8');
    expect(waiter).toContain('if (status === \'published\') return { status, attempts, waitedMs };');
    expect(waiter.indexOf('throw new Error(`npm registry lookup failed')).toBeLessThan(
      waiter.indexOf('await sleep(intervalMs);'),
    );
  });

  test('restores publication verifiers from the workflow revision before publishing', () => {
    const ciWorkflow = readWorkflow('ci.yml');
    const publishJob = ciWorkflow.slice(ciWorkflow.indexOf('\n  publish:\n'));

    expect(publishJob).toContain('name: Use workflow revision publication verifiers');
    expect(publishJob).toContain('git fetch --no-tags origin "$VERIFIER_SHA"');
    expect(publishJob).toContain('scripts/verify-workspace-lockfile.ts');
    expect(publishJob).toContain('scripts/plan-release-publication.ts');
    expect(publishJob).toContain('scripts/verify-release-manifest.ts \\');
    expect(publishJob).toContain('scripts/npm-package-version.ts');
    expect(publishJob.indexOf('Use workflow revision publication verifiers')).toBeLessThan(
      publishJob.indexOf('bun scripts/verify-workspace-lockfile.ts'),
    );
    expect(publishJob.indexOf('ref: ${{ inputs.release_sha }}')).toBeLessThan(
      publishJob.indexOf('Use workflow revision publication verifiers'),
    );
    expect(publishJob.indexOf('Use workflow revision publication verifiers')).toBeLessThan(
      publishJob.indexOf('name: Verify release tags'),
    );
    expect(publishJob.indexOf('name: Verify release tags')).toBeLessThan(
      publishJob.indexOf('name: Install dependencies'),
    );
  });

  test('verifies the synchronized release lockfile before the release pull request merges', () => {
    const releaseWorkflow = readWorkflow('release.yml');

    expect(releaseWorkflow).toContain('bun scripts/verify-workspace-lockfile.ts');
  });
});

describe('release-please scaffold synchronization', () => {
  const scaffoldManifestPath = '/packages/create-svadmin/scaffold-manifest.json';

  test('uses a non-releasable commit type for merged release pull requests', () => {
    const config = readReleasePleaseConfig();

    expect(config['group-pull-request-title-pattern']).toBe('release: release ${branch}');
    expect(config['pull-request-title-pattern']).toStartWith('release${scope}:');
    expect(config['changelog-sections'].some((section) => section.type === 'release' && !section.hidden)).toBe(false);
  });

  test('updates root-level create-svadmin ranges with each dependent package release', () => {
    const config = readReleasePleaseConfig();
    const expectedExtraFiles = [
      ['packages/core', '$.dependencies["@svadmin/core"]'],
      ['packages/ai-elements', '$.dependencies["@svadmin/ai-elements"]'],
      ['packages/ui', '$.dependencies["@svadmin/ui"]'],
      ['packages/simple-rest', '$.svadmin.dependencyPacks["simple-rest"]["@svadmin/simple-rest"]'],
      ['packages/supabase', '$.svadmin.dependencyPacks["supabase"]["@svadmin/supabase"]'],
      ['packages/refine-adapter', '$.svadmin.dependencyPacks["graphql"]["@svadmin/refine-adapter"]'],
    ] as const;

    for (const [packagePath, jsonpath] of expectedExtraFiles) {
      expect(config.packages[packagePath]['extra-files']).toContainEqual({
        type: 'json',
        path: scaffoldManifestPath,
        jsonpath,
      });
    }
  });
});

describe('release manifest verification', () => {
  const releaseSha = '45efb89dbae552c8d618982a8766085a40947f3f';

  function createRepositoryFixture(): string {
    const root = mkdtempSync(join(tmpdir(), 'svadmin-release-manifest-'));
    mkdirSync(join(root, 'packages', 'lite'), { recursive: true });
    writeFileSync(
      join(root, 'release-please-config.json'),
      JSON.stringify({ packages: { 'packages/lite': { component: 'lite' } } }),
    );
    writeFileSync(
      join(root, 'packages', 'lite', 'package.json'),
      JSON.stringify({ name: '@svadmin/lite', version: '0.3.9' }),
    );
    return root;
  }

  test('accepts the release-please tag matching the package path and version', () => {
    const root = createRepositoryFixture();
    try {
      expect(
        verifyReleaseManifest({
          repositoryRoot: root,
          releaseSha,
          releaseManifest: JSON.stringify([{ path: 'packages/lite', tag: 'lite-v0.3.9' }]),
          resolveTagSha: () => releaseSha,
        }),
      ).toEqual([{ path: 'packages/lite', tag: 'lite-v0.3.9' }]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects a valid tag belonging to a different package path', () => {
    const root = createRepositoryFixture();
    try {
      expect(() =>
        verifyReleaseManifest({
          repositoryRoot: root,
          releaseSha,
          releaseManifest: JSON.stringify([{ path: 'packages/lite', tag: 'ui-v0.38.2' }]),
          resolveTagSha: () => releaseSha,
        }),
      ).toThrow('Release tag ui-v0.38.2 does not match packages/lite; expected lite-v0.3.9');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects discovered missing paths outside the approved release manifest', () => {
    const root = createRepositoryFixture();
    try {
      expect(() =>
        verifyReleaseManifest({
          repositoryRoot: root,
          releaseSha,
          releaseManifest: JSON.stringify([{ path: 'packages/lite', tag: 'lite-v0.3.9' }]),
          releasePaths: ['packages/lite', 'packages/ui'],
          resolveTagSha: () => releaseSha,
        }),
      ).toThrow('Publication plan includes packages/ui outside the approved release manifest');
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('accepts a publication plan covered by the approved tag manifest', () => {
    const root = createRepositoryFixture();
    try {
      expect(
        verifyReleaseManifest({
          repositoryRoot: root,
          releaseSha,
          releaseManifest: JSON.stringify([{ path: 'packages/lite', tag: 'lite-v0.3.9' }]),
          releasePaths: ['packages/lite'],
          resolveTagSha: () => releaseSha,
        }),
      ).toEqual([{ path: 'packages/lite', tag: 'lite-v0.3.9' }]);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('rejects a covered package whose tag belongs to a different release SHA', () => {
    const root = createRepositoryFixture();
    try {
      expect(() =>
        verifyReleaseManifest({
          repositoryRoot: root,
          releaseSha,
          releaseManifest: JSON.stringify([{ path: 'packages/lite', tag: 'lite-v0.3.9' }]),
          releasePaths: ['packages/lite'],
          resolveTagSha: () => '1'.repeat(40),
        }),
      ).toThrow(`expected ${releaseSha}`);
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('propagates workspace dependency releases through the node package graph', () => {
    const config = readReleasePleaseConfig();

    expect(config.plugins).toContainEqual({
      type: 'node-workspace',
      updatePeerDependencies: true,
    });
  });

  test('registers every public workspace package for release', () => {
    const config = JSON.parse(
      readFileSync(resolve(repositoryRoot, 'release-please-config.json'), 'utf8'),
    ) as { packages: Record<string, unknown> };
    const manifest = JSON.parse(
      readFileSync(resolve(repositoryRoot, '.release-please-manifest.json'), 'utf8'),
    ) as Record<string, string>;
    const packagesDirectory = resolve(repositoryRoot, 'packages');
    const publicPackages = readdirSync(packagesDirectory, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => `packages/${entry.name}`)
      .filter((path) => {
        const manifestPath = resolve(repositoryRoot, path, 'package.json');
        if (!existsSync(manifestPath)) return false;
        const pkg = JSON.parse(readFileSync(manifestPath, 'utf8')) as { private?: boolean };
        return pkg.private !== true;
      });

    const missingConfig = publicPackages.filter((path) => config.packages[path] === undefined);
    const missingManifest = publicPackages.filter((path) => manifest[path] === undefined);
    expect({ missingConfig, missingManifest }).toEqual({ missingConfig: [], missingManifest: [] });

    // release-please 以 manifest 版本作为下一个 minor 的基线；偏离 package.json 会算错版本。
    for (const path of publicPackages) {
      const pkg = JSON.parse(readFileSync(resolve(repositoryRoot, path, 'package.json'), 'utf8')) as { version?: string };
      expect(manifest[path], path).toBe(pkg.version);
    }
  });

  test('keeps GITHUB_OUTPUT clean when plan-release-publication fails and auto-recovers oldest unpublished batches on main pushes', () => {
    const ciParsed = Bun.YAML.parse(readWorkflow('ci.yml')) as {
      jobs: { publish: { steps: Array<{ id?: string; run?: string }> } };
    };
    const planRun = ciParsed.jobs.publish.steps.find((step) => step.id === 'release_plan')?.run;
    if (!planRun) {
      throw new Error('ci.yml must define release_plan step');
    }

    const tempRoot = mkdtempSync(join(tmpdir(), 'svadmin-release-plan-output-'));
    try {
      const binDir = join(tempRoot, 'bin');
      const outputFile = join(tempRoot, 'github_output');
      mkdirSync(binDir, { recursive: true });
      writeFileSync(outputFile, '');
      writeFileSync(
        join(binDir, 'bun'),
        '#!/bin/bash\nif [ "$FAIL_PLAN" = "1" ]; then\n  echo "closure error" >&2\n  exit 1\nfi\nprintf "packages/devtools\\npackages/ui\\n"\n',
        { mode: 0o755 },
      );

      const failed = spawnSync('bash', ['-c', planRun], {
        cwd: tempRoot,
        encoding: 'utf8',
        env: { ...process.env, PATH: `${binDir}:${process.env.PATH}`, GITHUB_OUTPUT: outputFile, FAIL_PLAN: '1' },
      });
      expect(failed.status).toBe(1);
      expect(readFileSync(outputFile, 'utf8')).toBe('');

      const succeeded = spawnSync('bash', ['-c', planRun], {
        cwd: tempRoot,
        encoding: 'utf8',
        env: { ...process.env, PATH: `${binDir}:${process.env.PATH}`, GITHUB_OUTPUT: outputFile, FAIL_PLAN: '0' },
      });
      expect(succeeded.status).toBe(0);
      expect(readFileSync(outputFile, 'utf8')).toBe(
        'paths<<SVADMIN_RELEASE_PATHS\npackages/devtools\npackages/ui\nSVADMIN_RELEASE_PATHS\n',
      );
    } finally {
      rmSync(tempRoot, { recursive: true, force: true });
    }

    const releaseWorkflow = readWorkflow('release.yml');
    expect(releaseWorkflow).toContain('recover-unpublished:');
    expect(releaseWorkflow).toContain("needs.release-please.outputs.releases_created != 'true'");
    expect(releaseWorkflow).toContain('bun scripts/recover-unpublished-release.ts --all-current --max-history-depth 50 --json');
  });
});
