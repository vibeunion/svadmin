<script lang="ts">
  import { Type } from 'typebox';
  import {
    Badge,
    Button,
    ConfigProvider,
    EmptyState,
    FormItem,
    Input,
  } from '@svadmin/ui';
  import {
    buildInteractiveComponentDocPayload,
    createInteractiveDocCatalogManifest,
  } from '@svadmin/ui/doc-catalog';
  import {
    SUPPORTED_COMPONENT_LOCALES,
    getBuiltinLocalePack,
    resolveLocaleDirection,
    type SupportedComponentLocale,
  } from '@svadmin/ui/locales';
  import {
    buildScopedThemeStyle,
    deriveThemeTokens,
    oklchToHex,
    type ThemeAlgorithmName,
  } from '@svadmin/ui/theme-algorithm';
  import { createSurfaceParamController, type SurfaceCatalog, type SurfacePolicy } from '@svadmin/surface';
  import {
    buildCompactSurfaceOpenUIMessages,
    buildSurfaceOpenUIMessages,
    parseReactiveOpenUISurface,
  } from '@svadmin/surface/openui';

  interface Props {
    isZh?: boolean;
  }

  let { isZh = false }: Props = $props();

  // ─── 1. 交互式组件文档资产与 AI Context Prompt 卡片 (@svadmin/ui/doc-catalog) ───
  const catalogSummary = createInteractiveDocCatalogManifest();
  const featuredComponents = ['Button', 'Table', 'Input', 'Select', 'DatePicker', 'Tabs', 'Modal'] as const;
  let selectedDocComp = $state<string>('Button');
  let activeCodeView = $state<'ai-prompt' | 'svelte5'>('ai-prompt');
  let copiedFeedback = $state(false);

  const activeDocPayload = $derived(buildInteractiveComponentDocPayload(selectedDocComp));

  async function copyActiveDocArtifact(): Promise<void> {
    if (!activeDocPayload || typeof navigator === 'undefined' || !navigator.clipboard) return;
    const text = activeCodeView === 'ai-prompt' ? activeDocPayload.aiContextPrompt : activeDocPayload.svelte5Snippet;
    await navigator.clipboard.writeText(text);
    copiedFeedback = true;
    setTimeout(() => {
      copiedFeedback = false;
    }, 1500);
  }

  // ─── 2. 16 语种实时切换 (含 RTL) + 三层 OKLCH 局部主题推导 (@svadmin/ui/locales + ./theme-algorithm) ───
  const SKY_SEED = oklchToHex({ l: 0.68, c: 0.15, h: 232 });
  const BRAND_SEEDS = [
    { color: SKY_SEED, label: 'Sky' },
    { color: oklchToHex({ l: 0.7, c: 0.15, h: 162 }), label: 'Emerald' },
    { color: oklchToHex({ l: 0.61, c: 0.22, h: 292 }), label: 'Violet' },
  ] as const;
  let activeLocale = $state<SupportedComponentLocale>('zh-TW');
  let brandSeed = $state(SKY_SEED);
  let enableDarkAlg = $state(true);
  let enableCompactAlg = $state(false);
  let demoInputCode = $state('');

  const activeDirection = $derived(resolveLocaleDirection(activeLocale));
  const activePack = $derived(getBuiltinLocalePack(activeLocale));
  const activeAlgorithms = $derived.by((): ThemeAlgorithmName[] => {
    const list: ThemeAlgorithmName[] = ['default'];
    if (enableDarkAlg) list.push('dark');
    if (enableCompactAlg) list.push('compact');
    return list;
  });
  const derivedScopedTheme = $derived(
    deriveThemeTokens({ colorPrimary: brandSeed, borderRadiusPx: 8 }, { algorithms: activeAlgorithms }),
  );
  const scopedInlineStyle = $derived(buildScopedThemeStyle(derivedScopedTheme));

  // ─── 3. 紧凑位置签名与 $param 响应式 OpenUI Lang (@svadmin/surface/openui) ───
  const openUiCatalog: SurfaceCatalog = {
    version: 'v1',
    widgets: [
      {
        type: 'kpi-card',
        dataKind: 'items',
        description: 'Headline KPI metric bound to a filtered resource source',
        propsSchema: Type.Object(
          {
            title: Type.String(),
            unit: Type.Optional(Type.String()),
            precision: Type.Optional(Type.Number()),
          },
          { additionalProperties: false },
        ),
      },
      {
        type: 'note-banner',
        dataKind: 'none',
        description: 'Conditional status callout banner',
        propsSchema: Type.Object(
          {
            text: Type.String(),
            tone: Type.Optional(Type.Union([Type.Literal('info'), Type.Literal('warning')])),
          },
          { additionalProperties: false },
        ),
      },
    ],
  };

  const openUiPolicy: SurfacePolicy = {
    resources: {
      orders: {
        readFields: ['id', 'status', 'amount'],
        filterFields: ['status'],
        sortFields: ['amount'],
        maxPageSize: 50,
      },
    },
  };

  const compactOpenUiProgram = [
    'root = Surface("v7-ops", "Compact Reactive Order Desk", [ordersSrc], [kpiOrders, closedNotice], "md")',
    '$status = Param("enum", "active", "Order Status", ["active", "pending", "closed"])',
    'ordersSrc = Source({"id":"orders","type":"resource-list","resource":"orders","pageSize":20})',
    'bf1 = BindFilter("orders", "status", "eq", "$status")',
    'vw1 = VisibleWhen("notice-closed", "$status", "eq", "closed")',
    'kpiOrders = KpiCard("kpi-orders", "Filtered Orders", "USD", 2, "orders", 6)',
    'closedNotice = NoteBanner("notice-closed", "Showing archived closed order ledger", "info", 6)',
  ].join('\n');

  const legacyMessages = buildSurfaceOpenUIMessages('Order status board', openUiCatalog, openUiPolicy);
  const compactMessages = buildCompactSurfaceOpenUIMessages('Order status board', openUiCatalog, openUiPolicy);
  const compactSavingsPct = Math.round(
    (1 - compactMessages[0].content.length / Math.max(1, legacyMessages[0]?.content.length ?? 1)) * 100,
  );

  const parsedOpenUi = parseReactiveOpenUISurface(compactOpenUiProgram, {
    catalog: openUiCatalog,
    policy: openUiPolicy,
  });

  let activeOrderStatus = $state<'active' | 'pending' | 'closed'>('active');

  const resolvedReactiveSpec = $derived.by(() => {
    const controller = createSurfaceParamController({
      baseSpec: parsedOpenUi.spec,
      bindings: parsedOpenUi.paramBindings,
      catalog: openUiCatalog,
      policy: openUiPolicy,
    });
    controller.setParam('status', activeOrderStatus);
    return controller.getSpec();
  });

  const visibleReactiveWidgets = $derived(
    resolvedReactiveSpec.widgets.filter(
      (w) => !w.visibleWhen || w.visibleWhen.value === activeOrderStatus,
    ),
  );
