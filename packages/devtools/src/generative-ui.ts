import type {
  DevtoolsDiagnostic,
  DevtoolsLocation,
  DevtoolsSource,
  DevtoolsTraceContext,
} from '@svadmin/devtools-contract';
import type { DevtoolsCollector, SelfHealingIssue } from './index';

/**
 * 生成式后台 UI（Surface / DSL / 提案修复）结构化诊断与可观测性采集。
 *
 * 将校验拦截、权限拒绝、未知组件幻觉与确定性本地修复动作转化为标准 `DevtoolsDiagnostic`，
 * 直接融入 `DevtoolsCollector` 与 `buildSelfHealingReport` 闭环，无需任何外部云端遥测接收端。
 */
export interface GenerativeUIValidationIssueLike {
  readonly code: string;
  readonly path: string;
  readonly message: string;
  readonly widgetId?: string;
  readonly sourceId?: string;
}

export interface GenerativeUIRepairActionLike {
  readonly code: string;
  readonly path: string;
  readonly detail: string;
}

export interface CaptureGenerativeUIDiagnosticOptions extends DevtoolsTraceContext {
  readonly source?: DevtoolsSource;
  readonly surfaceId?: string;
  readonly resource?: string;
  readonly format?: 'surface-json' | 'surface-dsl' | 'ag-ui' | 'mcp-apps';
  readonly location?: DevtoolsLocation;
  readonly collector?: DevtoolsCollector;
}

function classifyGenerativeIssue(code: string): {
  category: SelfHealingIssue['category'];
  diagnosticCode: string;
  suggestedAction: string;
} {
  if (code === 'resource_denied' || code === 'field_denied' || code === 'access_denied') {
    return {
      category: 'PERMISSION_DENIED',
      diagnosticCode: `surface.${code}`,
      suggestedAction:
        'Regenerate the Surface prompt using deriveAuthorizedSurfacePolicy() so unauthorized resources and fields are excluded before generation.',
    };
  }
  if (
    code === 'unknown_widget_type' ||
    code === 'invalid_widget_props' ||
    code === 'invalid_binding_pointer' ||
    code === 'unknown_data_source' ||
    code === 'catalog_version_mismatch' ||
    code === 'unsupported_schema_version' ||
    code === 'duplicate_id'
  ) {
    return {
      category: 'SCHEMA_MISMATCH',
      diagnosticCode: `surface.${code}`,
      suggestedAction:
        'Ensure the model prompt uses the active SurfaceCatalog manifest and valid source/widget bindings.',
    };
  }
  if (code === 'provider_failed') {
    return {
      category: 'NETWORK_ERROR',
      diagnosticCode: 'surface.provider_failed',
      suggestedAction: 'Check DataProvider availability and resource query endpoint health.',
    };
  }
  return {
    category: 'RUNTIME_EXCEPTION',
    diagnosticCode: `surface.${code || 'invalid'}`,
    suggestedAction:
      'Pass the raw proposal through repairSurfaceProposal() or inspect the malformed Surface DSL/JSON payload.',
  };
}

/** 将生成式 UI 校验问题列表转换为标准 `DevtoolsDiagnostic[]`，并可选同步写入 `DevtoolsCollector`。 */
export function captureGenerativeUIIssues(
  issues: readonly GenerativeUIValidationIssueLike[],
  options: CaptureGenerativeUIDiagnosticOptions = {},
): DevtoolsDiagnostic[] {
  const source = options.source ?? 'frontend';
  const diagnostics = issues.map((issue): DevtoolsDiagnostic => {
    const classified = classifyGenerativeIssue(issue.code);
    const pathSuffix = issue.path ? ` at ${issue.path}` : '';
    const diagnostic: DevtoolsDiagnostic = {
      code: classified.diagnosticCode,
      source,
      severity: 'error',
      message: `${issue.message}${pathSuffix}`,
      ...(options.traceId !== undefined ? { traceId: options.traceId } : {}),
      ...(options.requestId !== undefined ? { requestId: options.requestId } : {}),
      ...(options.correlationId !== undefined ? { correlationId: options.correlationId } : {}),
      ...(options.location !== undefined ? { location: options.location } : {}),
      fix: {
        kind: classified.category,
        safe: false,
        input: {
          suggestedAction: classified.suggestedAction,
          issueCode: issue.code,
          path: issue.path,
          ...(options.surfaceId ? { surfaceId: options.surfaceId } : {}),
          ...(options.resource ? { resource: options.resource } : {}),
          ...(options.format ? { format: options.format } : {}),
          ...(issue.widgetId ? { widgetId: issue.widgetId } : {}),
          ...(issue.sourceId ? { sourceId: issue.sourceId } : {}),
        },
      },
    };
    if (options.collector) {
      options.collector.recordDiagnostic(diagnostic);
      options.collector.recordEvent({ type: 'diagnostic.emitted', diagnostic });
    }
    return diagnostic;
  });
  return diagnostics;
}

/** 记录本地确定性修复器（`repairSurfaceProposal`）自动执行的修正明细（severity = warning / info）。 */
export function captureGenerativeUIRepairs(
  repairs: readonly GenerativeUIRepairActionLike[],
  options: CaptureGenerativeUIDiagnosticOptions & { readonly accepted?: boolean } = {},
): DevtoolsDiagnostic | null {
  if (repairs.length === 0) return null;
  const diagnostic: DevtoolsDiagnostic = {
    code: 'surface.proposal_repaired',
    source: options.source ?? 'frontend',
    severity: options.accepted === false ? 'warning' : 'info',
    message: `Applied ${repairs.length} deterministic Surface repair(s): ${repairs.map((r) => r.code).join(', ')}`,
    ...(options.traceId !== undefined ? { traceId: options.traceId } : {}),
    ...(options.requestId !== undefined ? { requestId: options.requestId } : {}),
    ...(options.correlationId !== undefined ? { correlationId: options.correlationId } : {}),
    ...(options.location !== undefined ? { location: options.location } : {}),
    fix: {
      kind: 'SCHEMA_MISMATCH',
      safe: true,
      input: {
        repairCount: repairs.length,
        repairCodes: repairs.map((item) => item.code),
        repairPaths: repairs.map((item) => item.path),
        ...(options.surfaceId ? { surfaceId: options.surfaceId } : {}),
        ...(options.format ? { format: options.format } : {}),
      },
    },
  };
  if (options.collector) {
    options.collector.recordDiagnostic(diagnostic);
    options.collector.recordEvent({ type: 'diagnostic.emitted', diagnostic });
  }
  return diagnostic;
}
