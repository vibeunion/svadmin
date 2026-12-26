/**
 * Horizon-50: Pure-Tailwind Generative In-Canvas EbpfProbeOverheadCard, OidcJwkKeysetRotationCard,
 * ClickhouseMergePartCard, and TemporalWorkflowDlqCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const ebpfProbePostureSchema = Type.Union([
  Type.Literal('jit-nominal'),
  Type.Literal('ringbuf-dropping'),
  Type.Literal('cpu-budget-breach'),
]);

export const ebpfProbeItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    probeName: Type.String({ minLength: 1, maxLength: 120 }),
    hookPoint: Type.String({ minLength: 1, maxLength: 64 }),
    cpuOverheadPct: Type.Number({ minimum: 0, maximum: 100 }),
    ringbufDropPct: Type.Number({ minimum: 0, maximum: 100 }),
    verifiedInstructions: Type.Integer({ minimum: 1 }),
    posture: ebpfProbePostureSchema,
  },
  { additionalProperties: false },
);

export const ebpfProbeOverheadCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    probes: Type.Array(ebpfProbeItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const jwkRotationPostureSchema = Type.Union([
  Type.Literal('dual-key-healthy'),
  Type.Literal('rotation-due-soon'),
  Type.Literal('no-standby-overdue'),
]);

export const jwkKeyItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    kid: Type.String({ minLength: 1, maxLength: 120 }),
    alg: Type.String({ minLength: 1, maxLength: 24 }),
    stage: Type.Union([
      Type.Literal('active-signing'),
      Type.Literal('next-standby'),
      Type.Literal('retiring-verify'),
    ]),
    ageDays: Type.Number({ minimum: 0 }),
    maxAgeDays: Type.Number({ minimum: 1 }),
    posture: jwkRotationPostureSchema,
  },
  { additionalProperties: false },
);

export const oidcJwkKeysetRotationCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    keys: Type.Array(jwkKeyItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const mergeTreePartPostureSchema = Type.Union([
  Type.Literal('compaction-optimal'),
  Type.Literal('merge-backlog'),
  Type.Literal('insert-throttled'),
]);

export const mergeTreeTableItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    tableName: Type.String({ minLength: 1, maxLength: 120 }),
    activeParts: Type.Integer({ minimum: 0 }),
    throttleThresholdParts: Type.Integer({ minimum: 1 }),
    mergeBacklogMb: Type.Number({ minimum: 0 }),
    posture: mergeTreePartPostureSchema,
  },
  { additionalProperties: false },
);

export const clickhouseMergePartCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    tables: Type.Array(mergeTreeTableItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const workflowDlqPostureSchema = Type.Union([
  Type.Literal('deterministic-clean'),
  Type.Literal('retry-exhausting'),
  Type.Literal('nondet-replay-poison'),
]);

export const workflowTaskQueueItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    taskQueue: Type.String({ minLength: 1, maxLength: 120 }),
    stuckWorkflows: Type.Integer({ minimum: 0 }),
    nonDetErrors: Type.Integer({ minimum: 0 }),
    dlqTasks: Type.Integer({ minimum: 0 }),
    posture: workflowDlqPostureSchema,
  },
  { additionalProperties: false },
);

export const temporalWorkflowDlqCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: Type.Optional(paramRefSchema),
    actionLabel: Type.Optional(Type.String({ maxLength: 36 })),
    actionParam: Type.Optional(paramRefSchema),
    queues: Type.Array(workflowTaskQueueItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export type EbpfProbeOverheadCardWidgetProps = Static<typeof ebpfProbeOverheadCardPropsSchema>;
export type OidcJwkKeysetRotationCardWidgetProps = Static<typeof oidcJwkKeysetRotationCardPropsSchema>;
export type ClickhouseMergePartCardWidgetProps = Static<typeof clickhouseMergePartCardPropsSchema>;
export type TemporalWorkflowDlqCardWidgetProps = Static<typeof temporalWorkflowDlqCardPropsSchema>;

export interface EbpfProbeOverheadSummary {
  readonly probeCount: number;
  readonly nominalCount: number;
  readonly totalCpuPct: number;
  readonly maxRingDropPct: number;
}

export function computeEbpfProbeOverheadSummary(
  probes: EbpfProbeOverheadCardWidgetProps['probes'],
): EbpfProbeOverheadSummary {
  let nominalCount = 0;
  let totalCpuPct = 0;
  let maxRingDropPct = 0;
  for (const p of probes) {
    if (p.posture === 'jit-nominal') nominalCount += 1;
    totalCpuPct += p.cpuOverheadPct;
    if (p.ringbufDropPct > maxRingDropPct) maxRingDropPct = p.ringbufDropPct;
  }
  return {
    probeCount: probes.length,
    nominalCount,
    totalCpuPct: Number(totalCpuPct.toFixed(2)),
    maxRingDropPct: Number(maxRingDropPct.toFixed(2)),
  };
}

export interface OidcJwkKeysetRotationSummary {
  readonly keyCount: number;
  readonly hasStandbyKey: boolean;
  readonly overdueCount: number;
  readonly maxActiveAgeDays: number;
}

export function computeOidcJwkKeysetRotationSummary(
  keys: OidcJwkKeysetRotationCardWidgetProps['keys'],
): OidcJwkKeysetRotationSummary {
  let hasStandbyKey = false;
  let overdueCount = 0;
  let maxActiveAgeDays = 0;
  for (const k of keys) {
    if (k.stage === 'next-standby') hasStandbyKey = true;
    if (k.ageDays > k.maxAgeDays || k.posture === 'no-standby-overdue') {
      overdueCount += 1;
    }
    if (k.stage === 'active-signing' && k.ageDays > maxActiveAgeDays) {
      maxActiveAgeDays = k.ageDays;
    }
  }
  return {
    keyCount: keys.length,
    hasStandbyKey,
    overdueCount,
    maxActiveAgeDays: Number(maxActiveAgeDays.toFixed(1)),
  };
}

export interface ClickhouseMergePartSummary {
  readonly tableCount: number;
  readonly throttledCount: number;
  readonly maxActiveParts: number;
  readonly totalBacklogMb: number;
}

export function computeClickhouseMergePartSummary(
  tables: ClickhouseMergePartCardWidgetProps['tables'],
): ClickhouseMergePartSummary {
  let throttledCount = 0;
  let maxActiveParts = 0;
  let totalBacklogMb = 0;
  for (const t of tables) {
    if (t.posture === 'insert-throttled' || t.activeParts >= t.throttleThresholdParts) {
      throttledCount += 1;
    }
    if (t.activeParts > maxActiveParts) maxActiveParts = t.activeParts;
    totalBacklogMb += t.mergeBacklogMb;
  }
  return {
    tableCount: tables.length,
    throttledCount,
    maxActiveParts,
    totalBacklogMb: Number(totalBacklogMb.toFixed(1)),
  };
}

export interface TemporalWorkflowDlqSummary {
  readonly queueCount: number;
  readonly poisonQueueCount: number;
  readonly totalStuckWorkflows: number;
  readonly totalNonDetErrors: number;
}

export function computeTemporalWorkflowDlqSummary(
  queues: TemporalWorkflowDlqCardWidgetProps['queues'],
): TemporalWorkflowDlqSummary {
  let poisonQueueCount = 0;
  let totalStuckWorkflows = 0;
  let totalNonDetErrors = 0;
  for (const q of queues) {
    if (q.posture === 'nondet-replay-poison' || q.nonDetErrors > 0) {
      poisonQueueCount += 1;
    }
    totalStuckWorkflows += q.stuckWorkflows;
    totalNonDetErrors += q.nonDetErrors;
  }
  return {
    queueCount: queues.length,
    poisonQueueCount,
    totalStuckWorkflows,
    totalNonDetErrors,
  };
}

export const ebpfJwksClickhouseTemporalWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'ebpf-probe-overhead-card',
    dataKind: 'none',
    propsSchema: ebpfProbeOverheadCardPropsSchema,
    description:
      'Kernel eBPF XDP/TC/kprobe CPU overhead, ring-buffer drop rate & verifier instruction-count card with $param probe selection and actionParam sampling-rate throttle trigger.',
    examples: [
      {
        title: 'Kernel eBPF Probe CPU & Ring-Buffer Telemetry',
        param: '$selectedEbpfProbeId',
        actionLabel: 'Throttle Ringbuf Sampling',
        actionParam: '$throttleEbpfProbeAction',
        probes: [
          {
            id: 'ebpf-1',
            probeName: 'xdp_ddos_syn_filter',
            hookPoint: 'xdp/eth0',
            cpuOverheadPct: 0.8,
            ringbufDropPct: 0,
            verifiedInstructions: 4120,
            posture: 'jit-nominal',
          },
          {
            id: 'ebpf-2',
            probeName: 'uprobe_tls_read_capture',
            hookPoint: 'uprobe/libssl',
            cpuOverheadPct: 6.4,
            ringbufDropPct: 12.5,
            verifiedInstructions: 58400,
            posture: 'cpu-budget-breach',
          },
        ],
      },
    ],
  },
  {
    type: 'oidc-jwk-keyset-rotation-card',
    dataKind: 'none',
    propsSchema: oidcJwkKeysetRotationCardPropsSchema,
    description:
      'OIDC / OAuth 2.1 JWKS asymmetric signing keyset rotation, active/standby/retiring kid overlap & key-age SLA card with $param kid selection and actionParam standby key promotion trigger.',
    examples: [
      {
        title: 'OIDC JWKS Signing Keyset Rotation & Standby Posture',
        param: '$selectedJwkKid',
        actionLabel: 'Promote Standby JWK',
        actionParam: '$promoteStandbyJwkAction',
        keys: [
          {
            id: 'k-1',
            kid: 'es256-2026-q4-active',
            alg: 'ES256',
            stage: 'active-signing',
            ageDays: 86,
            maxAgeDays: 90,
            posture: 'rotation-due-soon',
          },
          {
            id: 'k-2',
            kid: 'es256-2027-q1-next',
            alg: 'ES256',
            stage: 'next-standby',
            ageDays: 2,
            maxAgeDays: 90,
            posture: 'dual-key-healthy',
          },
        ],
      },
    ],
  },
  {
    type: 'clickhouse-merge-part-card',
    dataKind: 'none',
    propsSchema: clickhouseMergePartCardPropsSchema,
    description:
      'Columnar OLAP MergeTree active part fragmentation, background compaction backlog MB & too-many-parts insert-throttle card with $param table selection and actionParam batch-coalesce trigger.',
    examples: [
      {
        title: 'OLAP MergeTree Active Part Compaction & Insert Throttle',
        param: '$selectedMergeTreeTableId',
        actionLabel: 'Coalesce Micro-Batches',
        actionParam: '$coalesceMergePartsAction',
        tables: [
          {
            id: 'ch-1',
            tableName: 'otel.traces_distributed_local',
            activeParts: 294,
            throttleThresholdParts: 300,
            mergeBacklogMb: 18420,
            posture: 'insert-throttled',
          },
          {
            id: 'ch-2',
            tableName: 'billing.usage_hourly_agg',
            activeParts: 28,
            throttleThresholdParts: 300,
            mergeBacklogMb: 340,
            posture: 'compaction-optimal',
          },
        ],
      },
    ],
  },
  {
    type: 'temporal-workflow-dlq-card',
    dataKind: 'none',
    propsSchema: temporalWorkflowDlqCardPropsSchema,
    description:
      'Durable workflow engine task-queue stuck executions, non-deterministic history replay mismatches & DLQ poison-pill card with $param queue selection and actionParam versioned-patch reset trigger.',
    examples: [
      {
        title: 'Durable Workflow Replay Determinism & DLQ Health',
        param: '$selectedWorkflowQueueId',
        actionLabel: 'Reset NonDet Histories',
        actionParam: '$resetWorkflowQueueAction',
        queues: [
          {
            id: 'tq-1',
            taskQueue: 'tq-order-fulfillment-v3',
            stuckWorkflows: 0,
            nonDetErrors: 0,
            dlqTasks: 0,
            posture: 'deterministic-clean',
          },
          {
            id: 'tq-2',
            taskQueue: 'tq-kyc-verification-prod',
            stuckWorkflows: 19,
            nonDetErrors: 7,
            dlqTasks: 12,
            posture: 'nondet-replay-poison',
          },
        ],
      },
    ],
  },
];
