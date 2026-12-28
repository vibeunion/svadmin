import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import HarborOciArtifactImmutabilityPolicyInput, {
  inspectHarborOciArtifactImmutabilityPolicySpec,
} from './HarborOciArtifactImmutabilityPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormHarborOciArtifactImmutabilityPolicy from './pro-form/ProFormHarborOciArtifactImmutabilityPolicy.svelte';
import ProFormPulsarTopicBookkeeperQuorumPolicy from './pro-form/ProFormPulsarTopicBookkeeperQuorumPolicy.svelte';
import ProFormRookCephPoolCrushScrubPolicy from './pro-form/ProFormRookCephPoolCrushScrubPolicy.svelte';
import PulsarTopicBookkeeperQuorumPolicyInput, {
  inspectPulsarTopicBookkeeperQuorumPolicySpec,
} from './PulsarTopicBookkeeperQuorumPolicyInput.svelte';
import RookCephPoolCrushScrubPolicyInput, {
  inspectRookCephPoolCrushScrubPolicySpec,
} from './RookCephPoolCrushScrubPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

afterEach(() => {
  cleanup();
});

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-71 all-7 anatomy custom CSS sub-80KB retirement & Rook-Ceph / Apache Pulsar / Harbor OCI parity', () => {
  it('retires 82 top-level custom CSS rules (-19,352 B) across all 7/7 @svadmin/ui anatomy stylesheets below 78 KB onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const contentCss = readAnatomy('content-and-metrics.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const shellCss = readAnatomy('shell-and-panels.css');

    expect(actionsCss).not.toContain('.svadmin-button--destructive');
    expect(actionsCss).not.toContain('.svadmin-button-size--icon-lg');
    expect(selectionCss).not.toContain('[data-color="brandblue"]');
    expect(selectionCss).not.toContain('.svadmin-numeric-input[data-controls-mode="embed"]');
    expect(inputsCss).not.toContain('[data-slot="skeleton"], .svadmin-skeleton {');
    expect(inputsCss).not.toContain('.svadmin-file-input__visual');
    expect(contentCss).not.toContain('.layout-clean-flat [data-command-group-heading]');
    expect(activityCss).not.toContain("[data-svadmin-density='comfortable']");
    expect(pickersCss).not.toContain('.layout-clean-flat [data-slot="table-head"] {');
    expect(shellCss).not.toContain('[data-svadmin-surface-style="carded"]');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(contentCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(shellCss);
    expect(totalBytes).toBeLessThanOrEqual(78_000);
  });

  it('audits Rook-Ceph CRUSH Quorum, Apache Pulsar BookKeeper Quorum & Harbor OCI Cosign Immutability specs with prototype safety', () => {
    const cephOk = inspectRookCephPoolCrushScrubPolicySpec(
      'poolName=rbd-nvme-prod; replicaSize=3; minSize=2; failureDomain=zone; pgAutoscaleMode=on; deepScrubIntervalHours=168',
    );
    expect(cephOk.valid).toBe(true);
    expect(cephOk.posture).toBe('crush-zone-quorum-scrub-hardened');

    const cephRisk = inspectRookCephPoolCrushScrubPolicySpec(
      'poolName=legacy-scratch-rbd; replicaSize=2; minSize=1; failureDomain=osd; pgAutoscaleMode=off; deepScrubIntervalHours=1440',
    );
    expect(cephRisk.posture).toBe('minsize1-splitbrain-or-no-scrub-risk');
    expect(inspectRookCephPoolCrushScrubPolicySpec('__proto__=polluted').valid).toBe(false);

    const pulsarOk = inspectPulsarTopicBookkeeperQuorumPolicySpec(
      'topicNamespace=persistent.payments/ledger-events; ensembleSize=3; writeQuorum=3; ackQuorum=2; deduplicationEnabled=true; backlogQuotaRetentionPolicy=producer_request_hold',
    );
    expect(pulsarOk.valid).toBe(true);
    expect(pulsarOk.posture).toBe('bookie-quorum-dedup-hold-hardened');

    const pulsarRisk = inspectPulsarTopicBookkeeperQuorumPolicySpec(
      'topicNamespace=persistent.legacy/firehose; ensembleSize=2; writeQuorum=2; ackQuorum=1; deduplicationEnabled=false; backlogQuotaRetentionPolicy=consumer_backlog_eviction',
    );
    expect(pulsarRisk.posture).toBe('ack1-dataloss-or-evict-backlog-risk');
    expect(inspectPulsarTopicBookkeeperQuorumPolicySpec('constructor=bad').valid).toBe(false);

    const harborOk = inspectHarborOciArtifactImmutabilityPolicySpec(
      'projectRepo=prod-core/payment-gateway; severityGate=high; requireCosignSignature=true; immutableReleaseTags=true; preventUnsignedPull=true; untaggedGcWindowHours=72',
    );
    expect(harborOk.valid).toBe(true);
    expect(harborOk.posture).toBe('cosign-cve-immutable-oci-hardened');

    const harborRisk = inspectHarborOciArtifactImmutabilityPolicySpec(
      'projectRepo=legacy-ci/unverified-app; severityGate=none; requireCosignSignature=false; immutableReleaseTags=false; preventUnsignedPull=false; untaggedGcWindowHours=24',
    );
    expect(harborRisk.posture).toBe('unsigned-pull-or-mutable-tag-risk');
    expect(inspectHarborOciArtifactImmutabilityPolicySpec('prototype=bad').valid).toBe(false);
  });

  it('renders interactive Rook-Ceph, Pulsar & Harbor OCI controls and registers ProForm wrappers cleanly', async () => {
    expect(ProForm).toBeTruthy();
    expect(ProFormRookCephPoolCrushScrubPolicy).toBeTruthy();
    expect(ProFormPulsarTopicBookkeeperQuorumPolicy).toBeTruthy();
    expect(ProFormHarborOciArtifactImmutabilityPolicy).toBeTruthy();

    const onCephChange = vi.fn();
    render(RookCephPoolCrushScrubPolicyInput, { onchange: onCephChange });
    expect(
      screen.getByTestId('svadmin-rook-ceph-crush-scrub-posture-badge').textContent,
    ).toContain('ROOK-CEPH CRUSH HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-rook-ceph-crush-scrub-preset-MinSize=1 Split-Brain Write & Unbounded Scrub Silent Bit-Rot Risk',
      ),
    );
    expect(onCephChange).toHaveBeenCalled();
    expect(
      screen.getByTestId('svadmin-rook-ceph-crush-scrub-posture-badge').textContent,
    ).toContain('MINSIZE=1 / BIT-ROT RISK');

    render(PulsarTopicBookkeeperQuorumPolicyInput);
    expect(
      screen.getByTestId('svadmin-pulsar-bookkeeper-quorum-posture-badge').textContent,
    ).toContain('PULSAR BOOKIE QUORUM HARDENED');

    render(HarborOciArtifactImmutabilityPolicyInput);
    expect(
      screen.getByTestId('svadmin-harbor-oci-immutability-posture-badge').textContent,
    ).toContain('HARBOR OCI COSIGN HARDENED');
  });
});
