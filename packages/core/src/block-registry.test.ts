import { describe, expect, it } from 'bun:test';
import { createHash } from 'node:crypto';
import { Value } from 'typebox/value';
import {
  BLOCK_REGISTRY_JSON_SCHEMA_DIALECT,
  BLOCK_REGISTRY_SCHEMA_ID,
  BLOCK_REGISTRY_SCHEMA_VERSION,
  BlockRegistryManifestSchema,
  diffRegistryBlockFiles,
  exportBlockRegistryJsonSchema,
  fetchBlockRegistryManifest,
  inferBlockRegistryCategory,
  parseBlockRegistryManifest,
  resolveBlockInstallOrder,
  sha256Hex,
} from './block-registry';

describe('@svadmin/core/block-registry shared TypeBox JSON Schema & pure-TS diff engine', () => {
  it('computes FIPS 180-4 SHA-256 digests identical to node:crypto across ASCII and multi-byte UTF-8', () => {
    const samples = [
      '',
      'abc',
      '企业级页面区块物料市场 — Svelte 5 + TypeBox JSON Schema 🚀',
      '<script lang="ts">\n  export let count = 42;\n</script>\n<div>{count}</div>\n'.repeat(30),
    ];
    for (const text of samples) {
      const expected = createHash('sha256').update(text, 'utf8').digest('hex');
      expect(sha256Hex(text)).toBe(expected);
    }
  });

  it('exports Draft 2020-12 JSON Schema, validates manifests, and resolves relative/HTTPS registries + 5 diff states', async () => {
    const schemaDoc = exportBlockRegistryJsonSchema();
    expect(schemaDoc['dialect']).toBe(BLOCK_REGISTRY_JSON_SCHEMA_DIALECT);
    expect(schemaDoc['$id']).toBe(BLOCK_REGISTRY_SCHEMA_ID);

    const kpiContent = '<div class="kpi">KPI v1</div>\n';
    const listV1 = '<div class="list">Basic List v1</div>\n';
    const listV2 = '<div class="list">Basic List v2</div>\n';

    const rawManifest = {
      $schema: BLOCK_REGISTRY_SCHEMA_ID,
      $schemaVersion: BLOCK_REGISTRY_SCHEMA_VERSION,
      name: 'official-static-blocks',
      generatedAt: '2026-12-20T00:00:00.000Z',
      blocks: [
        {
          name: 'base-kpi',
          version: '1.0.0',
          peerRange: '^0.149.0',
          requires: ['@svadmin/ui'],
          title: 'Base KPI Strip',
          titleZh: '基础指标条',
          description: 'Reusable KPI summary strip.',
          descriptionZh: '可复用的核心业务指标条。',
          category: 'dashboard' as const,
          registrationHint: '',
          files: [
            {
              path: 'src/features/base-kpi/BaseKpi.svelte',
              content: kpiContent,
              sha256: sha256Hex(kpiContent),
            },
          ],
        },
        {
          name: 'basic-list',
          version: '1.1.0',
          peerRange: '^0.149.0',
          requires: ['@svadmin/ui', 'block:base-kpi'],
          title: 'Basic List',
          description: 'CRUD list page.',
          registrationHint: '',
          files: [
            {
              path: 'src/features/basic-list/BasicList.svelte',
              content: listV2,
              sha256: sha256Hex(listV2),
            },
          ],
        },
      ],
    };

    expect(Value.Check(BlockRegistryManifestSchema, rawManifest)).toBe(true);
    const parsed = parseBlockRegistryManifest(JSON.stringify(rawManifest));
    const secondBlock = parsed.blocks[1];
    expect(secondBlock ? inferBlockRegistryCategory(secondBlock) : undefined).toBe('list');

    // Relative static path loading in browser mode
    const loadedRelative = await fetchBlockRegistryManifest('/registry/blocks.v1.json', {
      allowRelativeUrl: true,
      expectedSha256: sha256Hex(JSON.stringify(rawManifest)),
      fetchImpl: (async () =>
        new Response(JSON.stringify(rawManifest), { status: 200 })) as unknown as typeof fetch,
    });
    expect(loadedRelative.blocks.length).toBe(2);

    const dag = resolveBlockInstallOrder(loadedRelative, 'basic-list');
    expect(dag.blockOrder.map((b) => b.name)).toEqual(['base-kpi', 'basic-list']);
    expect(dag.externalPackages).toEqual(['@svadmin/ui']);

    // 1. added (missing locally)
    const added = diffRegistryBlockFiles({ manifest: loadedRelative, blockName: 'basic-list' });
    expect(added[0]?.status).toBe('added');
    expect(added[0]?.addedLines).toBe(1);

    // 2. unchanged
    const unchanged = diffRegistryBlockFiles({
      manifest: loadedRelative,
      blockName: 'basic-list',
      localFiles: { 'src/features/basic-list/BasicList.svelte': listV2 },
    });
    expect(unchanged[0]?.status).toBe('unchanged');

    // 3. registry-updated (local matches installed v1, registry is v2)
    const regUpdated = diffRegistryBlockFiles({
      manifest: loadedRelative,
      blockName: 'basic-list',
      localFiles: { 'src/features/basic-list/BasicList.svelte': listV1 },
      materialState: {
        version: 1,
        blocks: {
          'basic-list': {
            version: '1.0.0',
            files: { 'src/features/basic-list/BasicList.svelte': sha256Hex(listV1) },
          },
        },
      },
    });
    expect(regUpdated[0]?.status).toBe('registry-updated');
    expect(regUpdated[0]?.unifiedDiff).toContain('-<div class="list">Basic List v1</div>');
    expect(regUpdated[0]?.unifiedDiff).toContain('+<div class="list">Basic List v2</div>');

    // 4. locally-modified (installed matches registry v2, local has custom edits)
    const locallyMod = diffRegistryBlockFiles({
      manifest: loadedRelative,
      blockName: 'basic-list',
      localFiles: { 'src/features/basic-list/BasicList.svelte': `${listV2}<!-- custom -->\n` },
      materialState: {
        version: 1,
        blocks: {
          'basic-list': {
            version: '1.1.0',
            files: { 'src/features/basic-list/BasicList.svelte': sha256Hex(listV2) },
          },
        },
      },
    });
    expect(locallyMod[0]?.status).toBe('locally-modified');

    // 5. diverged (both local and registry moved away from installed v1)
    const diverged = diffRegistryBlockFiles({
      manifest: loadedRelative,
      blockName: 'basic-list',
      localFiles: { 'src/features/basic-list/BasicList.svelte': '<div class="list">Custom Local Fork</div>\n' },
      materialState: {
        version: 1,
        blocks: {
          'basic-list': {
            version: '1.0.0',
            files: { 'src/features/basic-list/BasicList.svelte': sha256Hex(listV1) },
          },
        },
      },
    });
    expect(diverged[0]?.status).toBe('diverged');
  });
});
