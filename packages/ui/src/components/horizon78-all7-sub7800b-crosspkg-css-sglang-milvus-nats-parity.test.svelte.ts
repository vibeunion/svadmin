import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import MilvusKnowhereDiskannSegmentCompactionPolicyInput, {
  inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec,
} from './MilvusKnowhereDiskannSegmentCompactionPolicyInput.svelte';
import NatsJetstreamRaftMirrorAckPolicyInput, {
  inspectNatsJetstreamRaftMirrorAckPolicySpec,
} from './NatsJetstreamRaftMirrorAckPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormMilvusKnowhereDiskannSegmentCompactionPolicy from './pro-form/ProFormMilvusKnowhereDiskannSegmentCompactionPolicy.svelte';
import ProFormNatsJetstreamRaftMirrorAckPolicy from './pro-form/ProFormNatsJetstreamRaftMirrorAckPolicy.svelte';
import ProFormSglangRadixAttentionCacheSchedulePolicy from './pro-form/ProFormSglangRadixAttentionCacheSchedulePolicy.svelte';
import SglangRadixAttentionCacheSchedulePolicyInput, {
  inspectSglangRadixAttentionCacheSchedulePolicySpec,
} from './SglangRadixAttentionCacheSchedulePolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');
const REPO_ROOT = resolve(HERE, '../../../..');

afterEach(() => {
  cleanup();
});

