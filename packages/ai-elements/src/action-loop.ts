import {
  auditWithProvider,
  type AuditDraft,
  type AuditLogTransport,
} from '@svadmin/core/audit';
import type {
  AccessControlProvider,
  BaseRecord,
  DataProvider,
  Filter,
  Sort,
} from '@svadmin/core';

/**
 * 生成式 UI（Surface / AI 卡片）到 `DataProvider` + `AccessControlProvider` + 确认门禁 + `AuditLogProvider`
 * 的受控交互闭环桥接器。
 *
 * 严格遵守 SVAdmin Vibe Coding 第 4 定律（DataProvider Isolation）：
 * - 绝不裸调 `fetch`；
 * - 每次读取与写入都执行 `AccessControlProvider.can` 预检（后端仍为最终授权边界）；
 * - 任何写操作（create / update / delete）默认必须经过显式人工确认回调（`confirmMutation`），其中 `delete` 不可跳过确认；
 * - 所有写入结果自动写入结构化审计日志。
 */
export type GenerativeAdminOperation =
  | {
    readonly kind: 'list';
    readonly resource: string;
    readonly page?: number;
    readonly pageSize?: number;
    readonly sorters?: readonly Sort[];
    readonly filters?: readonly Filter[];
  }
  | {
    readonly kind: 'one';
    readonly resource: string;
    readonly id: string | number;
  }
  | {
    readonly kind: 'create';
    readonly resource: string;
    readonly variables: Record<string, unknown>;
  }
  | {
    readonly kind: 'update';
    readonly resource: string;
    readonly id: string | number;
    readonly variables: Record<string, unknown>;
    readonly previousData?: Record<string, unknown>;
  }
  | {
    readonly kind: 'delete';
    readonly resource: string;
    readonly id: string | number;
    readonly previousData?: Record<string, unknown>;
  };

export interface GenerativeActionOrigin {
  readonly surfaceId?: string;
  readonly widgetId?: string;
  readonly threadId?: string;
  readonly userId?: string;
  readonly tenantId?: string | number;
  readonly requestId?: string;
  readonly traceId?: string;
}

export type GenerativeActionOutcome<TData = unknown> =
  | { readonly ok: true; readonly status: 'executed'; readonly data: TData; readonly total?: number }
  | { readonly ok: false; readonly status: 'denied'; readonly reason: string }
  | { readonly ok: false; readonly status: 'rejected_by_user'; readonly reason: string }
  | { readonly ok: false; readonly status: 'failed'; readonly error: string };

export interface AdminSurfaceActionBridgeOptions {
  readonly dataProvider: DataProvider;
  /** 允许通过生成式交互访问的资源白名单；空数组表示拒绝一切操作。 */
  readonly allowedResources: readonly string[];
  readonly accessControlProvider?: Pick<AccessControlProvider, 'can'> | null;
  readonly auditLogProvider?: AuditLogTransport | null;
  /**
   * 写操作的人工确认门禁回调。
   * 若未配置该回调，所有写操作（create / update / delete）默认全部失败关闭（拒绝静默执行）。
   */
  readonly confirmMutation?: (proposal: {
    readonly operation: Extract<GenerativeAdminOperation, { kind: 'create' | 'update' | 'delete' }>;
    readonly origin: GenerativeActionOrigin;
  }) => boolean | Promise<boolean>;
  /** 是否允许对非删除写操作（create / update）显式关闭确认；`delete` 永远强制要求 `confirmMutation`。 */
  readonly requireApprovalForCreateUpdate?: boolean;
  /** 自定义审计旁路监听（便于同步刷新 TanStack Query 缓存或通知栏）。 */
  readonly onAuditedMutation?: (draft: AuditDraft) => void;
}

const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function sanitizeVariables(variables: Record<string, unknown>): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(variables)) {
    if (UNSAFE_KEYS.has(key)) continue;
    clean[key] = value;
  }
  return clean;
}

function mapKindToAcAction(kind: GenerativeAdminOperation['kind']): 'list' | 'show' | 'create' | 'edit' | 'delete' {
  switch (kind) {
    case 'list':
      return 'list';
    case 'one':
      return 'show';
    case 'create':
      return 'create';
    case 'update':
      return 'edit';
    case 'delete':
      return 'delete';
  }
}

export interface AdminSurfaceActionBridge {
  execute(
    operation: GenerativeAdminOperation,
    origin?: GenerativeActionOrigin,
  ): Promise<GenerativeActionOutcome>;
  /**
   * 将 `@svadmin/surface` 发出的只读 `select-record` 交互格式化为下一轮对话的安全上下文消息，
   * 不触发任何数据库变更。
   */
  formatRecordFollowUp(
    event: {
      readonly surfaceId: string;
      readonly widgetId: string;
      readonly sourceId?: string;
      readonly record: Record<string, unknown>;
    },
    promptPrefix?: string,
  ): string;
}

