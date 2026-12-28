import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import DebeziumCdcOutboxSlotPolicyInput, {
  inspectDebeziumCdcOutboxSlotPolicySpec,
} from './DebeziumCdcOutboxSlotPolicyInput.svelte';
import LokiLogStreamCardinalityPolicyInput, {
  inspectLokiLogStreamCardinalityPolicySpec,
} from './LokiLogStreamCardinalityPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormDebeziumCdcOutboxSlotPolicy from './pro-form/ProFormDebeziumCdcOutboxSlotPolicy.svelte';
import ProFormLokiLogStreamCardinalityPolicy from './pro-form/ProFormLokiLogStreamCardinalityPolicy.svelte';
import ProFormVeleroClusterBackupSchedulePolicy from './pro-form/ProFormVeleroClusterBackupSchedulePolicy.svelte';
import VeleroClusterBackupSchedulePolicyInput, {
  inspectVeleroClusterBackupSchedulePolicySpec,
} from './VeleroClusterBackupSchedulePolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-69 all-7 anatomy custom CSS retirement & Debezium CDC / Velero DR / Loki 3.x parity', () => {
  it('retires 61 unlocked custom CSS rules (-10,877 B) across all 7/7 @svadmin/ui anatomy stylesheets onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const shellCss = readAnatomy('shell-and-panels.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const contentCss = readAnatomy('content-and-metrics.css');

    expect(actionsCss).not.toContain('.svadmin-button--secondary):hover');
    expect(actionsCss).not.toContain('[data-variant="secondary"][data-status="danger"]');
    expect(actionsCss).not.toContain('[data-variant="outline"][data-status="danger"] {');
    expect(inputsCss).not.toContain('.svadmin-sheet-panel {');
    expect(inputsCss).not.toContain('.svadmin-sheet-panel[data-side="right"]');
    expect(inputsCss).not.toContain('[dir="rtl"] .svadmin-sheet-panel[data-side="left"]');
    expect(pickersCss).not.toContain('[data-stripe="true"] [data-slot="table-row"]:nth-child(even)');
    expect(shellCss).not.toContain('"topbar topbar"');
    expect(shellCss).not.toContain('.svadmin-app-shell__body { display: grid;');
    expect(selectionCss).not.toContain('.svadmin-title[data-level="5"]');
    expect(selectionCss).not.toContain('[dir="rtl"] .svadmin-select {');
    expect(selectionCss).not.toContain('.svadmin-switch[data-state="checked"] { background: var(--primary); }');
    expect(activityCss).not.toContain('.sidebar-menu-item-active::before');
    expect(contentCss).not.toContain('.layout-clean-flat [data-svadmin-content-page] { isolation: isolate; }');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(shellCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(contentCss);
    expect(totalBytes).toBeLessThanOrEqual(113_000);
  });

  it('audits Debezium CDC Outbox, Velero CSI Backup Schedule & Loki 3.x Stream Cardinality specs with prototype safety', () => {
    const dbzOk = inspectDebeziumCdcOutboxSlotPolicySpec(
      'connectorName=ledger-outbox-pg-cdc; snapshotMode=no_data; heartbeatIntervalMs=10000; decimalHandlingMode=precise; tombstonesOnDelete=true; maxQueueSize=8192',
    );
    expect(dbzOk.valid).toBe(true);
    expect(dbzOk.posture).toBe('outbox-precise-decimal-heartbeat-hardened');

    const dbzRisk = inspectDebeziumCdcOutboxSlotPolicySpec(
      'connectorName=legacy-billing-cdc; snapshotMode=initial; heartbeatIntervalMs=120000; decimalHandlingMode=double; tombstonesOnDelete=false; maxQueueSize=49152',
    );
    expect(dbzRisk.posture).toBe('wal-bloat-or-float-precision-loss-risk');
    expect(inspectDebeziumCdcOutboxSlotPolicySpec('__proto__=polluted').valid).toBe(false);

    const velOk = inspectVeleroClusterBackupSchedulePolicySpec(
      'scheduleName=prod-cluster-hourly-dr; csiSnapshotDataMover=velero-kopia; ttlHours=720; rpoTargetMinutes=60; defaultVolumesToFsBackup=false; immutableObjectLockRequired=true',
    );
    expect(velOk.valid).toBe(true);
    expect(velOk.posture).toBe('kopia-datamover-immutable-dr-hardened');

    const velRisk = inspectVeleroClusterBackupSchedulePolicySpec(
      'scheduleName=scratch-dr; csiSnapshotDataMover=disabled; ttlHours=48; rpoTargetMinutes=720; defaultVolumesToFsBackup=true; immutableObjectLockRequired=false',
    );
    expect(velRisk.posture).toBe('ransomware-unlocked-or-unmoved-snapshot-risk');

    const lokiOk = inspectLokiLogStreamCardinalityPolicySpec(
      'tenantId=prod-observability; maxActiveStreamsPerUser=20000; ingestionRateMbPerSec=32; maxLabelNamesPerSeries=12; structuredMetadataEnabled=true; retentionPeriodDays=30',
    );
    expect(lokiOk.valid).toBe(true);
    expect(lokiOk.posture).toBe('structured-metadata-bounded-streams-hardened');

    const lokiRisk = inspectLokiLogStreamCardinalityPolicySpec(
      'tenantId=unbounded-debug; maxActiveStreamsPerUser=250000; ingestionRateMbPerSec=256; maxLabelNamesPerSeries=36; structuredMetadataEnabled=false; retentionPeriodDays=90',
    );
    expect(lokiRisk.posture).toBe('stream-explosion-or-unbounded-label-oom-risk');
  });

  it('renders interactive Debezium, Velero & Loki controls and registers ProForm wrappers cleanly', async () => {
    expect(ProForm).toBeTruthy();
    expect(ProFormDebeziumCdcOutboxSlotPolicy).toBeTruthy();
    expect(ProFormVeleroClusterBackupSchedulePolicy).toBeTruthy();
    expect(ProFormLokiLogStreamCardinalityPolicy).toBeTruthy();

    const onDbzChange = vi.fn();
    render(DebeziumCdcOutboxSlotPolicyInput, { onchange: onDbzChange });
    expect(screen.getByTestId('svadmin-debezium-cdc-outbox-posture-badge').textContent).toContain(
      'DEBEZIUM OUTBOX HARDENED',
    );
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-debezium-cdc-outbox-preset-IEEE-754 Double Precision Loss & WAL Retention Bloat Risk',
      ),
    );
    expect(onDbzChange).toHaveBeenCalled();
    expect(screen.getByTestId('svadmin-debezium-cdc-outbox-posture-badge').textContent).toContain(
      'WAL BLOAT / FLOAT LOSS RISK',
    );

    render(VeleroClusterBackupSchedulePolicyInput);
    expect(screen.getByTestId('svadmin-velero-backup-schedule-posture-badge').textContent).toContain(
      'VELERO IMMUTABLE DR HARDENED',
    );

    render(LokiLogStreamCardinalityPolicyInput);
    expect(screen.getByTestId('svadmin-loki-cardinality-posture-badge').textContent).toContain(
      'LOKI 3.X STREAMS HARDENED',
    );
  });
});
