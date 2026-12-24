<script lang="ts">
  import { OpenUIDevtools, defaultSurfaceCatalog, type SurfaceRenderCatalog } from '@svadmin/surface/svelte';
  import {
    createOpenUIComputedCall,
    evaluateOpenUIValue,
    generateConditionalOpenUIPrompt,
    projectOpenUIToA2UIMessages,
    projectOpenUIToMatrixAppCard,
  } from '@svadmin/surface/openui';
  import {
    WORKBENCH_OPENUI_DATASETS,
    WORKBENCH_OPENUI_POLICY,
    WORKBENCH_OPENUI_PRESETS,
  } from './workbench-openui-presets.js';

  interface Props {
    isZh?: boolean;
    catalog?: SurfaceRenderCatalog;
  }

  let { isZh = false, catalog = defaultSurfaceCatalog }: Props = $props();
  const presets = WORKBENCH_OPENUI_PRESETS;
  const defaultPresetId = presets[0]?.id ?? 'ops_console';

  let activePresetId = $state(defaultPresetId);
  const activePreset = $derived(presets.find((preset) => preset.id === activePresetId) ?? presets[0]);
  const activeProgram = $derived(activePreset?.program ?? '');

  // 端侧 @ 计算表达式：零 LLM 往返，直接基于 Mock 订单数据集求值
  const computedSummary = $derived.by(() => {
    const orders = WORKBENCH_OPENUI_DATASETS['orders'] ?? [];
    const context = { data: { orders }, params: { status: 'active' } };
    const filteredExpr = createOpenUIComputedCall('@Filter', ['orders', 'status', 'eq', '$status']);
    const sumExpr = createOpenUIComputedCall('@Sum', [filteredExpr, 'amount']);
    const avgExpr = createOpenUIComputedCall('@Round', [
      createOpenUIComputedCall('@Avg', [filteredExpr, 'amount']),
      2,
    ]);
    const countExpr = createOpenUIComputedCall('@Count', [filteredExpr]);
    return {
      totalRows: orders.length,
      activeCount: Number(evaluateOpenUIValue(countExpr, context)),
      activeSum: Number(evaluateOpenUIValue(sumExpr, context)),
      activeAvg: Number(evaluateOpenUIValue(avgExpr, context)),
    };
  });

  // 动态条件裁剪后的系统提示词省流指标（完整契约 vs 按需裁剪 delta 契约）
  const promptSavings = $derived.by(() => {
    const fullPrompt = generateConditionalOpenUIPrompt(catalog, WORKBENCH_OPENUI_POLICY, {
      includeReactiveParams: true,
      includeComputedFunctions: true,
      includeControlledActions: true,
    });
    const scopedPrompt = generateConditionalOpenUIPrompt(catalog, WORKBENCH_OPENUI_POLICY, {
      allowedWidgetTypes: ['metric', 'surface-form'],
      includeReactiveParams: true,
      includeComputedFunctions: true,
      includeControlledActions: true,
      editMode: 'delta',
    });
    const fullChars = fullPrompt.length;
    const scopedChars = scopedPrompt.length;
    const savingsPct = Math.round((1 - scopedChars / Math.max(1, fullChars)) * 100);
    return { fullChars, scopedChars, savingsPct };
  });

  // 跨端双通道 JSON 投影：A2UI v0.9 消息序列 + Matrix com.xigu.app.card v1
  const channelProjection = $derived.by(() => {
    if (!activeProgram.trim()) {
      return { a2uiJson: '// empty program', matrixJson: '// empty program', a2uiCount: 0 };
    }
    try {
      const a2uiMessages = projectOpenUIToA2UIMessages(activeProgram, {
        catalog,
        policy: WORKBENCH_OPENUI_POLICY,
      });
      const matrixCard = projectOpenUIToMatrixAppCard(activeProgram, {
        catalog,
        policy: WORKBENCH_OPENUI_POLICY,
        embedUrl: 'https://console.example.com/orders',
        allowedEmbedOrigins: ['https://console.example.com'],
      });
      return {
        a2uiJson: JSON.stringify(a2uiMessages, null, 2),
        matrixJson: JSON.stringify(matrixCard, null, 2),
        a2uiCount: a2uiMessages.length,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      return { a2uiJson: `// projection failed: ${message}`, matrixJson: `// projection failed: ${message}`, a2uiCount: 0 };
    }
  });
</script>

<section
  class="mb-4 grid gap-3 rounded-[var(--radius,6px)] border border-border bg-card p-4"
  data-testid="workbench-openui-devtools-section"
  aria-label={isZh ? 'OpenUI DevTools 与跨端投影实验台' : 'OpenUI DevTools & Cross-Channel Projection Lab'}
>
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h3 class="mt-0 mb-1 text-base font-semibold text-foreground">
        {isZh
          ? '5. OpenUI DevTools：流式回放、$params 状态、Mock 工具沙箱与一键 Eject .svelte'
          : '5. OpenUI DevTools: Stream Replay, $params State, Mock Tool Sandbox & 1-Click .svelte Eject'}
      </h3>
      <p class="m-0 max-w-[60rem] text-[0.8125rem] leading-normal text-muted-foreground">
        {isZh
          ? '按需懒加载挂载，不增加首屏体积；内置真实 OpenUI Lang 预设程序，串联端侧 @ 计算表达式、动态条件裁剪提示词与 A2UI / Matrix 双通道投影。'
          : 'Lazy-mounted with zero first-load cost; real OpenUI Lang presets chain client @ computed expressions, conditional prompt stripping, and dual-channel A2UI / Matrix projection.'}
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <span class="inline-flex items-center rounded-full border border-border bg-muted px-2 py-[0.15rem] text-[0.72rem] font-medium text-foreground">Presets: {presets.length}</span>
      <span class="inline-flex items-center rounded-full border border-border bg-background px-2 py-[0.15rem] text-[0.72rem] font-medium text-foreground">Prompt -{promptSavings.savingsPct}%</span>
      <span class="inline-flex items-center rounded-full border border-border bg-background px-2 py-[0.15rem] text-[0.72rem] font-medium text-foreground">A2UI msgs: {channelProjection.a2uiCount}</span>
    </div>
  </div>

  <div class="flex flex-wrap items-center gap-2" role="group" aria-label={isZh ? 'OpenUI 示例程序预设' : 'OpenUI sample program presets'}>
    {#each presets as preset (preset.id)}
      <button
        type="button"
        class="cursor-pointer rounded-[var(--radius,4px)] border px-3 py-[0.35rem] text-[0.78rem] font-medium {activePresetId === preset.id ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-background text-foreground'}"
        onclick={() => { activePresetId = preset.id; }}
        data-testid="openui-preset-{preset.id}"
      >
        {isZh ? preset.labelZh : preset.labelEn}
      </button>
    {/each}
  </div>
  {#if activePreset}
    <p class="m-0 text-[0.78rem] text-muted-foreground" data-testid="openui-preset-description">
      {isZh ? activePreset.descriptionZh : activePreset.descriptionEn}
    </p>
  {/if}

  <div class="grid grid-cols-[repeat(auto-fit,minmax(10rem,1fr))] gap-2" data-testid="openui-computed-metrics">
    <div class="flex flex-col gap-1 rounded-[var(--radius,4px)] border border-border bg-background px-2.5 py-2 text-[0.78rem]">
      <span class="font-mono text-[0.7rem] text-muted-foreground">@Filter + @Count</span>
      <strong class="text-[0.9rem] text-foreground">{computedSummary.activeCount} / {computedSummary.totalRows}</strong>
    </div>
    <div class="flex flex-col gap-1 rounded-[var(--radius,4px)] border border-border bg-background px-2.5 py-2 text-[0.78rem]">
      <span class="font-mono text-[0.7rem] text-muted-foreground">@Sum(amount)</span>
      <strong class="text-[0.9rem] text-foreground">{computedSummary.activeSum}</strong>
    </div>
    <div class="flex flex-col gap-1 rounded-[var(--radius,4px)] border border-border bg-background px-2.5 py-2 text-[0.78rem]">
      <span class="font-mono text-[0.7rem] text-muted-foreground">@Round(@Avg(amount), 2)</span>
      <strong class="text-[0.9rem] text-foreground">{computedSummary.activeAvg}</strong>
    </div>
    <div class="flex flex-col gap-1 rounded-[var(--radius,4px)] border border-border bg-background px-2.5 py-2 text-[0.78rem]">
      <span class="font-mono text-[0.7rem] text-muted-foreground">
        {isZh ? '条件裁剪提示词 (scoped / full)' : 'Conditional prompt (scoped / full)'}
      </span>
      <strong class="text-[0.9rem] text-foreground">{promptSavings.scopedChars} / {promptSavings.fullChars}</strong>
    </div>
  </div>

  <OpenUIDevtools
    dsl={activeProgram}
    policy={WORKBENCH_OPENUI_POLICY}
    {catalog}
    mockDatasets={WORKBENCH_OPENUI_DATASETS}
    initialTab="replay"
  />

  <div class="grid grid-cols-[minmax(0,1fr)] gap-3 min-[58rem]:grid-cols-2">
    <div class="flex min-w-0 flex-col gap-2 rounded-[var(--radius,6px)] border border-border bg-background p-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[0.82rem] text-foreground">
        <strong>{isZh ? 'A2UI v0.9 JSON Pointer 投影' : 'A2UI v0.9 JSON Pointer Projection'}</strong>
        <span class="inline-flex items-center rounded-full border border-border bg-background px-2 py-[0.15rem] text-[0.72rem] font-medium text-foreground">{channelProjection.a2uiCount} msg</span>
      </div>
      <pre class="m-0 max-h-60 overflow-auto rounded-[var(--radius,4px)] border border-border bg-card p-[0.6rem] font-mono text-[0.7rem] leading-[1.45] break-words whitespace-pre-wrap text-foreground" data-testid="openui-a2ui-projection">{channelProjection.a2uiJson}</pre>
    </div>
    <div class="flex min-w-0 flex-col gap-2 rounded-[var(--radius,6px)] border border-border bg-background p-3">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[0.82rem] text-foreground">
        <strong>Matrix App Card v1 (com.xigu.app.card)</strong>
        <span class="inline-flex items-center rounded-full border border-border bg-background px-2 py-[0.15rem] text-[0.72rem] font-medium text-foreground">v1.0</span>
      </div>
      <pre class="m-0 max-h-60 overflow-auto rounded-[var(--radius,4px)] border border-border bg-card p-[0.6rem] font-mono text-[0.7rem] leading-[1.45] break-words whitespace-pre-wrap text-foreground" data-testid="openui-matrix-projection">{channelProjection.matrixJson}</pre>
    </div>
  </div>
</section>
