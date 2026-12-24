/**
 * Horizon-29: Pure-Tailwind Generative In-Canvas GanttMilestoneTrack, TransferBucketCard,
 * DiffStatSummary, and PermissionMatrixCard Surface Widgets.
 */

import { Type, type Static } from 'typebox';
import type { SurfaceWidgetDefinition } from './types.js';

const paramRefSchema = Type.String({
  minLength: 1,
  maxLength: 65,
  pattern: '^\\$?[A-Za-z_][A-Za-z0-9_-]*$',
});

export const ganttTaskStatusSchema = Type.Union([
  Type.Literal('completed'),
  Type.Literal('on-track'),
  Type.Literal('at-risk'),
  Type.Literal('delayed'),
]);

export const ganttTaskItemSchema = Type.Object(
  {
    id: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    startDay: Type.Number({ minimum: 0 }),
    durationDays: Type.Number({ minimum: 0 }),
    progressPercent: Type.Optional(Type.Number({ minimum: 0, maximum: 100 })),
    status: Type.Optional(ganttTaskStatusSchema),
    owner: Type.Optional(Type.String({ maxLength: 48 })),
    milestone: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const ganttMilestoneTrackPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    horizonDays: Type.Optional(Type.Number({ minimum: 1 })),
    unitLabel: Type.Optional(Type.String({ maxLength: 16 })),
    param: Type.Optional(paramRefSchema),
    tasks: Type.Array(ganttTaskItemSchema, { minItems: 1, maxItems: 20 }),
  },
  { additionalProperties: false },
);

export const transferBucketItemSchema = Type.Object(
  {
    key: Type.String({ minLength: 1, maxLength: 64 }),
    label: Type.String({ minLength: 1, maxLength: 100 }),
    badge: Type.Optional(Type.String({ maxLength: 32 })),
    disabled: Type.Optional(Type.Boolean()),
  },
  { additionalProperties: false },
);

export const transferBucketCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    param: paramRefSchema,
    sourceTitle: Type.Optional(Type.String({ maxLength: 48 })),
    targetTitle: Type.Optional(Type.String({ maxLength: 48 })),
    defaultTargetKeys: Type.Optional(
      Type.Array(Type.String({ minLength: 1, maxLength: 64 }), { maxItems: 32 }),
    ),
    items: Type.Array(transferBucketItemSchema, { minItems: 1, maxItems: 32 }),
  },
  { additionalProperties: false },
);

export const diffStatFileStatusSchema = Type.Union([
  Type.Literal('added'),
  Type.Literal('modified'),
  Type.Literal('deleted'),
  Type.Literal('renamed'),
]);

export const diffStatFileItemSchema = Type.Object(
  {
    path: Type.String({ minLength: 1, maxLength: 180 }),
    additions: Type.Number({ minimum: 0 }),
    deletions: Type.Number({ minimum: 0 }),
    status: Type.Optional(diffStatFileStatusSchema),
  },
  { additionalProperties: false },
);

export const diffStatSummaryPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    baseRef: Type.Optional(Type.String({ maxLength: 64 })),
    headRef: Type.Optional(Type.String({ maxLength: 64 })),
    param: Type.Optional(paramRefSchema),
    files: Type.Array(diffStatFileItemSchema, { minItems: 1, maxItems: 30 }),
  },
  { additionalProperties: false },
);

export const permissionEffectSchema = Type.Union([
  Type.Literal('allow'),
  Type.Literal('deny'),
  Type.Literal('conditional'),
]);

export const permissionMatrixRowSchema = Type.Object(
  {
    roleId: Type.String({ minLength: 1, maxLength: 64 }),
    roleLabel: Type.String({ minLength: 1, maxLength: 80 }),
    grants: Type.Array(permissionEffectSchema, { minItems: 1, maxItems: 12 }),
  },
  { additionalProperties: false },
);

export const permissionMatrixCardPropsSchema = Type.Object(
  {
    title: Type.String({ minLength: 1, maxLength: 120 }),
    scopeLabel: Type.Optional(Type.String({ maxLength: 64 })),
    actions: Type.Array(Type.String({ minLength: 1, maxLength: 32 }), {
      minItems: 1,
      maxItems: 12,
    }),
    rows: Type.Array(permissionMatrixRowSchema, { minItems: 1, maxItems: 20 }),
    param: Type.Optional(paramRefSchema),
  },
  { additionalProperties: false },
);

