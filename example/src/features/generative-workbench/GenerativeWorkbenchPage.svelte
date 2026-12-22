<script lang="ts">
  import { onDestroy } from 'svelte';
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Badge, Button, ContentPageHeader, ContentPageShell, Textarea } from '@svadmin/ui';
  import { createRichSurfaceCatalog } from '@svadmin/surface/rich';
  import { SurfaceRenderer, defaultSurfaceCatalog } from '@svadmin/surface/svelte';
  import type { SurfaceInteractionEvent, SurfacePendingWidget, SurfaceRepairAction, SurfacePolicy, SurfaceSpec } from '@svadmin/surface';
  import SurfaceCodegenToolbar from '../../components/SurfaceCodegenToolbar.svelte';
  import { buildSurfaceExportBundle } from '../../lib/surfaceCodegenExport.js';
  import type { DevtoolsDiagnostic, SelfHealingReport } from '@svadmin/devtools';
  import WorkbenchSurgicalPanel from './WorkbenchSurgicalPanel.svelte';
  import { buildSurgicalDraftForWidget, dispatchWorkbenchSurgicalDraft } from './workbench-surgical.js';
  import {
    WORKBENCH_ROLES,
    buildWorkbenchSystemPromptPreview,
    createWorkbenchDiagnosticsState,
    evaluateDslLinesUpTo,
    evaluateProposalRepair,
    formatWorkbenchFollowUp,
    getNoisyJsonProposalSample,
    getProgressiveDslLines,
    getUnauthorizedProbeDsl,
    resolveWorkbenchPolicyContext,
    type WorkbenchPresetId,
    type WorkbenchRoleId,
  } from './workbench-model.js';

  const workbenchCatalog = createRichSurfaceCatalog(defaultSurfaceCatalog);
  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale === 'zh-CN');

  const diagStore = createWorkbenchDiagnosticsState('svadmin-gen-workbench');

  let activeRole = $state<WorkbenchRoleId>('ops_manager');
  let activePreset = $state<WorkbenchPresetId>('progressive_dsl');
  let activePolicy = $state<SurfacePolicy>({ resources: {} });
  let excludedResources = $state<readonly string[]>([]);
  let contextPrompt = $state('');
  let systemPromptPreview = $state('');

  let dslSource = $state(getProgressiveDslLines('ops_manager').join('\n'));
  let repairJsonSource = $state(getNoisyJsonProposalSample());
  let consumedLineCount = $state(0);
  let totalLineCount = $state(0);
  let streamingActive = $state(false);

  let currentSpec = $state.raw<SurfaceSpec | null>(null);
  let currentPendingWidgets = $state.raw<readonly SurfacePendingWidget[]>([]);
  let currentRepairs = $state.raw<readonly SurfaceRepairAction[]>([]);
  let statusBanner = $state('');
  let errorBanner = $state('');
  let followUpLog = $state<readonly string[]>([]);
  let workbenchCodegenTab = $state<'svelte' | 'manifest' | 'dsl' | 'json'>('svelte');
  let surgicalInspectMode = $state(true);
  let surgicalSelectedWidgetId = $state<string | null>(null);
  let hasSurgicalMutation = $state(false);

  const workbenchExportBundle = $derived.by(() => {
    if (!currentSpec) return null;
    const useLiveDsl =
      !hasSurgicalMutation &&
      activePreset === 'progressive_dsl' &&
      !errorBanner &&
      currentPendingWidgets.length === 0 &&
      consumedLineCount >= totalLineCount &&
      totalLineCount > 0;
    return buildSurfaceExportBundle({
      spec: currentSpec,
      catalog: workbenchCatalog,
      ...(useLiveDsl ? { dslSourceOverride: dslSource } : {}),
    });
  });

  const workbenchCompiledPreview = $derived.by(() => {
    if (!workbenchExportBundle) return '';
    if (workbenchCodegenTab === 'svelte') return workbenchExportBundle.svelteCode;
    if (workbenchCodegenTab === 'manifest') return workbenchExportBundle.manifestJson.trimEnd();
    if (workbenchCodegenTab === 'dsl') return workbenchExportBundle.dslContent.trimEnd();
    return workbenchExportBundle.jsonContent.trimEnd();
  });

  let diagnostics = $state.raw<readonly DevtoolsDiagnostic[]>([]);
  let selfHealing = $state.raw<SelfHealingReport>({
    hasErrors: false,
    errorCount: 0,
    issues: [],
    agentPrompt: '',
  });

  let streamTimer: ReturnType<typeof setInterval> | undefined;

  function stopStreamTimer(): void {
    if (streamTimer !== undefined) {
      clearInterval(streamTimer);
      streamTimer = undefined;
    }
    streamingActive = false;
  }

  onDestroy(() => stopStreamTimer());

  function syncDiagnosticsView(): void {
    const snap = diagStore.readDiagnostics();
    diagnostics = snap.diagnostics;
    selfHealing = snap.selfHealing;
  }

  function clearDiagnostics(): void {
    diagStore.collector.clear();
    syncDiagnosticsView();
  }

  function nonEmptyLines(text: string): string[] {
    return text
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
  }

  function applyDslStep(targetLineCount: number, policyOverride = activePolicy): void {
    const lines = nonEmptyLines(dslSource);
    totalLineCount = lines.length;
    const step = evaluateDslLinesUpTo({
      lines,
      count: targetLineCount,
      catalog: workbenchCatalog,
      policy: policyOverride,
      collector: diagStore.collector,
    });
    consumedLineCount = step.consumedLines;
    currentRepairs = [];
    hasSurgicalMutation = false;
    if (step.errorMessage) {
      stopStreamTimer();
      currentSpec = null;
      currentPendingWidgets = [];
      errorBanner = step.errorMessage;
      statusBanner = '';
    } else {
      currentSpec = step.preview;
      currentPendingWidgets = step.pendingWidgets;
      errorBanner = '';
      statusBanner = step.complete
        ? (isZh
          ? `流式解析完成（${step.consumedLines}/${step.totalLines} 行），全部前向引用骨架已就地替换为受控组件。`
          : `Stream complete (${step.consumedLines}/${step.totalLines} lines); all skeleton slots resolved.`)
        : (isZh
          ? `已流式接收 ${step.consumedLines}/${step.totalLines} 行 · 剩余 ${step.pendingWidgets.length} 个未决骨架插槽。`
          : `Streamed ${step.consumedLines}/${step.totalLines} lines · ${step.pendingWidgets.length} pending skeleton slot(s).`);
    }
    syncDiagnosticsView();
  }

  function startProgressiveReplay(policyOverride = activePolicy): void {
    stopStreamTimer();
    const lines = nonEmptyLines(dslSource);
    totalLineCount = lines.length;
    if (lines.length === 0) return;

    streamingActive = true;
    applyDslStep(1, policyOverride);
    if (lines.length <= 1) {
      stopStreamTimer();
      return;
    }

    streamTimer = setInterval(() => {
      const next = consumedLineCount + 1;
      applyDslStep(next, policyOverride);
      if (next >= lines.length || errorBanner) {
        stopStreamTimer();
      }
    }, 260);
  }

  function stepNextDslLine(): void {
    stopStreamTimer();
    const lines = nonEmptyLines(dslSource);
    const next = consumedLineCount >= lines.length ? 1 : consumedLineCount + 1;
    applyDslStep(next);
  }

  function runRepairScenario(policyOverride = activePolicy): void {
    stopStreamTimer();
    const evaluated = evaluateProposalRepair({
      rawInput: repairJsonSource,
      catalog: workbenchCatalog,
      policy: policyOverride,
      collector: diagStore.collector,
    });
    currentPendingWidgets = [];
    currentRepairs = evaluated.repairs;
    hasSurgicalMutation = false;
    if (!evaluated.ok) {
      currentSpec = null;
      errorBanner = evaluated.errorMessage ?? 'Proposal validation failed';
      statusBanner = '';
    } else {
      currentSpec = evaluated.spec;
      errorBanner = '';
      statusBanner = isZh
        ? `确定性修复成功：共执行 ${evaluated.repairs.length} 项本地修正并通过 validateSurfaceSpec 校验。`
        : `Deterministic repair succeeded with ${evaluated.repairs.length} local fix(es) and passed validateSurfaceSpec.`;
    }
    syncDiagnosticsView();
  }

  async function refreshRoleAndRun(nextRole: WorkbenchRoleId, preset: WorkbenchPresetId): Promise<void> {
    stopStreamTimer();
    activeRole = nextRole;
    activePreset = preset;
    const resources = adminContext.resources;
    const resolved = await resolveWorkbenchPolicyContext(resources, nextRole);
    activePolicy = resolved.policy;
    excludedResources = resolved.authorized.excludedResources;
    contextPrompt = resolved.contextPrompt;
    systemPromptPreview = buildWorkbenchSystemPromptPreview(
      'Build an operations fulfillment overview',
      workbenchCatalog,
      resolved.policy,
      resolved.contextPrompt,
    );

    if (preset === 'progressive_dsl') {
      dslSource = getProgressiveDslLines(nextRole).join('\n');
      startProgressiveReplay(resolved.policy);
    } else if (preset === 'noisy_json_repair') {
      runRepairScenario(resolved.policy);
    } else {
      dslSource = getUnauthorizedProbeDsl(nextRole);
      applyDslStep(nonEmptyLines(dslSource).length, resolved.policy);
    }
  }

  function handleSurfaceInteraction(event: SurfaceInteractionEvent): void {
    if (event.type !== 'select-record') return;
    const provider = adminContext.getDataProviderForResource('products');
    const allowed = Object.keys(activePolicy.resources);
    const formatted = formatWorkbenchFollowUp(provider, allowed, {
      surfaceId: event.surfaceId,
      widgetId: event.widgetId,
      ...(event.sourceId === undefined ? {} : { sourceId: event.sourceId }),
      record: event.record as Record<string, unknown>,
    });
    followUpLog = [formatted, ...followUpLog].slice(0, 5);
  }

  let initializedRole = '';
  $effect(() => {
    const resources = adminContext.resources;
    if (resources.length > 0 && initializedRole !== activeRole) {
      initializedRole = activeRole;
      void refreshRoleAndRun(activeRole, activePreset);
    }
  });
