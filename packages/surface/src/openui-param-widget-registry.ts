/**
 * Shared single-source-of-truth registry of in-canvas `$param` and `actionParam` bound
 * OpenUI Surface widget types used by `openui-streaming.ts` and `SurfaceRenderer.svelte`.
 */

import type { SurfaceWidget } from './types.js';

export const ACTION_PARAM_WIDGET_TYPES: ReadonlySet<string> = new Set<string>([
  'alert-banner',
  'command-snippet',
  'property-card',
  'slo-burn-card',
  'quota-usage-card',
  'anomaly-alert-card',
  'sla-countdown-card',
  'rate-limit-gauge',
  'incident-postmortem-card',
  'secret-rotation-card',
  'cron-job-schedule-card',
  'backup-snapshot-table',
  'connection-pool-gauge',
  'cdn-cache-analytics-card',
]);

export const PARAM_BOUND_WIDGET_TYPES: ReadonlySet<string> = new Set<string>([
  'segmented-filter',
  'filter-pills',
  'ranked-list',
  'tag-group',
  'checklist-card',
  'step-tracker',
  'search-box',
  'toggle-card',
  'tree-outline',
  'range-filter',
  'select-filter',
  'log-stream',
  'multi-select-filter',
  'approval-gate',
  'runbook-step-list',
  'trace-span-waterfall',
  'decision-matrix-card',
  'date-preset-bar',
  'filter-chip-bar',
  'cohort-heatmap-card',
  'dependency-graph-card',
  'check-card-group',
  'pivot-cross-tab',
  'cascader-path-bar',
  'gantt-milestone-track',
  'transfer-bucket-card',
  'diff-stat-summary',
  'permission-matrix-card',
  'breadcrumb-bar',
  'schema-field-table',
  'release-rollout-card',
  'cost-breakdown-card',
  'timeline-feed',
  'audit-diff-card',
  'environment-matrix',
  'kanban-swimlane',
  'feature-flag-table',
  'api-endpoint-catalog',
  'webhook-delivery-table',
  'queue-backlog-card',
  'compliance-control-table',
  'certificate-expiry-table',
  'migration-history-table',
  'risk-matrix-card',
  'tenant-isolation-card',
  'dns-record-table',
  'ab-experiment-card',
  'sso-federation-card',
  'replication-topology-table',
  'finops-anomaly-card',
  'k8s-workload-card',
  'data-lineage-card',
  'row-level-policy-table',
]);

export function widgetHasIntrinsicSubmitParam(widget: SurfaceWidget): boolean {
  const p = widget.props as Record<string, unknown>;
  if (
    PARAM_BOUND_WIDGET_TYPES.has(widget.type) &&
    typeof p['param'] === 'string' &&
    p['param'].length > 0
  ) {
    return true;
  }
  if (
    (ACTION_PARAM_WIDGET_TYPES.has(widget.type) || widget.type === 'release-rollout-card') &&
    typeof p['actionParam'] === 'string' &&
    p['actionParam'].length > 0
  ) {
    return true;
  }
  if (
    widget.type === 'empty-placeholder' &&
    typeof p['resetParam'] === 'string' &&
    p['resetParam'].length > 0
  ) {
    return true;
  }
  if (widget.type === 'action-bar' && Array.isArray(p['actions']) && p['actions'].length > 0) {
    return true;
  }
  return false;
}
