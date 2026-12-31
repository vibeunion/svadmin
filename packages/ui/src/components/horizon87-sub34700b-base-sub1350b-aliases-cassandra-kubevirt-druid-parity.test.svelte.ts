import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import CassandraSaiUcsCompactionTombstonePolicyInput, {
  inspectCassandraSaiUcsCompactionTombstonePolicySpec,
} from './CassandraSaiUcsCompactionTombstonePolicyInput.svelte';
import DruidMsqDartSegmentCacheHandoffPolicyInput, {
  inspectDruidMsqDartSegmentCacheHandoffPolicySpec,
} from './DruidMsqDartSegmentCacheHandoffPolicyInput.svelte';
import KubevirtLiveMigrationNumaHugepagesPolicyInput, {
  inspectKubevirtLiveMigrationNumaHugepagesPolicySpec,
} from './KubevirtLiveMigrationNumaHugepagesPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-87 sub-34.7KB base.css + sub-1.35KB aliases.css + Surface Tailwind v4 recipe/forced-colors consolidation (-3,507 B) & Apache Cassandra 5 / CNCF KubeVirt v1.5 / Apache Druid 32 ProForm parity (72 cumulative H64..87 pairs)', () => {
  it('eliminates @theme inline double-aliases in aliases.css, prunes redundant base.css/tokens.css tokens, and migrates Surface tone/forced-colors rules onto Tailwind CSS v4.3.5', () => {
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    const aliasesCss = readFileSync(resolve(HERE, '../styles/aliases.css'), 'utf8');
    const tokensCss = readFileSync(resolve(HERE, '../styles/tokens.css'), 'utf8');
    const surfStylesCss = readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles.css'), 'utf8');
    const surfLayeredCss = readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles/layered.css'), 'utf8');
    const surfEditorCss = readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles/editor.css'), 'utf8');
    const surfRecipesTs = readFileSync(resolve(REPO_ROOT, 'packages/surface/src/recipes.ts'), 'utf8');
    const surfEditorTs = readFileSync(resolve(REPO_ROOT, 'packages/surface/src/styles/editor.ts'), 'utf8');

    expect(Buffer.byteLength(baseCss, 'utf8')).toBeLessThanOrEqual(34700);
    expect(Buffer.byteLength(aliasesCss, 'utf8')).toBeLessThanOrEqual(1350);
    expect(Buffer.byteLength(tokensCss, 'utf8')).toBeLessThanOrEqual(9920);
    expect(Buffer.byteLength(surfStylesCss, 'utf8')).toBeLessThanOrEqual(330);
    expect(Buffer.byteLength(surfLayeredCss, 'utf8')).toBeLessThanOrEqual(350);
    expect(Buffer.byteLength(surfEditorCss, 'utf8')).toBeLessThanOrEqual(110);

    expect(baseCss).not.toContain('--color-spin-layer-bg:');
    expect(baseCss).not.toContain('--color-link-light-1:');
    expect(tokensCss).not.toContain('--shadow1-center:');
    expect(aliasesCss).not.toContain('--color-chart-1:');
    expect(aliasesCss).not.toContain('--radius-sm:');
    expect(surfRecipesTs).toContain('border-s-[var(--svadmin-surface-accent)]');
    expect(surfEditorTs).toContain('forced-colors:forced-color-adjust-none');
    expect(surfEditorTs).toContain('forced-colors:border-[ButtonText]');

    for (const svelteFile of [
      './CassandraSaiUcsCompactionTombstonePolicyInput.svelte',
      './KubevirtLiveMigrationNumaHugepagesPolicyInput.svelte',
      './DruidMsqDartSegmentCacheHandoffPolicyInput.svelte',
      './pro-form/ProFormCassandraSaiUcsCompactionTombstonePolicy.svelte',
      './pro-form/ProFormKubevirtLiveMigrationNumaHugepagesPolicy.svelte',
      './pro-form/ProFormDruidMsqDartSegmentCacheHandoffPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, svelteFile), 'utf8');
      expect(src, svelteFile).not.toContain('<style');
      expect(src.split('\n').length, svelteFile).toBeLessThan(800);
    }
  });

  it('enforces Cassandra 5.0 SAI/UCS, KubeVirt v1.5 post-copy/NUMA, and Druid 32 MSQ/Dart deadlock invariants while rejecting prototype pollution', () => {
    expect(
      inspectCassandraSaiUcsCompactionTombstonePolicySpec('keyspaceTableProfile=__proto__').valid,
    ).toBe(false);
    expect(
      inspectCassandraSaiUcsCompactionTombstonePolicySpec(
        'keyspaceTableProfile=ks.tbl; ucsScalingParameters=T4; sstableGrowthLambda=0.333; baseShardCount=4; sstableFormat=bti; saiIndexesPerQueryWarnThreshold=64; saiIndexesPerQueryFailThreshold=32; tombstoneWarnThreshold=1000; tombstoneFailureThreshold=50000; hintWindowPersistentEnabled=true; unsafeAggressiveSstableExpiration=false',
      ).valid,
    ).toBe(false);

    expect(
      inspectKubevirtLiveMigrationNumaHugepagesPolicySpec(
        'migrationPolicyProfile=kv-bad-postcopy; parallelMigrationsPerCluster=5; parallelOutboundMigrationsPerNode=2; bandwidthPerMigrationMiB=512; completionTimeoutPerGiBSec=150; allowAutoConverge=true; allowPostCopy=true; unprivilegedUserfaultfdEnabled=false; numaGuestMappingPassthrough=false; dedicatedCpuPlacement=false; hugepagesPageSize=none; podNetworkBinding=masquerade; disableMigrationTls=false',
      ).valid,
    ).toBe(false);
    expect(
      inspectKubevirtLiveMigrationNumaHugepagesPolicySpec(
        'migrationPolicyProfile=kv-bad-numa; parallelMigrationsPerCluster=5; parallelOutboundMigrationsPerNode=2; bandwidthPerMigrationMiB=512; completionTimeoutPerGiBSec=150; allowAutoConverge=true; allowPostCopy=false; unprivilegedUserfaultfdEnabled=true; numaGuestMappingPassthrough=true; dedicatedCpuPlacement=false; hugepagesPageSize=none; podNetworkBinding=masquerade; disableMigrationTls=false',
      ).valid,
    ).toBe(false);

    expect(
      inspectDruidMsqDartSegmentCacheHandoffPolicySpec(
        'datasourceEngineProfile=druid-dart-deadlock; msqMaxNumTasks=16; rowsPerSegment=3000000; durableShuffleStorage=true; faultTolerance=true; intermediateStorageCleanerEnabled=true; dartControllerConcurrentQueries=16; dartWorkerConcurrentQueries=8; historicalMergeBuffers=16; segmentCacheLoadingThreads=8; maxParseExceptions=0',
      ).valid,
    ).toBe(false);
    expect(
      inspectDruidMsqDartSegmentCacheHandoffPolicySpec(
        'datasourceEngineProfile=druid-ft-noshuffle; msqMaxNumTasks=16; rowsPerSegment=3000000; durableShuffleStorage=false; faultTolerance=true; intermediateStorageCleanerEnabled=false; dartControllerConcurrentQueries=8; dartWorkerConcurrentQueries=12; historicalMergeBuffers=16; segmentCacheLoadingThreads=8; maxParseExceptions=0',
      ).valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and updates posture badges across all 3 Horizon-87 controls', async () => {
    render(CassandraSaiUcsCompactionTombstonePolicyInput);
    expect(screen.getByTestId('svadmin-cassandra-sai-ucs-policy-posture-badge').textContent).toContain(
      'CASSANDRA 5 SAI+UCS HARDENED',
    );
    await fireEvent.click(screen.getByText(/Unsafe Aggressive SSTable Expiration/));
    expect(screen.getByTestId('svadmin-cassandra-sai-ucs-policy-posture-badge').textContent).toContain(
      'TOMBSTONE / RESURRECTION RISK',
    );
    cleanup();

    render(KubevirtLiveMigrationNumaHugepagesPolicyInput);
    expect(screen.getByTestId('svadmin-kubevirt-migration-policy-posture-badge').textContent).toContain(
      'KUBEVIRT MIGRATION HARDENED',
    );
    cleanup();

    render(DruidMsqDartSegmentCacheHandoffPolicyInput);
    expect(screen.getByTestId('svadmin-druid-msq-dart-policy-posture-badge').textContent).toContain(
      'DRUID MSQ+DART HARDENED',
    );
  });
});
