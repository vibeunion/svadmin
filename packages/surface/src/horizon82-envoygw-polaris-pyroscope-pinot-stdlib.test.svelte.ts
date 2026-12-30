import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderExtendedSurfaceWidgetMarkup } from './codegen-extra-widgets.js';
import SurfaceRenderer from './components/SurfaceRenderer.svelte';
import {
  computeApachePinotRealtimeUpsertCompactionLagSummary,
  computeEnvoyGatewayCircuitBreakerExtprocSummary,
  computePolarisIcebergVendedCredentialCommitSummary,
  computePyroscopeEbpfProfilerOverheadSymbolSummary,
} from './envoygw-polaris-pyroscope-pinot-definitions.js';
import { summarizeH65EnterpriseWidget } from './openui-consumer-h65-lines.js';
import {
  TUKEY_BIWEIGHT_MIDVARIANCE_BREAKDOWN_POINT,
  TUKEY_BIWEIGHT_MIDVARIANCE_DEFAULT_C,
  apachePinotRealtimeUpsertCompactionVerdictOpenUI,
  envoyGatewayBackendTrafficSecurityPolicyVerdictOpenUI,
  envoyGatewayCircuitBreakerExtprocVerdictOpenUI,
  polarisIcebergRestVendedCredentialPolicyVerdictOpenUI,
  polarisIcebergVendedCredentialCommitVerdictOpenUI,
  pyroscopeEbpfContinuousProfilingPolicyVerdictOpenUI,
  pyroscopeEbpfProfilerOverheadSymbolVerdictOpenUI,
  tukeyBiweightMidvarianceScaleValueOpenUI,
} from './openui-envoygw-polaris-pyroscope-pinot-stdlib.js';
import { createOpenUIFunctionRegistry } from './openui-lang-v1.js';
import { ALL_EXTENDED_STDLIB_FUNCTIONS } from './openui-stdlib-barrel.js';
import { parseOpenUIArbitraryProgram } from './openui.js';
import { createOpenUIChatRenderCatalog, createRichSurfaceCatalog } from './rich.js';
import type { SurfacePolicy } from './types.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const TEST_POLICY: SurfacePolicy = { resources: {} };

afterEach(() => {
  cleanup();
});

