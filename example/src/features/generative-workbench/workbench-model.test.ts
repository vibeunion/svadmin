import { describe, expect, test } from 'bun:test';
import { defaultSurfaceDefinitions } from '@svadmin/surface/workflows';
import { createResources } from '../../resources';
import {
  buildWorkbenchSystemPromptPreview,
  createWorkbenchDiagnosticsState,
  evaluateDslLinesUpTo,
  evaluateProposalRepair,
  getNoisyJsonProposalSample,
  getProgressiveDslLines,
  getUnauthorizedProbeDsl,
  resolveWorkbenchPolicyContext,
} from './workbench-model';

describe('generative-workbench end-to-end pipeline', () => {
  const resources = createResources('en');

  test('chains RBAC policy derivation, surface-dsl/v1 progressive skeletons, proposal repair, and DevTools self-healing', async () => {
    // 1. ops_manager: 允许 products / sales_orders / users（屏蔽 users.email），排除 permissions
    const opsCtx = await resolveWorkbenchPolicyContext(resources, 'ops_manager');
    expect(Object.keys(opsCtx.policy.resources).sort()).toEqual(['products', 'sales_orders', 'users']);
    expect(opsCtx.authorized.excludedResources).toContain('permissions');
    expect(opsCtx.policy.resources['users']?.readFields).not.toContain('email');
    expect(opsCtx.contextPrompt).toContain('sales_orders');
    expect(opsCtx.contextPrompt).not.toContain('email');

    const sysPrompt = buildWorkbenchSystemPromptPreview(
      'Build an operations board',
      defaultSurfaceDefinitions,
      opsCtx.policy,
      opsCtx.contextPrompt,
    );
    expect(sysPrompt).toContain('surface-dsl/v1');

    // 2. 渐进流式 DSL：第 1 行先产出 4 个未决骨架插槽，跑完全部行后落定为 4 个真实受控组件
    const diag = createWorkbenchDiagnosticsState('test-trace');
    const lines = getProgressiveDslLines('ops_manager');

    const step1 = evaluateDslLinesUpTo({
      lines,
      count: 1,
      catalog: defaultSurfaceDefinitions,
      policy: opsCtx.policy,
      collector: diag.collector,
    });
    expect(step1.complete).toBe(false);
    expect(step1.pendingWidgets).toHaveLength(4);
    expect(step1.preview?.widgets).toEqual([]);

    const stepFinal = evaluateDslLinesUpTo({
      lines,
      count: lines.length,
      catalog: defaultSurfaceDefinitions,
      policy: opsCtx.policy,
      collector: diag.collector,
    });
    expect(stepFinal.complete).toBe(true);
    expect(stepFinal.pendingWidgets).toEqual([]);
    expect(stepFinal.preview?.widgets).toHaveLength(4);

    // 3. 瑕疵 JSON 本地确定性修复并写入 info 级修复轨迹
    const repaired = evaluateProposalRepair({
      rawInput: getNoisyJsonProposalSample(),
      catalog: defaultSurfaceDefinitions,
      policy: opsCtx.policy,
      collector: diag.collector,
    });
    expect(repaired.ok).toBe(true);
    expect(repaired.repairs.length).toBeGreaterThan(0);
    expect(repaired.spec?.dataSources[0]).toMatchObject({ pageSize: 25 });

    // 4. 越权探针（读取被屏蔽的 users.email）失败关闭并触发 PERMISSION_DENIED 自愈提示词
    const probeLines = getUnauthorizedProbeDsl('ops_manager').split('\n');
    const blocked = evaluateDslLinesUpTo({
      lines: probeLines,
      count: probeLines.length,
      catalog: defaultSurfaceDefinitions,
      policy: opsCtx.policy,
      collector: diag.collector,
    });
    expect(blocked.errorMessage).toContain('field_denied');

    const snap = diag.readDiagnostics();
    expect(snap.selfHealing.hasErrors).toBe(true);
    expect(snap.selfHealing.issues[0]?.category).toBe('PERMISSION_DENIED');
    expect(snap.selfHealing.agentPrompt).toContain('deriveAuthorizedSurfacePolicy()');

    // 5. warehouse_auditor 进一步收窄：仅剩 products（maxPageSize=12，allowGetOne=false）
    const auditorCtx = await resolveWorkbenchPolicyContext(resources, 'warehouse_auditor');
    expect(Object.keys(auditorCtx.policy.resources)).toEqual(['products']);
    expect(auditorCtx.policy.resources['products']?.maxPageSize).toBe(12);
    expect(auditorCtx.policy.resources['products']?.allowGetOne).toBe(false);
  });
});
