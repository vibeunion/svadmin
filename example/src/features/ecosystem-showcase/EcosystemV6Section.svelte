<script lang="ts">
  import {
    applySurfaceSurgicalPatch,
    createSurfaceCheckpointTimeline,
    type SurfacePolicy,
    type SurfaceSpec,
  } from '@svadmin/surface';
  import { createBusinessSurfaceCatalog } from '@svadmin/surface/business';
  import { createBusinessSurfaceDefinitions } from '@svadmin/surface/business-contracts';
  import { createChartsSurfaceCatalog } from '@svadmin/surface/charts';
  import { createChartsSurfaceDefinitions } from '@svadmin/surface/charts-contracts';
  import { compileSurfaceToSvelte } from '@svadmin/surface/codegen';
  import { createRichSurfaceCatalog } from '@svadmin/surface/rich';
  import { createRichSurfaceDefinitions } from '@svadmin/surface/rich-contracts';
  import { SurfaceRenderer } from '@svadmin/surface/svelte';
  import {
    applyTsvMatrixToEditableRows,
    Badge,
    Button,
    computeFormDirtyDiff,
    FormDirtyDiffModal,
    ModalForm,
    NativeCustomizableSelect,
    ProFormText,
    parseTsvClipboardMatrix,
    revealAndFocusFirstInvalidField,
    ThemeStudio,
  } from '@svadmin/ui';

  let { isZh = true }: { isZh?: boolean } = $props();

  const V6_CATALOG = createChartsSurfaceDefinitions(
    createRichSurfaceDefinitions(createBusinessSurfaceDefinitions()),
  );
  const V6_RENDER_CATALOG = createChartsSurfaceCatalog(
    createRichSurfaceCatalog(createBusinessSurfaceCatalog()),
  );

  const V6_POLICY: SurfacePolicy = {
    resources: {
      orders: {
        readFields: ['id', 'month', 'stage', 'amount', 'marginPct'],
        filterFields: ['stage'],
        sortFields: ['amount'],
        maxPageSize: 50,
      },
    },
  };

  const V6_INITIAL_SPEC: SurfaceSpec = {
    schemaVersion: 'surface/v1',
    catalogVersion: V6_CATALOG.version,
    surfaceId: 'v6_revenue_cockpit',
    title: 'V6 Surgical Revenue Cockpit',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [
      {
        id: 'orders_src',
        type: 'resource-list',
        resource: 'orders',
        pageSize: 20,
      },
    ],
    widgets: [
      {
        id: 'kpi_orders',
        type: 'metric',
        binding: { sourceId: 'orders_src', pointer: '/total' },
        placement: { columnSpan: 4 },
        props: { label: 'Total Orders', format: 'number', tone: 'info' },
      },
      {
        id: 'rev_funnel',
        type: 'funnel-chart',
        binding: { sourceId: 'orders_src', pointer: '/items' },
        placement: { columnSpan: 8 },
        props: {
          title: 'Conversion Funnel',
          stageField: 'stage',
          valueField: 'amount',
          showValue: true,
        },
      },
    ],
  };

  const V6_MOCK_PROVIDER = {
    async getList() {
      const items = [
        { id: '1', month: 'Jan', stage: 'Qualified', amount: 420, marginPct: 31 },
        { id: '2', month: 'Feb', stage: 'Proposal', amount: 310, marginPct: 34 },
        { id: '3', month: 'Mar', stage: 'Closed Won', amount: 240, marginPct: 38 },
      ];
      return { data: items, total: items.length };
    },
    async getOne() {
      return { data: { id: '1', month: 'Jan', stage: 'Qualified', amount: 420, marginPct: 31 } };
    },
  };

  // ─── 1. Point-and-Ask @widget:<id> + 手术刀式局部 Patch + 检查点时间轴 ───
  const timeline = createSurfaceCheckpointTimeline(V6_INITIAL_SPEC, 'cp-0: Funnel Baseline');
  let inspectMode = $state(true);
  let selectedWidgetId = $state<string | null>('rev_funnel');
  let surgicalPrompt = $state('@widget:rev_funnel 升级为双轴营收与利润率趋势图');
  let activeSpec = $state<SurfaceSpec>(V6_INITIAL_SPEC);
  let activeCheckpointId = $state('cp-0');
  let checkpointList = $state(timeline.checkpoints);

  const losslessCodePreview = $derived(
    compileSurfaceToSvelte(activeSpec, { componentName: 'V6SurgicalCockpit' }).svelteCode,
  );

  function applyDualAxesSurgicalUpgrade(): void {
    const res = applySurfaceSurgicalPatch({
      baseSpec: activeSpec,
      catalog: V6_CATALOG,
      policy: V6_POLICY,
      patch: {
        targetWidgetId: 'rev_funnel',
        nextType: 'dual-axes-chart',
        props: {
          title: 'Orders vs Margin % (Surgical Patch)',
          xField: 'month',
          barField: 'amount',
          lineField: 'marginPct',
          barLabel: 'Revenue',
          lineLabel: 'Margin %',
        },
      },
    });
    if (res.ok) {
      const cp = timeline.commit(res.spec, 'cp-1: DualAxes @widget:rev_funnel', 'rev_funnel');
      activeSpec = cp.spec;
      activeCheckpointId = cp.id;
      checkpointList = timeline.checkpoints;
    }
  }

  function rollbackToBaseline(): void {
    const restored = timeline.rollbackTo('cp-0');
    if (restored) {
      activeSpec = restored.spec;
      activeCheckpointId = restored.id;
    }
  }

  // ─── 2. W3C Open UI 2026 NativeCustomizableSelect + Excel TSV 自动补行粘贴 ───
  let selectedTier = $state('prod-apac');
  const pasteColumns = [
    { key: 'sku', label: 'SKU', type: 'text' as const },
    { key: 'price', label: 'Price', type: 'number' as const },
    { key: 'expedite', label: 'Expedite', type: 'boolean' as const },
  ];
  let pastedRows = $state<Record<string, unknown>[]>([
    { id: 'r-1', sku: 'SKU-INIT-01', price: 180, expedite: false },
  ]);
  let lastAppendedCount = $state(0);

  function simulateExcelTsvBatchPaste(): void {
    const sampleExcelTsv = [
      '"SKU-901\\nAPAC Lot"\t"$2,480.00"\t"是"'.replace('\\n', '\n'),
      'SKU-902\t1350\tfalse',
      'SKU-903\t960\ttrue',
    ].join('\n');
    const matrix = parseTsvClipboardMatrix(sampleExcelTsv);
    const res = applyTsvMatrixToEditableRows({
      rows: pastedRows,
      columns: pasteColumns,
      startRowIndex: 0,
      startColIndex: 0,
      matrix,
      autoAppendRows: true,
    });
    pastedRows = res.nextRows;
    lastAppendedCount = res.appendedRowCount;
  }

  // ─── 3. 表单脏字段提交前 Diff 审计 (Invoker Command 触发) + 跨页签/折叠错误自动展开聚焦 ───
  const initialFormSnapshot = {
    gatewayName: 'edge-gateway-sg1',
    maxQps: 5000,
    auditNotes: '',
  };
  let draftFormValues = $state<Record<string, unknown>>({
    gatewayName: 'edge-gateway-sg2-ha',
    maxQps: 12000,
    auditNotes: 'Upgraded cluster capacity for Q4 peak',
  });
  let diffModalOpen = $state(false);
  const dirtyChanges = $derived(
    computeFormDirtyDiff(initialFormSnapshot, draftFormValues, {
      fieldLabels: {
        gatewayName: isZh ? '网关节点名称' : 'Gateway Name',
        maxQps: isZh ? '最大 QPS 限额' : 'Max QPS Quota',
        auditNotes: isZh ? '变更审计备注' : 'Audit Notes',
      },
    }),
  );

  let demoActiveTab = $state<'basic' | 'advanced'>('basic');
  let formHostEl = $state<HTMLDivElement | null>(null);
  let lastRevealedCount = $state(0);
  let modalFormDiffOpen = $state(false);
  let lastSubmittedModalPayload = $state<Record<string, unknown> | null>(null);

  function triggerCrossContainerErrorFocus(): void {
    const res = revealAndFocusFirstInvalidField(formHostEl);
    lastRevealedCount = res.revealedContainers;
  }
