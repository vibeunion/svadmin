import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { compileSurfaceToSvelte } from './codegen.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  BUILTIN_CEPH_PINOT_HARBOR_OPENBAO_STDLIB_FUNCTIONS,
  cephPgScrubVerdictOpenUI,
  computeCephPgScrubSummary,
  computeHarborVulnGateSummary,
  computeOpenbaoPkiRotationSummary,
  computePinotRealtimeLagSummary,
  envoyOutlierCircuitVerdictOpenUI,
  evaluateOpenUIComputed,
  generateOpenUIAgentGuide,
  harborVulnGateVerdictOpenUI,
  openbaoPkiRotationVerdictOpenUI,
  openuiChatSurfaceCatalog,
  parseOpenUIArbitraryProgram,
  pinotRealtimeLagVerdictOpenUI,
  s3ObjectLockRetentionVerdictOpenUI,
  sigstoreCosignPolicyVerdictOpenUI,
  trimeanStatisticValueOpenUI,
} from './openui.js';
import {
  compileSurfaceToDiscordComponentsV2,
  compileSurfaceToTelegramMessage,
  compileSurfaceToWhatsAppInteractive,
} from './openui-consumer-channels.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import {
  createRichSurfaceCatalog,
  createRichSurfaceDefinitions,
} from './rich.js';
import type { SurfacePolicy } from './types.js';

const TEST_POLICY: SurfacePolicy = { resources: {} };
const FULCIO_ISSUER = 'https' + '://oidc-issuer-internal';
const PINNED_WORKFLOW = '^' + 'https' + '://ci-pipelines-internal/release';

afterEach(() => {
  cleanup();
});