describe('Horizon-78 All-7 sub-7.8KB (>95% cumulative retirement) anatomy CSS + cross-package Editor/AI/Charts Tailwind v4 migration & SGLang / Milvus / NATS JetStream ProForm parity', () => {
  it('drives all 7 modular anatomy stylesheets below 7,800 B total (>95.0% cumulative reduction from 158,079 B) and retires cross-package custom CSS across editor.css, ai.css, ai-components.css & svadmin-layerchart.css', () => {
    const expectedMax: Record<string, number> = {
      'actions-and-badges.css': 370,
      'activity-and-auth.css': 980,
      'content-and-metrics.css': 1670,
      'inputs-and-dialogs.css': 1350,
      'pickers-and-navigation.css': 502,
      'selection-and-menus.css': 660,
      'shell-and-panels.css': 2320,
    };
    let totalBytes = 0;
    for (const [name, cap] of Object.entries(expectedMax)) {
      const content = readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
      const byteLen = Buffer.byteLength(content, 'utf8');
      expect(byteLen, name).toBeLessThanOrEqual(cap);
      totalBytes += byteLen;
    }
    expect(totalBytes).toBeLessThan(7800);
    expect(1 - totalBytes / 158079).toBeGreaterThan(0.95);

    const shellCss = readFileSync(resolve(ANATOMY_DIR, 'shell-and-panels.css'), 'utf8');
    expect(shellCss).not.toContain('@media print');

    const tableSrc = readFileSync(resolve(HERE, './ui/table/table.svelte'), 'utf8');
    expect(tableSrc).toContain('[&_thead]:print:table-header-group');

    const editorCss = readFileSync(resolve(REPO_ROOT, 'packages/editor/src/styles/editor.css'), 'utf8');
    expect(Buffer.byteLength(editorCss, 'utf8')).toBeLessThanOrEqual(900);
    expect(editorCss).not.toContain('ul[data-type="taskList"]');
    expect(editorCss).not.toContain('.column-resize-handle');

    const aiCss = readFileSync(resolve(REPO_ROOT, 'packages/ai-elements/src/ai.css'), 'utf8');
    expect(Buffer.byteLength(aiCss, 'utf8')).toBeLessThanOrEqual(500);
    expect(aiCss).not.toContain("data-streaming-animation='fade'");

    const aiCompCss = readFileSync(
      resolve(REPO_ROOT, 'packages/ai-elements/src/styles/ai-components.css'),
      'utf8',
    );
    expect(Buffer.byteLength(aiCompCss, 'utf8')).toBeLessThanOrEqual(2850);
    expect(aiCompCss).not.toContain('min-height: 12rem;');

    const lcCss = readFileSync(
      resolve(REPO_ROOT, 'packages/charts/src/layerchart/svadmin-layerchart.css'),
      'utf8',
    );
    expect(Buffer.byteLength(lcCss, 'utf8')).toBeLessThanOrEqual(2620);
    expect(lcCss).not.toContain('.lc-axis text');
  });

  it('validates SGLang RadixAttention, Milvus Knowhere DiskANN, and NATS JetStream Raft policy specs with prototype-pollution protection and zero <style> blocks', async () => {
    for (const rel of [
      './SglangRadixAttentionCacheSchedulePolicyInput.svelte',
      './MilvusKnowhereDiskannSegmentCompactionPolicyInput.svelte',
      './NatsJetstreamRaftMirrorAckPolicyInput.svelte',
      './pro-form/ProFormSglangRadixAttentionCacheSchedulePolicy.svelte',
      './pro-form/ProFormMilvusKnowhereDiskannSegmentCompactionPolicy.svelte',
      './pro-form/ProFormNatsJetstreamRaftMirrorAckPolicy.svelte',
    ]) {
      const src = readFileSync(resolve(HERE, rel), 'utf8');
      expect(src).not.toContain('<style');
    }

    expect(
      inspectSglangRadixAttentionCacheSchedulePolicySpec(
        'runtimeProfile=sglang-deepseek-r1-tp8-prod; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true',
      ).posture,
    ).toBe('sglang-lpm-radix-chunked-tenant-isolated-hardened');
    expect(
      inspectSglangRadixAttentionCacheSchedulePolicySpec(
        'runtimeProfile=__proto__; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true',
      ).valid,
    ).toBe(false);

    expect(
      inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec(
        'collectionIndexProfile=milvus-rag-embeddings-prod; knowhereIndexType=diskann; maxSegmentSizeMb=1024; searchListSize=128; mmapEnabled=true; compactionL0TriggerCount=8; enforcePartitionKeyIsolation=true',
      ).posture,
    ).toBe('milvus-knowhere-diskann-l0-compacted-partition-isolated-hardened');
    expect(
      inspectMilvusKnowhereDiskannSegmentCompactionPolicySpec(
        'collectionIndexProfile=milvus-shared-unsafe; knowhereIndexType=hnsw_sq8; maxSegmentSizeMb=4096; searchListSize=512; mmapEnabled=false; compactionL0TriggerCount=48; enforcePartitionKeyIsolation=false',
      ).posture,
    ).toBe('l0-delete-backlog-oom-or-unisolated-partition-scan-risk');

    expect(
      inspectNatsJetstreamRaftMirrorAckPolicySpec(
        'streamProfile=js-orders-ledger-prod; storageBackend=file; raftReplicas=3; ackPolicy=explicit; dedupWindowSec=120; maxAckPending=2048; enforcePlacementDomainAntiAffinity=true',
      ).posture,
    ).toBe('nats-jetstream-raft-quorum-explicit-ack-dedup-hardened');
    expect(
      inspectNatsJetstreamRaftMirrorAckPolicySpec(
        'streamProfile=js-ephemeral-unsafe; storageBackend=memory; raftReplicas=1; ackPolicy=none; dedupWindowSec=30; maxAckPending=32768; enforcePlacementDomainAntiAffinity=false',
      ).posture,
    ).toBe('single-replica-noack-or-domain-colocation-loss-risk');

    const onSglang = vi.fn();
    render(SglangRadixAttentionCacheSchedulePolicyInput, { onchange: onSglang });
    await fireEvent.input(screen.getByTestId('svadmin-sglang-radix-schedule-input-field'), {
      target: {
        value:
          'runtimeProfile=sglang-qwen25-32b-stage; schedulePolicy=fcfs; memFractionStatic=0.86; chunkedPrefillSize=12288; scheduleConservativeness=0.85; disableRadixCache=true; enforceTenantCacheNamespace=true',
      },
    });
    expect(onSglang).toHaveBeenCalledTimes(1);

    render(MilvusKnowhereDiskannSegmentCompactionPolicyInput, {});
    expect(screen.getByTestId('svadmin-milvus-knowhere-diskann-posture-badge').textContent).toContain(
      'MILVUS DISKANN HARDENED',
    );

    render(NatsJetstreamRaftMirrorAckPolicyInput, {});
    expect(screen.getByTestId('svadmin-nats-jetstream-raft-posture-badge').textContent).toContain(
      'JETSTREAM RAFT HARDENED',
    );
  });

  it('mounts ProFormSglangRadixAttentionCacheSchedulePolicy, ProFormMilvusKnowhereDiskannSegmentCompactionPolicy, and ProFormNatsJetstreamRaftMirrorAckPolicy cleanly', () => {
    render(ProForm, {
      submitter: false,
      initialValues: {
        sglangPolicy:
          'runtimeProfile=sglang-deepseek-r1-tp8-prod; schedulePolicy=lpm; memFractionStatic=0.84; chunkedPrefillSize=8192; scheduleConservativeness=1.0; disableRadixCache=false; enforceTenantCacheNamespace=true',
      },
    });
    render(ProFormSglangRadixAttentionCacheSchedulePolicy, {
      name: 'sglangPolicy',
      label: 'SGLang RadixAttention Policy',
      disallowAggressiveOomOrCrossTenantPrefixLeakRisk: true,
    });
    render(ProFormMilvusKnowhereDiskannSegmentCompactionPolicy, {
      name: 'milvusPolicy',
      label: 'Milvus Knowhere DiskANN Policy',
      disallowL0DeleteBacklogOomOrUnisolatedPartitionScanRisk: true,
    });
    render(ProFormNatsJetstreamRaftMirrorAckPolicy, {
      name: 'natsPolicy',
      label: 'NATS JetStream Raft Policy',
      disallowSingleReplicaNoAckOrDomainColocationRisk: true,
    });
    expect(screen.getByText('SGLang RadixAttention Policy')).toBeTruthy();
    expect(screen.getByText('Milvus Knowhere DiskANN Policy')).toBeTruthy();
    expect(screen.getByText('NATS JetStream Raft Policy')).toBeTruthy();
  });
});
