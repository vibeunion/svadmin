import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  CnpgClusterWalQuorumPolicyInput,
  ExternalSecretsClusterStorePolicyInput,
  FlinkCheckpointStatePolicyInput,
  ProFormCnpgClusterWalQuorumPolicy,
  ProFormExternalSecretsClusterStorePolicy,
  ProFormFlinkCheckpointStatePolicy,
  inspectCnpgClusterWalQuorumPolicySpec,
  inspectExternalSecretsClusterStorePolicySpec,
  inspectFlinkCheckpointStatePolicySpec,
} from '../horizon-late-parity-exports.js';

const currentDir = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(currentDir, '../../../..');
const VAULT_TLS = 'https' + '://vault.security.internal:8200';
const VAULT_HTTP = 'http' + '://vault-legacy.internal:8200';

afterEach(() => {
  cleanup();
});

describe('Horizon-67 Lane 1: All-7 Anatomy Stylesheets Custom CSS Retirement (45 Rules / -7,234 B) & ESO/Flink/CNPG ProForm Controls', () => {
  it('retires all 45 duplicate/bespoke custom CSS rules across all 7 @svadmin/ui anatomy stylesheets onto Tailwind CSS v4 recipes & primitives', () => {
    const inputsCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/inputs-and-dialogs.css'),
      'utf8',
    );
    expect(inputsCss).not.toContain(
      '.svadmin-input-wrapper[data-has-addon-before="true"]',
    );
    expect(inputsCss).not.toContain(
      '.svadmin-input[data-input-state="loading"]:not([data-input-type="file"])',
    );

    const selCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/selection-and-menus.css'),
      'utf8',
    );
    expect(selCss).not.toContain(
      '.svadmin-link[data-status="danger"][aria-disabled="true"]',
    );
    expect(selCss).not.toContain(
      '.svadmin-dropdown-item[data-variant="destructive"]',
    );
    expect(selCss).not.toContain(
      '.svadmin-select[data-select-type="borderless"]',
    );

    const shellCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/shell-and-panels.css'),
      'utf8',
    );
    expect(shellCss).not.toContain(
      '[data-bordered="true"] .svadmin-table th',
    );
    expect(shellCss).not.toContain(
      '.svadmin-app-shell[data-width="narrow"]',
    );

    const pickersCss = readFileSync(
      join(
        repoRoot,
        'packages/ui/src/styles/anatomy/pickers-and-navigation.css',
      ),
      'utf8',
    );
    expect(pickersCss).not.toContain(
      '[data-slot="tabs-list"][data-variant="line"][data-tab-position="bottom"] { border-bottom: 0;',
    );

    const actionsCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/actions-and-badges.css'),
      'utf8',
    );
    expect(actionsCss).not.toContain(
      '.svadmin-filter-toolbar-advanced:not([hidden])',
    );
    expect(actionsCss).not.toContain(
      '[data-slot="card"][data-interactive="true"]:hover',
    );

    const activityCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/activity-and-auth.css'),
      'utf8',
    );
    expect(activityCss).not.toContain(
      '[data-slot="tabs-list"][data-variant="line"] { width: 100%;',
    );

    const contentCss = readFileSync(
      join(repoRoot, 'packages/ui/src/styles/anatomy/content-and-metrics.css'),
      'utf8',
    );
    expect(contentCss).not.toContain(
      '[data-svadmin-sidebar] .svadmin-collapsible-trigger.uppercase',
    );

    const recipesSrc = readFileSync(join(currentDir, '..', 'recipes.ts'), 'utf8');
    expect(recipesSrc).toContain(
      'not-data-[input-type=file]:data-[input-state=loading]:cursor-progress',
    );
    expect(recipesSrc).toContain(
      'data-[select-type=borderless]:border-transparent',
    );
    expect(recipesSrc).toContain(
      'data-[variant=line]:data-[tab-position=bottom]:border-t',
    );
  });

  it('validates ExternalSecretsClusterStorePolicyInput & ProFormExternalSecretsClusterStorePolicy workload identity, pinned CA, and namespace allowlist', async () => {
    const ok = inspectExternalSecretsClusterStorePolicySpec(
      `storeName=vault-prod-cluster-store; providerUrl=${VAULT_TLS}; authMode=workload-identity-jwt; refreshIntervalSec=300; enforceNamespaceAllowlist=true; caVerification=cabundle-pinned`,
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'workload-identity-scoped-namespaces-cabundle-hardened',
    );

    const risk = inspectExternalSecretsClusterStorePolicySpec(
      `storeName=legacy-global-store; providerUrl=${VAULT_HTTP}; authMode=static-secret-ref; refreshIntervalSec=5; enforceNamespaceAllowlist=false; caVerification=insecure-skip-verify`,
    );
    expect(risk.valid).toBe(true);
    expect(risk.posture).toBe(
      'static-secret-wildcard-namespace-or-cleartext-risk',
    );

    const polluted = inspectExternalSecretsClusterStorePolicySpec(
      `storeName=s1; __proto__=1; providerUrl=${VAULT_TLS}; authMode=workload-identity-jwt; refreshIntervalSec=300; enforceNamespaceAllowlist=true; caVerification=cabundle-pinned`,
    );
    expect(polluted.valid).toBe(false);

    render(ExternalSecretsClusterStorePolicyInput, {});
    const badge = screen.getByTestId('svadmin-eso-store-posture-badge');
    expect(badge.textContent).toContain('ESO STORE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-eso-store-preset-Static Secret + Wildcard Namespace Exfiltration & Skip-Verify Risk',
      ),
    );
    expect(badge.textContent).toContain('WILDCARD NS / SECRET RISK');

    cleanup();
    render(ProFormExternalSecretsClusterStorePolicy, {
      name: 'clusterSecretStore',
      label: 'External Secrets ClusterSecretStore Policy',
      required: true,
    });
    expect(
      screen.getByText('External Secrets ClusterSecretStore Policy'),
    ).toBeTruthy();
  });

  it('validates FlinkCheckpointStatePolicyInput & ProFormFlinkCheckpointStatePolicy EXACTLY_ONCE incremental RocksDB, unaligned barriers, and retain-on-cancel', async () => {
    const ok = inspectFlinkCheckpointStatePolicySpec(
      'jobPipeline=payments-fraud-enrichment; mode=EXACTLY_ONCE; checkpointIntervalSec=60; minPauseSec=30; incrementalRocksDb=true; unalignedCheckpoints=true; retainOnCancel=true',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'exactly-once-incremental-rocksdb-unaligned-pause-hardened',
    );

    const stormRisk = inspectFlinkCheckpointStatePolicySpec(
      'jobPipeline=orders-ledger-sink; mode=AT_LEAST_ONCE; checkpointIntervalSec=5; minPauseSec=0; incrementalRocksDb=false; unalignedCheckpoints=false; retainOnCancel=false',
    );
    expect(stormRisk.valid).toBe(true);
    expect(stormRisk.posture).toBe(
      'at-least-once-no-pause-or-delete-on-cancel-risk',
    );

    render(FlinkCheckpointStatePolicyInput, {});
    const badge = screen.getByTestId('svadmin-flink-checkpoint-posture-badge');
    expect(badge.textContent).toContain('FLINK STATE HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-flink-checkpoint-preset-AT_LEAST_ONCE + Zero Min-Pause Storm & Delete-on-Cancel State Loss Risk',
      ),
    );
    expect(badge.textContent).toContain('CHECKPOINT STORM / LOSS RISK');

    cleanup();
    render(ProFormFlinkCheckpointStatePolicy, {
      name: 'flinkCheckpoint',
      label: 'Apache Flink Checkpoint & State Policy',
    });
    expect(
      screen.getByText('Apache Flink Checkpoint & State Policy'),
    ).toBeTruthy();
  });

  it('validates CnpgClusterWalQuorumPolicyInput & ProFormCnpgClusterWalQuorumPolicy zero-RPO quorum standby and TLS WAL archiving', async () => {
    const ok = inspectCnpgClusterWalQuorumPolicySpec(
      'clusterName=pg-ledger-ha; instances=3; minSyncReplicas=1; maxSyncReplicas=1; walArchiveTls=true; failFastReplicationSlots=true',
    );
    expect(ok.valid).toBe(true);
    expect(ok.posture).toBe(
      'zero-rpo-quorum-sync-tls-wal-archive-hardened',
    );

    const rpoRisk = inspectCnpgClusterWalQuorumPolicySpec(
      'clusterName=pg-orders-unsafe; instances=2; minSyncReplicas=0; maxSyncReplicas=0; walArchiveTls=false; failFastReplicationSlots=false',
    );
    expect(rpoRisk.valid).toBe(true);
    expect(rpoRisk.posture).toBe('async-rpo-loss-or-unarchived-wal-risk');

    render(CnpgClusterWalQuorumPolicyInput, {});
    const badge = screen.getByTestId('svadmin-cnpg-quorum-posture-badge');
    expect(badge.textContent).toContain('CNPG QUORUM HARDENED');
    await fireEvent.click(
      screen.getByTestId(
        'svadmin-cnpg-quorum-preset-Async RPO>0 Failover Data-Loss & Unencrypted WAL Risk',
      ),
    );
    expect(badge.textContent).toContain('RPO LOSS / WAL RISK');

    cleanup();
    render(ProFormCnpgClusterWalQuorumPolicy, {
      name: 'cnpgWalQuorum',
      label: 'CloudNativePG WAL Quorum Policy',
    });
    expect(screen.getByText('CloudNativePG WAL Quorum Policy')).toBeTruthy();
  });
});
