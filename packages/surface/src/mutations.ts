/**
 * 受 `SurfacePolicy` 显式写白名单与可选 HITL 审批约束的 `SurfaceFormWidget` -> `DataProvider` 写回执行器。
 *
 * 安全铁律（Fail-Closed）：
 * 1. 未在 `policy.resources[resource].mutations[operation]` 显式授权的资源或操作一律拒绝（`mutation_denied`）；
 * 2. 提交载荷中任何不在 `allowedFields` 白名单内的字段或原型污染键一律拒绝（`field_denied`）；
 * 3. 若配置了 TypeBox `schema`，必须通过 `Value.Check(schema, payload)` 强类型校验（`validation_failed`）；
 * 4. 若 `requireApproval === true`，必须等待可信宿主 `onRequestApproval` 人工放行（支持审批前改参并二次校验），
 *    未提供审批回调或被拒绝时绝不触发 `DataProvider.create/update`。
 */
import { validateLiteJsonSchema } from './json-schema-lite.js';
import type {
  JsonObject,
  SurfaceDataProvider,
  SurfacePolicy,
  SurfaceResourceMutationOperation,
} from './types.js';

const UNSAFE_MUTATION_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export interface SurfaceMutationBinding {
  readonly resource: string;
  readonly operation: SurfaceResourceMutationOperation;
  readonly recordId?: string | number;
}

export type SurfaceMutationApprovalDecision =
  | { readonly approved: true; readonly editedValues?: JsonObject }
  | { readonly approved: false; readonly reason?: string };

export interface SurfaceMutationApprovalRequest {
  readonly surfaceId: string;
  readonly widgetId: string;
  readonly resource: string;
  readonly operation: SurfaceResourceMutationOperation;
  readonly recordId?: string | number;
  readonly values: JsonObject;
}

export type SurfaceMutationErrorCode =
  | 'mutation_denied'
  | 'field_denied'
  | 'validation_failed'
  | 'approval_required'
  | 'approval_rejected'
  | 'missing_record_id'
  | 'provider_unavailable'
  | 'provider_failed';

export type SurfaceMutationResult =
  | {
      readonly ok: true;
      readonly resource: string;
      readonly operation: SurfaceResourceMutationOperation;
      readonly appliedValues: JsonObject;
      readonly data: unknown;
    }
  | {
      readonly ok: false;
      readonly code: SurfaceMutationErrorCode;
      readonly message: string;
      readonly deniedField?: string;
    };

export interface ExecuteSurfaceMutationOptions {
  readonly surfaceId: string;
  readonly widgetId: string;
  readonly binding: SurfaceMutationBinding;
  readonly values: JsonObject;
  readonly policy: SurfacePolicy;
  readonly dataProvider: SurfaceDataProvider | undefined;
  readonly onRequestApproval?: (
    request: SurfaceMutationApprovalRequest,
  ) => SurfaceMutationApprovalDecision | Promise<SurfaceMutationApprovalDecision>;
}

function validateAllowedPayload(
  candidate: JsonObject,
  allowedSet: ReadonlySet<string>,
): { readonly ok: true; readonly clean: JsonObject } | { readonly ok: false; readonly badField: string } {
  const clean: Record<string, JsonObject[string]> = {};
  for (const [key, val] of Object.entries(candidate)) {
    if (UNSAFE_MUTATION_KEYS.has(key) || !allowedSet.has(key)) {
      return { ok: false, badField: key };
    }
    clean[key] = val;
  }
  return { ok: true, clean };
}

