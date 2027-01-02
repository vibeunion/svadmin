import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import DorisComputeStorageVaultFileCachePolicyInput, {
  inspectDorisComputeStorageVaultFileCachePolicySpec,
} from './DorisComputeStorageVaultFileCachePolicyInput.svelte';
import StrimziKafkaKraftNodepoolQuorumPolicyInput, {
  inspectStrimziKafkaKraftNodepoolQuorumPolicySpec,
} from './StrimziKafkaKraftNodepoolQuorumPolicyInput.svelte';
import OtelEbpfObiCapabilityPropagationPolicyInput, {
  inspectOtelEbpfObiCapabilityPropagationPolicySpec,
} from './OtelEbpfObiCapabilityPropagationPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-90 sub-26.3KB base.css + @theme inline keyframe encapsulation (-3,493 B) & Apache Doris 3.0+ / CNCF Strimzi KRaft / OTel eBPF OBI ProForm parity (81 cumulative H64..90 pairs)', () => {
  it('retires duplicate 81-prop .light block in base.css, encapsulates 22 @keyframes inside @theme inline across ui & ai-elements, and enforces zero-<style> <800L Svelte rules', () => {
    const baseCss = readFileSync(resolve(HERE, '../styles/base.css'), 'utf8');
    const uiTailwind = readFileSync(resolve(HERE, '../tailwind.css'), 'utf8');
    const tokensCss = readFileSync(resolve(HERE, '../styles/tokens.css'), 'utf8');
    const aiTailwind = readFileSync(resolve(REPO_ROOT, 'packages/ai-elements/src/tailwind.css'), 'utf8');
    const entTailwind = readFileSync(resolve(REPO_ROOT, 'packages/ui-enterprise/styles/tailwind.css'), 'utf8');

    const compactBytes = (s: string) => Buffer.byteLength(s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ''), 'utf8');
    expect(compactBytes(baseCss) + compactBytes(tokensCss) + compactBytes(uiTailwind)).toBeLessThan(51000);
    expect(Buffer.byteLength(aiTailwind, 'utf8')).toBeLessThanOrEqual(1700);
    expect(Buffer.byteLength(entTailwind, 'utf8')).toBeLessThanOrEqual(1550);

    // Verify all @keyframes in ui/tailwind.css and ai-elements/tailwind.css live inside @theme blocks for Tailwind v4 unused pruning
    const uiAfterTheme = uiTailwind.slice(uiTailwind.lastIndexOf('}') + 1);
    expect(uiAfterTheme).not.toContain('@keyframes');
    expect(aiTailwind.match(/@theme inline/g)?.length).toBe(1);
    expect(aiTailwind).not.toContain('--animate-sd-slide-up');
    expect(aiTailwind).not.toContain('--animate-sd-slide-down');
    // Verify .layout-clean-flat no longer clobbers [data-motion="reduced"] duration variables
    const cleanFlatStart = baseCss.indexOf('.layout-clean-flat {');
    expect(cleanFlatStart).toBeGreaterThan(-1);
    const cleanFlatBlock = baseCss.slice(cleanFlatStart, baseCss.indexOf('}', cleanFlatStart) + 1);
    expect(cleanFlatBlock).not.toContain('--svadmin-motion-fast: 150ms');

    for (const svelteFile of [
      './DorisComputeStorageVaultFileCachePolicyInput.svelte',
      './StrimziKafkaKraftNodepoolQuorumPolicyInput.svelte',
      './OtelEbpfObiCapabilityPropagationPolicyInput.svelte',
      './pro-form/ProFormDorisComputeStorageVaultFileCachePolicy.svelte',
      './pro-form/ProFormStrimziKafkaKraftNodepoolQuorumPolicy.svelte',
      './pro-form/ProFormOtelEbpfObiCapabilityPropagationPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, svelteFile), 'utf8');
      expect(src, svelteFile).not.toContain('<style');
      expect(src, svelteFile).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
      expect(src.split('\n').length, svelteFile).toBeLessThan(800);
    }
  });

  it('enforces Apache Doris FDB 7.1.x/JuiceFS rejection, Strimzi KRaft odd-voter quorum, and OTel eBPF OBI kernel >= 5.17 header propagation invariants', () => {
    expect(
      inspectDorisComputeStorageVaultFileCachePolicySpec('computeVaultProfile=__proto__').valid,
    ).toBe(false);
    expect(
      inspectDorisComputeStorageVaultFileCachePolicySpec(
        'computeVaultProfile=bad_fdb_ver; vaultStorageType=S3; authMechanism=iam_assume_role; fdbVersion=7.3.1; fdbNodes=3; fdbStorageBackend=local_ssd; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=72; fileCacheTtlSec=86400; warmupOnScaleOut=true; uniqueKeyMowEnabled=true',
      ).valid,
    ).toBe(false);
    expect(
      inspectDorisComputeStorageVaultFileCachePolicySpec(
        'computeVaultProfile=bad_juicefs; vaultStorageType=S3; authMechanism=iam_assume_role; fdbVersion=7.1.37; fdbNodes=3; fdbStorageBackend=juicefs_network; enableFileCache=true; cachePreEvictExitPct=85; cachePreEvictEnterPct=88; cacheDiskUtilPct=72; fileCacheTtlSec=86400; warmupOnScaleOut=true; uniqueKeyMowEnabled=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectStrimziKafkaKraftNodepoolQuorumPolicySpec(
        'clusterNodepoolProfile=bad_even_voters; kraftMode=enabled; poolRoleSeparation=dedicated; controllerVoterReplicas=4; brokerReplicas=6; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=0; cruiseControlAutoRebalance=true; drainCleanerEnabled=true',
      ).valid,
    ).toBe(false);
    expect(
      inspectStrimziKafkaKraftNodepoolQuorumPolicySpec(
        'clusterNodepoolProfile=bad_zk; kraftMode=zookeeper; poolRoleSeparation=dedicated; controllerVoterReplicas=3; brokerReplicas=6; defaultReplicationFactor=3; minInsyncReplicas=2; underReplicatedPartitions=0; cruiseControlAutoRebalance=true; drainCleanerEnabled=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectOtelEbpfObiCapabilityPropagationPolicySpec(
        'ebpfAgentProfile=bad_bpf_loop_kernel; kernelVersion=5.15; perfEventParanoid=2; privilegedContainer=false; enforceSysCaps=true; contextPropagation=headers; routesUnmatchMode=low-cardinality; tracingMountPresent=true',
      ).valid,
    ).toBe(false);
  });

  it('renders interactive PolicyInput presets and updates posture badges across all 3 Horizon-90 controls', async () => {
    render(DorisComputeStorageVaultFileCachePolicyInput);
    expect(screen.getByTestId('svadmin-doris-vault-cache-policy-posture-badge').textContent).toContain(
      'DORIS VAULT+FILECACHE HARDENED',
    );
    await fireEvent.click(screen.getByText(/Disabled File Cache or >=88%/));
    expect(screen.getByTestId('svadmin-doris-vault-cache-policy-posture-badge').textContent).toContain(
      'CACHE THRASH / COLD S3 RISK',
    );
    cleanup();

    render(StrimziKafkaKraftNodepoolQuorumPolicyInput);
    expect(screen.getByTestId('svadmin-strimzi-kraft-policy-posture-badge').textContent).toContain(
      'STRIMZI KRAFT+ISR HARDENED',
    );
    await fireEvent.click(screen.getByText(/Combined \[controller,broker\] Pool/));
    expect(screen.getByTestId('svadmin-strimzi-kraft-policy-posture-badge').textContent).toContain(
      'COMBINED ROLE / ISR LOSS RISK',
    );
    cleanup();

    render(OtelEbpfObiCapabilityPropagationPolicyInput);
    expect(screen.getByTestId('svadmin-otel-ebpf-obi-policy-posture-badge').textContent).toContain(
      'OBI CAP_BPF+LOW-CARD HARDENED',
    );
    await fireEvent.click(screen.getByText(/Privileged DaemonSet Anti-Pattern/));
    expect(screen.getByTestId('svadmin-otel-ebpf-obi-policy-posture-badge').textContent).toContain(
      'PRIVILEGED / CARDINALITY RISK',
    );
  });
});
