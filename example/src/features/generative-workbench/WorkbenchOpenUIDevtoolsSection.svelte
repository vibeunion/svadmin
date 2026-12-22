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
  class="openui-lab-section"
  data-testid="workbench-openui-devtools-section"
  aria-label={isZh ? 'OpenUI DevTools 与跨端投影实验台' : 'OpenUI DevTools & Cross-Channel Projection Lab'}
>
  <div class="openui-lab-head">
    <div>
      <h3 class="openui-lab-title">
        {isZh
          ? '5. OpenUI DevTools：流式回放、$params 状态、Mock 工具沙箱与一键 Eject .svelte'
          : '5. OpenUI DevTools: Stream Replay, $params State, Mock Tool Sandbox & 1-Click .svelte Eject'}
      </h3>
      <p class="openui-lab-desc">
        {isZh
          ? '按需懒加载挂载，不增加首屏体积；内置真实 OpenUI Lang 预设程序，串联端侧 @ 计算表达式、动态条件裁剪提示词与 A2UI / Matrix 双通道投影。'
          : 'Lazy-mounted with zero first-load cost; real OpenUI Lang presets chain client @ computed expressions, conditional prompt stripping, and dual-channel A2UI / Matrix projection.'}
      </p>
    </div>
    <div class="openui-lab-badges">
      <span class="openui-pill is-secondary">Presets: {presets.length}</span>
      <span class="openui-pill">Prompt -{promptSavings.savingsPct}%</span>
      <span class="openui-pill">A2UI msgs: {channelProjection.a2uiCount}</span>
    </div>
  </div>

  <div class="openui-lab-presets" role="group" aria-label={isZh ? 'OpenUI 示例程序预设' : 'OpenUI sample program presets'}>
    {#each presets as preset (preset.id)}
      <button
        type="button"
        class="openui-preset-btn"
        class:is-active={activePresetId === preset.id}
        onclick={() => { activePresetId = preset.id; }}
        data-testid="openui-preset-{preset.id}"
      >
        {isZh ? preset.labelZh : preset.labelEn}
      </button>
    {/each}
  </div>
  {#if activePreset}
    <p class="openui-lab-meta" data-testid="openui-preset-description">
      {isZh ? activePreset.descriptionZh : activePreset.descriptionEn}
    </p>
  {/if}

  <div class="openui-lab-metrics" data-testid="openui-computed-metrics">
    <div class="openui-lab-metric">
      <span class="openui-lab-metric-label">@Filter + @Count</span>
      <strong>{computedSummary.activeCount} / {computedSummary.totalRows}</strong>
    </div>
    <div class="openui-lab-metric">
      <span class="openui-lab-metric-label">@Sum(amount)</span>
      <strong>{computedSummary.activeSum}</strong>
    </div>
    <div class="openui-lab-metric">
      <span class="openui-lab-metric-label">@Round(@Avg(amount), 2)</span>
      <strong>{computedSummary.activeAvg}</strong>
    </div>
    <div class="openui-lab-metric">
      <span class="openui-lab-metric-label">
        {isZh ? '条件裁剪提示词 (scoped / full)' : 'Conditional prompt (scoped / full)'}
      </span>
      <strong>{promptSavings.scopedChars} / {promptSavings.fullChars}</strong>
    </div>
  </div>

  <OpenUIDevtools
    dsl={activeProgram}
    policy={WORKBENCH_OPENUI_POLICY}
    {catalog}
    mockDatasets={WORKBENCH_OPENUI_DATASETS}
    initialTab="replay"
  />

  <div class="openui-lab-channel-grid">
    <div class="openui-lab-card">
      <div class="openui-lab-card-head">
        <strong>{isZh ? 'A2UI v0.9 JSON Pointer 投影' : 'A2UI v0.9 JSON Pointer Projection'}</strong>
        <span class="openui-pill">{channelProjection.a2uiCount} msg</span>
      </div>
      <pre class="openui-lab-code" data-testid="openui-a2ui-projection">{channelProjection.a2uiJson}</pre>
    </div>
    <div class="openui-lab-card">
      <div class="openui-lab-card-head">
        <strong>Matrix App Card v1 (com.xigu.app.card)</strong>
        <span class="openui-pill">v1.0</span>
      </div>
      <pre class="openui-lab-code" data-testid="openui-matrix-projection">{channelProjection.matrixJson}</pre>
    </div>
  </div>
</section>

<style>
  .openui-lab-section {
    margin-bottom: 1rem;
    padding: 1rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
    display: grid;
    gap: 0.75rem;
  }
  .openui-lab-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
  }
  .openui-lab-title {
    margin: 0 0 0.25rem;
    font-size: 1rem;
    font-weight: 600;
    color: var(--foreground);
  }
  .openui-lab-desc {
    margin: 0;
    max-width: 60rem;
    font-size: 0.8125rem;
    line-height: 1.5;
    color: var(--muted-foreground);
  }
  .openui-lab-badges,
  .openui-lab-presets {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .openui-pill {
    display: inline-flex;
    align-items: center;
    padding: 0.15rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--background);
    color: var(--foreground);
    font-size: 0.72rem;
    font-weight: 500;
  }
  .openui-pill.is-secondary {
    background: var(--muted);
  }
  .openui-preset-btn {
    padding: 0.35rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--background);
    color: var(--foreground);
    font-size: 0.78rem;
    font-weight: 500;
    cursor: pointer;
  }
  .openui-preset-btn.is-active {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .openui-lab-meta {
    margin: 0;
    font-size: 0.78rem;
    color: var(--muted-foreground);
  }
  .openui-lab-metrics {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr));
    gap: 0.5rem;
  }
  .openui-lab-metric {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--background);
    font-size: 0.78rem;
  }
  .openui-lab-metric-label {
    color: var(--muted-foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.7rem;
  }
  .openui-lab-metric strong {
    color: var(--foreground);
    font-size: 0.9rem;
  }
  .openui-lab-channel-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 0.75rem;
  }
  @media (min-width: 58rem) {
    .openui-lab-channel-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .openui-lab-card {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    min-width: 0;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--background);
  }
  .openui-lab-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
    font-size: 0.82rem;
    color: var(--foreground);
  }
  .openui-lab-code {
    margin: 0;
    max-height: 15rem;
    overflow: auto;
    padding: 0.6rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.7rem;
    line-height: 1.45;
    white-space: pre-wrap;
    word-break: break-word;
  }
</style>