describe('Horizon-82 OpenUI 295-Rich / 286-Chat / 307-Total Surface Widgets & 533-function zero-eval Tukey Biweight Midvariance stdlib', () => {
  it('registers 295 rich widgets, 286 chat widgets (307 total widgets), and 533 zero-eval stdlib functions including Mosteller & Tukey (1977) / Lax (1985) 50%-breakdown Tukey Biweight Midscale', () => {
    const rich = createRichSurfaceCatalog();
    const chat = createOpenUIChatRenderCatalog();
    expect(rich.widgets.length).toBeGreaterThanOrEqual(295);
    expect(chat.widgets.length).toBeGreaterThanOrEqual(286);
    expect(ALL_EXTENDED_STDLIB_FUNCTIONS.length).toBeGreaterThanOrEqual(533);
    expect(TUKEY_BIWEIGHT_MIDVARIANCE_DEFAULT_C).toBe(9.0);
    expect(TUKEY_BIWEIGHT_MIDVARIANCE_BREAKDOWN_POINT).toBe(0.5);

    expect(envoyGatewayCircuitBreakerExtprocVerdictOpenUI(0.02, 0.15, 3.4)).toBe(
      'CIRCUITBREAKER-BOUNDED-STREAMED-EXTPROC-HEALTHY',
    );
    expect(envoyGatewayCircuitBreakerExtprocVerdictOpenUI(0.5, 1.2, 8.0)).toBe(
      'RETRY-BUDGET-CLIMB-OR-DUPLEX-EXTPROC-LATENCY-WATCH',
    );
    expect(envoyGatewayCircuitBreakerExtprocVerdictOpenUI(3.5, 9.0, 42.0)).toBe(
      'PENDING-OVERFLOW-SURGE-OR-BUFFERED-EXTPROC-STALL-RISK',
    );

    expect(polarisIcebergVendedCredentialCommitVerdictOpenUI(72.5, 0.3, 0)).toBe(
      'VENDED-STS-FRESH-OCC-COMMIT-CLEAN-HEALTHY',
    );
    expect(polarisIcebergVendedCredentialCommitVerdictOpenUI(22.0, 2.5, 8)).toBe(
      'STS-LEASE-DECAY-OR-MODERATE-409-RETRY-WATCH',
    );
    expect(polarisIcebergVendedCredentialCommitVerdictOpenUI(6.0, 18.0, 90)).toBe(
      'STS-EXPIRY-IMMINENT-OR-409-COMMIT-STORM-RISK',
    );

    expect(pyroscopeEbpfProfilerOverheadSymbolVerdictOpenUI(0.62, 0.15, 0.8)).toBe(
      'EBPF-PRIME-SAMPLING-LOW-OVERHEAD-SYMBOLIZED-HEALTHY',
    );
    expect(pyroscopeEbpfProfilerOverheadSymbolVerdictOpenUI(1.4, 2.0, 5.0)).toBe(
      'ELEVATED-CPU-OR-UNSYMBOLIZED-JIT-MAPPING-WATCH',
    );
    expect(pyroscopeEbpfProfilerOverheadSymbolVerdictOpenUI(4.2, 9.5, 28.0)).toBe(
      'RINGBUF-DROP-STORM-OR-SYMBOL-CACHE-MISS-RISK',
    );

    expect(apachePinotRealtimeUpsertCompactionVerdictOpenUI(48.2, 4200, 11.4)).toBe(
      'UPSERT-PK-BOUNDED-LOW-DELAY-COMPACTED-HEALTHY',
    );
    expect(apachePinotRealtimeUpsertCompactionVerdictOpenUI(76.0, 95000, 32.0)).toBe(
      'PK-HEAP-CLIMB-OR-COMPACTION-BACKLOG-WATCH',
    );
    expect(apachePinotRealtimeUpsertCompactionVerdictOpenUI(92.0, 480000, 65.0)).toBe(
      'PK-HEAP-OOM-IMMINENT-OR-INGESTION-STALL-RISK',
    );

    expect(
      envoyGatewayBackendTrafficSecurityPolicyVerdictOpenUI(
        'policyProfile=eg-ai-edge-prod; maxParallelRequests=2048; retryBudgetPercent=10; minRetryConcurrency=3; remoteJwksCacheDurationSec=300; extProcBodyMode=Streamed; rejectQuic0RttEarlyDataOnMutations=true',
      ),
    ).toBe('ENVOY-GATEWAY-CIRCUITBREAKER-JWKS-STREAMED-0RTT-HARDENED');
    expect(
      polarisIcebergRestVendedCredentialPolicyVerdictOpenUI(
        'catalogProfile=polaris-prod; accessDelegationMode=vended-credentials; credentialDurationSec=900; allowUnstructuredTableLocation=false; allowClientSpecifiedTableLocation=false; allowTableLocationOverlap=false; commitRetryCount=4',
      ),
    ).toBe('POLARIS-ICEBERG-VENDED-STS-STRUCTURED-LOCATION-HARDENED');
    expect(
      pyroscopeEbpfContinuousProfilingPolicyVerdictOpenUI(
        'profilerProfile=pyroscope-prod; sampleRateHz=19; enablePidLabel=false; maxGlobalSeriesPerTenant=5000; maxProfileSizeMib=4; retentionDays=14; useLeastPrivilegeBpfCaps=true',
      ),
    ).toBe('PYROSCOPE-EBPF-PRIME19HZ-BOUNDED-CAPS-HARDENED');
    expect(
      envoyGatewayBackendTrafficSecurityPolicyVerdictOpenUI('__proto__=polluted'),
    ).toBe('INVALID-POLICY-SPEC');

    const cleanScale = tukeyBiweightMidvarianceScaleValueOpenUI(
      [1, 2, 3, 4, 5, 6, 7, 8, 9],
      9.0,
      4,
    );
    expect(cleanScale).toBeGreaterThan(2.6);
    expect(cleanScale).toBeLessThan(2.9);

    const contaminatedScale = tukeyBiweightMidvarianceScaleValueOpenUI(
      [1, 2, 3, 4, 5, 6, 7, 8, 9, 100000, -100000],
      9.0,
      4,
    );
    expect(contaminatedScale).toBeGreaterThan(2.5);
    expect(contaminatedScale).toBeLessThan(3.8);

    expect(
      tukeyBiweightMidvarianceScaleValueOpenUI(
        [{ p99: 10 }, { p99: 12 }, { p99: 14 }, { p99: 16 }, { p99: 18 }, { p99: 9999 }],
        'p99',
        9.0,
        3,
      ),
    ).toBeGreaterThan(2.5);
    expect(tukeyBiweightMidvarianceScaleValueOpenUI([5, 5, 5, 5])).toBe(0);
    expect(
      tukeyBiweightMidvarianceScaleValueOpenUI([{ x: 1 }, { x: 2 }], '__proto__'),
    ).toBe(0);

    const fnReg = createOpenUIFunctionRegistry(ALL_EXTENDED_STDLIB_FUNCTIONS);
    expect(fnReg.has('@TukeyBiweightMidvarianceScaleValue')).toBe(true);
    expect(
      fnReg.invoke('@TukeyBiweightMidvarianceScaleValue', [
        [1, 2, 3, 4, 5, 6, 7, 8, 9],
        9.0,
        4,
      ]),
    ).toEqual({
      ok: true,
      value: cleanScale,
    });
  });

  it('parses OpenUI Lang positional programs, renders zero-<style> dual-surface cards with $param & actionParam bindings, emits Svelte 5 codegen, and formats multi-channel IM notifications', async () => {
    const widgetSource = readFileSync(
      resolve(HERE, './components/EnvoygwPolarisPyroscopePinotSurfaceWidget.svelte'),
      'utf8',
    );
    expect(widgetSource).not.toContain('<style');

    const catalog = createRichSurfaceCatalog();
    const program = [
      '$egRoute = ""',
      '$egAct = ""',
      '$polTbl = ""',
      '$pyroPool = ""',
      '$pinotPart = ""',
      'egCard = EnvoyGatewayCircuitBreakerExtprocCard("egCard", {"title":"Envoy Gateway CircuitBreaker","param":"$egRoute","actionLabel":"Drain ext_proc","actionParam":"$egAct","routes":[{"id":"eg-1","gatewayRouteBackendTarget":"eg-prod :: chat-v2","pendingOverflowRatePct":2.4,"retryBudgetBurnPct":6.1,"extProcStreamP99Ms":31.2,"posture":"pending-overflow-surge-or-buffered-extproc-stall-risk"}]})',
      'polCard = PolarisIcebergVendedCredentialCommitCard("polCard", {"title":"Polaris Vended STS","param":"$polTbl","tables":[{"id":"pol-1","catalogRealmNamespaceTable":"lake :: ledger","stsRemainingLeaseRatioPct":72.5,"commitConflict409RatePct":0.3,"cacheInvalidationQueueDepth":0,"posture":"vended-sts-fresh-occ-commit-clean-healthy"}]})',
      'pyroCard = PyroscopeEbpfProfilerOverheadSymbolCard("pyroCard", {"title":"Pyroscope eBPF Overhead","param":"$pyroPool","profilers":[{"id":"pyro-1","profilerNodePoolService":"gpu-eu1 :: alloy-ebpf","agentCpuOverheadPct":0.62,"ringbufOrShallowStackDropPct":0.15,"unsymbolizedMappingRatioPct":0.8,"posture":"ebpf-prime-sampling-low-overhead-symbolized-healthy"}]})',
      'pinotCard = ApachePinotRealtimeUpsertCompactionLagCard("pinotCard", {"title":"Pinot Upsert Lag","param":"$pinotPart","partitions":[{"id":"pinot-1","realtimeTablePartitionGroup":"orders_REALTIME :: pg-04","upsertPkHeapUsagePct":88.4,"realtimeIngestionDelayMs":320000,"staleInvalidRecordsRatioPct":54.0,"posture":"pk-heap-oom-imminent-or-ingestion-stall-risk"}]})',
      'Stack("h82_ops_stack", [egCard, polCard, pyroCard, pinotCard], "Horizon 82 Ops", "column")',
    ].join('\n');

    const parsed = parseOpenUIArbitraryProgram(program, {
      catalog,
      policy: TEST_POLICY,
      final: true,
    });
    expect(parsed.spec).not.toBeNull();
    if (!parsed.spec) throw new Error('Expected parsed SurfaceSpec');

    const onParamChange = vi.fn();
    render(SurfaceRenderer, {
      spec: parsed.spec,
      paramBindings: parsed.paramBindings,
      catalog,
      policy: TEST_POLICY,
      onParamChange,
    });

    await fireEvent.click(screen.getByText('eg-prod :: chat-v2'));
    expect(onParamChange).toHaveBeenCalled();

    await fireEvent.click(screen.getByText('Drain ext_proc'));
    expect(onParamChange).toHaveBeenCalledTimes(2);

    const leafTypes = new Set([
      'envoy-gateway-circuit-breaker-extproc-card',
      'polaris-iceberg-vended-credential-commit-card',
      'pyroscope-ebpf-profiler-overhead-symbol-card',
      'apache-pinot-realtime-upsert-compaction-lag-card',
    ]);
    for (const w of parsed.spec.widgets.filter((it) => leafTypes.has(it.type))) {
      const codegenLines = renderExtendedSurfaceWidgetMarkup(
        w,
        '  ',
        String(w.props['title'] ?? ''),
      );
      expect(codegenLines).not.toBeNull();
      expect((codegenLines ?? []).join('\n')).not.toContain('<style');

      const channelLine = summarizeH65EnterpriseWidget(
        w,
        String(w.props['title'] ?? ''),
      );
      expect(channelLine).not.toBeNull();
      expect(channelLine?.markdown).toContain(String(w.props['title'] ?? ''));
    }

    expect(
      computeEnvoyGatewayCircuitBreakerExtprocSummary([
        {
          id: 'eg-1',
          gatewayRouteBackendTarget: 'eg-prod :: chat-v2',
          pendingOverflowRatePct: 2.4,
          retryBudgetBurnPct: 6.1,
          extProcStreamP99Ms: 31.2,
          posture: 'pending-overflow-surge-or-buffered-extproc-stall-risk',
        },
      ]).overflowOrExtprocStallRiskCount,
    ).toBe(1);
    expect(
      computePolarisIcebergVendedCredentialCommitSummary([
        {
          id: 'pol-1',
          catalogRealmNamespaceTable: 'lake :: ledger',
          stsRemainingLeaseRatioPct: 8.0,
          commitConflict409RatePct: 14.0,
          cacheInvalidationQueueDepth: 65,
          posture: 'sts-expiry-imminent-or-409-commit-storm-risk',
        },
      ]).stsExpiryOrCommitStormRiskCount,
    ).toBe(1);
    expect(
      computePyroscopeEbpfProfilerOverheadSymbolSummary([
        {
          id: 'pyro-1',
          profilerNodePoolService: 'gpu-eu1 :: alloy',
          agentCpuOverheadPct: 3.1,
          ringbufOrShallowStackDropPct: 6.0,
          unsymbolizedMappingRatioPct: 19.0,
          posture: 'ringbuf-drop-storm-or-symbol-cache-miss-risk',
        },
      ]).ringbufDropOrSymbolMissRiskCount,
    ).toBe(1);
    expect(
      computeApachePinotRealtimeUpsertCompactionLagSummary([
        {
          id: 'pinot-1',
          realtimeTablePartitionGroup: 'orders :: pg-04',
          upsertPkHeapUsagePct: 88.4,
          realtimeIngestionDelayMs: 320000,
          staleInvalidRecordsRatioPct: 54.0,
          posture: 'pk-heap-oom-imminent-or-ingestion-stall-risk',
        },
      ]).pkHeapOomOrLagRiskCount,
    ).toBe(1);
  });
});
