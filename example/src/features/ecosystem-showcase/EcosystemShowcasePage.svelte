<script lang="ts">
  import { captureAdminContext } from '@svadmin/core';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    Badge,
    Button,
    ConfigProvider,
    ContentPageHeader,
    ContentPageShell,
    RichSelect,
    VirtualTable,
    type GridCellRange,
    type RichSelectValue,
  } from '@svadmin/ui';
  import TokenAnatomyInspector from '@svadmin/ui/token-inspector';
  import EcosystemV4Section from './EcosystemV4Section.svelte';
  import EcosystemV5Section from './EcosystemV5Section.svelte';
  import { SurfaceRenderer, defaultSurfaceCatalog } from '@svadmin/surface/svelte';
  import type { SurfaceDroppedWidget, SurfaceParamValues, SurfacePolicy, SurfaceSpec } from '@svadmin/surface';
  import {
    SEMANTIC_THEME_PRESETS,
    SHOWCASE_INCREMENTAL_PATCH_DSL,
    SHOWCASE_PARAM_BINDINGS,
    buildSemanticPresetConfig,
    createInitialShowcaseParams,
    createWideTelemetryGrid,
    deriveShowcaseSurfacePolicy,
    evaluateShowcaseSurface,
    getShowcaseBaseDsl,
    loadRemoteSkuPage,
    type SemanticThemePresetId,
    type ShowcaseSelectOption,
  } from './showcase-model.js';

  const adminContext = captureAdminContext();
  const i18n = useTranslation();
  const isZh = $derived(i18n.locale === 'zh-CN');

  // ─── 1. 响应式 $params 画布、增量 Patch 与故障隔离状态 ───
  let surfacePolicy = $state<SurfacePolicy>({ resources: {} });
  let injectBrokenWidget = $state(false);
  let patchApplied = $state(false);
  let paramValues = $state<SurfaceParamValues>(createInitialShowcaseParams());
  let localParamExecutions = $state(0);

  let evaluatedSurface = $state<{
    spec: SurfaceSpec | null;
    droppedWidgets: readonly SurfaceDroppedWidget[];
    errorMessage: string;
    promptSavingsPct: number;
    fullPromptChars: number;
    slicedPromptChars: number;
  }>({
    spec: null,
    droppedWidgets: [],
    errorMessage: '',
    promptSavingsPct: 0,
    fullPromptChars: 0,
    slicedPromptChars: 0,
  });

  function recomputeSurface(
    nextPolicy = surfacePolicy,
    nextParams = paramValues,
    nextBroken = injectBrokenWidget,
    nextPatched = patchApplied,
  ): void {
    if (Object.keys(nextPolicy.resources).length === 0) return;
    evaluatedSurface = evaluateShowcaseSurface({
      dsl: getShowcaseBaseDsl(nextBroken),
      catalog: defaultSurfaceCatalog,
      policy: nextPolicy,
      paramValues: nextParams,
      applyPatch: nextPatched,
    });
  }

  let policyReady = false;
  $effect(() => {
    const resources = adminContext.resources;
    if (resources.length > 0 && !policyReady) {
      policyReady = true;
      void deriveShowcaseSurfacePolicy(resources).then((resolvedPolicy) => {
        surfacePolicy = resolvedPolicy;
        recomputeSurface(resolvedPolicy, paramValues, injectBrokenWidget, patchApplied);
      });
    }
  });

  function handleParamChange(nextValues: SurfaceParamValues): void {
    paramValues = nextValues;
    localParamExecutions += 1;
    recomputeSurface(surfacePolicy, nextValues, injectBrokenWidget, patchApplied);
  }

  function resetSurfaceParams(): void {
    const defaults = createInitialShowcaseParams();
    paramValues = defaults;
    localParamExecutions += 1;
    recomputeSurface(surfacePolicy, defaults, injectBrokenWidget, patchApplied);
  }

  function toggleBrokenWidgetDemo(): void {
    injectBrokenWidget = !injectBrokenWidget;
    if (injectBrokenWidget) patchApplied = false;
    recomputeSurface(surfacePolicy, paramValues, injectBrokenWidget, patchApplied);
  }

  function toggleIncrementalPatch(): void {
    patchApplied = !patchApplied;
    if (patchApplied) injectBrokenWidget = false;
    recomputeSurface(surfacePolicy, paramValues, injectBrokenWidget, patchApplied);
  }

  // ─── 2. 二维超宽列 VirtualTable (2,000 行 × 64 列) ───
  const wideGrid = createWideTelemetryGrid(2000, 60);
  let enableColVirtualization = $state(true);
  let enableDynamicRowHeight = $state(true);
  let enableCellNavigation = $state(true);
  let gridSort = $state<{ key: string; direction: 'asc' | 'desc' } | undefined>(undefined);
  let selectedGridKeys = $state<(string | number)[]>([]);
  let copiedTsvPreview = $state('');
  let copiedRangeSummary = $state('');
  let gridHostEl = $state<HTMLDivElement | null>(null);
  let mountedHeaderCount = $state(0);

  $effect(() => {
    void [enableColVirtualization, gridHostEl];
    if (!gridHostEl) return;
    const measure = () => {
      mountedHeaderCount = gridHostEl?.querySelectorAll('[role="columnheader"]').length ?? 0;
    };
    measure();
    if (typeof MutationObserver === 'undefined') return;
    const mo = new MutationObserver(measure);
    mo.observe(gridHostEl, { childList: true, subtree: true });
    return () => mo.disconnect();
  });

  function resolveDynamicRowHeight(item: Record<string, unknown>, index: number): number {
    if (!enableDynamicRowHeight) return 40;
    return item['health'] === 'DEGRADED (2-line)' || index % 5 === 0 ? 56 : 36;
  }

  function handleCellCopy(tsv: string, range: GridCellRange): void {
    copiedTsvPreview = tsv;
    const rows = Math.abs(range.focus.rowIndex - range.anchor.rowIndex) + 1;
    const cols = Math.abs(range.focus.colIndex - range.anchor.colIndex) + 1;
    copiedRangeSummary = `${rows} × ${cols}`;
  }

  // ─── 3. 嵌套 ConfigProvider 语义槽位定制与选择器异步分页 ───
  let activeSemanticPreset = $state<SemanticThemePresetId>('outline-accent');
  const semanticConfig = $derived(buildSemanticPresetConfig(activeSemanticPreset));

  const firstPage = loadRemoteSkuPage(0);
  let skuPageIndex = $state(0);
  let skuOptions = $state<ShowcaseSelectOption[]>(firstPage.items);
  let skuHasMore = $state(firstPage.hasMore);
  let skuLoadingMore = $state(false);
  let selectedSkus = $state<(string | number)[]>(['SKU-CLOUD-001', 'SKU-CLOUD-002']);
  let scopedDarkPreview = $state(true);

  function loadNextSkuBatch(): void {
    if (!skuHasMore || skuLoadingMore) return;
    skuLoadingMore = true;
    setTimeout(() => {
      const nextIdx = skuPageIndex + 1;
      const nextBatch = loadRemoteSkuPage(nextIdx);
      skuPageIndex = nextIdx;
      skuOptions = [...skuOptions, ...nextBatch.items];
      skuHasMore = nextBatch.hasMore;
      skuLoadingMore = false;
    }, 180);
  }

  function handleSkuSelectionChange(val: RichSelectValue): void {
    if (Array.isArray(val)) {
      selectedSkus = val.map((item) => (typeof item === 'object' && item !== null ? item.value : item));
    }
  }
