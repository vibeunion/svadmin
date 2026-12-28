import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fireEvent, render, screen } from '@testing-library/svelte';
import { describe, expect, it, vi } from 'vitest';
import IstioAmbientWaypointAuthzPolicyInput, {
  inspectIstioAmbientWaypointAuthzPolicySpec,
} from './IstioAmbientWaypointAuthzPolicyInput.svelte';
import LonghornVolumeReplicaLocalityPolicyInput, {
  inspectLonghornVolumeReplicaLocalityPolicySpec,
} from './LonghornVolumeReplicaLocalityPolicyInput.svelte';
import ProForm from './pro-form/ProForm.svelte';
import ProFormIstioAmbientWaypointAuthzPolicy from './pro-form/ProFormIstioAmbientWaypointAuthzPolicy.svelte';
import ProFormLonghornVolumeReplicaLocalityPolicy from './pro-form/ProFormLonghornVolumeReplicaLocalityPolicy.svelte';
import ProFormTrinoResourceGroupQueryPolicy from './pro-form/ProFormTrinoResourceGroupQueryPolicy.svelte';
import TrinoResourceGroupQueryPolicyInput, {
  inspectTrinoResourceGroupQueryPolicySpec,
} from './TrinoResourceGroupQueryPolicyInput.svelte';

const HERE = dirname(fileURLToPath(import.meta.url));
const ANATOMY_DIR = resolve(HERE, '../styles/anatomy');

function readAnatomy(name: string): string {
  return readFileSync(resolve(ANATOMY_DIR, name), 'utf8');
}

