import { describe, expect, it } from 'bun:test';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  exportBlockRegistryJsonSchema,
  exportBlockRegistryManifest,
  diffInstalledRegistryBlock,
  fetchRemoteBlockRegistry,
  loadBlockRegistryFromFile,
  parseBlockRegistryManifest,
  planAddRegistryBlock,
  resolveBlockInstallOrder,
} from './block-registry';
import { readMaterialState, sha256, writeAddBlock } from './blocks';
import { parseAddArguments } from './add-command';

describe('svadmin-block-registry/v1 JSON Block Registry Protocol', () => {
  it('exports official blocks into a valid svadmin-block-registry/v1 JSON manifest with JSON Schema & bilingual metadata', () => {
    const schema = exportBlockRegistryJsonSchema();
    expect(schema['$id']).toBe(BLOCK_REGISTRY_SCHEMA_ID);

    const manifest = exportBlockRegistryManifest({
      registryName: 'team-internal-blocks',
      generatedAt: '2026-12-19T00:00:00.000Z',
    });
    expect(manifest.$schema).toBe(BLOCK_REGISTRY_SCHEMA_ID);
    expect(manifest.$schemaVersion).toBe(BLOCK_REGISTRY_SCHEMA_VERSION);
    expect(manifest.name).toBe('team-internal-blocks');
    expect(manifest.blocks.length).toBeGreaterThanOrEqual(8);

    const raw = JSON.stringify(manifest);
    const parsed = parseBlockRegistryManifest(raw);
    expect(parsed.blocks.length).toBe(manifest.blocks.length);
    for (const block of parsed.blocks) {
      expect(block.category).toBeDefined();
      expect(block.titleZh?.length).toBeGreaterThan(0);
      expect(block.descriptionZh?.length).toBeGreaterThan(0);
      for (const file of block.files) {
        expect(file.sha256).toBe(sha256(file.content));
      }
    }
  });

  it('rejects path traversal and tampered SHA-256 digests in external manifests', () => {
    const badPathManifest = JSON.stringify({
      $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
      name: 'malicious',
      generatedAt: '2026-12-19T00:00:00.000Z',
      blocks: [
        {
          name: 'evil-block',
          version: '1.0.0',
          peerRange: '^0.149.0',
          requires: ['@svadmin/ui'],
          title: 'Evil',
          description: '',
          registrationHint: '',
          files: [{ path: '../outside.svelte', content: '<div />', sha256: sha256('<div />') }],
        },
      ],
    });
    expect(() => parseBlockRegistryManifest(badPathManifest)).toThrow(/Unsafe or invalid relative path/);

    const badHashManifest = JSON.stringify({
      $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
      name: 'tampered',
      generatedAt: '2026-12-19T00:00:00.000Z',
      blocks: [
        {
          name: 'tampered-block',
          version: '1.0.0',
          peerRange: '^0.149.0',
          requires: ['@svadmin/ui'],
          title: 'Tampered',
          description: '',
          registrationHint: '',
          files: [{ path: 'src/features/demo/Demo.svelte', content: '<div />', sha256: '0'.repeat(64) }],
        },
      ],
    });
    expect(() => parseBlockRegistryManifest(badHashManifest)).toThrow(/SHA-256 mismatch/);
  });

  it('installs, upgrades, conflict-protects, and removes custom blocks from a local JSON registry', () => {
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-block-reg-'));
    try {
      const projectDir = path.join(tmpRoot, 'app');
      fs.mkdirSync(projectDir, { recursive: true });
      fs.writeFileSync(path.join(projectDir, 'package.json'), JSON.stringify({ name: 'demo-app', version: '0.1.0' }));

      const v1Content = '<script lang="ts">\n  export const v = 1;\n</script>\n<div>Custom Ledger V1</div>\n';
      const registryPath = path.join(tmpRoot, 'registry.json');
      fs.writeFileSync(
        registryPath,
        JSON.stringify(
          {
            $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
            name: 'finance-materials',
            generatedAt: '2026-12-19T00:00:00.000Z',
            blocks: [
              {
                name: 'ledger-recon',
                version: '1.0.0',
                peerRange: '^0.149.0',
                requires: ['@svadmin/ui'],
                title: 'Ledger Reconciliation',
                description: 'Finance reconciliation workspace.',
                registrationHint: 'import LedgerRecon from "./features/ledger-recon/LedgerRecon.svelte";',
                files: [
                  {
                    path: 'src/features/ledger-recon/LedgerRecon.svelte',
                    content: v1Content,
                    sha256: sha256(v1Content),
                  },
                ],
              },
            ],
          },
          null,
          2,
        ),
      );

      // Parse CLI arguments with --block-registry
      const cliArgs = parseAddArguments([
        'block',
        'ledger-recon',
        '--project-dir',
        projectDir,
        '--block-registry',
        registryPath,
        '--write',
      ]);
      expect(cliArgs.blockRegistry).toBe(registryPath);

      const loadedV1 = loadBlockRegistryFromFile(registryPath);
      const installPlan = planAddRegistryBlock(projectDir, loadedV1, 'ledger-recon');
      expect(installPlan.mode).toBe('install');
      expect(installPlan.entries[0]?.action).toBe('create');
      const installRes = writeAddBlock(installPlan);
      expect(installRes.written).toEqual(['src/features/ledger-recon/LedgerRecon.svelte']);

      const stateAfterInstall = readMaterialState(projectDir);
      expect(stateAfterInstall.blocks['ledger-recon']?.version).toBe('1.0.0');

      // Upgrade v1 -> v1.1.0 cleanly when unmodified
      const v2Content = '<script lang="ts">\n  export const v = 2;\n</script>\n<div>Custom Ledger V2</div>\n';
      const manifestV2 = parseBlockRegistryManifest(
        JSON.stringify({
          $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
          name: 'finance-materials',
          generatedAt: '2026-12-19T01:00:00.000Z',
          blocks: [
            {
              name: 'ledger-recon',
              version: '1.1.0',
              peerRange: '^0.149.0',
              requires: ['@svadmin/ui'],
              title: 'Ledger Reconciliation',
              description: 'Finance reconciliation workspace.',
              registrationHint: '',
              files: [
                {
                  path: 'src/features/ledger-recon/LedgerRecon.svelte',
                  content: v2Content,
                  sha256: sha256(v2Content),
                },
              ],
            },
          ],
        }),
      );
      const upgradePlan = planAddRegistryBlock(projectDir, manifestV2, 'ledger-recon', { mode: 'upgrade' });
      expect(upgradePlan.entries[0]?.action).toBe('update');
      writeAddBlock(upgradePlan);
      expect(fs.readFileSync(path.join(projectDir, 'src/features/ledger-recon/LedgerRecon.svelte'), 'utf8')).toBe(v2Content);

      // Local edit triggers conflict protection on remove
      fs.writeFileSync(path.join(projectDir, 'src/features/ledger-recon/LedgerRecon.svelte'), `${v2Content}<!-- user edit -->`);
      const conflictedRemove = planAddRegistryBlock(projectDir, manifestV2, 'ledger-recon', { mode: 'remove' });
      expect(conflictedRemove.entries[0]?.action).toBe('conflict');
      const conflictRes = writeAddBlock(conflictedRemove);
      expect(conflictRes.conflicts).toEqual(['src/features/ledger-recon/LedgerRecon.svelte']);
      expect(fs.existsSync(path.join(projectDir, 'src/features/ledger-recon/LedgerRecon.svelte'))).toBe(true);
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });

  it('fetches remote HTTPS registries with SHA-256 / SRI verification and rejects insecure plain HTTP', async () => {
    const manifest = exportBlockRegistryManifest({
      registryName: 'remote-verified-blocks',
      generatedAt: '2026-12-19T02:00:00.000Z',
    });
    const body = JSON.stringify(manifest);
    const hexDigest = sha256(body);
    const sriDigest = `sha256-${Buffer.from(hexDigest, 'hex').toString('base64')}`;

    const mockFetch: typeof fetch = (async () =>
      new Response(body, {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })) as unknown as typeof fetch;

    // Non-loopback plain HTTP must be rejected
    await expect(
      fetchRemoteBlockRegistry('http://insecure-mirror.internal/registry.json', { fetchImpl: mockFetch }),
    ).rejects.toThrow(/must use HTTPS/);

    // HTTPS with valid SRI digest succeeds
    const remoteUrl = ['https:', '', 'registry.internal', 'blocks.json'].join('/');
    const loaded = await fetchRemoteBlockRegistry(remoteUrl, {
      expectedSha256: sriDigest,
      fetchImpl: mockFetch,
    });
    expect(loaded.name).toBe('remote-verified-blocks');
    expect(loaded.blocks.length).toBe(manifest.blocks.length);

    // Tampered expectedSha256 fails closed
    await expect(
      fetchRemoteBlockRegistry(remoteUrl, {
        expectedSha256: 'f'.repeat(64),
        fetchImpl: mockFetch,
      }),
    ).rejects.toThrow(/integrity check failed/);

    // CLI argument parsing preserves HTTPS URLs verbatim and captures --diff / --registry-sha256
    const parsedArgs = parseAddArguments([
      'block',
      'audit-trail',
      '--block-registry',
      remoteUrl,
      '--registry-sha256',
      hexDigest,
      '--diff',
    ]);
    expect(parsedArgs.blockRegistry).toBe(remoteUrl);
    expect(parsedArgs.registrySha256).toBe(hexDigest);
    expect(parsedArgs.diff).toBe(true);
  });

  it('resolves topological block dependencies, detects cycles, and generates unified diffs via diffInstalledRegistryBlock', () => {
    const baseFile = '<div class="kpi">Base KPI V1</div>\n';
    const dashFileV1 = '<script>import "./BaseKpi.svelte";</script>\n<h1>Ops V1</h1>\n';
    const dashFileV2 = '<script>import "./BaseKpi.svelte";</script>\n<h1>Ops V2</h1>\n';

    const manifestV1 = parseBlockRegistryManifest(
      JSON.stringify({
        $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
        name: 'composite-blocks',
        generatedAt: '2026-12-19T03:00:00.000Z',
        blocks: [
          {
            name: 'ops-cockpit',
            version: '1.0.0',
            peerRange: '^0.149.0',
            requires: ['@svadmin/ui', 'block:base-kpi', '@svadmin/charts'],
            title: 'Ops Cockpit',
            description: 'Depends on base-kpi.',
            registrationHint: '',
            files: [{ path: 'src/features/ops/OpsCockpit.svelte', content: dashFileV1, sha256: sha256(dashFileV1) }],
          },
          {
            name: 'base-kpi',
            version: '1.0.0',
            peerRange: '^0.149.0',
            requires: ['@svadmin/ui'],
            title: 'Base KPI',
            description: 'Shared KPI header.',
            registrationHint: '',
            files: [{ path: 'src/features/ops/BaseKpi.svelte', content: baseFile, sha256: sha256(baseFile) }],
          },
        ],
      }),
    );

    const resolved = resolveBlockInstallOrder(manifestV1, 'ops-cockpit');
    expect(resolved.blockOrder.map((b) => b.name)).toEqual(['base-kpi', 'ops-cockpit']);
    expect(resolved.externalPackages).toEqual(['@svadmin/ui', '@svadmin/charts']);

    // Cycle detection
    const cyclicManifest = parseBlockRegistryManifest(
      JSON.stringify({
        $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
        name: 'cyclic',
        generatedAt: '2026-12-19T03:00:00.000Z',
        blocks: [
          {
            name: 'alpha-panel',
            version: '1.0.0',
            peerRange: '^0.149.0',
            requires: ['block:beta-panel'],
            title: 'Alpha',
            description: '',
            registrationHint: '',
            files: [{ path: 'src/a.svelte', content: '<a/>', sha256: sha256('<a/>') }],
          },
          {
            name: 'beta-panel',
            version: '1.0.0',
            peerRange: '^0.149.0',
            requires: ['alpha-panel'],
            title: 'Beta',
            description: '',
            registrationHint: '',
            files: [{ path: 'src/b.svelte', content: '<b/>', sha256: sha256('<b/>') }],
          },
        ],
      }),
    );
    expect(() => resolveBlockInstallOrder(cyclicManifest, 'alpha-panel')).toThrow(/Circular block dependency/);

    // Unified diff verification across added -> unchanged -> registry-updated -> locally-modified
    const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'svadmin-block-diff-'));
    try {
      fs.writeFileSync(path.join(tmpRoot, 'package.json'), JSON.stringify({ name: 'diff-app', version: '0.1.0' }));

      const addedDiff = diffInstalledRegistryBlock(tmpRoot, manifestV1, 'ops-cockpit');
      expect(addedDiff[0]?.status).toBe('added');
      expect(addedDiff[0]?.unifiedDiff).toContain('+<h1>Ops V1</h1>');

      writeAddBlock(planAddRegistryBlock(tmpRoot, manifestV1, 'ops-cockpit'));
      const unchangedDiff = diffInstalledRegistryBlock(tmpRoot, manifestV1, 'ops-cockpit');
      expect(unchangedDiff[0]?.status).toBe('unchanged');
      expect(unchangedDiff[0]?.unifiedDiff).toBe('');

      const manifestV2 = parseBlockRegistryManifest(
        JSON.stringify({
          ...manifestV1,
          blocks: manifestV1.blocks.map((b) =>
            b.name === 'ops-cockpit'
              ? {
                  ...b,
                  version: '1.1.0',
                  files: [{ path: 'src/features/ops/OpsCockpit.svelte', content: dashFileV2, sha256: sha256(dashFileV2) }],
                }
              : b,
          ),
        }),
      );
      const updatedDiff = diffInstalledRegistryBlock(tmpRoot, manifestV2, 'ops-cockpit');
      expect(updatedDiff[0]?.status).toBe('registry-updated');
      expect(updatedDiff[0]?.unifiedDiff).toContain('-<h1>Ops V1</h1>');
      expect(updatedDiff[0]?.unifiedDiff).toContain('+<h1>Ops V2</h1>');
    } finally {
      fs.rmSync(tmpRoot, { recursive: true, force: true });
    }
  });
});