export type GanttMilestoneTrackWidgetProps = Static<typeof ganttMilestoneTrackPropsSchema>;
export type TransferBucketCardWidgetProps = Static<typeof transferBucketCardPropsSchema>;
export type DiffStatSummaryWidgetProps = Static<typeof diffStatSummaryPropsSchema>;
export type PermissionMatrixCardWidgetProps = Static<typeof permissionMatrixCardPropsSchema>;

export interface ComputedGanttTaskBar {
  readonly id: string;
  readonly label: string;
  readonly startDay: number;
  readonly durationDays: number;
  readonly leftPercent: number;
  readonly widthPercent: number;
  readonly progressPercent: number;
  readonly status: 'completed' | 'on-track' | 'at-risk' | 'delayed';
  readonly owner?: string;
  readonly milestone: boolean;
}

export interface ComputedGanttMilestoneLayout {
  readonly totalDays: number;
  readonly completedCount: number;
  readonly atRiskOrDelayedCount: number;
  readonly bars: readonly ComputedGanttTaskBar[];
}

export function computeGanttMilestoneLayout(
  props: Pick<GanttMilestoneTrackWidgetProps, 'horizonDays' | 'tasks'>,
): ComputedGanttMilestoneLayout {
  let maxEnd = typeof props.horizonDays === 'number' && props.horizonDays > 0 ? props.horizonDays : 1;
  for (const t of props.tasks) {
    const start = Math.max(0, Number.isFinite(t.startDay) ? t.startDay : 0);
    const dur = Math.max(0, Number.isFinite(t.durationDays) ? t.durationDays : 0);
    if (start + dur > maxEnd) maxEnd = start + dur;
  }

  let completedCount = 0;
  let atRiskOrDelayedCount = 0;

  const bars: ComputedGanttTaskBar[] = props.tasks.map((t) => {
    const start = Math.max(0, Number.isFinite(t.startDay) ? t.startDay : 0);
    const dur = Math.max(0, Number.isFinite(t.durationDays) ? t.durationDays : 0);
    const isMilestone = t.milestone === true || dur === 0;
    const status = t.status ?? 'on-track';
    if (status === 'completed') completedCount += 1;
    if (status === 'at-risk' || status === 'delayed') atRiskOrDelayedCount += 1;

    const leftPercent = Number(Math.min(96, (start / maxEnd) * 100).toFixed(1));
    const rawWidth = isMilestone ? 3 : (dur / maxEnd) * 100;
    const widthPercent = Number(
      Math.max(3, Math.min(100 - leftPercent, rawWidth)).toFixed(1),
    );
    const progressPercent =
      typeof t.progressPercent === 'number' && Number.isFinite(t.progressPercent)
        ? Math.max(0, Math.min(100, Math.round(t.progressPercent)))
        : status === 'completed'
          ? 100
          : 0;

    return {
      id: t.id,
      label: t.label,
      startDay: start,
      durationDays: dur,
      leftPercent,
      widthPercent,
      progressPercent,
      status,
      ...(t.owner ? { owner: t.owner } : {}),
      milestone: isMilestone,
    };
  });

  return {
    totalDays: maxEnd,
    completedCount,
    atRiskOrDelayedCount,
    bars,
  };
}

export interface ComputedDiffStatFileEntry {
  readonly path: string;
  readonly additions: number;
  readonly deletions: number;
  readonly status: 'added' | 'modified' | 'deleted' | 'renamed';
  readonly addBlocks: number;
  readonly delBlocks: number;
}

export interface ComputedDiffStatSummary {
  readonly fileCount: number;
  readonly totalAdditions: number;
  readonly totalDeletions: number;
  readonly netDelta: number;
  readonly entries: readonly ComputedDiffStatFileEntry[];
}

export function computeDiffStatSummary(
  files: DiffStatSummaryWidgetProps['files'],
): ComputedDiffStatSummary {
  let totalAdditions = 0;
  let totalDeletions = 0;
  const entries: ComputedDiffStatFileEntry[] = files.map((f) => {
    const add = Math.max(0, Math.trunc(Number.isFinite(f.additions) ? f.additions : 0));
    const del = Math.max(0, Math.trunc(Number.isFinite(f.deletions) ? f.deletions : 0));
    totalAdditions += add;
    totalDeletions += del;
    const sum = add + del;
    const addBlocks = sum === 0 ? 0 : Math.round((add / sum) * 5);
    const delBlocks = sum === 0 ? 0 : 5 - addBlocks;
    const status =
      f.status ?? (del === 0 && add > 0 ? 'added' : add === 0 && del > 0 ? 'deleted' : 'modified');
    return {
      path: f.path,
      additions: add,
      deletions: del,
      status,
      addBlocks,
      delBlocks,
    };
  });

  return {
    fileCount: entries.length,
    totalAdditions,
    totalDeletions,
    netDelta: totalAdditions - totalDeletions,
    entries,
  };
}

