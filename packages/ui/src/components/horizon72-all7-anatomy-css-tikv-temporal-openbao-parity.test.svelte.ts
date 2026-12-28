import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import OpenbaoTransitLeaseSealPolicyInput, {
  inspectOpenbaoTransitLeaseSealPolicySpec,
} from './OpenbaoTransitLeaseSealPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormOpenbaoTransitLeaseSealPolicy from './pro-form/ProFormOpenbaoTransitLeaseSealPolicy.svelte';
import ProFormTemporalWorkflowShardHistoryPolicy from './pro-form/ProFormTemporalWorkflowShardHistoryPolicy.svelte';
import ProFormTikvRaftstoreRegionSplitPolicy from './pro-form/ProFormTikvRaftstoreRegionSplitPolicy.svelte';
import TemporalWorkflowShardHistoryPolicyInput, {
  inspectTemporalWorkflowShardHistoryPolicySpec,
} from './TemporalWorkflowShardHistoryPolicyInput.svelte';
import TikvRaftstoreRegionSplitPolicyInput, {
  inspectTikvRaftstoreRegionSplitPolicySpec,
} from './TikvRaftstoreRegionSplitPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

afterEach(() => {
  cleanup();
});

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-72 all-7 anatomy custom CSS sub-55KB retirement & TiKV / Temporal / OpenBao ProForm parity', () => {
  it('retires 105 top-level custom CSS rules (-22,363 B) across all 7/7 @svadmin/ui anatomy stylesheets below 55 KB onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const contentCss = readAnatomy('content-and-metrics.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const shellCss = readAnatomy('shell-and-panels.css');

    expect(actionsCss).not.toContain('.svadmin-button-size--default');
    expect(actionsCss).not.toContain('.svadmin-alert');
    expect(selectionCss).not.toContain('.svadmin-textarea {');
    expect(selectionCss).not.toContain('.svadmin-dropdown-item {');
    expect(selectionCss).not.toContain('.svadmin-sheet-header {');
    expect(inputsCss).not.toContain('[data-slot="tooltip-content"] {');
    expect(inputsCss).not.toContain('.svadmin-dialog-content[data-dialog-size="sm"]');
    expect(contentCss).not.toContain('.svadmin-pagination-item');
    expect(activityCss).not.toContain(
      '.layout-clean-flat [data-svadmin-auth-page] > main > div > section',
    );
    expect(pickersCss).not.toContain(')[data-variant="underlined"]');
    expect(pickersCss).not.toContain('border-block-end-color: var(--ring)');
    expect(pickersCss).not.toContain('[data-table-size="large"]');
    expect(shellCss).not.toContain('.svadmin-filter-toolbar__input[data-slot="input"]');
    expect(shellCss).not.toContain('color-mix(in lab, red, red)');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(contentCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(shellCss);
    expect(totalBytes).toBeLessThanOrEqual(55_500);
  });

  it('audits TiKV Raftstore Region-Split, Temporal Workflow Shard History & OpenBao KMS/Transit Seal specs with prototype safety', () => {
    const tikvOk = inspectTikvRaftstoreRegionSplitPolicySpec(
      'keyspaceCluster=tidb-ledger-prod; regionSplitSizeMb=96; raftStoreThreads=4; hibernateRegions=true; coprocessorReadTimeoutMs=5000; flowControlHardPendingCompactionGb=256',
    );
    expect(tikvOk.valid).toBe(true);
    expect(tikvOk.posture).toBe('raftstore-hibernate-bounded-coprocessor-hardened');

    const tikvRisk = inspectTikvRaftstoreRegionSplitPolicySpec(
      'keyspaceCluster=legacy-kv-raw; regionSplitSizeMb=512; raftStoreThreads=1; hibernateRegions=false; coprocessorReadTimeoutMs=45000; flowControlHardPendingCompactionGb=1024',
    );
    expect(tikvRisk.posture).toBe('unhibernated-hotspot-or-compaction-stall-risk');
    expect(inspectTikvRaftstoreRegionSplitPolicySpec('__proto__=polluted').valid).toBe(false);

    const temporalOk = inspectTemporalWorkflowShardHistoryPolicySpec(
      'namespacePool=payments-saga-prod; numHistoryShards=4096; maxHistoryEvents=10000; retentionDays=30; stickyScheduleToStartTimeoutSec=5; continueAsNewEnforced=true',
    );
    expect(temporalOk.valid).toBe(true);
    expect(temporalOk.posture).toBe('sharded-continueasnew-sticky-hardened');

    const temporalRisk = inspectTemporalWorkflowShardHistoryPolicySpec(
      'namespacePool=legacy-monolith-wf; numHistoryShards=256; maxHistoryEvents=50000; retentionDays=365; stickyScheduleToStartTimeoutSec=90; continueAsNewEnforced=false',
    );
    expect(temporalRisk.posture).toBe('unbounded-history-or-low-shard-contention-risk');
    expect(inspectTemporalWorkflowShardHistoryPolicySpec('constructor=bad').valid).toBe(false);

    const openbaoOk = inspectOpenbaoTransitLeaseSealPolicySpec(
      'mountRealm=transit/ledger-kek-prod; sealMode=kms-hsm; keyRotationDays=30; maxLeaseTtlHours=12; minDecryptionVersionPinned=true; auditDeviceFailClosed=true',
    );
    expect(openbaoOk.valid).toBe(true);
    expect(openbaoOk.posture).toBe('kms-autounseal-pinned-failclosed-hardened');

    const openbaoRisk = inspectOpenbaoTransitLeaseSealPolicySpec(
      'mountRealm=transit/legacy-shared-key; sealMode=shamir; keyRotationDays=365; maxLeaseTtlHours=720; minDecryptionVersionPinned=false; auditDeviceFailClosed=false',
    );
    expect(openbaoRisk.posture).toBe('manual-shamir-or-failopen-audit-risk');
    expect(inspectOpenbaoTransitLeaseSealPolicySpec('prototype=bad').valid).toBe(false);
  });

  it('renders interactive TiKV, Temporal & OpenBao controls and registers ProForm wrappers cleanly', async () => {
    expect(ProForm).toBeTruthy();
    expect(ProFormTikvRaftstoreRegionSplitPolicy).toBeTruthy();
    expect(ProFormTemporalWorkflowShardHistoryPolicy).toBeTruthy();
    expect(ProFormOpenbaoTransitLeaseSealPolicy).toBeTruthy();

    const onTikvChange = vi.fn();
    render(TikvRaftstoreRegionSplitPolicyInput, { onchange: onTikvChange });
    expect(
      screen.getByTestId('svadmin-tikv-raftstore-region-split-posture-badge').textContent,
    ).toContain('TIKV RAFTSTORE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-tikv-raftstore-region-split-preset-Disabled Hibernate-Regions Raft Heartbeat Storm & Write-Stall Risk',
      ),
    );
    expect(onTikvChange).toHaveBeenCalled();
    expect(
      screen.getByTestId('svadmin-tikv-raftstore-region-split-posture-badge').textContent,
    ).toContain('HEARTBEAT / STALL RISK');

    render(TemporalWorkflowShardHistoryPolicyInput);
    expect(
      screen.getByTestId('svadmin-temporal-workflow-shard-history-posture-badge').textContent,
    ).toContain('TEMPORAL SHARD HARDENED');

    render(OpenbaoTransitLeaseSealPolicyInput);
    expect(
      screen.getByTestId('svadmin-openbao-transit-lease-seal-posture-badge').textContent,
    ).toContain('OPENBAO KMS HARDENED');
  });
});
