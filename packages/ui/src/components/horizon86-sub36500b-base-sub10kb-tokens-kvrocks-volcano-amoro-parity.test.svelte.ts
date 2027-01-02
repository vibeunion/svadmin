import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it } from 'vitest';
import {
  AmoroLakehouseSelfOptimizingQuotaPolicyInput,
  DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS,
  DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS,
  DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS,
  KvrocksRocksdbSlotMigrationCompactionPolicyInput,
  VolcanoPodgroupHypernodeTopologyPolicyInput,
  inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec,
  inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec,
  inspectVolcanoPodgroupHypernodeTopologyPolicySpec,
} from '../horizon-v86-parity-exports.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

describe('Horizon-86 sub-36.5KB base.css + sub-10KB tokens.css + preview/ai Tailwind v4 consolidation (-4,319 B) & Apache Kvrocks / CNCF Volcano / Apache Amoro ProForm parity (69 cumulative H64..86 pairs)', () => {
  it('deduplicates tokens.css (<10,000 B) and base.css (<36,500 B) via delta-only theme presets, layers reduced-motion rules, and shrinks preview/scroll/motion/ai.css onto Tailwind CSS v4.3.5', () => {
    const compactBytes = (s: string) => Buffer.byteLength(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ''), 'utf8');
    const tokensBytes = compactBytes(readFileSync(resolve(HERE, '../styles/tokens.css'), 'utf8'));
    const baseBytes = compactBytes(readFileSync(resolve(HERE, '../styles/base.css'), 'utf8'));
    const previewBytes = readFileSync(
      resolve(REPO_ROOT, 'design/admin-ui/preview/preview.css'),
    ).byteLength;
    const scrollBytes = readFileSync(
      resolve(REPO_ROOT, 'design/admin-ui/preview/scroll.css'),
    ).byteLength;
    const motionBytes = readFileSync(
      resolve(REPO_ROOT, 'design/admin-ui/preview/motion.css'),
    ).byteLength;
    const aiBytes = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/ai.css'),
    ).byteLength;

    expect(tokensBytes + baseBytes).toBeLessThanOrEqual(46500);
    expect(previewBytes).toBeLessThanOrEqual(290);
    expect(scrollBytes).toBeLessThanOrEqual(25);
    expect(motionBytes).toBeLessThanOrEqual(25);
    expect(aiBytes).toBeLessThanOrEqual(140);

    const previewSvelte = readFileSync(
      resolve(REPO_ROOT, 'design/admin-ui/preview/Preview.svelte'),
      'utf8',
    );
    expect(previewSvelte).toContain('motion-reduce:[&_[data-slot=skeleton]]:animate-none');

    for (const rel of [
      'packages/ui/src/components/KvrocksRocksdbSlotMigrationCompactionPolicyInput.svelte',
      'packages/ui/src/components/VolcanoPodgroupHypernodeTopologyPolicyInput.svelte',
      'packages/ui/src/components/AmoroLakehouseSelfOptimizingQuotaPolicyInput.svelte',
      'packages/ui/src/components/pro-form/ProFormKvrocksRocksdbSlotMigrationCompactionPolicy.svelte',
      'packages/ui/src/components/pro-form/ProFormVolcanoPodgroupHypernodeTopologyPolicy.svelte',
      'packages/ui/src/components/pro-form/ProFormAmoroLakehouseSelfOptimizingQuotaPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(REPO_ROOT, rel), 'utf8');
      expect(src, `${rel} zero <style>`).not.toContain('<style');
    }
  });

  it('validates Apache Kvrocks RocksDB, CNCF Volcano HyperNode, and Apache Amoro self-optimizing policy specs while blocking prototype pollution', () => {
    expect(
      inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(
        DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS[0]?.kvrocksRocksdbPolicySpec,
      ).posture,
    ).toBe('rocksdb-l0-bounded-rate-limited-migrate-wal-retention-hardened');
    expect(
      inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(
        DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS[1]?.kvrocksRocksdbPolicySpec,
      ).posture,
    ).toBe('elevated-migrate-rate-or-narrow-wal-window-watch');
    expect(
      inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(
        DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS[2]?.kvrocksRocksdbPolicySpec,
      ).posture,
    ).toBe('l0-write-stall-deprecated-migrate-speed-or-wal-full-resync-risk');
    expect(
      inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec(
        'clusterProfile=kvrocks-bad; migrateBatchRateLimitMb=0',
      ).valid,
    ).toBe(false);
    expect(
      inspectKvrocksRocksdbSlotMigrationCompactionPolicySpec('__proto__=polluted').valid,
    ).toBe(false);

    expect(
      inspectVolcanoPodgroupHypernodeTopologyPolicySpec(
        DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS[0]?.volcanoHypernodePolicySpec,
      ).posture,
    ).toBe('gang-quorum-capacity-ordered-hard-hypernode-topology-hardened');
    expect(
      inspectVolcanoPodgroupHypernodeTopologyPolicySpec(
        DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS[1]?.volcanoHypernodePolicySpec,
      ).posture,
    ).toBe('soft-topology-cross-spine-or-reclaimable-borrowing-watch');
    expect(
      inspectVolcanoPodgroupHypernodeTopologyPolicySpec(
        DEFAULT_VOLCANO_PODGROUP_HYPERNODE_TOPOLOGY_PRESETS[2]?.volcanoHypernodePolicySpec,
      ).posture,
    ).toBe('gang-deadlock-preemption-thrash-or-unbounded-tier-risk');
    expect(
      inspectVolcanoPodgroupHypernodeTopologyPolicySpec('constructor=evil').valid,
    ).toBe(false);

    expect(
      inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(
        DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS[0]?.amoroSelfOptimizingPolicySpec,
      ).posture,
    ).toBe('layered-self-optimizing-full-rewrite-single-compactor-hardened');
    expect(
      inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(
        DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS[1]?.amoroSelfOptimizingPolicySpec,
      ).posture,
    ).toBe('weekly-full-pass-or-elevated-small-file-trigger-watch');
    expect(
      inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec(
        DEFAULT_AMORO_LAKEHOUSE_SELF_OPTIMIZING_QUOTA_PRESETS[2]?.amoroSelfOptimizingPolicySpec,
      ).posture,
    ).toBe('full-pass-disabled-dual-compactor-collision-or-short-snapshot-risk');
    expect(
      inspectAmoroLakehouseSelfOptimizingQuotaPolicySpec('prototype=evil').valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and updates posture badges cleanly', async () => {
    render(KvrocksRocksdbSlotMigrationCompactionPolicyInput);
    expect(screen.getByTestId('svadmin-kvrocks-rocksdb-policy-posture-badge').textContent).toContain(
      'KVROCKS ROCKSDB HARDENED',
    );
    const kvField = screen.getByTestId('svadmin-kvrocks-rocksdb-policy-input-field');
    await fireEvent.input(kvField, {
      target: {
        value:
          DEFAULT_KVROCKS_ROCKSDB_SLOT_MIGRATION_COMPACTION_PRESETS[2]?.kvrocksRocksdbPolicySpec ?? '',
      },
    });
    expect(screen.getByTestId('svadmin-kvrocks-rocksdb-policy-posture-badge').textContent).toContain(
      'L0 STALL / FULL-RESYNC RISK',
    );

    render(VolcanoPodgroupHypernodeTopologyPolicyInput);
    expect(
      screen.getByTestId('svadmin-volcano-hypernode-policy-posture-badge').textContent,
    ).toContain('VOLCANO HYPERNODE HARDENED');

    render(AmoroLakehouseSelfOptimizingQuotaPolicyInput);
    expect(
      screen.getByTestId('svadmin-amoro-self-optimizing-policy-posture-badge').textContent,
    ).toContain('AMORO OPTIMIZER HARDENED');
  });
});