export interface ComputedPermissionMatrixSummary {
  readonly allowCount: number;
  readonly conditionalCount: number;
  readonly denyCount: number;
  readonly totalCells: number;
}

export function computePermissionMatrixSummary(
  props: Pick<PermissionMatrixCardWidgetProps, 'actions' | 'rows'>,
): ComputedPermissionMatrixSummary {
  let allowCount = 0;
  let conditionalCount = 0;
  let denyCount = 0;
  for (const row of props.rows) {
    for (let idx = 0; idx < props.actions.length; idx += 1) {
      const effect = row.grants[idx] ?? 'deny';
      if (effect === 'allow') allowCount += 1;
      else if (effect === 'conditional') conditionalCount += 1;
      else denyCount += 1;
    }
  }
  return {
    allowCount,
    conditionalCount,
    denyCount,
    totalCells: allowCount + conditionalCount + denyCount,
  };
}

export const ganttTransferDiffPermissionWidgetDefinitions: readonly SurfaceWidgetDefinition[] = [
  {
    type: 'gantt-milestone-track',
    dataKind: 'none',
    propsSchema: ganttMilestoneTrackPropsSchema,
    description:
      'Project and release Gantt milestone schedule bar track with start/duration spans, progress percentages, completed/on-track/at-risk/delayed badges, and $param task selection.',
    examples: [
      {
        title: 'Q1 Platform Migration Schedule',
        horizonDays: 30,
        unitLabel: 'd',
        param: '$selectedTask',
        tasks: [
          {
            id: 'schema',
            label: 'Schema Dual-Write',
            startDay: 0,
            durationDays: 10,
            progressPercent: 100,
            status: 'completed',
            owner: 'DB Team',
          },
          {
            id: 'cutover',
            label: 'Traffic Cutover',
            startDay: 10,
            durationDays: 12,
            progressPercent: 55,
            status: 'on-track',
            owner: 'SRE',
          },
        ],
      },
    ],
  },
  {
    type: 'transfer-bucket-card',
    dataKind: 'none',
    propsSchema: transferBucketCardPropsSchema,
    description:
      'Dual-bucket source-to-target item assignment and allowlist transfer card synchronized directly to a reactive comma-joined $param.',
    examples: [
      {
        title: 'Canary Region Rollout Targets',
        param: '$assignedRegions',
        sourceTitle: 'Standby Regions',
        targetTitle: 'Active Canary',
        defaultTargetKeys: ['ap-northeast-1'],
        items: [
          { key: 'ap-northeast-1', label: 'Tokyo (ap-northeast-1)', badge: 'Primary' },
          { key: 'eu-central-1', label: 'Frankfurt (eu-central-1)', badge: 'EU' },
          { key: 'us-west-2', label: 'Oregon (us-west-2)', badge: 'US' },
        ],
      },
    ],
  },
  {
    type: 'diff-stat-summary',
    dataKind: 'none',
    propsSchema: diffStatSummaryPropsSchema,
    description:
      'Multi-file pull-request or config migration diff-stat summary card showing total files, +additions/-deletions, 5-block visual diff meter, and $param file drilldown.',
    examples: [
      {
        title: 'Gateway Policy Change Set',
        baseRef: 'main',
        headRef: 'feat/rate-limit-v2',
        param: '$selectedFile',
        files: [
          { path: 'policies/rate-limit.yaml', additions: 48, deletions: 12, status: 'modified' },
          { path: 'policies/canary-allowlist.yaml', additions: 26, deletions: 0, status: 'added' },
        ],
      },
    ],
  },
  {
    type: 'permission-matrix-card',
    dataKind: 'none',
    propsSchema: permissionMatrixCardPropsSchema,
    description:
      'Enterprise RBAC/ABAC role × action permission audit matrix displaying allow/conditional/deny grants with clickable cell $param inspection.',
    examples: [
      {
        title: 'Production Deployment RBAC Matrix',
        scopeLabel: 'prod-cluster',
        param: '$selectedGrant',
        actions: ['read', 'deploy', 'rollback', 'destroy'],
        rows: [
          { roleId: 'sre-lead', roleLabel: 'SRE Lead', grants: ['allow', 'allow', 'allow', 'conditional'] },
          { roleId: 'developer', roleLabel: 'Developer', grants: ['allow', 'conditional', 'deny', 'deny'] },
        ],
      },
    ],
  },
];
