<script lang="ts">
  import {
    Badge,
    Button,
    NumericInput,
    Tour,
    Trigger,
    VirtualTable,
  } from '@svadmin/ui';
  import {
    ThoughtChain,
    createThoughtChainTracker,
    type ThoughtChainNode,
  } from '@svadmin/ai-elements';
  import {
    SURFACE_SCHEMA_VERSION,
    extractPartialStreamingWidget,
    type PartialStreamingWidgetSnapshot,
    type SurfacePolicy,
    type SurfaceSpec,
  } from '@svadmin/surface';
  import { SurfaceRenderer, defaultSurfaceCatalog } from '@svadmin/surface/svelte';
  import SurfaceCodegenToolbar from '../../components/SurfaceCodegenToolbar.svelte';
  import { buildSurfaceExportBundle } from '../../lib/surfaceCodegenExport.js';

  interface Props {
    readonly isZh: boolean;
  }

  let { isZh }: Props = $props();

  // ─── 1. P0-A: 64 位以上高精度 BigDecimal NumericInput (stringMode) ───
  let settlementAmount = $state<string | null>(
    '90071992547409931234.000000000000000005',
  );

  // ─── 2. P0-B: OpenAI SSE + AG-UI 驱动的 <ThoughtChain> 多步推理链 ───
  function buildInitialThoughtItems(): readonly ThoughtChainNode[] {
    let t = 1000;
    const tracker = createThoughtChainTracker({ now: () => t });
    const ag = tracker.asAgUiObserver();
    ag.onStepStarted?.({ stepName: 'Intent Contract Slice', stepId: 'step-slice' });
    t = 1095;
    ag.onStepFinished?.({ stepName: 'Intent Contract Slice', stepId: 'step-slice' });
    tracker.observeAgentEvent({
      type: 'reasoning',
      content: 'Filtering APAC high-value ledger partitions and validating SurfacePolicy mutations...',
    });
    t = 1280;
    tracker.observeAgentEvent({
      type: 'tool_call',
      callId: 'call_ledger_01',
      tool: 'queryLedgerPartitions',
      args: { region: 'APAC', minAmount: '9007199254740993' },
    });
    t = 1465;
    tracker.observeAgentEvent({
      type: 'tool_result',
      callId: 'call_ledger_01',
      tool: 'queryLedgerPartitions',
      result: { success: true, data: { matchedRows: 48, currency: 'USD', verifiedPolicy: true } },
    });
    tracker.observeAgentEvent({ type: 'done' });
    return tracker.getNodes();
  }

  let thoughtItems = $state<readonly ThoughtChainNode[]>(buildInitialThoughtItems());
  let traceRunCount = $state(1);

  function replayAgentTrace(): void {
    traceRunCount += 1;
    let t = 2000;
    const tracker = createThoughtChainTracker({ now: () => t });
    const ag = tracker.asAgUiObserver();
    ag.onStepStarted?.({
      stepName: `Run #${traceRunCount}: OpenAI SSE Stream`,
      stepId: `step-run-${traceRunCount}`,
    });
    t = 2110;
    ag.onStepFinished?.({
      stepName: `Run #${traceRunCount}: OpenAI SSE Stream`,
      stepId: `step-run-${traceRunCount}`,
    });
    tracker.observeAgentEvent({
      type: 'reasoning',
      content: `Reassembled chunked delta.tool_calls arguments on run #${traceRunCount}.`,
    });
    t = 2290;
    tracker.observeAgentEvent({
      type: 'tool_call',
      callId: `call_${traceRunCount}`,
      tool: 'compileSurfaceSfc',
      args: { surfaceId: 'v5-settlement-cockpit', target: 'svelte5-runes' },
    });
    t = 2440;
    tracker.observeAgentEvent({
      type: 'tool_result',
      callId: `call_${traceRunCount}`,
      tool: 'compileSurfaceSfc',
      result: { success: true, data: { compiledLines: 84, schemaVersion: 'svadmin-block-registry/v1' } },
    });
    tracker.observeAgentEvent({ type: 'done' });
    thoughtItems = tracker.getNodes();
  }

  // ─── 3. P0-C & P2: Surface -> Svelte 5 代码编译器与半闭合组件流式骨架 ───
  const v5DemoPolicy: SurfacePolicy = {
    resources: {
      orders: {
        readFields: ['id', 'customerName', 'totalAmount', 'status'],
        filterFields: ['status'],
        sortFields: ['totalAmount'],
        allowGetOne: true,
      },
    },
  };

  const v5DemoSpec: SurfaceSpec = {
    schemaVersion: SURFACE_SCHEMA_VERSION,
    catalogVersion: defaultSurfaceCatalog.version,
    surfaceId: 'v5-settlement-cockpit',
    title: 'Settlement Audit Cockpit',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [{ id: 'ordersList', type: 'resource-list', resource: 'orders', pageSize: 8 }],
    widgets: [
      {
        id: 'kpiOrders',
        type: 'metric',
        binding: { sourceId: 'ordersList', pointer: '/total' },
        placement: { columnSpan: 4 },
        props: { label: 'Active Ledger Count', format: 'number', description: 'Verified Orders' },
      },
      {
        id: 'ordersTbl',
        type: 'resource-table',
        binding: { sourceId: 'ordersList', pointer: '/items' },
        placement: { columnSpan: 8 },
        props: {
          title: 'High-Precision Orders',
          columns: [
            { field: 'id', label: 'Order ID' },
            { field: 'customerName', label: 'Customer' },
            { field: 'status', label: 'Status' },
          ],
        },
      },
    ],
  };

  const v5ExportBundle = buildSurfaceExportBundle({
    spec: v5DemoSpec,
    catalog: defaultSurfaceCatalog,
    blockName: 'settlement-audit-cockpit',
    componentName: 'SettlementAuditCockpit',
    category: 'ai',
  });

  let codegenMode = $state<'svelte' | 'manifest' | 'dsl' | 'json'>('svelte');
  const compiledOutput = $derived.by(() => {
    if (codegenMode === 'svelte') return v5ExportBundle.svelteCode;
    if (codegenMode === 'manifest') return v5ExportBundle.manifestJson.trimEnd();
    if (codegenMode === 'dsl') return v5ExportBundle.dslContent.trimEnd();
    return v5ExportBundle.jsonContent.trimEnd();
  });

  let showPartialStreamPreview = $state(false);
  const partialSnapshot: PartialStreamingWidgetSnapshot | null = extractPartialStreamingWidget(
    'ordersTbl = ResourceTable("orders_tbl", {"title":"Streaming Orders (Mid-Token)","columns":[{"field":"id","label":"Order ID"},{"field":"customerName","label":"Customer"},{"field":"tot',
  );

  // ─── 4. P1 & P2: VirtualTable 树形分层 + 吸底汇总、非模态 Tour、Interest Invoker ───
  const treeBudgetRows = [
    {
      id: 'org-platform',
      unit: 'Core Runtime Division',
      headcount: 28,
      quarterlyBudget: 840,
      children: [
        {
          id: 'team-decimal',
          unit: 'Financial BigDecimal Engine',
          headcount: 10,
          quarterlyBudget: 320,
          children: [
            { id: 'pod-precision', unit: 'Arbitrary-Scale Ledger Pod', headcount: 4, quarterlyBudget: 140 },
          ],
        },
        { id: 'team-virtual', unit: '2D Virtual Grid & Tree', headcount: 18, quarterlyBudget: 520 },
      ],
    },
    {
      id: 'org-intelligence',
      unit: 'Generative Surface & AI',
      headcount: 22,
      quarterlyBudget: 760,
      children: [
        { id: 'team-codegen', unit: 'Surface-to-Svelte Compiler', headcount: 12, quarterlyBudget: 410 },
        { id: 'team-mcp', unit: 'SEP-1865 Bidirectional MCP-App', headcount: 10, quarterlyBudget: 350 },
      ],
    },
  ];

  let nonModalTourOpen = $state(false);
  let liveTourNote = $state('');