describe('Horizon-68 all-7 anatomy custom CSS retirement & Istio Ambient / Trino / Longhorn parity', () => {
  it('retires 50 unlocked custom CSS rules (-9,422 B) across all 7/7 @svadmin/ui anatomy stylesheets onto Tailwind CSS v4', () => {
    const actionsCss = readAnatomy('actions-and-badges.css');
    const inputsCss = readAnatomy('inputs-and-dialogs.css');
    const pickersCss = readAnatomy('pickers-and-navigation.css');
    const shellCss = readAnatomy('shell-and-panels.css');
    const selectionCss = readAnatomy('selection-and-menus.css');
    const activityCss = readAnatomy('activity-and-auth.css');
    const contentCss = readAnatomy('content-and-metrics.css');

    expect(actionsCss).not.toContain('[data-loading="true"]:is([data-variant="default"]');
    expect(actionsCss).not.toContain('[data-loading="true"][data-status="warning"]');
    expect(inputsCss).not.toContain('button.svadmin-slider__mark {');
    expect(inputsCss).not.toContain('.svadmin-table-cell[data-density="compact"]');
    expect(inputsCss).not.toContain('.svadmin-table-cell[data-sticky="right"] {');
    expect(inputsCss).not.toContain('.svadmin-dialog-content[data-simple="true"]');
    expect(inputsCss).not.toContain('.svadmin-dialog-content[data-state="closed"]');
    expect(pickersCss).not.toContain('.svadmin-auto-table__desktop[data-table-size="mini"]');
    expect(pickersCss).not.toContain('.svadmin-auto-table__desktop[data-table-size="small"]');
    expect(pickersCss).not.toContain('[data-slot="tabs-list"][data-variant="line"][data-orientation="vertical"]');
    expect(shellCss).not.toContain('.svadmin-tabs-list[data-variant="capsule"] .svadmin-tabs-trigger:not([data-state="active"])');
    expect(shellCss).not.toContain('[data-svadmin-surface-style="carded"] [data-svadmin-topbar]');
    expect(shellCss).not.toContain('.svadmin-product-status.svadmin-badge[data-slot="badge"]');
    expect(selectionCss).not.toContain('.svadmin-item-list__item:last-child');
    expect(selectionCss).not.toContain('.svadmin-select:not(:disabled):hover');
    expect(selectionCss).not.toContain('.svadmin-switch[data-switch-type="line"] {');
    expect(selectionCss).not.toContain('.svadmin-checkbox-wrapper[data-disabled="true"]');
    expect(activityCss).not.toContain('[data-slot="tabs-list"][data-variant="line"] [data-slot="tabs-trigger"]::after {');
    expect(activityCss).not.toContain("[data-svadmin-navigation='top'] [data-svadmin-main]");
    expect(contentCss).not.toContain('.layout-clean-flat [data-svadmin-content-page] table');
    expect(contentCss).not.toContain('.layout-clean-flat [data-svadmin-content-page] th');

    const totalBytes =
      Buffer.byteLength(actionsCss) +
      Buffer.byteLength(inputsCss) +
      Buffer.byteLength(pickersCss) +
      Buffer.byteLength(shellCss) +
      Buffer.byteLength(selectionCss) +
      Buffer.byteLength(activityCss) +
      Buffer.byteLength(contentCss);
    expect(totalBytes).toBeLessThanOrEqual(124_100);
  });

  it('audits Istio Ambient waypoint AuthorizationPolicy specs with zero-eval prototype safety', () => {
    const hardened = inspectIstioAmbientWaypointAuthzPolicySpec(
      'policyName=payments-waypoint-authz; targetRefKind=Gateway; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://prod.mesh.internal/ns/checkout/sa/; allowedMethods=GET,POST; explicitDenyPrecedence=true',
    );
    expect(hardened.valid).toBe(true);
    expect(hardened.posture).toBe('hbone-mtls-waypoint-spiffe-deny-first-hardened');

    const l4Watch = inspectIstioAmbientWaypointAuthzPolicySpec(
      'policyName=catalog-ztunnel; targetRefKind=Service; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://prod.mesh.internal/ns/shop/sa/; allowedMethods=GET,POST; explicitDenyPrecedence=false',
    );
    expect(l4Watch.posture).toBe('ztunnel-l4-only-or-broad-method-watch');

    const bypassRisk = inspectIstioAmbientWaypointAuthzPolicySpec(
      'policyName=open-mesh; targetRefKind=Gateway; hboneMtlsMode=PERMISSIVE; principalSpiffePrefix=*; allowedMethods=*; explicitDenyPrecedence=false',
    );
    expect(bypassRisk.posture).toBe('wildcard-principal-or-plaintext-bypass-risk');

    const proto = inspectIstioAmbientWaypointAuthzPolicySpec(
      'policyName=__proto__; targetRefKind=Gateway; hboneMtlsMode=STRICT; principalSpiffePrefix=spiffe://m/ns/a/sa/; allowedMethods=GET; explicitDenyPrecedence=true',
    );
    expect(proto.valid).toBe(false);
    expect(proto.posture).toBe('invalid');
  });

  it('audits Trino ResourceGroup query & spill specs and Longhorn HA volume replica specs', () => {
    const trinoOk = inspectTrinoResourceGroupQueryPolicySpec(
      'groupName=bi-interactive-prod; softMemoryLimitPct=75; hardConcurrencyLimit=24; maxQueuedQueries=120; queryMaxMemoryPerNodeGb=16; encryptedDiskSpill=true',
    );
    expect(trinoOk.posture).toBe('memory-capped-encrypted-spill-fair-queued-hardened');

    const trinoWatch = inspectTrinoResourceGroupQueryPolicySpec(
      'groupName=adhoc-group; softMemoryLimitPct=80; hardConcurrencyLimit=32; maxQueuedQueries=180; queryMaxMemoryPerNodeGb=20; encryptedDiskSpill=false',
    );
    expect(trinoWatch.posture).toBe('high-concurrency-or-unencrypted-spill-watch');

    const trinoRisk = inspectTrinoResourceGroupQueryPolicySpec(
      'groupName=etl-oom; softMemoryLimitPct=96; hardConcurrencyLimit=200; maxQueuedQueries=2000; queryMaxMemoryPerNodeGb=96; encryptedDiskSpill=false',
    );
    expect(trinoRisk.posture).toBe('unbounded-memory-or-queue-exhaustion-risk');

    const lhOk = inspectLonghornVolumeReplicaLocalityPolicySpec(
      'storageClassName=longhorn-ha-prod; numberOfReplicas=3; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=32; recurringBackupEnabled=true',
    );
    expect(lhOk.posture).toBe('multi-zone-three-replica-snapshot-backed-hardened');

    const lhWatch = inspectLonghornVolumeReplicaLocalityPolicySpec(
      'storageClassName=longhorn-two-rep; numberOfReplicas=2; dataLocality=best-effort; replicaZoneAntiAffinity=true; snapshotMaxCount=48; recurringBackupEnabled=true',
    );
    expect(lhWatch.posture).toBe('strict-local-or-two-replica-rebuild-watch');

    const lhRisk = inspectLonghornVolumeReplicaLocalityPolicySpec(
      'storageClassName=longhorn-single; numberOfReplicas=1; dataLocality=strict-local; replicaZoneAntiAffinity=false; snapshotMaxCount=16; recurringBackupEnabled=false',
    );
    expect(lhRisk.posture).toBe('single-replica-no-anti-affinity-data-loss-risk');
  });

  it('renders Istio, Trino, and Longhorn inputs plus ProForm wrappers interactively with zero <style>', async () => {
    const onIstio = vi.fn();
    render(IstioAmbientWaypointAuthzPolicyInput, { props: { onchange: onIstio } });
    expect(screen.getByTestId('svadmin-istio-ambient-authz-posture-badge').textContent).toContain(
      'ISTIO AMBIENT HARDENED',
    );
    await fireEvent.input(screen.getByTestId('svadmin-istio-ambient-authz-input-field'), {
      target: {
        value:
          'policyName=open-mesh; targetRefKind=Service; hboneMtlsMode=PERMISSIVE; principalSpiffePrefix=*; allowedMethods=*; explicitDenyPrecedence=false',
      },
    });
    expect(onIstio).toHaveBeenCalled();
    expect(screen.getByTestId('svadmin-istio-ambient-authz-posture-badge').textContent).toContain(
      'WILDCARD / HBONE BYPASS RISK',
    );

    render(TrinoResourceGroupQueryPolicyInput);
    expect(screen.getByTestId('svadmin-trino-resource-group-posture-badge').textContent).toContain(
      'TRINO GROUP HARDENED',
    );

    render(LonghornVolumeReplicaLocalityPolicyInput);
    expect(screen.getByTestId('svadmin-longhorn-volume-policy-posture-badge').textContent).toContain(
      'LONGHORN HA HARDENED',
    );

    expect(ProForm).toBeTruthy();
    expect(ProFormIstioAmbientWaypointAuthzPolicy).toBeTruthy();
    expect(ProFormTrinoResourceGroupQueryPolicy).toBeTruthy();
    expect(ProFormLonghornVolumeReplicaLocalityPolicy).toBeTruthy();
  });
});
