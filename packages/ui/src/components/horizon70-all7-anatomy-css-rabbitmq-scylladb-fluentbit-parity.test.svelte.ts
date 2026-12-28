import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import FluentBitBufferBackpressurePolicyInput, {
  inspectFluentBitBufferBackpressurePolicySpec,
} from './FluentBitBufferBackpressurePolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormFluentBitBufferBackpressurePolicy from './pro-form/ProFormFluentBitBufferBackpressurePolicy.svelte';
import ProFormRabbitmqQuorumQueueDeliveryPolicy from './pro-form/ProFormRabbitmqQuorumQueueDeliveryPolicy.svelte';
import ProFormScylladbShardCompactionTombstonePolicy from './pro-form/ProFormScylladbShardCompactionTombstonePolicy.svelte';
import RabbitmqQuorumQueueDeliveryPolicyInput, {
  inspectRabbitmqQuorumQueueDeliveryPolicySpec,
} from './RabbitmqQuorumQueueDeliveryPolicyInput.svelte';
import ScylladbShardCompactionTombstonePolicyInput, {
  inspectScylladbShardCompactionTombstonePolicySpec,
} from './ScylladbShardCompactionTombstonePolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-70 all-7 anatomy custom CSS sub-100KB retirement & RabbitMQ Quorum / ScyllaDB Shard / Fluent Bit parity', () => {
  it('retires 77 unlocked custom CSS rules (-16,371 B) across all 7/7 @svadmin/ui anatomy stylesheets below 97 KB onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const contentCss = readAnatomy('content-and-metrics.css');
    const shellCss = readAnatomy('shell-and-panels.css');

    expect(actionsCss).not.toContain(
      ':is([data-slot="button"], .svadmin-button)[data-variant="dashed"][data-status="danger"]',
    );
    expect(pickersCss).not.toContain("[data-svadmin-fix-siderbar='false'] [data-svadmin-sidebar]");
    expect(selectionCss).not.toContain('.svadmin-dialog-footer, .svadmin-alert-dialog-footer');
    expect(inputsCss).not.toContain('.svadmin-input[data-size="mini"]:not([data-input-type="file"])');
    expect(activityCss).not.toContain('.layout-clean-flat [data-svadmin-demo-credentials] dl');
    expect(contentCss).not.toContain(
      '.layout-clean-flat [data-svadmin-table-row]:last-child [data-slot="table-cell"]',
    );
    expect(shellCss).not.toContain(
      '[data-svadmin-layout][data-svadmin-fixed-header="false"], [data-svadmin-layout][data-svadmin-fix-siderbar="false"]',
    );

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(contentCss) +
      Buffer.byteLength(shellCss);
    expect(totalBytes).toBeLessThanOrEqual(97_000);
  });

  it('audits RabbitMQ Raft Quorum DLX, ScyllaDB Per-Shard Compaction & Fluent Bit Buffer Backpressure specs with prototype safety', () => {
    const rmqOk = inspectRabbitmqQuorumQueueDeliveryPolicySpec(
      'queueName=orders.settlement.quorum; initialGroupSize=5; deliveryLimit=10; deadLetterStrategy=at_least_once; overflowBehavior=reject_publish; consumerTimeoutMs=900000',
    );
    expect(rmqOk.valid).toBe(true);
    expect(rmqOk.posture).toBe('quorum-at-least-once-dlx-hardened');

    const rmqRisk = inspectRabbitmqQuorumQueueDeliveryPolicySpec(
      'queueName=legacy.events.quorum; initialGroupSize=4; deliveryLimit=50; deadLetterStrategy=at_most_once; overflowBehavior=drop_head; consumerTimeoutMs=45000',
    );
    expect(rmqRisk.posture).toBe('drop-head-dataloss-or-even-quorum-risk');
    expect(inspectRabbitmqQuorumQueueDeliveryPolicySpec('__proto__=polluted').valid).toBe(false);

    const scyOk = inspectScylladbShardCompactionTombstonePolicySpec(
      'keyspaceTable=ledger_prod.outbox_events; compactionStrategy=ics; gcGraceSeconds=259200; tombstoneWarnThreshold=5000; bypassCacheForRepair=true; perShardMaxSstables=24',
    );
    expect(scyOk.valid).toBe(true);
    expect(scyOk.posture).toBe('ics-twcs-repair-guarded-hardened');

    const scyRisk = inspectScylladbShardCompactionTombstonePolicySpec(
      'keyspaceTable=legacy_ks.ephemeral_queue; compactionStrategy=stcs; gcGraceSeconds=14400; tombstoneWarnThreshold=250000; bypassCacheForRepair=false; perShardMaxSstables=128',
    );
    expect(scyRisk.posture).toBe('tombstone-oom-or-shard-hotspot-risk');
    expect(inspectScylladbShardCompactionTombstonePolicySpec('constructor=bad').valid).toBe(false);

    const fbOk = inspectFluentBitBufferBackpressurePolicySpec(
      'pipelineName=k8s-audit-otel-forwarder; storageType=filesystem; memBufLimitMb=128; storageMaxChunksUp=96; storageBacklogMemLimitMb=32; retryLimit=5',
    );
    expect(fbOk.valid).toBe(true);
    expect(fbOk.posture).toBe('filesystem-bounded-chunks-backpressure-hardened');

    const fbRisk = inspectFluentBitBufferBackpressurePolicySpec(
      'pipelineName=legacy-daemonset-tail; storageType=memory; memBufLimitMb=2048; storageMaxChunksUp=1024; storageBacklogMemLimitMb=512; retryLimit=24',
    );
    expect(fbRisk.posture).toBe('memory-only-drop-or-oom-backpressure-risk');
    expect(inspectFluentBitBufferBackpressurePolicySpec('prototype=bad').valid).toBe(false);
  });

  it('renders interactive RabbitMQ, ScyllaDB & Fluent Bit controls and registers ProForm wrappers cleanly', async () => {
    expect(ProForm).toBeTruthy();
    expect(ProFormRabbitmqQuorumQueueDeliveryPolicy).toBeTruthy();
    expect(ProFormScylladbShardCompactionTombstonePolicy).toBeTruthy();
    expect(ProFormFluentBitBufferBackpressurePolicy).toBeTruthy();

    const onRmqChange = vi.fn();
    render(RabbitmqQuorumQueueDeliveryPolicyInput, { onchange: onRmqChange });
    expect(screen.getByTestId('svadmin-rabbitmq-quorum-queue-posture-badge').textContent).toContain(
      'RABBITMQ QUORUM DLX HARDENED',
    );
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-rabbitmq-quorum-queue-preset-Even-Node Raft Split-Brain & Drop-Head Silent Data-Loss Risk',
      ),
    );
    expect(onRmqChange).toHaveBeenCalled();
    expect(screen.getByTestId('svadmin-rabbitmq-quorum-queue-posture-badge').textContent).toContain(
      'DROP-HEAD / EVEN QUORUM RISK',
    );

    render(ScylladbShardCompactionTombstonePolicyInput);
    expect(
      screen.getByTestId('svadmin-scylladb-shard-compaction-posture-badge').textContent,
    ).toContain('SCYLLADB SHARD ICS HARDENED');

    render(FluentBitBufferBackpressurePolicyInput);
    expect(
      screen.getByTestId('svadmin-fluentbit-buffer-backpressure-posture-badge').textContent,
    ).toContain('FLUENT BIT FS BUFFER HARDENED');
  });
});