</script>

{#snippet pageActions()}
  <div class="lab-toolbar">
    <Badge variant="outline">LLM Calls: 1</Badge>
    <Badge variant="secondary" data-testid="local-param-exec-badge">
      {isZh ? `本地 $params 零模型重查: ${localParamExecutions} 次` : `Local $params Executions: ${localParamExecutions}`}
    </Badge>
    <Badge variant="outline">
      {isZh
        ? `意图契约裁剪省流: -${evaluatedSurface.promptSavingsPct}%`
        : `Intent Slice Savings: -${evaluatedSurface.promptSavingsPct}%`}
    </Badge>
  </div>
{/snippet}

<div data-app-page="ecosystem-showcase" data-semantic-preset={activeSemanticPreset}>
  <ContentPageShell pageId="ecosystem-showcase" width="wide">
    <ContentPageHeader
      title={isZh ? '高阶交互与语义定制实验台' : 'Reactive Surface, 2D Virtual Grid & Semantic Slots Lab'}
      actions={pageActions}
    />
    <p class="lab-lead">
      {isZh
        ? '集中演示三大核心运行时能力：① 端侧受策略校验的响应式 $params 画布、行级增量 Patch 与单组件故障隔离；② 2,000 行 × 64 列二维虚拟化表格（动态行高 + Shift 选区 TSV 复制）；③ 多层嵌套 ConfigProvider 函数式语义槽位 (classNames / styles) 与异步分页选择器。'
        : 'Interactive lab demonstrating: (1) policy-validated local reactive $params, line-level DSL patching, and single-widget fault isolation; (2) 2,000-row × 64-column 2D VirtualTable with dynamic row heights and TSV range copy; (3) nested ConfigProvider functional semantic anatomy (classNames / styles) with async paginated RichSelect.'}
    </p>

    <!-- 板块一：响应式 $params 画布 + 行级 Patch + 故障隔离 -->
    <section class="lab-section" aria-label={isZh ? '响应式 $params 生成式画布' : 'Reactive $params generative surface'}>
      <div class="lab-section-head">
        <div>
          <h2 class="lab-section-title">
            {isZh ? '1. 响应式 $params 生成式画布（一次生成，端侧免模型实时过滤/排序）' : '1. Reactive $params Surface Canvas (Generate Once, Filter & Sort Locally)'}
          </h2>
          <p class="lab-section-desc">
            {isZh
              ? `紧凑提示词已由 ${evaluatedSurface.fullPromptChars} 字符按意图裁剪至 ${evaluatedSurface.slicedPromptChars} 字符（节省 ${evaluatedSurface.promptSavingsPct}%）。下方切换订单状态、库存上限或分页大小均在浏览器内经 SurfacePolicy 校验后直接重查内存库。`
              : `Compact system contract sliced from ${evaluatedSurface.fullPromptChars} to ${evaluatedSurface.slicedPromptChars} chars (-${evaluatedSurface.promptSavingsPct}%). Adjusting toolbar filters re-queries DataProvider locally under SurfacePolicy without LLM roundtrips.`}
          </p>
        </div>
        <div class="lab-toolbar">
          <Button
            size="sm"
            variant={patchApplied ? 'default' : 'outline'}
            onclick={toggleIncrementalPatch}
            data-testid="toggle-dsl-patch-btn"
          >
            {isZh
              ? (patchApplied ? '已应用 5 行增量 DSL Patch' : '应用行级增量 DSL Patch (+仓库指标)')
              : (patchApplied ? '5-Line DSL Patch Active' : 'Apply Line-Level DSL Patch')}
          </Button>
          <Button
            size="sm"
            variant={injectBrokenWidget ? 'destructive' : 'outline'}
            onclick={toggleBrokenWidgetDemo}
            data-testid="toggle-broken-widget-btn"
          >
            {isZh
              ? (injectBrokenWidget ? '已开启单组件故障隔离演示' : '注入单个幻觉组件测试隔离')
              : (injectBrokenWidget ? 'Fault Isolation Active' : 'Inject Broken Widget')}
          </Button>
          <Button size="sm" variant="ghost" onclick={resetSurfaceParams} data-testid="reset-surface-params-btn">
            {isZh ? '重置 $params' : 'Reset $params'}
          </Button>
        </div>
      </div>

      {#if patchApplied}
        <details class="svadmin-collapsible lab-code-disclosure" open>
          <summary>{isZh ? '当前叠加的行级增量补丁 (applySurfaceDslPatch)' : 'Active Incremental Line Patch (applySurfaceDslPatch)'}</summary>
          <pre class="lab-pre">{SHOWCASE_INCREMENTAL_PATCH_DSL}</pre>
        </details>
      {/if}

      {#if evaluatedSurface.errorMessage}
        <div class="lab-alert" role="alert">{evaluatedSurface.errorMessage}</div>
      {/if}

      {#if evaluatedSurface.spec}
        <div class="lab-surface-box">
          <SurfaceRenderer
            spec={evaluatedSurface.spec}
            policy={surfacePolicy}
            catalog={defaultSurfaceCatalog}
            droppedWidgets={evaluatedSurface.droppedWidgets}
            paramBindings={SHOWCASE_PARAM_BINDINGS}
            paramValues={paramValues}
            onParamChange={handleParamChange}
            scopeKey="showcase:reactive-lab"
            locale={i18n.locale}
          />
        </div>
      {/if}
    </section>

    <!-- 板块二 + 板块三联合：嵌套 ConfigProvider 语义槽位同时包裹自定义控件与二维 VirtualTable -->
    <ConfigProvider
      semanticClassNames={semanticConfig.parentClassNames}
      semanticStyles={semanticConfig.parentStyles}
    >
      <ConfigProvider
        semanticClassNames={semanticConfig.childClassNames}
        semanticStyles={semanticConfig.childStyles}
      >
        <!-- 板块二：语义槽位定制 + RichSelect 异步分页 -->
        <section class="lab-section" aria-label={isZh ? '语义槽位定制与异步分页选择器' : 'Semantic slot customization and async picker'}>
          <div class="lab-section-head">
            <div>
              <h2 class="lab-section-title">
                {isZh ? '2. 嵌套 ConfigProvider 语义化 DOM 槽位定制 (classNames & styles)' : '2. Nested ConfigProvider Semantic Slot Anatomy (classNames & styles)'}
              </h2>
              <p class="lab-section-desc">
                {isZh
                  ? '外层与内层 ConfigProvider 按“祖先 -> 子树 -> 组件局部函数”顺序合并 Button、Select 与下方 VirtualTable 的内部 DOM 槽位样式，无需编写全局脆弱选择器覆盖。'
                  : 'Outer and inner ConfigProviders deterministically merge static and functional ({ props }) slot overrides across Button, RichSelect, and the 2D VirtualTable below.'}
              </p>
            </div>
            <div class="lab-toolbar" role="group" aria-label="Semantic slot presets">
              {#each SEMANTIC_THEME_PRESETS as preset (preset.id)}
                <Button
                  size="sm"
                  variant={activeSemanticPreset === preset.id ? 'default' : 'outline'}
                  onclick={() => { activeSemanticPreset = preset.id; }}
                  data-testid="semantic-preset-{preset.id}"
                >
                  {isZh ? preset.labelZh : preset.labelEn}
                </Button>
              {/each}
            </div>
          </div>

          <div class="lab-semantic-grid">
            <div class="lab-subcard">
              <strong class="lab-subcard-title">
                {isZh ? '动态函数式按钮槽位 (root / icon / restriction)' : 'Functional Button Slots (root / icon / restriction)'}
              </strong>
              <p class="lab-muted">
                {SEMANTIC_THEME_PRESETS.find((p) => p.id === activeSemanticPreset)?.[isZh ? 'descZh' : 'descEn']}
              </p>
              <div class="lab-toolbar">
                <Button
                  classNames={({ props }) => ({
                    root: props['disabled'] ? 'lab-btn-disabled' : 'lab-btn-local-active',
                  })}
                >
                  {isZh ? '主操作按钮 (继承双层槽位)' : 'Primary Action (Merged Slots)'}
                </Button>
                <Button status="danger">
                  {isZh ? '高危状态按钮 (动态匹配 destructive)' : 'Danger Status (Dynamic Resolver)'}
                </Button>
                <Button
                  status="warning"
                  disabledReason={isZh ? '需双人复核授权后解锁生产发布' : 'Requires dual approval before production release'}
                  disabledReasonDisplay="inline"
                >
                  {isZh ? '受限发布动作' : 'Guarded Release'}
                </Button>
              </div>
            </div>

            <div class="lab-subcard">
              <div class="lab-subcard-head">
                <strong class="lab-subcard-title">
                  {isZh
                    ? `异步滚动分页 RichSelect (已加载 ${skuOptions.length}/100 项)`
                    : `Async Paginated RichSelect (${skuOptions.length}/100 loaded)`}
                </strong>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!skuHasMore || skuLoadingMore}
                  onclick={loadNextSkuBatch}
                  data-testid="load-more-skus-btn"
                >
                  {isZh
                    ? (skuHasMore ? '加载下一页 (+20)' : '已加载全部 100 项')
                    : (skuHasMore ? 'Load Next Page (+20)' : 'All 100 Loaded')}
                </Button>
              </div>
              <p class="lab-muted">
                {isZh
                  ? '打开下拉面板滚动触底自动触发 onLoadMore 分页拉取，同时继承当前预设的 trigger / tag / option 语义槽位。'
                  : 'Scrolling the dropdown listbox near bottom triggers onLoadMore while inheriting active trigger / tag / option semantic slots.'}
              </p>
              <RichSelect
                multiple
                showSearch
                allowClear
                maxTagCount={3}
                options={skuOptions}
                value={selectedSkus}
                hasMore={skuHasMore}
                loadingMore={skuLoadingMore}
                onLoadMore={loadNextSkuBatch}
                onChange={handleSkuSelectionChange}
                ariaLabel={isZh ? '云端集群 SKU 选择器' : 'Cloud cluster SKU selector'}
              />
            </div>
          </div>
        </section>

        <!-- 板块三：二维超宽列 VirtualTable (2,000 行 × 64 列) -->
        <section class="lab-section" aria-label={isZh ? '二维超宽列虚拟化表格' : '2D ultra-wide VirtualTable'}>
          <div class="lab-section-head">
            <div>
              <h2 class="lab-section-title">
                {isZh ? '3. 二维（行 + 列）虚拟化超宽表格（2,000 行 × 64 列）' : '3. 2D Row + Column VirtualTable (2,000 Rows × 64 Columns)'}
              </h2>
              <p class="lab-section-desc">
                {isZh
                  ? '左右各冻结 2 列固定展示，中间 60 个延迟指标列按横向滚动窗口动态挂载。点击任意单元格后可使用方向键、Shift+方向键框选区域，并按 Ctrl/Cmd+C 复制为制表符分隔 (TSV) 文本。'
                  : '2 left-pinned and 2 right-pinned columns stay sticky while 60 center latency columns virtualize horizontally. Click any cell, extend selection with Shift + Arrow keys, and press Ctrl/Cmd+C to copy TSV.'}
              </p>
            </div>
            <div class="lab-toolbar">
              <Badge variant="secondary" data-testid="mounted-col-count-badge">
                {isZh
                  ? `DOM 实际挂载列头: ${mountedHeaderCount} / ${wideGrid.columns.length + 1}`
                  : `Mounted DOM Headers: ${mountedHeaderCount} / ${wideGrid.columns.length + 1}`}
              </Badge>
              <Button
                size="sm"
                variant={enableColVirtualization ? 'default' : 'outline'}
                onclick={() => { enableColVirtualization = !enableColVirtualization; }}
                data-testid="toggle-col-virtual-btn"
              >
                {isZh
                  ? (enableColVirtualization ? '横向列虚拟化: 开启' : '横向列虚拟化: 关闭')
                  : (enableColVirtualization ? 'Column Virtualization: ON' : 'Column Virtualization: OFF')}
              </Button>
              <Button
                size="sm"
                variant={enableDynamicRowHeight ? 'default' : 'outline'}
                onclick={() => { enableDynamicRowHeight = !enableDynamicRowHeight; }}
                data-testid="toggle-dyn-row-btn"
              >
                {isZh
                  ? (enableDynamicRowHeight ? '动态行高 (36/56px): 开启' : '等高行 (40px)')
                  : (enableDynamicRowHeight ? 'Dynamic Row Height: ON' : 'Uniform Row Height')}
              </Button>
              <Button
                size="sm"
                variant={enableCellNavigation ? 'default' : 'outline'}
                onclick={() => { enableCellNavigation = !enableCellNavigation; }}
              >
                {isZh
                  ? (enableCellNavigation ? '键盘选区漫游: 开启' : '键盘选区漫游: 关闭')
                  : (enableCellNavigation ? 'Cell Navigation: ON' : 'Cell Navigation: OFF')}
              </Button>
            </div>
          </div>

          <div bind:this={gridHostEl} data-testid="wide-virtual-table-host">
            <VirtualTable
              items={wideGrid.rows}
              columns={wideGrid.columns}
              height={380}
              overscan={3}
              selectable
              bind:selectedKeys={selectedGridKeys}
              bind:sort={gridSort}
              resizableColumns
              rowHeight={resolveDynamicRowHeight}
              columnVirtualization={enableColVirtualization}
              columnOverscan={2}
              cellNavigation={enableCellNavigation}
              onCellCopy={handleCellCopy}
              ariaLabel={isZh ? '64 列节点延迟遥测矩阵' : '64-column cluster latency telemetry grid'}
            />
          </div>

          {#if copiedTsvPreview}
            <div class="lab-copy-preview" data-testid="copied-tsv-preview">
              <strong>
                {isZh
                  ? `最近复制的选区 TSV (${copiedRangeSummary} 单元格)`
                  : `Last Copied Range TSV (${copiedRangeSummary} cells)`}
              </strong>
              <pre class="lab-pre">{copiedTsvPreview}</pre>
            </div>
          {/if}
        </section>
      </ConfigProvider>
    </ConfigProvider>

    <!-- 板块四：47 组 184 项组件令牌可视化工作台 + 局部暗黑容器隔离 (scopedContainer) -->
    <section class="lab-section" aria-label={isZh ? '组件令牌与局部暗黑隔离工作台' : 'Token Anatomy Inspector and Scoped Dark Container'}>
      <div class="lab-section-head">
        <div>
          <h2 class="lab-section-title">
            {isZh ? '4. 可视化组件令牌检查器 (TokenAnatomyInspector) 与局部暗色容器隔离' : '4. Live TokenAnatomyInspector & Scoped Dark Container Isolation'}
          </h2>
          <p class="lab-section-desc">
            {isZh
              ? '实时检索并覆盖 47 个组件组 / 184 项语义令牌，鼠标悬停检查 DOM 槽位与 WCAG 2.1 对比度，并验证嵌套 ConfigProvider scopedContainer 局部暗色子树互不串色。'
              : 'Live-edit 47 groups / 184 component tokens, hover-inspect DOM semantic slots & WCAG 2.1 contrast, and verify nested ConfigProvider scopedContainer dark/light isolation.'}
          </p>
        </div>
        <div class="lab-toolbar">
          <Button
            size="sm"
            variant={scopedDarkPreview ? 'default' : 'outline'}
            onclick={() => { scopedDarkPreview = !scopedDarkPreview; }}
            data-testid="toggle-scoped-dark-btn"
          >
            {isZh
              ? (scopedDarkPreview ? '局部子树主题: Dark 隔离开启' : '局部子树主题: Light 隔离开启')
              : (scopedDarkPreview ? 'Scoped Subtree: Dark Active' : 'Scoped Subtree: Light Active')}
          </Button>
        </div>
      </div>

      <ConfigProvider theme={scopedDarkPreview ? 'dark' : 'light'} scopedContainer class="lab-scoped-box">
        <TokenAnatomyInspector locale={isZh ? 'zh' : 'en'} maxVisibleTokens={24} />
      </ConfigProvider>
    </section>

    <EcosystemV4Section {isZh} />
    <EcosystemV5Section {isZh} />
    {#await import('./EcosystemV6Section.svelte') then v6Mod}
      <v6Mod.default {isZh} />
    {/await}
    {#await import('./EcosystemV7Section.svelte') then v7Mod}
      <v7Mod.default {isZh} />
    {/await}
    {#await import('./EcosystemV8Section.svelte') then v8Mod}
      <v8Mod.default {isZh} />
    {/await}
  </ContentPageShell>
</div>

<style>
  .lab-lead {
    margin: 0 0 1rem;
    color: var(--muted-foreground);
    font-size: 0.875rem;
    line-height: 1.55;
  }
  .lab-toolbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
  }
  .lab-section {
    margin-bottom: 1.25rem;
    padding: 1.125rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
  }
  .lab-section-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.875rem;
    margin-bottom: 0.875rem;
  }
  .lab-section-title {
    margin: 0 0 0.25rem;
    color: var(--foreground);
    font-size: 1rem;
    font-weight: 600;
  }
  .lab-section-desc {
    margin: 0;
    max-width: 62rem;
    color: var(--muted-foreground);
    font-size: 0.8125rem;
    line-height: 1.5;
  }
  .lab-surface-box {
    margin-top: 0.75rem;
    padding: 0.875rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--background);
  }
  .lab-code-disclosure {
    margin: 0.5rem 0 0.75rem;
    font-size: 0.8125rem;
  }
  .lab-code-disclosure summary {
    cursor: pointer;
    color: var(--primary);
    font-weight: 500;
  }
  .lab-pre {
    margin: 0.5rem 0 0;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--background);
    color: var(--foreground);
    font-size: 0.75rem;
    line-height: 1.45;
    overflow-x: auto;
    white-space: pre-wrap;
    word-break: break-word;
  }
  .lab-alert {
    margin-bottom: 0.75rem;
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--destructive);
    border-radius: var(--radius, 4px);
    color: var(--destructive);
    font-size: 0.8125rem;
  }
  .lab-semantic-grid {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
  }
  @media (min-width: 56rem) {
    .lab-semantic-grid {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }
  .lab-subcard {
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
    padding: 0.875rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--background);
  }
  .lab-subcard-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .lab-subcard-title {
    color: var(--foreground);
    font-size: 0.875rem;
  }
  .lab-muted {
    margin: 0;
    color: var(--muted-foreground);
    font-size: 0.78125rem;
    line-height: 1.45;
  }
  :global(.lab-scoped-box) { padding: 0.75rem; border-radius: var(--radius, 8px); border: 1px solid var(--border); }
  .lab-copy-preview {
    margin-top: 0.875rem;
    padding-top: 0.75rem;
    border-top: 1px solid var(--border);
    font-size: 0.8125rem;
  }
</style>