export async function executeSurfaceMutation(
  options: ExecuteSurfaceMutationOptions,
): Promise<SurfaceMutationResult> {
  const { surfaceId, widgetId, binding, values, policy, dataProvider, onRequestApproval } = options;
  const resourcePolicy = Object.hasOwn(policy.resources, binding.resource)
    ? policy.resources[binding.resource]
    : undefined;
  const rule = resourcePolicy?.mutations?.[binding.operation];
  if (!resourcePolicy || !rule) {
    return {
      ok: false,
      code: 'mutation_denied',
      message: `Mutation "${binding.operation}" on resource "${binding.resource}" is not permitted by SurfacePolicy`,
    };
  }

  if (binding.operation === 'update' && (binding.recordId === undefined || binding.recordId === '')) {
    return {
      ok: false,
      code: 'missing_record_id',
      message: `Update mutation on "${binding.resource}" requires a target recordId`,
    };
  }

  const allowedSet = new Set(rule.allowedFields);
  const initialCheck = validateAllowedPayload(values, allowedSet);
  if (!initialCheck.ok) {
    return {
      ok: false,
      code: 'field_denied',
      deniedField: initialCheck.badField,
      message: `Field "${initialCheck.badField}" is not in allowedFields for ${binding.resource}.${binding.operation}`,
    };
  }

  let effectiveValues: JsonObject = initialCheck.clean;
  const ruleSchemaIssues = rule.schema ? validateLiteJsonSchema(rule.schema, effectiveValues) : [];
  if (ruleSchemaIssues.length > 0) {
    const firstIssue = ruleSchemaIssues[0];
    return {
      ok: false,
      code: 'validation_failed',
      message: firstIssue
        ? `Schema check failed at ${firstIssue.instancePath || '/'}: ${firstIssue.message}`
        : 'Payload failed SurfacePolicy mutation schema validation',
    };
  }

  if (rule.requireApproval) {
    if (!onRequestApproval) {
      return {
        ok: false,
        code: 'approval_required',
        message: `Mutation ${binding.resource}.${binding.operation} requires operator approval`,
      };
    }
    const decision = await onRequestApproval({
      surfaceId,
      widgetId,
      resource: binding.resource,
      operation: binding.operation,
      ...(binding.recordId !== undefined ? { recordId: binding.recordId } : {}),
      values: effectiveValues,
    });
    if (!decision.approved) {
      return {
        ok: false,
        code: 'approval_rejected',
        message: decision.reason ?? 'Mutation rejected by operator',
      };
    }
    if (decision.editedValues !== undefined) {
      const recheck = validateAllowedPayload(decision.editedValues, allowedSet);
      if (!recheck.ok) {
        return {
          ok: false,
          code: 'field_denied',
          deniedField: recheck.badField,
          message: `Edited field "${recheck.badField}" is not in allowedFields for ${binding.resource}.${binding.operation}`,
        };
      }
      if (rule.schema && validateLiteJsonSchema(rule.schema, recheck.clean).length > 0) {
        return {
          ok: false,
          code: 'validation_failed',
          message: 'Edited approval payload failed SurfacePolicy mutation schema validation',
        };
      }
      effectiveValues = recheck.clean;
    }
  }

  if (!dataProvider) {
    return {
      ok: false,
      code: 'provider_unavailable',
      message: 'SurfaceDataProvider is not available for mutation execution',
    };
  }

  try {
    if (binding.operation === 'create') {
      if (typeof dataProvider.create !== 'function') {
        return {
          ok: false,
          code: 'provider_unavailable',
          message: 'DataProvider does not implement create()',
        };
      }
      const res = await dataProvider.create({
        resource: binding.resource,
        variables: effectiveValues as Record<string, unknown>,
      });
      return {
        ok: true,
        resource: binding.resource,
        operation: 'create',
        appliedValues: effectiveValues,
        data: res.data,
      };
    }

    if (typeof dataProvider.update !== 'function') {
      return {
        ok: false,
        code: 'provider_unavailable',
        message: 'DataProvider does not implement update()',
      };
    }
    const res = await dataProvider.update({
      resource: binding.resource,
      id: binding.recordId as string | number,
      variables: effectiveValues as Record<string, unknown>,
    });
    return {
      ok: true,
      resource: binding.resource,
      operation: 'update',
      appliedValues: effectiveValues,
      data: res.data,
    };
  } catch (err) {
    return {
      ok: false,
      code: 'provider_failed',
      message: err instanceof Error ? err.message : 'DataProvider mutation failed',
    };
  }
}