</script>

<section class="mb-5 grid gap-4 rounded-[var(--radius,6px)] border border-border bg-card p-4.5" data-testid="ecosystem-v7-section" aria-label={isZh ? 'AI 上下文卡片、16 语言与紧凑 OpenUI 实验台' : 'AI Context Cards, 16-Locale & Compact OpenUI Lab'}>
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h2 class="mt-0 mb-1 text-base font-semibold text-foreground">
        {isZh
          ? '7. AI 组件上下文卡片、16 语种 + 三层 OKLCH 推导与紧凑响应式 OpenUI'
          : '7. AI Component Context Cards, 16-Locale + 3-Tier OKLCH & Compact Reactive OpenUI'}
      </h2>
      <p class="m-0 max-w-[62rem] text-[0.8125rem] leading-normal text-muted-foreground">
        {isZh
          ? `汇聚 ${catalogSummary.totalComponents} 个组件交互式规格与 ${catalogSummary.totalComponentTokens} 项组件令牌，提供 16 语种（含 RTL 阿拉伯语）局部 OKLCH 派生预览，以及节省 ${compactSavingsPct}% 系统提示词体积的 $param 紧凑 OpenUI Lang 解析器。`
          : `Unifies ${catalogSummary.totalComponents} interactive component specs & ${catalogSummary.totalComponentTokens} tokens, 16-locale (incl. RTL) scoped OKLCH derivation, and a -${compactSavingsPct}% compact $param OpenUI Lang bridge.`}
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-[0.45rem]">
      <Badge variant="secondary">Locales: {SUPPORTED_COMPONENT_LOCALES.length}</Badge>
      <Badge variant="outline">OpenUI Prompt: -{compactSavingsPct}%</Badge>
    </div>
  </div>

  <div class="grid grid-cols-[minmax(0,1fr)] gap-3.5 min-[58rem]:grid-cols-2">
    <div class="flex min-w-0 flex-col gap-[0.65rem] rounded-[var(--radius,6px)] border border-border bg-background p-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[0.85rem] text-foreground">
        <strong>{isZh ? 'AI 组件上下文卡片 (@svadmin/ui/doc-catalog)' : 'AI Component Context Card (@svadmin/ui/doc-catalog)'}</strong>
        <div class="flex flex-wrap items-center gap-[0.45rem]">
          <Button
            size="sm"
            variant={activeCodeView === 'ai-prompt' ? 'default' : 'outline'}
            onclick={() => { activeCodeView = 'ai-prompt'; }}
          >
            AI Prompt
          </Button>
          <Button
            size="sm"
            variant={activeCodeView === 'svelte5' ? 'default' : 'outline'}
            onclick={() => { activeCodeView = 'svelte5'; }}
          >
            Svelte 5
          </Button>
          <Button size="sm" variant="secondary" onclick={copyActiveDocArtifact} data-testid="copy-ai-context-btn">
            {copiedFeedback ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制' : 'Copy')}
          </Button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-[0.45rem]" role="group" aria-label="Component selector">
        {#each featuredComponents as comp (comp)}
          <Button
            size="sm"
            variant={selectedDocComp === comp ? 'default' : 'outline'}
            onclick={() => { selectedDocComp = comp; }}
          >
            {comp}
          </Button>
        {/each}
      </div>

      {#if activeDocPayload}
        <p class="m-0 text-xs text-muted-foreground">
          Slots: <code>{activeDocPayload.semanticSlots.join(', ') || 'class'}</code> · Tokens: <code>{activeDocPayload.componentTokens.length}</code>
        </p>
        <pre class="m-0 max-h-54 overflow-auto rounded-[var(--radius,4px)] border border-border bg-card p-[0.65rem] text-[0.72rem] leading-[1.45] break-words whitespace-pre-wrap text-foreground" data-testid="doc-catalog-preview">{activeCodeView === 'ai-prompt' ? activeDocPayload.aiContextPrompt : activeDocPayload.svelte5Snippet}</pre>
      {/if}
    </div>

    <div class="flex min-w-0 flex-col gap-[0.65rem] rounded-[var(--radius,6px)] border border-border bg-background p-3.5">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[0.85rem] text-foreground">
        <strong>{isZh ? '16 语种切换 (含 RTL) 与三层 OKLCH 局部主题' : '16-Locale Switcher (RTL) & Scoped 3-Tier OKLCH'}</strong>
        <div class="flex flex-wrap items-center gap-[0.45rem]">
          <Button
            size="sm"
            variant={enableDarkAlg ? 'default' : 'outline'}
            onclick={() => { enableDarkAlg = !enableDarkAlg; }}
          >
            {enableDarkAlg ? 'Algorithm: Dark' : 'Algorithm: Light'}
          </Button>
          <Button
            size="sm"
            variant={enableCompactAlg ? 'default' : 'outline'}
            onclick={() => { enableCompactAlg = !enableCompactAlg; }}
          >
            {enableCompactAlg ? 'Compact: ON' : 'Compact: OFF'}
          </Button>
        </div>
      </div>

      <div class="flex flex-wrap items-center gap-[0.45rem]">
        <label class="inline-flex items-center gap-[0.4rem] text-[0.78rem] text-foreground">
          <span>Locale:</span>
          <select
            class="rounded-[var(--radius,4px)] border border-border bg-card px-2 py-1 text-[0.78rem] text-foreground"
            bind:value={activeLocale}
            aria-label={isZh ? '选择预览语言包' : 'Select preview locale'}
            data-testid="v7-locale-select"
          >
            {#each SUPPORTED_COMPONENT_LOCALES as code (code)}
              <option value={code}>{code}</option>
            {/each}
          </select>
        </label>
        <div class="flex flex-wrap items-center gap-[0.45rem]" role="group" aria-label="Brand seed color">
          {#each BRAND_SEEDS as seed (seed.color)}
            <Button
              size="sm"
              variant={brandSeed === seed.color ? 'default' : 'outline'}
              onclick={() => { brandSeed = seed.color; }}
            >
              {seed.label}
            </Button>
          {/each}
        </div>
      </div>

      <div
        class="rounded-[var(--radius,6px)] border border-border bg-background p-[0.85rem] text-foreground"
        dir={activeDirection}
        style={scopedInlineStyle}
        data-testid="v7-scoped-locale-box"
      >
        <ConfigProvider locale={activeLocale} direction={activeDirection} size={enableCompactAlg ? 'small' : 'default'}>
          <div class="grid gap-[0.65rem]">
            <div class="flex flex-wrap items-center gap-[0.45rem]">
              <Badge variant="outline">dir={activeDirection}</Badge>
              <Badge variant="secondary">{activePack?.messages['common.confirm'] ?? 'Confirm'}</Badge>
              <Badge variant="outline">{activePack?.messages['queryFilter.search'] ?? 'Search'}</Badge>
            </div>
            <FormItem
              field="clusterCode"
              label={isZh ? '紧凑气泡校验字段 (errorDisplay="popover")' : 'Compact Popover Validation (errorDisplay="popover")'}
              errorDisplay="popover"
              validateStatus={demoInputCode.trim().length === 0 ? 'error' : 'success'}
              help={demoInputCode.trim().length === 0 ? (isZh ? '聚焦或悬停查看零位移错误气泡' : 'Focus or hover to inspect zero-shift error popover') : undefined}
            >
              {#snippet children({ inputId, describedBy })}
                <Input
                  id={inputId}
                  aria-describedby={describedBy}
                  bind:value={demoInputCode}
                  placeholder={activePack?.messages['datePicker.selectDate'] ?? 'Type cluster code...'}
                />
              {/snippet}
            </FormItem>
            <EmptyState illustration="simple" />
          </div>
        </ConfigProvider>
      </div>
    </div>
  </div>

  <div class="col-span-full flex min-w-0 flex-col gap-[0.65rem] rounded-[var(--radius,6px)] border border-border bg-background p-3.5">
    <div class="flex flex-wrap items-center justify-between gap-2 text-[0.85rem] text-foreground">
      <strong>
        {isZh
          ? `紧凑位置签名与 $param 响应式 OpenUI Lang（提示词 ${legacyMessages[0]?.content.length ?? 0} -> ${compactMessages[0].content.length} 字符，节省 ${compactSavingsPct}%）`
          : `Compact Positional & $param Reactive OpenUI Lang (${legacyMessages[0]?.content.length ?? 0} -> ${compactMessages[0].content.length} chars, -${compactSavingsPct}%)`}
      </strong>
      <div class="flex flex-wrap items-center gap-[0.45rem]" role="group" aria-label="Reactive $status parameter">
        {#each ['active', 'pending', 'closed'] as const as st (st)}
          <Button
            size="sm"
            variant={activeOrderStatus === st ? 'default' : 'outline'}
            onclick={() => { activeOrderStatus = st; }}
            data-testid="v7-openui-status-{st}"
          >
            $status = "{st}"
          </Button>
        {/each}
      </div>
    </div>

    <div class="grid grid-cols-[minmax(0,1fr)] gap-3.5 min-[58rem]:grid-cols-2">
      <pre class="m-0 max-h-54 overflow-auto rounded-[var(--radius,4px)] border border-border bg-card p-[0.65rem] text-[0.72rem] leading-[1.45] break-words whitespace-pre-wrap text-foreground">{compactOpenUiProgram}</pre>
      <div class="flex min-w-0 flex-col gap-[0.45rem]" data-testid="v7-openui-resolved">
        <p class="m-0 text-xs text-muted-foreground">
          {isZh ? '编译后实时生效过滤条件与可见组件：' : 'Resolved DataProvider filters & visible widgets:'}
        </p>
        <pre class="m-0 max-h-54 overflow-auto rounded-[var(--radius,4px)] border border-border bg-card p-[0.65rem] text-[0.72rem] leading-[1.45] break-words whitespace-pre-wrap text-foreground">{JSON.stringify(
          {
            activeFilters: resolvedReactiveSpec.dataSources[0]?.type === 'resource-list' ? resolvedReactiveSpec.dataSources[0].filters : [],
            visibleWidgetIds: visibleReactiveWidgets.map((w) => ({ id: w.id, type: w.type, props: w.props })),
          },
          null,
          2,
        )}</pre>
      </div>
    </div>
  </div>
</section>