</script>

<section
  class="mt-5 space-y-5 rounded-lg border border-border bg-card p-5"
  data-testid="ecosystem-v6-section"
>
  <div class="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
    <div>
      <h2 class="text-lg font-semibold text-foreground">
        {isZh
          ? '6. V6 全栈演进：OKLCH 感知主题工作台、@widget 手术刀协同、Open UI 2026 与表单治理'
          : '6. V6 Architecture Lab: OKLCH ThemeStudio, @widget Surgical Patch, Open UI 2026 & Form Governance'}
      </h2>
      <p class="text-xs text-muted-foreground">
        {isZh
          ? '集中验证全仓 Tailwind v4 收口、100% 无损 Surface Codegen、OKLCH 10 阶色板自愈、W3C Invoker Commands / base-select、Excel 自动补行粘贴及跨容器错误聚焦。'
          : 'Live verification for OKLCH WCAG AA auto-healing, @widget Point-and-Ask surgical patches, lossless Svelte 5 codegen, Invoker Commands, and Dirty Diff auditing.'}
      </p>
    </div>
    <Badge variant="secondary">SVAdmin V6</Badge>
  </div>

  <!-- V6-A: OKLCH 感知色板与 WCAG AA 自愈工作台 -->
  <ThemeStudio locale={isZh ? 'zh-CN' : 'en-US'} />

  <!-- V6-B: Point-and-Ask @widget 手术刀局部更新 + 检查点回退 + 100% 无损 Codegen -->
  <div class="rounded-lg border border-border bg-background p-4 space-y-3" data-testid="v6-surgical-lab">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-sm font-semibold">
          {isZh
            ? 'Point-and-Ask (@widget) 手术刀局部增量 Patch 与无损 Codegen 预览'
            : 'Point-and-Ask (@widget) Surgical Widget Patch & Lossless Codegen'}
        </h3>
        <p class="text-xs text-muted-foreground" data-testid="v6-surgical-prompt-readout">
          {surgicalPrompt}
        </p>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <Badge variant="outline" data-testid="v6-checkpoint-badge">
          {`${activeCheckpointId} (${checkpointList.length} rev)`}
        </Badge>
        <Button
          size="sm"
          variant={inspectMode ? 'default' : 'outline'}
          data-testid="v6-toggle-inspect-btn"
          onclick={() => {
            inspectMode = !inspectMode;
          }}
        >
          {isZh ? (inspectMode ? '拾取模式: 开启' : '拾取模式: 关闭') : inspectMode ? 'Inspect: ON' : 'Inspect: OFF'}
        </Button>
        <Button
          size="sm"
          variant="default"
          data-testid="v6-apply-surgical-patch-btn"
          onclick={applyDualAxesSurgicalUpgrade}
        >
          {isZh ? '局部升级 @widget:rev_funnel 为双轴图' : 'Surgical Patch -> DualAxesChart'}
        </Button>
        <Button
          size="sm"
          variant="outline"
          data-testid="v6-rollback-cp0-btn"
          onclick={rollbackToBaseline}
        >
          {isZh ? '回退至 cp-0' : 'Rollback cp-0'}
        </Button>
      </div>
    </div>

    <SurfaceRenderer
      spec={activeSpec}
      policy={V6_POLICY}
      catalog={V6_RENDER_CATALOG}
      dataProvider={V6_MOCK_PROVIDER}
      {inspectMode}
      {selectedWidgetId}
      onInspectWidget={(payload) => {
        selectedWidgetId = payload.widgetId;
        surgicalPrompt = `${payload.mentionToken} (${payload.widgetType}) selected for surgical update`;
      }}
    />

    <details class="svadmin-collapsible rounded border border-border bg-muted/30 p-2.5 text-xs" open>
      <summary class="cursor-pointer font-medium">
        {isZh ? '实时无损编译 Svelte 5 Runes 源码 (保留完整 xField / barField / lineField)' : 'Live Lossless Svelte 5 Codegen Output'}
      </summary>
      <pre
        class="mt-2 max-h-40 overflow-auto rounded bg-background p-2 font-mono text-[11px]"
        data-testid="v6-lossless-codegen-pre"
      >{losslessCodePreview}</pre>
    </details>
  </div>

  <!-- V6-C: W3C Open UI 2026 + Excel auto-append paste + dirty-diff audit & cross-container error focus -->
  <div class="grid grid-cols-1 gap-4 lg:grid-cols-2">
    <div class="rounded-lg border border-border bg-background p-4 space-y-3" data-testid="v6-openui-excel-card">
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold">
          {isZh ? 'W3C base-select 与 Excel 多行自动补齐粘贴' : 'W3C base-select & Excel Auto-Append Paste'}
        </h3>
        <NativeCustomizableSelect
          ariaLabel="Cluster Tier"
          bind:value={selectedTier}
          options={[
            { value: 'prod-apac', label: 'APAC Production', badge: '99.99%', dotColor: 'var(--status-success)' },
            { value: 'canary-eu', label: 'EU Canary', badge: 'Beta', dotColor: 'var(--status-warning)' },
          ]}
        />
      </div>

      <div class="flex items-center justify-between">
        <span class="text-xs text-muted-foreground" data-testid="v6-excel-paste-summary">
          {isZh
            ? `当前共 ${pastedRows.length} 行（上次粘贴自动新增 ${lastAppendedCount} 行）`
            : `Rows: ${pastedRows.length} (auto-appended: ${lastAppendedCount})`}
        </span>
        <Button size="sm" variant="outline" data-testid="v6-simulate-excel-paste-btn" onclick={simulateExcelTsvBatchPaste}>
          {isZh ? '模拟粘贴 3 行引号多行 Excel TSV' : 'Simulate 3-Row Quoted Excel Paste'}
        </Button>
      </div>

      <table class="w-full border-collapse text-xs" data-testid="v6-excel-preview-table">
        <thead>
          <tr class="border-b border-border text-left text-muted-foreground">
            <th class="py-1.5 pr-2">SKU</th>
            <th class="py-1.5 pr-2">Price</th>
            <th class="py-1.5">Expedite</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each pastedRows as row, idx (row['id'] ?? idx)}
            <tr>
              <td class="py-1.5 pr-2 font-mono whitespace-pre-line">{String(row['sku'] ?? '')}</td>
              <td class="py-1.5 pr-2 font-mono">{String(row['price'] ?? '')}</td>
              <td class="py-1.5 font-mono">{String(row['expedite'] ?? '')}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>

    <div
      bind:this={formHostEl}
      class="rounded-lg border border-border bg-background p-4 space-y-3"
      data-testid="v6-form-governance-card"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <h3 class="text-sm font-semibold">
          {isZh ? 'Invoker Commands 脏字段审计与跨容器错误聚焦' : 'Invoker Dirty Diff & Cross-Container Error Focus'}
        </h3>
        <div class="flex items-center gap-2">
          <!-- W3C Open UI Invoker Commands: 无需手动 onclick 赋值，直接通过 commandfor / command 声明式唤起 Modal -->
          <Button
            size="sm"
            variant="outline"
            commandfor="v6-dirty-diff-modal"
            command="show-modal"
            data-testid="v6-invoker-open-diff-btn"
          >
            {isZh ? `审计变更 (${dirtyChanges.length})` : `Review Diff (${dirtyChanges.length})`}
          </Button>
          <Button
            size="sm"
            variant="default"
            data-testid="v6-trigger-invalid-focus-btn"
            onclick={triggerCrossContainerErrorFocus}
          >
            {isZh ? '定位隐藏错误字段' : 'Focus Hidden Invalid Field'}
          </Button>
        </div>
      </div>

      <div class="flex gap-1.5 border-b border-border pb-2" role="tablist">
        <button
          id="v6-tab-basic"
          type="button"
          role="tab"
          aria-controls="v6-panel-basic"
          aria-selected={demoActiveTab === 'basic'}
          class={`rounded px-2.5 py-1 text-xs ${demoActiveTab === 'basic' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          onclick={() => {
            demoActiveTab = 'basic';
          }}
        >
          {isZh ? '基础配置' : 'Basic'}
        </button>
        <button
          id="v6-tab-adv"
          type="button"
          role="tab"
          aria-controls="v6-panel-adv"
          aria-selected={demoActiveTab === 'advanced'}
          class={`rounded px-2.5 py-1 text-xs ${demoActiveTab === 'advanced' ? 'bg-primary text-primary-foreground' : 'bg-muted'}`}
          onclick={() => {
            demoActiveTab = 'advanced';
          }}
        >
          {isZh ? '高级限流 (含错误字段)' : 'Advanced Limits (Has Error)'}
        </button>
      </div>

      <div id="v6-panel-basic" role="tabpanel" hidden={demoActiveTab !== 'basic'} data-state={demoActiveTab === 'basic' ? 'active' : 'inactive'}>
        <label class="flex flex-col gap-1 text-xs">
          <span>{isZh ? '网关节点名称' : 'Gateway Name'}</span>
          <input
            class="h-8 rounded border border-input bg-background px-2 text-xs"
            value={String(draftFormValues['gatewayName'] ?? '')}
            oninput={(e) => {
              draftFormValues = { ...draftFormValues, gatewayName: (e.currentTarget as HTMLInputElement).value };
            }}
          />
        </label>
      </div>

      <div id="v6-panel-adv" role="tabpanel" hidden={demoActiveTab !== 'advanced'} data-state={demoActiveTab === 'advanced' ? 'active' : 'inactive'}>
        <details class="svadmin-collapsible rounded border border-border p-2 text-xs" data-testid="v6-closed-error-details">
          <summary class="cursor-pointer font-medium">
            {isZh ? '突发熔断阈值折叠组 (默认收起)' : 'Circuit Breaker Thresholds (Collapsed)'}
          </summary>
          <label class="mt-2 flex flex-col gap-1">
            <span class="text-destructive">{isZh ? '重试超时 (非法负值)' : 'Retry Timeout (Invalid Negative)'}</span>
            <input
              id="v6-hidden-invalid-input"
              data-testid="v6-hidden-invalid-input"
              aria-invalid="true"
              class="h-8 rounded border border-destructive bg-background px-2 text-xs"
              value="-150"
            />
          </label>
        </details>
      </div>

      {#if lastRevealedCount > 0}
        <p class="text-xs text-primary" data-testid="v6-revealed-containers-msg">
          {isZh
            ? `已自动穿透展开 ${lastRevealedCount} 层隐藏容器并聚焦错误控件`
            : `Auto-expanded ${lastRevealedCount} hidden container(s) and focused invalid field`}
        </p>
      {/if}
    </div>
  </div>

  <div class="rounded-lg border border-border bg-background p-4 space-y-2.5">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h3 class="text-sm font-semibold">
          {isZh ? 'ModalForm / AutoForm / DrawerForm 原生内置 confirmDirtyDiff 提交前审计' : 'Built-in confirmDirtyDiff Pre-Submit Audit on ModalForm / AutoForm / DrawerForm'}
        </h3>
        <p class="text-xs text-muted-foreground">
          {isZh
            ? '开启 confirmDirtyDiff 后，提交脏表单自动弹出新旧值对比弹窗，支持单字段一键还原后再执行真实提交。'
            : 'Enabling confirmDirtyDiff automatically intercepts dirty form submissions with field-level revert before committing.'}
        </p>
      </div>
      <Button
        size="sm"
        variant="outline"
        data-testid="v6-open-modalform-diff-btn"
        onclick={() => {
          modalFormDiffOpen = true;
        }}
      >
        {isZh ? '打开带 confirmDirtyDiff 的 ModalForm' : 'Open ModalForm (confirmDirtyDiff)'}
      </Button>
    </div>

    {#if lastSubmittedModalPayload}
      <pre
        class="rounded border border-border bg-muted/30 p-2 font-mono text-[11px]"
        data-testid="v6-modalform-submitted-readout"
      >{JSON.stringify(lastSubmittedModalPayload)}</pre>
    {/if}
  </div>

  <ModalForm
    bind:open={modalFormDiffOpen}
    triggerText=""
    resetOnOpen
    title={isZh ? '编辑核心网关集群路由' : 'Edit Core Gateway Cluster Route'}
    initialValues={{ routeCluster: 'sg-core-01', ownerTeam: 'platform-sre' }}
    confirmDirtyDiff={{
      fieldLabels: {
        routeCluster: isZh ? '目标路由集群' : 'Target Route Cluster',
        ownerTeam: isZh ? '值班归属团队' : 'On-Call Owner Team',
      },
    }}
    onFinish={(vals) => {
      lastSubmittedModalPayload = vals;
    }}
  >
    <ProFormText name="routeCluster" label={isZh ? '目标路由集群' : 'Target Route Cluster'} />
    <ProFormText name="ownerTeam" label={isZh ? '值班归属团队' : 'On-Call Owner Team'} />
  </ModalForm>

  <FormDirtyDiffModal
    id="v6-dirty-diff-modal"
    bind:open={diffModalOpen}
    changes={dirtyChanges}
    locale={isZh ? 'zh-CN' : 'en-US'}
    onRevertField={(field, beforeVal) => {
      draftFormValues = { ...draftFormValues, [field]: beforeVal };
    }}
    onConfirm={() => {
      diffModalOpen = false;
    }}
  />
</section>