</script>

{#snippet headerActions()}
  <div class="workbench-actions">
    <Button
      variant={activePreset === 'progressive_dsl' ? 'default' : 'outline'}
      onclick={() => void refreshRoleAndRun(activeRole, 'progressive_dsl')}
      data-testid="preset-progressive-dsl"
    >
      {isZh ? '1. surface-dsl/v1 渐进流式骨架' : '1. Progressive DSL Stream'}
    </Button>
    <Button
      variant={activePreset === 'noisy_json_repair' ? 'default' : 'outline'}
      onclick={() => void refreshRoleAndRun(activeRole, 'noisy_json_repair')}
      data-testid="preset-noisy-repair"
    >
      {isZh ? '2. 瑕疵 JSON 本地确定性修复' : '2. Deterministic Proposal Repair'}
    </Button>
    <Button
      variant={activePreset === 'unauthorized_probe' ? 'default' : 'outline'}
      onclick={() => void refreshRoleAndRun(activeRole, 'unauthorized_probe')}
      data-testid="preset-unauthorized-probe"
    >
      {isZh ? '3. 越权字段拦截与自愈诊断' : '3. Policy Guard & Self-Healing'}
    </Button>
  </div>
{/snippet}

<div data-app-page="generative-workbench" data-active-role={activeRole} data-active-preset={activePreset}>
  <ContentPageShell pageId="generative-workbench" width="wide">
    <ContentPageHeader
      title={isZh ? '原生生成式后台工作台' : 'Native Generative Admin Workbench'}
      actions={headerActions}
    />
    <p class="workbench-lead">
      {isZh
        ? '零外部 OpenUI 运行时依赖 · 串联 RBAC 策略裁剪 (deriveAuthorizedSurfacePolicy)、按行流式骨架屏 (surface-dsl/v1)、本地确定性修复 (repairSurfaceProposal) 与 DevTools 自愈诊断。'
        : 'Zero external OpenUI runtime · chains RBAC policy derivation, surface-dsl/v1 progressive grid skeletons, deterministic proposal repair, and DevTools self-healing diagnostics.'}
    </p>

    <section class="workbench-card" aria-label={isZh ? '角色与 RBAC 策略切换' : 'Role and RBAC policy switcher'}>
      <div class="workbench-card-head">
        <strong>{isZh ? '当前演示角色（驱动 AccessControlProvider 与 SurfacePolicy 裁剪）' : 'Active Role (drives AccessControlProvider & SurfacePolicy)'}</strong>
        <div class="workbench-role-bar">
          {#each WORKBENCH_ROLES as role (role.id)}
            <Button
              size="sm"
              variant={activeRole === role.id ? 'default' : 'outline'}
              onclick={() => {
                initializedRole = role.id;
                void refreshRoleAndRun(role.id, activePreset);
              }}
              data-testid="role-{role.id}"
            >
              {isZh ? role.labelZh : role.labelEn}
            </Button>
          {/each}
        </div>
      </div>
      <div class="workbench-meta-row">
        <span class="workbench-badge-group">
          {isZh ? '已授权资源：' : 'Authorized:'}
          {#each Object.keys(activePolicy.resources) as resName (resName)}
            <Badge variant="outline">{resName}</Badge>
          {/each}
        </span>
        <span class="workbench-badge-group">
          {isZh ? '已前置裁剪排除：' : 'Pruned by RBAC:'}
          {#each excludedResources as deniedName (deniedName)}
            <Badge variant="secondary">{deniedName}</Badge>
          {/each}
        </span>
      </div>
      <details class="workbench-details svadmin-collapsible" data-testid="workbench-contract-details">
        <summary>{isZh ? '查看派生的资源字典提示词与 surface-dsl/v1 系统契约' : 'Inspect derived resource dictionary & surface-dsl/v1 system contract'}</summary>
        <pre class="workbench-code" data-testid="derived-context-prompt">{contextPrompt}</pre>
        <pre class="workbench-code">{systemPromptPreview}</pre>
      </details>
    </section>

    <div class="workbench-main-grid">
      <section class="workbench-card" aria-label={isZh ? '流式输入与修复控制台' : 'Stream input & repair console'}>
        {#if activePreset === 'noisy_json_repair'}
          <div class="workbench-card-head">
            <strong>{isZh ? '带瑕疵的模型 JSON 输出' : 'Noisy Model JSON Output'}</strong>
            <Button size="sm" onclick={() => runRepairScenario()} data-testid="run-repair-btn">
              {isZh ? '执行本地修复并校验' : 'Run Repair & Validate'}
            </Button>
          </div>
          <Textarea class="workbench-editor" bind:value={repairJsonSource} rows={14} />
          {#if currentRepairs.length > 0}
            <div class="workbench-repair-list" data-testid="repair-actions-list">
              <strong>{isZh ? `已记录的确定性修复动作 (${currentRepairs.length})` : `Recorded Repair Actions (${currentRepairs.length})`}</strong>
              <ul>
                {#each currentRepairs as item, idx (`${item.code}:${item.path}:${idx}`)}
                  <li><code>{item.code}</code> <span>{item.path || '/'}</span> — {item.detail}</li>
                {/each}
              </ul>
            </div>
          {/if}
        {:else}
          <div class="workbench-card-head">
            <strong>{isZh ? 'surface-dsl/v1 声明流源码' : 'surface-dsl/v1 Stream Source'}</strong>
            <div class="workbench-role-bar">
              <Button size="sm" variant="outline" onclick={stepNextDslLine} data-testid="step-dsl-line-btn">
                {isZh ? `单步推进 (${consumedLineCount}/${totalLineCount})` : `Step Line (${consumedLineCount}/${totalLineCount})`}
              </Button>
              <Button size="sm" onclick={() => startProgressiveReplay()} disabled={streamingActive} data-testid="replay-dsl-stream-btn">
                {isZh ? '渐进流式回放' : 'Stream Live'}
              </Button>
            </div>
          </div>
          <Textarea class="workbench-editor" bind:value={dslSource} rows={12} />
        {/if}

        {#if statusBanner}
          <p class="workbench-status-ok" role="status" data-testid="workbench-status">{statusBanner}</p>
        {/if}
        {#if errorBanner}
          <p class="workbench-status-err" role="alert" data-testid="workbench-error">{errorBanner}</p>
        {/if}
      </section>

      <section class="workbench-card" aria-label={isZh ? 'SurfaceRenderer 实时渲染画布' : 'SurfaceRenderer live canvas'}>
        <div class="workbench-card-head">
          <strong>{isZh ? 'SurfaceRenderer 实时受控渲染（绑定示例内存 DataProvider）' : 'Live SurfaceRenderer (bound to in-memory DataProvider)'}</strong>
          <div class="workbench-role-bar">
            <Button
              size="sm"
              variant={surgicalInspectMode ? 'default' : 'outline'}
              data-testid="workbench-toggle-inspect-btn"
              onclick={() => { surgicalInspectMode = !surgicalInspectMode; }}
            >
              {isZh ? (surgicalInspectMode ? '@widget 拾取: 开启' : '@widget 拾取: 关闭') : (surgicalInspectMode ? '@widget Inspect: ON' : '@widget Inspect: OFF')}
            </Button>
            <Badge variant="outline">surface/v1</Badge>
          </div>
        </div>

        {#if currentSpec}
          <SurfaceRenderer
            spec={currentSpec}
            policy={activePolicy}
            catalog={workbenchCatalog}
            pendingWidgets={currentPendingWidgets}
            scopeKey={`workbench:${activeRole}`}
            locale={i18n.locale}
            inspectMode={surgicalInspectMode}
            selectedWidgetId={surgicalSelectedWidgetId}
            onInspectWidget={(payload) => {
              if (streamingActive) {
                stopStreamTimer();
                applyDslStep(nonEmptyLines(dslSource).length);
              } else {
                stopStreamTimer();
              }
              surgicalSelectedWidgetId = payload.widgetId;
              const draft = buildSurgicalDraftForWidget(payload.widgetId, payload.widgetType, isZh);
              dispatchWorkbenchSurgicalDraft(draft, false);
            }}
            onInteraction={handleSurfaceInteraction}
          />
        {:else}
          <div class="workbench-empty" data-testid="workbench-empty-surface">
            {isZh
              ? '当前无通过校验的 Surface 提案（被策略门禁拒绝或尚未推入首行 root 声明）。'
              : 'No validated Surface proposal active (rejected by policy gate or awaiting root declaration).'}
          </div>
        {/if}

        {#if followUpLog.length > 0}
          <div class="workbench-followup" data-testid="workbench-followup-log">
            <strong>{isZh ? '受控行选择回传上下文（仅投影已授权列）' : 'Projected Row Selection Context'}</strong>
            {#each followUpLog as entry, idx (`${idx}:${entry}`)}
              <pre class="workbench-code">{entry}</pre>
            {/each}
          </div>
        {/if}
      </section>
    </div>

    <WorkbenchSurgicalPanel
      spec={currentSpec}
      policy={activePolicy}
      catalog={workbenchCatalog}
      collector={diagStore.collector}
      {isZh}
      locale={i18n.locale}
      selectedWidgetId={surgicalSelectedWidgetId}
      onApplySurgicalSpec={(nextSpec, bannerText) => {
        stopStreamTimer();
        currentSpec = nextSpec;
        currentPendingWidgets = [];
        hasSurgicalMutation = true;
        errorBanner = '';
        statusBanner = bannerText;
        if (workbenchExportBundle?.dslContent) {
          dslSource = workbenchExportBundle.dslContent.trimEnd();
        }
      }}
      onDiagnosticsUpdated={syncDiagnosticsView}
    />

    <section
      class="workbench-card"
      aria-label={isZh ? 'Svelte 5 代码固化与 CLI 导出面板' : 'Svelte 5 Codegen & CLI Export Panel'}
      data-testid="workbench-codegen-panel"
    >
      <div class="workbench-card-head">
        <div>
          <strong>
            {isZh
              ? 'Svelte 5 代码固化与 CLI 导出面板 (@svadmin/surface/codegen + create-svadmin surface)'
              : 'Svelte 5 Codegen & CLI Export (@svadmin/surface/codegen + create-svadmin surface)'}
          </strong>
        </div>
        <div class="workbench-role-bar">
          <Button
            size="sm"
            variant={workbenchCodegenTab === 'svelte' ? 'default' : 'outline'}
            disabled={!workbenchExportBundle}
            onclick={() => { workbenchCodegenTab = 'svelte'; }}
            data-testid="workbench-codegen-tab-svelte"
          >
            Svelte 5 Runes (.svelte)
          </Button>
          <Button
            size="sm"
            variant={workbenchCodegenTab === 'manifest' ? 'default' : 'outline'}
            disabled={!workbenchExportBundle}
            onclick={() => { workbenchCodegenTab = 'manifest'; }}
            data-testid="workbench-codegen-tab-manifest"
          >
            Registry Block (blocks.v1.json)
          </Button>
          <Button
            size="sm"
            variant={workbenchCodegenTab === 'dsl' ? 'default' : 'outline'}
            disabled={!workbenchExportBundle}
            onclick={() => { workbenchCodegenTab = 'dsl'; }}
            data-testid="workbench-codegen-tab-dsl"
          >
            Surface DSL (.dsl)
          </Button>
          <Button
            size="sm"
            variant={workbenchCodegenTab === 'json' ? 'default' : 'outline'}
            disabled={!workbenchExportBundle}
            onclick={() => { workbenchCodegenTab = 'json'; }}
            data-testid="workbench-codegen-tab-json"
          >
            SurfaceSpec (.surface.json)
          </Button>
        </div>
      </div>

      <SurfaceCodegenToolbar
        {isZh}
        testIdPrefix="workbench"
        bundle={workbenchExportBundle}
        defaultInputKind={activePreset === 'noisy_json_repair' ? 'json' : 'dsl'}
      />

      {#if workbenchExportBundle}
        <pre class="workbench-code" data-testid="workbench-codegen-output">{workbenchCompiledPreview}</pre>
      {:else}
        <p class="workbench-muted workbench-codegen-locked" data-testid="workbench-codegen-locked">
          {isZh
            ? '当前提案尚未通过 SurfacePolicy 门禁（例如越权字段被 Fail-Closed 拦截），代码固化与文件下载已自动锁定。'
            : 'Codegen and downloads are locked until the active Surface proposal passes Fail-Closed policy validation.'}
        </p>
      {/if}
    </section>

    <section class="workbench-card" aria-label={isZh ? 'DevTools 诊断与自愈报告' : 'DevTools diagnostics and self-healing report'} data-testid="workbench-devtools-panel">
      <div class="workbench-card-head">
        <strong>{isZh ? `DevTools 生成式 UI 诊断轨迹 (${diagnostics.length})` : `DevTools Generative UI Diagnostics (${diagnostics.length})`}</strong>
        <Button size="sm" variant="outline" onclick={clearDiagnostics} data-testid="clear-diagnostics-btn">
          {isZh ? '清空诊断记录' : 'Clear Diagnostics'}
        </Button>
      </div>

      {#if diagnostics.length === 0}
        <p class="workbench-muted">{isZh ? '暂无异常或修复事件。点击上方“2. 瑕疵 JSON 修复”或“3. 越权字段拦截”可观察实时诊断与自愈提示词。' : 'No repair or error diagnostics recorded yet.'}</p>
      {:else}
        <ul class="workbench-diag-list">
          {#each diagnostics as diag, idx (`${diag.code}:${idx}`)}
            <li data-severity={diag.severity}>
              <Badge variant={diag.severity === 'error' ? 'destructive' : 'secondary'}>{diag.severity}</Badge>
              <code>{diag.code}</code>
              <span>{diag.message}</span>
            </li>
          {/each}
        </ul>
      {/if}

      {#if selfHealing.hasErrors}
        <div class="workbench-self-healing" data-testid="self-healing-prompt">
          <strong>{isZh ? 'AI 自动生成的自愈修复提示词 (buildSelfHealingReport)' : 'Generated AI Self-Healing Prompt'}</strong>
          <pre class="workbench-code">{selfHealing.agentPrompt}</pre>
        </div>
      {/if}
    </section>

    {#await import('./WorkbenchOpenUIDevtoolsSection.svelte') then openUiDevtoolsMod}
      <openUiDevtoolsMod.default {isZh} catalog={workbenchCatalog} />
    {/await}
  </ContentPageShell>
</div>

<style>
  .workbench-lead { margin: 0 0 1rem; color: var(--muted-foreground); font-size: 0.875rem; line-height: 1.5; }
  .workbench-actions, .workbench-role-bar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .workbench-card { margin-bottom: 1rem; padding: 1rem; border: 1px solid var(--border); border-radius: var(--radius, 4px); background: var(--card); }
  .workbench-card-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.75rem; margin-bottom: 0.75rem; }
  .workbench-meta-row { display: flex; flex-wrap: wrap; gap: 1rem; font-size: 0.8125rem; color: var(--muted-foreground); margin-bottom: 0.5rem; }
  .workbench-badge-group { display: inline-flex; flex-wrap: wrap; align-items: center; gap: 0.375rem; }
  .workbench-details summary { cursor: pointer; font-size: 0.8125rem; color: var(--primary); }
  .workbench-main-grid { display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem; }
  @media (min-width: 64rem) {
    .workbench-main-grid { grid-template-columns: minmax(22rem, 27rem) minmax(0, 1fr); }
  }
  .workbench-code { margin: 0.5rem 0 0; padding: 0.75rem; border: 1px solid var(--border); border-radius: var(--radius, 4px); background: var(--background); font-size: 0.75rem; line-height: 1.45; overflow-x: auto; white-space: pre-wrap; word-break: break-word; }
  .workbench-repair-list, .workbench-followup, .workbench-self-healing { margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--border); font-size: 0.8125rem; }
  .workbench-repair-list ul, .workbench-diag-list { margin: 0.5rem 0 0; padding-left: 1.125rem; display: flex; flex-direction: column; gap: 0.375rem; font-size: 0.8125rem; }
  .workbench-diag-list { list-style: none; padding-left: 0; }
  .workbench-diag-list li { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; padding: 0.375rem 0; border-bottom: 1px solid var(--border); }
  .workbench-status-ok { margin: 0.75rem 0 0; padding: 0.5rem 0.75rem; border: 1px solid var(--border); border-radius: var(--radius, 4px); background: var(--background); font-size: 0.8125rem; }
  .workbench-status-err { margin: 0.75rem 0 0; padding: 0.5rem 0.75rem; border: 1px solid var(--destructive); border-radius: var(--radius, 4px); color: var(--destructive); font-size: 0.8125rem; }
  .workbench-empty { padding: 2rem 1rem; border: 1px dashed var(--border); border-radius: var(--radius, 4px); text-align: center; color: var(--muted-foreground); font-size: 0.875rem; }
  .workbench-muted { margin: 0; color: var(--muted-foreground); font-size: 0.8125rem; }
  .workbench-codegen-locked { margin-top: 0.625rem; }
</style>