</script>

<section
  class="v5-section"
  data-testid="ecosystem-v5-section"
  aria-label={isZh ? 'V5 高精度金融、AI 推理链、生成转源码与 Open UI 实验台' : 'V5 Precision Finance, ThoughtChain, Surface Codegen & Open UI Lab'}
>
  <div class="v5-head">
    <div>
      <h2 class="v5-title">
        {isZh
          ? '6. 高精度金融 BigDecimal、AI 思维链 (ThoughtChain)、Surface 源码固化与树形汇总表'
          : '6. BigDecimal stringMode, AI ThoughtChain, Surface-to-Svelte Codegen & Tree VirtualTable'}
      </h2>
      <p class="v5-desc">
        {isZh
          ? '覆盖超 64 位无损十进制步进、OpenAI SSE / AG-UI 多步推理时间线、生成式画布一键编译为 Svelte 5 Runes 组件或区块清单、单组件内渐进列流式骨架、树形吸底汇总虚拟表及非模态漫游引导。'
          : 'Demonstrates >64-bit lossless BigDecimal stepping, OpenAI SSE + AG-UI ThoughtChain timelines, Surface-to-Svelte 5 Runes & Block Registry compilation, intra-widget partial streaming skeletons, hierarchical VirtualTable with sticky summary, and non-modal Tour + Interest Invokers.'}
      </p>
    </div>
    <div class="v5-toolbar">
      <Trigger popoverMode="hint" interestInvoker interestDelay={120} loseInterestDelay={120}>
        <Button size="sm" variant="outline" data-testid="v5-interest-invoker-btn">
          {isZh ? '悬停或 Alt+↑ 预览 Open UI 提示层' : 'Hover or Alt+↑ Interest Preview'}
        </Button>
        {#snippet popup()}
          <div class="v5-popover-card" data-testid="v5-interest-popover-card">
            <strong>{isZh ? 'W3C Interest Invoker (popover="hint")' : 'W3C Interest Invoker (popover="hint")'}</strong>
            <span>
              {isZh
                ? '不抢夺当前输入框键盘焦点，也不误关页面上已打开的下拉菜单。'
                : 'Non-focus-stealing top-layer hint popover with @starting-style discrete transitions.'}
            </span>
          </div>
        {/snippet}
      </Trigger>
      <Button
        size="sm"
        variant={nonModalTourOpen ? 'default' : 'outline'}
        onclick={() => { nonModalTourOpen = !nonModalTourOpen; }}
        data-testid="v5-open-nonmodal-tour-btn"
      >
        {isZh
          ? (nonModalTourOpen ? '关闭非模态引导' : '启动非模态交互引导 (mask=false)')
          : (nonModalTourOpen ? 'Close Non-Modal Tour' : 'Launch Non-Modal Tour (mask=false)')}
      </Button>
    </div>
  </div>

  <div class="v5-grid-2">
    <!-- 卡片 A：64 位以上无损 BigDecimal NumericInput + 非模态引导实时输入框 -->
    <div class="v5-card" id="v5-bigdecimal-anchor">
      <div class="v5-card-head">
        <strong class="v5-card-title">
          {isZh ? '无损任意精度 NumericInput (stringMode)' : 'Lossless Arbitrary-Precision NumericInput (stringMode)'}
        </strong>
        <Badge variant="outline">IEEE-754 Zero Loss</Badge>
      </div>
      <p class="v5-muted">
        {isZh
          ? '基于 BigInt 十进制引擎直接运算 20 位整数 + 18 位小数（如雪花 ID 与链上结算金额），点击步进按钮绝不发生 Number 精度截断。'
          : 'Powered by @svadmin/core/big-decimal: steps 20-digit integer + 18-decimal amounts directly via BigInt without Number coercion.'}
      </p>
      <div data-testid="v5-bigdecimal-control">
        <NumericInput
          stringMode
          bind:stringValue={settlementAmount}
          stepString="0.000000000000000002"
          minString="0"
          maxString="99999999999999999999.999999999999999999"
          controls
        />
      </div>
      <div class="v5-readout">
        <span>{isZh ? '当前精确十进制字符串:' : 'Exact Decimal String:'}</span>
        <code data-testid="v5-bigdecimal-value">{String(settlementAmount ?? '')}</code>
      </div>
      <label class="v5-note-field">
        <span class="v5-muted">
          {isZh ? '非模态漫游透传输入验证区（开启引导后仍可直接打字）:' : 'Non-modal Tour live typing verification input:'}
        </span>
        <input
          id="v5-nonmodal-live-input"
          class="v5-text-input"
          data-testid="v5-nonmodal-live-input"
          bind:value={liveTourNote}
          placeholder={isZh ? '开启非模态 Tour 后在此输入备注...' : 'Type here while non-modal Tour is open...'}
        />
      </label>
    </div>

    <!-- 卡片 B：ThoughtChain 多步推理与工具执行时间线 -->
    <div class="v5-card">
      <div class="v5-card-head">
        <strong class="v5-card-title">
          {isZh ? '多步推理与工具调用思维链 (ThoughtChain)' : 'Multi-Step Agent Reasoning & Tool Timeline (ThoughtChain)'}
        </strong>
        <Button size="sm" variant="outline" onclick={replayAgentTrace} data-testid="v5-run-thought-chain-btn">
          {isZh ? `重放 OpenAI SSE 追踪 (#${traceRunCount})` : `Replay OpenAI SSE Trace (#${traceRunCount})`}
        </Button>
      </div>
      <ThoughtChain
        items={thoughtItems}
        locale={isZh ? 'zh' : 'en'}
        title={isZh ? '智能体执行轨迹' : 'Agent Execution Trace'}
        defaultExpandedKeys={[thoughtItems[2]?.key ?? '']}
      />
    </div>
  </div>

  <!-- 卡片 C：Surface -> Svelte 5 Runes / Registry Manifest 源码固化 + 组件内半闭合流式骨架 -->
  <div class="v5-card v5-mt">
    <div class="v5-card-head">
      <div>
        <strong class="v5-card-title">
          {isZh
            ? '生成式画布转 Svelte 5 源码编译器 (compileSurfaceToSvelte) 与半闭合列流式骨架'
            : 'Generative Surface-to-Svelte 5 Compiler & Intra-Widget Partial Prop Streaming'}
        </strong>
      </div>
      <div class="v5-toolbar">
        <Button
          size="sm"
          variant={showPartialStreamPreview ? 'default' : 'outline'}
          onclick={() => { showPartialStreamPreview = !showPartialStreamPreview; }}
          data-testid="v5-stream-partial-btn"
        >
          {isZh
            ? (showPartialStreamPreview ? '当前: 半闭合列流式骨架态' : '预览单组件半闭合流式列骨架')
            : (showPartialStreamPreview ? 'Showing Mid-Token Partial Columns' : 'Simulate Mid-Token Partial Stream')}
        </Button>
        <Button
          size="sm"
          variant={codegenMode === 'svelte' ? 'default' : 'outline'}
          onclick={() => { codegenMode = 'svelte'; }}
          data-testid="v5-codegen-tab-svelte"
        >
          Svelte 5 Runes (.svelte)
        </Button>
        <Button
          size="sm"
          variant={codegenMode === 'manifest' ? 'default' : 'outline'}
          onclick={() => { codegenMode = 'manifest'; }}
          data-testid="v5-codegen-tab-manifest"
        >
          Registry Block (blocks.v1.json)
        </Button>
        <Button
          size="sm"
          variant={codegenMode === 'dsl' ? 'default' : 'outline'}
          onclick={() => { codegenMode = 'dsl'; }}
          data-testid="v5-codegen-tab-dsl"
        >
          Surface DSL (.dsl)
        </Button>
        <Button
          size="sm"
          variant={codegenMode === 'json' ? 'default' : 'outline'}
          onclick={() => { codegenMode = 'json'; }}
          data-testid="v5-codegen-tab-json"
        >
          SurfaceSpec (.surface.json)
        </Button>
      </div>
    </div>

    <SurfaceCodegenToolbar {isZh} testIdPrefix="v5" bundle={v5ExportBundle} />

    {#if showPartialStreamPreview && partialSnapshot}
      <div class="v5-partial-box">
        <SurfaceRenderer
          spec={null}
          policy={v5DemoPolicy}
          partialWidget={partialSnapshot}
          locale={isZh ? 'zh-CN' : 'en'}
        />
      </div>
    {/if}

    <pre class="v5-code" data-testid="v5-codegen-output">{compiledOutput}</pre>
  </div>

  <!-- 卡片 D：VirtualTable 树形分层折叠展开 + 吸底粘性汇总行 -->
  <div class="v5-card v5-mt" data-testid="v5-tree-virtual-table">
    <div class="v5-card-head">
      <strong class="v5-card-title">
        {isZh
          ? 'VirtualTable 树形分层展开与吸底粘性汇总行 (Tree Hierarchy + Sticky Summary)'
          : 'VirtualTable Tree Hierarchy Expansion & Sticky Summary Footer'}
      </strong>
      <Badge variant="secondary">O(viewport) Tree + Pinned Summary</Badge>
    </div>
    <VirtualTable
      items={treeBudgetRows}
      height={220}
      defaultExpandedRowKeys={['org-platform']}
      columns={[
        { key: 'unit', label: isZh ? '组织 / 团队层级' : 'Organization / Pod', width: '280px', fixed: 'left' },
        { key: 'headcount', label: isZh ? '编制人数' : 'Headcount', width: '140px', align: 'right', sortable: true },
        { key: 'quarterlyBudget', label: isZh ? '季度预算 ($k)' : 'Quarterly Budget ($k)', width: '180px', align: 'right', sortable: true },
      ]}
      summary={(rows) => ({
        unit: isZh ? `顶层合计 (${rows.length} 个事业群)` : `Top-Level Total (${rows.length} divisions)`,
        headcount: rows.reduce((acc, r) => acc + Number(r['headcount'] ?? 0), 0),
        quarterlyBudget: `$${rows.reduce((acc, r) => acc + Number(r['quarterlyBudget'] ?? 0), 0)}k`,
      })}
      ariaLabel={isZh ? '部门层级预算虚拟表' : 'Hierarchical budget virtual table'}
    />
  </div>

  <Tour
    bind:open={nonModalTourOpen}
    mask={false}
    closable
    steps={[
      {
        target: '#v5-nonmodal-live-input',
        title: isZh ? '非模态漫游引导 (mask=false)' : 'Non-Modal Interactive Tour (mask=false)',
        description: isZh
          ? '页面不锁定滚动且无遮罩阻挡，您现在可以直接在目标输入框中打字操作。'
          : 'Page scroll stays unlocked and underlying controls remain interactive while guided.',
        placement: 'top',
      },
    ]}
  />
</section>

<style>
  .v5-section {
    margin-bottom: 1.25rem;
    padding: 1.125rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
  }
  .v5-head {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: space-between;
    gap: 0.75rem;
    margin-bottom: 0.875rem;
  }
  .v5-title { margin: 0 0 0.25rem; color: var(--foreground); font-size: 1rem; font-weight: 600; }
  .v5-desc { margin: 0; max-width: 62rem; color: var(--muted-foreground); font-size: 0.8125rem; line-height: 1.5; }
  .v5-toolbar { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .v5-grid-2 {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(21rem, 1fr));
    gap: 0.875rem;
  }
  .v5-mt { margin-top: 0.875rem; }
  .v5-card {
    padding: 0.875rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--background);
    display: flex;
    flex-direction: column;
    gap: 0.625rem;
  }
  .v5-card-head {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
  }
  .v5-card-title { font-size: 0.84375rem; color: var(--foreground); }
  .v5-muted { margin: 0; color: var(--muted-foreground); font-size: 0.78125rem; line-height: 1.45; }
  .v5-readout {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 0.5rem;
    padding: 0.5rem 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    font-size: 0.75rem;
  }
  .v5-readout code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    color: var(--primary);
    word-break: break-all;
  }
  .v5-note-field { display: flex; flex-direction: column; gap: 0.375rem; }
  .v5-text-input {
    height: 2rem;
    padding: 0 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    color: var(--foreground);
    font-size: 0.8125rem;
  }
  .v5-popover-card {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    max-width: 18rem;
    padding: 0.25rem;
    font-size: 0.75rem;
  }
  .v5-partial-box {
    padding: 0.625rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 6px);
    background: var(--card);
  }
  .v5-code {
    margin: 0;
    max-height: 15rem;
    padding: 0.75rem;
    border: 1px solid var(--border);
    border-radius: var(--radius, 4px);
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
    line-height: 1.45;
    overflow: auto;
    white-space: pre;
  }
</style>