describe('Horizon-63 Lane 2: OpenUI Ceph/Pinot/Harbor/OpenBao Widgets (219 Rich / 210 Chat / 231 Total) & 381-Fn Zero-Eval Stdlib', () => {
  it('registers >= 219 Rich / >= 210 Chat widgets and >= 381 unique zero-eval stdlib functions with prototype-pollution immunity', () => {
    const richDefs = createRichSurfaceDefinitions();
    const richCat = createRichSurfaceCatalog();
    expect(richDefs.widgets.length).toBeGreaterThanOrEqual(219);
    expect(richCat.widgets.length).toBeGreaterThanOrEqual(219);
    expect(openuiChatSurfaceCatalog.widgets.length).toBeGreaterThanOrEqual(210);
    expect(BUILTIN_CEPH_PINOT_HARBOR_OPENBAO_STDLIB_FUNCTIONS).toHaveLength(8);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(381);

    for (const spec of BUILTIN_CEPH_PINOT_HARBOR_OPENBAO_STDLIB_FUNCTIONS) {
      expect(
        ALL_EXTENDED_STDLIB_FUNCTIONS.filter((f) => f.name === spec.name),
        `${spec.name} unique in ALL_EXTENDED_STDLIB_FUNCTIONS`,
      ).toHaveLength(1);
    }

    const guide = generateOpenUIAgentGuide({
      catalog: openuiChatSurfaceCatalog,
    });
    expect(guide.markdown).toContain('CephPlacementGroupScrubCard');
    expect(guide.markdown).toContain('PinotRealtimeIngestionLagCard');
    expect(guide.markdown).toContain('HarborArtifactVulnerabilityGateCard');
    expect(guide.markdown).toContain('OpenbaoPkiCertRotationCard');
    expect(guide.markdown).toContain('@TrimeanStatisticValue');

    expect(cephPgScrubVerdictOpenUI(0, 18, 60)).toBe('ACTIVE-CLEAN');
    expect(cephPgScrubVerdictOpenUI(4, 24, 91)).toBe(
      'DEGRADED-OR-OSD-NEARFULL-RISK',
    );
    expect(pinotRealtimeLagVerdictOpenUI(450, 180, 0)).toBe('LLC-CAUGHT-UP');
    expect(pinotRealtimeLagVerdictOpenUI(140000, 18000, 2)).toBe(
      'OFFSET-LAG-OR-PAUSED-RISK',
    );
    expect(harborVulnGateVerdictOpenUI(0, 0, true)).toBe(
      'SIGNED-ZERO-CRITICAL',
    );
    expect(harborVulnGateVerdictOpenUI(2, 5, false)).toBe(
      'CRITICAL-CVE-OR-UNSIGNED-BLOCKED',
    );
    expect(openbaoPkiRotationVerdictOpenUI(180, 5, 0)).toBe('PKI-CA-FRESH');
    expect(openbaoPkiRotationVerdictOpenUI(7, 800, 3)).toBe(
      'CA-EXPIRY-OR-ACME-FAILURE-RISK',
    );
    expect(
      sigstoreCosignPolicyVerdictOpenUI(
        `imagePattern=registry-prod/*@sha256:*; oidcIssuer=${FULCIO_ISSUER}; subjectRegExp=${PINNED_WORKFLOW}; rekorTlog=enforce; slsaPredicate=slsa-v1.0`,
      ),
    ).toBe('COSIGN-SLSA-HARDENED');
    expect(
      envoyOutlierCircuitVerdictOpenUI(
        'cluster=checkout-grpc; maxConnections=2048; maxPendingRequests=512; maxRetries=3; consecutive5xx=5; maxEjectionPercent=30',
      ),
    ).toBe('ENVOY-CB-HARDENED');
    expect(
      s3ObjectLockRetentionVerdictOpenUI(
        'bucket=audit-worm-prod; lockMode=COMPLIANCE; retentionDays=365; noncurrentExpireDays=730; abortMultipartDays=7',
      ),
    ).toBe('WORM-COMPLIANCE-HARDENED');

    const series = [
      { ms: 10 },
      { ms: 20 },
      { ms: 30 },
      { ms: 40 },
      { ms: 100 },
    ];
    expect(trimeanStatisticValueOpenUI(series, 'ms', 2)).toBe(30);
    expect(trimeanStatisticValueOpenUI(series, '__proto__')).toBe(0);

    expect(
      evaluateOpenUIComputed('@CephPgScrubVerdict', [0, 16, 58], {
        data: {},
        params: {},
      }),
    ).toBe('ACTIVE-CLEAN');
  });

  it('parses OpenUI DSL, renders all 4 widgets interactively, emits zero-<style> Svelte codegen, and compiles multi-channel notifications', async () => {
    const catalog = createRichSurfaceCatalog();
    const program = [
      '$selectedTarget = ""',
      '$opsAction = ""',
      'cpCard = CephPlacementGroupScrubCard("cpCard", {"title":"Ceph Placement Group Scrub","param":"$selectedTarget","actionLabel":"Reweight Nearfull OSD","actionParam":"$opsAction","pools":[{"id":"cp1","poolPlacementGroup":"rbd-nvme :: pg 12.7f","degradedObjects":6,"deepScrubAgeHours":48,"osdNearfullPct":89.4,"posture":"undersized-degraded-or-inconsistent-risk"}]})',
      'pnCard = PinotRealtimeIngestionLagCard("pnCard", {"title":"Pinot Real-Time Ingestion Lag","tables":[{"id":"pn1","tablePartitionGroup":"events_REALTIME :: llc-01","offsetLagRecords":380,"segmentCommitMs":140,"pausedPartitions":0,"posture":"llc-consuming-segments-caught-up"}]})',
      'hbCard = HarborArtifactVulnerabilityGateCard("hbCard", {"title":"Harbor OCI Vulnerability Gate","artifacts":[{"id":"hb1","repositoryDigest":"prod/billing@sha256:94ab12","criticalCveCount":0,"highFixableCveCount":0,"cosignSigned":true,"posture":"signed-sbom-zero-critical-verified"}]})',
      'obCard = OpenbaoPkiCertRotationCard("obCard", {"title":"OpenBao PKI Intermediate CA","issuers":[{"id":"ob1","pkiMountIssuer":"pki-mesh :: mesh-ca-v4","issuerDaysRemaining":9,"crlAgeMinutes":45,"failedAcmeRenewals":2,"posture":"ca-expiry-imminent-or-acme-failure-risk"}]})',
      'Stack("h63_ceph_pinot_harbor_openbao_ops", [cpCard, pnCard, hbCard, obCard], "Horizon 63 Ceph, Pinot, Harbor & OpenBao Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    expect(
      computeCephPgScrubSummary([
        {
          id: 'cp1',
          poolPlacementGroup: 'rbd-nvme :: pg 12.7f',
          degradedObjects: 6,
          deepScrubAgeHours: 48,
          osdNearfullPct: 89.4,
          posture: 'undersized-degraded-or-inconsistent-risk',
        },
      ]).degradedOrNearfullRiskCount,
    ).toBe(1);
    expect(
      computePinotRealtimeLagSummary([
        {
          id: 'pn1',
          tablePartitionGroup: 'events_REALTIME :: llc-01',
          offsetLagRecords: 380,
          segmentCommitMs: 140,
          pausedPartitions: 0,
          posture: 'llc-consuming-segments-caught-up',
        },
      ]).lagOrPausedRiskCount,
    ).toBe(0);
    expect(
      computeHarborVulnGateSummary([
        {
          id: 'hb1',
          repositoryDigest: 'prod/billing@sha256:94ab12',
          criticalCveCount: 0,
          highFixableCveCount: 0,
          cosignSigned: true,
          posture: 'signed-sbom-zero-critical-verified',
        },
      ]).pullBlockedCount,
    ).toBe(0);
    expect(
      computeOpenbaoPkiRotationSummary([
        {
          id: 'ob1',
          pkiMountIssuer: 'pki-mesh :: mesh-ca-v4',
          issuerDaysRemaining: 9,
          crlAgeMinutes: 45,
          failedAcmeRenewals: 2,
          posture: 'ca-expiry-imminent-or-acme-failure-risk',
        },
      ]).expiryOrRenewalRiskCount,
    ).toBe(1);

    const onParamChange = vi.fn();
    const { container } = render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    const cpBtn = container.querySelector(
      '[data-testid="ceph-pg-item-cp1"]',
    ) as HTMLButtonElement;
    expect(cpBtn).toBeTruthy();
    await fireEvent.click(cpBtn);
    await fireEvent.click(
      container.querySelector(
        '[data-testid="ceph-pg-action-btn"]',
      ) as HTMLButtonElement,
    );
    expect(onParamChange).toHaveBeenCalled();

    const compiled = compileSurfaceToSvelte(parsed.spec);
    expect(compiled.svelteCode).toContain('ceph-placement-group-scrub-card');
    expect(compiled.svelteCode).toContain('pinot-realtime-ingestion-lag-card');
    expect(compiled.svelteCode).toContain(
      'harbor-artifact-vulnerability-gate-card',
    );
    expect(compiled.svelteCode).toContain('openbao-pki-cert-rotation-card');
    expect(compiled.svelteCode).not.toContain('<style');

    const discord = compileSurfaceToDiscordComponentsV2(parsed.spec, {});
    const telegram = compileSurfaceToTelegramMessage(parsed.spec, {});
    const whatsapp = compileSurfaceToWhatsAppInteractive(parsed.spec, {});
    expect(JSON.stringify(discord)).toContain('rbd-nvme :: pg 12.7f');
    expect(telegram.text).toContain('events_REALTIME :: llc-01');
    expect(JSON.stringify(whatsapp)).toContain('OpenBao PKI Intermediate CA');
  });
});