export function createAdminSurfaceActionBridge(
  options: AdminSurfaceActionBridgeOptions,
): AdminSurfaceActionBridge {
  const allowed = new Set(options.allowedResources);
  const requireCreateUpdateApproval = options.requireApprovalForCreateUpdate ?? true;

  function emitAudit(
    action: 'create' | 'update' | 'delete',
    resource: string,
    outcome: 'success' | 'failure',
    origin: GenerativeActionOrigin,
    extra: {
      recordId?: string | number;
      data?: Record<string, unknown>;
      previousData?: Record<string, unknown>;
      reason?: string;
    } = {},
  ): void {
    const draft: AuditDraft = {
      action,
      resource,
      outcome,
      ...(extra.recordId !== undefined ? { recordId: extra.recordId } : {}),
      ...(extra.data !== undefined ? { data: extra.data } : {}),
      ...(extra.previousData !== undefined ? { previousData: extra.previousData } : {}),
      ...(origin.userId !== undefined ? { userId: origin.userId } : {}),
      ...(origin.tenantId !== undefined ? { tenantId: origin.tenantId } : {}),
      ...(origin.requestId !== undefined ? { requestId: origin.requestId } : {}),
      ...(origin.traceId !== undefined ? { traceId: origin.traceId } : {}),
      meta: {
        source: 'generative_surface_action',
        ...(origin.surfaceId ? { surfaceId: origin.surfaceId } : {}),
        ...(origin.widgetId ? { widgetId: origin.widgetId } : {}),
        ...(origin.threadId ? { threadId: origin.threadId } : {}),
        ...(extra.reason ? { reason: extra.reason } : {}),
      },
    };
    auditWithProvider(draft, options.auditLogProvider);
    options.onAuditedMutation?.(draft);
  }

  return {
    async execute(
      operation: GenerativeAdminOperation,
      origin: GenerativeActionOrigin = {},
    ): Promise<GenerativeActionOutcome> {
      if (!allowed.has(operation.resource)) {
        return {
          ok: false,
          status: 'denied',
          reason: `Resource "${operation.resource}" is not in allowedResources`,
        };
      }

      if (options.accessControlProvider) {
        const acAction = mapKindToAcAction(operation.kind);
        const targetId = 'id' in operation ? operation.id : undefined;
        try {
          const decision = await options.accessControlProvider.can({
            resource: operation.resource,
            action: acAction,
            ...(targetId !== undefined ? { params: { id: targetId } } : {}),
          });
          if (!decision.can) {
            return {
              ok: false,
              status: 'denied',
              reason: decision.reason ?? `Permission denied for ${acAction} on ${operation.resource}`,
            };
          }
        } catch (err) {
          return {
            ok: false,
            status: 'denied',
            reason: err instanceof Error ? err.message : 'Access control check failed',
          };
        }
      }

      if (operation.kind === 'list') {
        try {
          const page = Math.max(1, Math.trunc(operation.page ?? 1));
          const pageSize = Math.max(1, Math.min(100, Math.trunc(operation.pageSize ?? 10)));
          const result = await options.dataProvider.getList({
            resource: operation.resource,
            pagination: { current: page, pageSize },
            ...(operation.sorters ? { sorters: [...operation.sorters] } : {}),
            ...(operation.filters ? { filters: [...operation.filters] } : {}),
          });
          return { ok: true, status: 'executed', data: result.data, total: result.total };
        } catch (err) {
          return {
            ok: false,
            status: 'failed',
            error: err instanceof Error ? err.message : 'DataProvider.getList failed',
          };
        }
      }

      if (operation.kind === 'one') {
        try {
          const result = await options.dataProvider.getOne({
            resource: operation.resource,
            id: operation.id,
          });
          return { ok: true, status: 'executed', data: result.data };
        } catch (err) {
          return {
            ok: false,
            status: 'failed',
            error: err instanceof Error ? err.message : 'DataProvider.getOne failed',
          };
        }
      }

      // 写操作分支：delete 永远强制要求人工确认；create/update 默认要求人工确认
      const needsConfirm = operation.kind === 'delete' || requireCreateUpdateApproval;
      if (needsConfirm) {
        if (!options.confirmMutation) {
          return {
            ok: false,
            status: 'rejected_by_user',
            reason: 'Mutation requires an explicit confirmMutation approval handler',
          };
        }
        const approved = await options.confirmMutation({ operation, origin });
        if (!approved) {
          return {
            ok: false,
            status: 'rejected_by_user',
            reason: 'User declined the proposed mutation',
          };
        }
      }

      try {
        if (operation.kind === 'create') {
          const variables = sanitizeVariables(operation.variables);
          const created = await options.dataProvider.create({
            resource: operation.resource,
            variables,
          });
          const recordId = (created.data as BaseRecord | undefined)?.['id'];
          emitAudit('create', operation.resource, 'success', origin, {
            ...(typeof recordId === 'string' || typeof recordId === 'number' ? { recordId } : {}),
            data: variables,
          });
          return { ok: true, status: 'executed', data: created.data };
        }

        if (operation.kind === 'update') {
          const variables = sanitizeVariables(operation.variables);
          const updated = await options.dataProvider.update({
            resource: operation.resource,
            id: operation.id,
            variables,
          });
          emitAudit('update', operation.resource, 'success', origin, {
            recordId: operation.id,
            data: variables,
            ...(operation.previousData ? { previousData: sanitizeVariables(operation.previousData) } : {}),
          });
          return { ok: true, status: 'executed', data: updated.data };
        }

        const deleted = await options.dataProvider.deleteOne({
          resource: operation.resource,
          id: operation.id,
        });
        emitAudit('delete', operation.resource, 'success', origin, {
          recordId: operation.id,
          ...(operation.previousData ? { previousData: sanitizeVariables(operation.previousData) } : {}),
        });
        return { ok: true, status: 'executed', data: deleted.data };
      } catch (err) {
        const message = err instanceof Error ? err.message : 'DataProvider mutation failed';
        emitAudit(
          operation.kind,
          operation.resource,
          'failure',
          origin,
          {
            ...('id' in operation ? { recordId: operation.id } : {}),
            reason: message,
          },
        );
        return { ok: false, status: 'failed', error: message };
      }
    },

    formatRecordFollowUp(event, promptPrefix = 'Inspect selected record') {
      const safeRecord = sanitizeVariables(event.record);
      const sourcePart = event.sourceId ? ` (source: ${event.sourceId})` : '';
      return `${promptPrefix} from ${event.surfaceId}/${event.widgetId}${sourcePart}: ${JSON.stringify(safeRecord)}`;
    },
  };
}
