<script lang="ts">
  import {
    Alert,
    Badge,
    Button,
    Card,
    ColorPicker,
    ConfigProvider,
    DataTable,
    Form,
    FormItem,
    Input,
    NumberInput,
    Result,
    SegmentedControl,
    SpaceCompact,
    Switch,
    Tag,
    type ControlVariant,
  } from '@svadmin/ui/primitives';
  import { ProDescriptions, type ProDescriptionItem } from '@svadmin/ui/pro';
  import LiveUiSandboxExtended from './LiveUiSandboxExtended.svelte';
  import {
    ALERT_TYPE_OPTIONS,
    BADGE_STATUS_OPTIONS,
    buildWorkbenchSnippet,
    BUTTON_SHAPE_OPTIONS,
    BUTTON_VARIANT_OPTIONS,
    FORM_LAYOUT_OPTIONS,
    INPUT_STATUS_OPTIONS,
    RESULT_STATUS_OPTIONS,
    SAMPLE_TABLE_COLUMNS,
    SAMPLE_TABLE_ROWS,
    SWITCH_TYPE_OPTIONS,
    TAG_COLOR_OPTIONS,
    WORKBENCH_CATEGORIES,
    WORKBENCH_COMPONENTS,
    WORKBENCH_DIR_OPTIONS,
    WORKBENCH_VARIANT_OPTIONS,
    type WorkbenchCategoryId,
    type WorkbenchComponentId,
  } from './live-sandbox-presets';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let activeCategory = $state<WorkbenchCategoryId>('all');
  let activeComponent = $state<WorkbenchComponentId>('button');
  let previewTheme = $state<'light' | 'dark'>('light');
  let componentSize = $state<'sm' | 'md' | 'lg'>('md');
  let density = $state<'default' | 'compact'>('default');
  let variant = $state<ControlVariant>('outlined');
  let direction = $state<'ltr' | 'rtl'>('ltr');
  let controlsDisabled = $state(false);
  let loading = $state(false);
  let bordered = $state(true);

  let buttonVariant = $state<'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | 'dashed'>('default');
  let buttonShape = $state<'square' | 'round' | 'circle'>('square');
  let buttonClicks = $state(0);

  let tagColor = $state('blue');
  let tagClosable = $state(false);
  let tagCheckable = $state(true);
  let tagChecked = $state(true);
  let tagVisible = $state(true);

  let alertType = $state<'info' | 'success' | 'warning' | 'error'>('info');
  let alertClosable = $state(false);
  let alertVisible = $state(true);

  let switchChecked = $state(true);
  let switchType = $state<'circle' | 'round' | 'line'>('circle');

  let inputValue = $state('api.svadmin.dev');
  let inputStatus = $state<'normal' | 'success' | 'warning' | 'error'>('normal');
  let inputAllowClear = $state(true);

  let badgeStatus = $state<'processing' | 'success' | 'error' | 'warning' | 'default'>('processing');
  let badgeCount = $state(8);
  let badgeDot = $state(false);

  let formLayout = $state<'vertical' | 'horizontal' | 'inline'>('vertical');
  let formModel = $state<Record<string, unknown>>({ serviceName: 'billing-api', region: 'us-west-2' });
  let formSubmitted = $state('');

  let cardHoverable = $state(true);
  let resultStatus = $state<'success' | 'error' | 'info' | 'warning' | '403' | '404' | '500'>('success');

  let controlsMode = $state<'embed' | 'button'>('embed');
  let amount = $state<number | null>(1280);
  let colorMode = $state<'single' | 'gradient'>('gradient');
  let accentColor = $state('linear-gradient(90deg, #165DFF 0%, #722ED1 100%)');
  let endpointHost = $state('api.svadmin.dev');
  let pingCount = $state(0);
  let lastPingedHost = $state('');

  let showCode = $state(true);
  let copiedCode = $state(false);

  const visibleComponents = $derived(
    activeCategory === 'all'
      ? WORKBENCH_COMPONENTS
      : WORKBENCH_COMPONENTS.filter((item) => item.category === activeCategory),
  );

  const sizeOptions = $derived([
    { label: isZh ? '小 sm' : 'sm', value: 'sm' as const },
    { label: isZh ? '中 md' : 'md', value: 'md' as const },
    { label: isZh ? '大 lg' : 'lg', value: 'lg' as const },
  ]);
  const themeOptions = $derived([
    { label: isZh ? '浅色' : 'Light', value: 'light' as const },
    { label: isZh ? '深色' : 'Dark', value: 'dark' as const },
  ]);
  const densityOptions = $derived([
    { label: isZh ? '标准' : 'Default', value: 'default' as const },
    { label: isZh ? '紧凑' : 'Compact', value: 'compact' as const },
  ]);

  const summaryItems = $derived<ProDescriptionItem[]>([
    { key: 'size', label: isZh ? '全局尺寸' : 'Component Size', value: componentSize, type: 'tag', tone: 'primary' },
    { key: 'density', label: isZh ? '布局密度' : 'Density', value: `${density} · ${variant}`, type: 'badge', tone: 'neutral' },
    { key: 'amount', label: isZh ? '配额金额' : 'Quota', value: amount ?? 0, type: 'currency', currency: 'USD' },
    { key: 'color', label: isZh ? '色值令牌' : 'Accent Token', value: accentColor, copyable: true, ellipsis: true },
  ]);

  const activeMeta = $derived(
    WORKBENCH_COMPONENTS.find((item) => item.id === activeComponent) ?? WORKBENCH_COMPONENTS[0],
  );

  const CORE_IDS = new Set<WorkbenchComponentId>([
    'button', 'tag', 'alert', 'switch', 'input', 'badge', 'table', 'form', 'card', 'result', 'config',
  ]);

  const codeSnippet = $derived(
    buildWorkbenchSnippet({
      activeComponent, componentSize, density, variant, direction,
      disabled: controlsDisabled, loading, bordered, buttonVariant, buttonShape,
      tagColor, tagClosable, tagCheckable, alertType, alertClosable,
      switchChecked, switchType, inputStatus, inputAllowClear, badgeStatus,
      badgeCount, badgeDot, formLayout, cardHoverable, resultStatus,
      controlsMode, colorMode, accentColor,
    }),
  );

  function selectCategory(category: WorkbenchCategoryId): void {
    activeCategory = category;
    const list = category === 'all'
      ? WORKBENCH_COMPONENTS
      : WORKBENCH_COMPONENTS.filter((item) => item.category === category);
    if (list.length > 0 && !list.some((item) => item.id === activeComponent)) {
      activeComponent = list[0].id;
    }
  }

  function resetSandbox(): void {
    activeCategory = 'all';
    previewTheme = 'light'; componentSize = 'md'; density = 'default';
    variant = 'outlined'; direction = 'ltr'; controlsDisabled = false;
    loading = false; bordered = true; buttonVariant = 'default';
    buttonShape = 'square'; buttonClicks = 0; tagColor = 'blue';
    tagClosable = false; tagCheckable = true; tagChecked = true; tagVisible = true;
    alertType = 'info'; alertClosable = false; alertVisible = true;
    switchChecked = true; switchType = 'circle'; inputValue = 'api.svadmin.dev';
    inputStatus = 'normal'; inputAllowClear = true; badgeStatus = 'processing';
    badgeCount = 8; badgeDot = false; formLayout = 'vertical';
    formModel = { serviceName: 'billing-api', region: 'us-west-2' };
    formSubmitted = ''; cardHoverable = true; resultStatus = 'success';
    controlsMode = 'embed'; amount = 1280; colorMode = 'gradient';
    accentColor = 'linear-gradient(90deg, #165DFF 0%, #722ED1 100%)';
    endpointHost = 'api.svadmin.dev'; pingCount = 0; lastPingedHost = '';
  }

  async function copySnippet(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard?.writeText) return;
    try {
      await navigator.clipboard.writeText(codeSnippet);
      copiedCode = true;
      setTimeout(() => { copiedCode = false; }, 1500);
    } catch {
      copiedCode = false;
    }
  }
</script>

<div class="not-content my-6 grid gap-4 rounded-[10px] border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-5" data-sv-live-sandbox>
  <div class="flex flex-wrap items-start justify-between gap-3">
    <div>
      <h4 class="m-0 text-base font-semibold">{isZh ? '@svadmin/ui 实时组件工作台' : '@svadmin/ui Live Component Workbench'}</h4>
      <p class="mt-1 mb-0 text-[0.85rem] text-[var(--sl-color-gray-3)]">
        {isZh
          ? `覆盖 ${WORKBENCH_COMPONENTS.length} 个核心与 Pro 组件：按分类切换并实时调节变体、尺寸、方向与主题，同步生成 Svelte 5 代码。`
          : `Explore ${WORKBENCH_COMPONENTS.length} interactive primitives and ProComponents across 6 categories with synchronized Svelte 5 code.`}
      </p>
    </div>
    <div class="flex flex-wrap items-center gap-2">
      <Badge status="processing" text={isZh ? '实时运行' : 'Live'} />
      <Button type="button" variant="ghost" size="sm" onclick={resetSandbox}>{isZh ? '重置' : 'Reset'}</Button>
      <Button type="button" variant="outline" size="sm" onclick={() => { showCode = !showCode; }}>
        {showCode ? (isZh ? '隐藏代码' : 'Hide Code') : (isZh ? '显示代码' : 'Show Code')}
      </Button>
      <a class="inline-flex items-center rounded-[6px] border border-[var(--sl-color-hairline)] px-[0.65rem] py-[0.35rem] text-[0.78rem] font-medium text-inherit no-underline" href="https://stackblitz.com/github/vibeunion/svadmin/tree/main/example" target="_blank" rel="noopener noreferrer">
        {isZh ? 'StackBlitz 打开 ↗' : 'Open in StackBlitz ↗'}
      </a>
    </div>
  </div>

  <div class="flex flex-wrap gap-[0.4rem]" role="tablist" aria-label={isZh ? '组件分类' : 'Component categories'}>
    {#each WORKBENCH_CATEGORIES as cat (cat.id)}
      <button
        type="button"
        role="tab"
        aria-selected={activeCategory === cat.id}
        class="cursor-pointer rounded-full border px-[0.65rem] py-1 text-[0.74rem] font-semibold {activeCategory === cat.id ? 'border-[var(--sl-color-accent,var(--primary))] bg-[var(--sl-color-accent-low,transparent)] text-[var(--sl-color-text-accent,var(--primary))]' : 'border-[var(--sl-color-hairline)] bg-transparent text-[var(--sl-color-gray-2)]'}"
        onclick={() => selectCategory(cat.id)}
      >
        {isZh ? cat.zhLabel : cat.label}
      </button>
    {/each}
  </div>

  <div class="flex flex-wrap gap-[0.4rem]" role="tablist" aria-label={isZh ? '组件选择器' : 'Component selector'}>
    {#each visibleComponents as item (item.id)}
      <button
        type="button"
        role="tab"
        aria-selected={activeComponent === item.id}
        class="cursor-pointer rounded-[6px] border bg-[var(--sl-color-bg)] px-[0.7rem] py-[0.35rem] text-[0.78rem] {activeComponent === item.id ? 'border-[var(--sl-color-accent,var(--primary))] font-semibold text-[var(--sl-color-text-accent,var(--primary))]' : 'border-[var(--sl-color-hairline)] font-medium text-[var(--sl-color-gray-2)]'}"
        onclick={() => { activeComponent = item.id; }}
      >
        {isZh ? item.zhLabel : item.label}
      </button>
    {/each}
  </div>

  <div class="flex flex-wrap items-end gap-x-4 gap-y-3.5 rounded-[8px] border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3">
    <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]">
      <span>{isZh ? '预览主题' : 'Theme'}</span>
      <SegmentedControl options={themeOptions} bind:value={previewTheme} ariaLabel="Preview theme" size="small" />
    </div>
    <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]">
      <span>{isZh ? '尺寸 (size)' : 'Size'}</span>
      <SegmentedControl options={sizeOptions} bind:value={componentSize} ariaLabel="Component size" size="small" />
    </div>
    <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]">
      <span>{isZh ? '方向 (dir)' : 'Direction'}</span>
      <SegmentedControl options={WORKBENCH_DIR_OPTIONS} bind:value={direction} ariaLabel="Text direction" size="small" />
    </div>

    {#if activeComponent === 'button'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>variant</span><SegmentedControl options={BUTTON_VARIANT_OPTIONS} bind:value={buttonVariant} ariaLabel="Button variant" size="small" /></div>
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>shape</span><SegmentedControl options={BUTTON_SHAPE_OPTIONS} bind:value={buttonShape} ariaLabel="Button shape" size="small" /></div>
    {:else if activeComponent === 'tag'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>color</span><SegmentedControl options={TAG_COLOR_OPTIONS} bind:value={tagColor} ariaLabel="Tag color" size="small" /></div>
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>closable</span><Switch bind:checked={tagClosable} aria-label="Tag closable" /></label>
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>checkable</span><Switch bind:checked={tagCheckable} aria-label="Tag checkable" /></label>
    {:else if activeComponent === 'alert'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>type</span><SegmentedControl options={ALERT_TYPE_OPTIONS} bind:value={alertType} ariaLabel="Alert type" size="small" /></div>
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>closable</span><Switch bind:checked={alertClosable} aria-label="Alert closable" /></label>
    {:else if activeComponent === 'switch'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>type</span><SegmentedControl options={SWITCH_TYPE_OPTIONS} bind:value={switchType} ariaLabel="Switch type" size="small" /></div>
    {:else if activeComponent === 'input' || activeComponent === 'form' || activeComponent === 'config'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>variant</span><SegmentedControl options={WORKBENCH_VARIANT_OPTIONS} bind:value={variant} ariaLabel="Control variant" size="small" /></div>
      {#if activeComponent === 'input'}
        <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>status</span><SegmentedControl options={INPUT_STATUS_OPTIONS} bind:value={inputStatus} ariaLabel="Input status" size="small" /></div>
      {:else if activeComponent === 'form'}
        <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>layout</span><SegmentedControl options={FORM_LAYOUT_OPTIONS} bind:value={formLayout} ariaLabel="Form layout" size="small" /></div>
      {:else}
        <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>density</span><SegmentedControl options={densityOptions} bind:value={density} ariaLabel="Density" size="small" /></div>
        <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>controlsMode</span><SegmentedControl options={[{ label: 'embed', value: 'embed' }, { label: 'button', value: 'button' }]} bind:value={controlsMode} ariaLabel="Stepper mode" size="small" /></div>
      {/if}
    {:else if activeComponent === 'badge'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>status</span><SegmentedControl options={BADGE_STATUS_OPTIONS} bind:value={badgeStatus} ariaLabel="Badge status" size="small" /></div>
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>dot</span><Switch bind:checked={badgeDot} aria-label="Badge dot" /></label>
    {:else if activeComponent === 'table'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>density</span><SegmentedControl options={densityOptions} bind:value={density} ariaLabel="Table density" size="small" /></div>
    {:else if activeComponent === 'result'}
      <div class="grid gap-[0.35rem] text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>status</span><SegmentedControl options={RESULT_STATUS_OPTIONS} bind:value={resultStatus} ariaLabel="Result status" size="small" /></div>
    {/if}

    {#if ['tag', 'table', 'card', 'proCard'].includes(activeComponent)}
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>bordered</span><Switch bind:checked={bordered} aria-label="Bordered" /></label>
    {/if}
    {#if activeComponent === 'card'}
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>hoverable</span><Switch bind:checked={cardHoverable} aria-label="Hoverable" /></label>
    {/if}
    {#if ['button', 'tag', 'switch', 'table', 'card', 'proCard', 'kpiCard', 'statistic', 'checkCardGroup'].includes(activeComponent)}
      <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>loading</span><Switch bind:checked={loading} aria-label="Loading state" /></label>
    {/if}
    <label class="inline-flex items-center gap-2 pb-1 text-xs font-semibold text-[var(--sl-color-gray-2)]"><span>{isZh ? '禁用态' : 'disabled'}</span><Switch bind:checked={controlsDisabled} aria-label="Disabled state" /></label>
  </div>

  <ConfigProvider {componentSize} {density} {variant} {direction}>
    <div class="grid gap-4 rounded-[8px] border border-[var(--border,var(--sl-color-hairline))] bg-[var(--background,var(--sl-color-bg))] p-4 text-[var(--foreground,inherit)]" class:dark={previewTheme === 'dark'} data-theme="indigo" data-design-theme={previewTheme} dir={direction}>
      <div class="flex flex-wrap justify-between font-mono text-[0.72rem] text-[var(--muted-foreground,var(--sl-color-gray-3))] ">
        <span>{activeMeta.pkg} · {activeMeta.category}</span>
        <span>theme={previewTheme} · size={componentSize} · dir={direction}</span>
      </div>

      {#if activeComponent === 'button'}
        <div class="flex min-h-14 flex-wrap items-center gap-3">
          <Button variant={buttonVariant} size={componentSize} shape={buttonShape} {loading} disabled={controlsDisabled} onclick={() => { buttonClicks += 1; }}>
            {buttonShape === 'circle' ? 'GO' : isZh ? '执行操作' : 'Execute Action'}
          </Button>
          <span class="font-mono text-xs text-[var(--muted-foreground,var(--sl-color-gray-3))]">{isZh ? `点击次数：${buttonClicks}` : `Clicked: ${buttonClicks} time(s)`}</span>
        </div>
      {:else if activeComponent === 'tag'}
        <div class="flex min-h-14 flex-wrap items-center gap-3">
          {#if tagVisible}
            <Tag color={tagColor} size={componentSize === 'sm' ? 'small' : componentSize === 'lg' ? 'large' : 'default'} {bordered} closable={tagClosable} checkable={tagCheckable} bind:checked={tagChecked} {loading} disabled={controlsDisabled} onClose={() => { tagVisible = false; }}>
              Production
            </Tag>
          {:else}
            <Button size="sm" variant="outline" onclick={() => { tagVisible = true; }}>{isZh ? '恢复标签' : 'Restore Tag'}</Button>
          {/if}
          <span class="font-mono text-xs text-[var(--muted-foreground,var(--sl-color-gray-3))]">{tagCheckable ? `checked=${tagChecked}` : 'static tag'}</span>
        </div>
      {:else if activeComponent === 'alert'}
        <div class="grid min-h-14 gap-3">
          {#if alertVisible}
            <Alert.Root type={alertType} title={isZh ? '运行时状态通知' : 'System Status Notice'} content={isZh ? '工作节点配置已同步到最新状态契约。' : 'Runtime configuration synchronized across active nodes.'} closable={alertClosable} showIcon afterClose={() => { alertVisible = false; }} />
          {:else}
            <Button size="sm" variant="outline" onclick={() => { alertVisible = true; }}>{isZh ? '重新显示 Alert' : 'Show Alert Again'}</Button>
          {/if}
        </div>
      {:else if activeComponent === 'switch'}
        <div class="flex min-h-14 flex-wrap items-center gap-3">
          <Switch bind:checked={switchChecked} type={switchType} size={componentSize === 'sm' ? 'small' : componentSize === 'lg' ? 'large' : 'default'} {loading} disabled={controlsDisabled} checkedText="ON" uncheckedText="OFF" />
          <span class="font-mono text-xs text-[var(--muted-foreground,var(--sl-color-gray-3))]">checked={switchChecked}</span>
        </div>
      {:else if activeComponent === 'input'}
        <div class="grid min-h-14 gap-3">
          <Input bind:value={inputValue} {variant} size={componentSize} status={inputStatus} allowClear={inputAllowClear} disabled={controlsDisabled} placeholder={isZh ? '输入服务主机地址' : 'Enter endpoint host'} aria-label="Live input preview" />
          <span class="font-mono text-xs text-[var(--muted-foreground,var(--sl-color-gray-3))]">value="{inputValue ?? ''}"</span>
        </div>
      {:else if activeComponent === 'badge'}
        <div class="flex min-h-14 flex-wrap items-center gap-3">
          <Badge status={badgeStatus} count={badgeCount} dot={badgeDot} text="Queue Healthy" />
          <Button size="sm" variant="outline" onclick={() => { badgeCount += 1; }}>+1</Button>
          <Button size="sm" variant="ghost" onclick={() => { badgeCount = Math.max(0, badgeCount - 1); }}>-1</Button>
        </div>
      {:else if activeComponent === 'table'}
        <div class="grid min-h-14 gap-3">
          <DataTable columns={SAMPLE_TABLE_COLUMNS} data={SAMPLE_TABLE_ROWS} size={density === 'compact' ? 'compact' : 'default'} {bordered} {loading} />
        </div>
      {:else if activeComponent === 'form'}
        <div class="grid min-h-14 gap-3">
          <Form bind:model={formModel} layout={formLayout} {variant} disabled={controlsDisabled} onFinish={(values) => { formSubmitted = JSON.stringify(values); }}>
            <FormItem name="serviceName" label={isZh ? '服务名称' : 'Service Name'} required>
              {#snippet children({ value, setValue })}
                <Input value={String(value ?? '')} oninput={(e) => setValue(e.currentTarget.value)} aria-label="Service Name" />
              {/snippet}
            </FormItem>
            <FormItem name="region" label={isZh ? '部署区域' : 'Region'}>
              {#snippet children({ value, setValue })}
                <Input value={String(value ?? '')} oninput={(e) => setValue(e.currentTarget.value)} aria-label="Region" />
              {/snippet}
            </FormItem>
            <Button type="submit" size="sm" disabled={controlsDisabled}>{isZh ? '提交校验' : 'Validate & Submit'}</Button>
          </Form>
          {#if formSubmitted}<span class="font-mono text-xs text-[var(--muted-foreground,var(--sl-color-gray-3))]">onFinish: {formSubmitted}</span>{/if}
        </div>
      {:else if activeComponent === 'card'}
        <div class="grid min-h-14 gap-3">
          <Card.Root title={isZh ? '集群运行概览' : 'Cluster Overview'} size={componentSize === 'sm' ? 'sm' : 'default'} {bordered} hoverable={cardHoverable} {loading}>
            <p>{isZh ? '当前活跃工作节点可用性 99.98%，平均响应延迟 18ms。' : 'Active worker pool running at 99.98% availability with 18ms p50 latency.'}</p>
          </Card.Root>
        </div>
      {:else if activeComponent === 'result'}
        <div class="grid min-h-14 gap-3">
          <Result status={resultStatus} title={isZh ? '流水线校验结果' : 'Operation Summary'} subTitle={isZh ? '构建、类型检查与端到端基线已全部完成。' : 'Deployment pipeline completed verification checks.'}>
            {#snippet extra()}
              <Button variant="outline" size="sm" onclick={() => { resultStatus = 'success'; }}>{isZh ? '返回工作台' : 'Back to Dashboard'}</Button>
            {/snippet}
          </Result>
        </div>
      {:else if activeComponent === 'config'}
        <div class="grid grid-cols-[repeat(auto-fit,minmax(220px,1fr))] gap-4">
          <div class="grid content-start gap-[0.4rem]">
            <span class="text-xs font-semibold text-[var(--muted-foreground,var(--sl-color-gray-3))]">{isZh ? 'SpaceCompact 组合栏' : 'SpaceCompact Toolbar'}</span>
            <SpaceCompact>
              <Input bind:value={endpointHost} disabled={controlsDisabled} aria-label="API host" />
              <Button type="button" disabled={controlsDisabled} onclick={() => { pingCount += 1; lastPingedHost = endpointHost.trim() || 'localhost'; }}>{isZh ? '探测' : 'Ping'}</Button>
            </SpaceCompact>
            {#if pingCount > 0}<Badge status="success" text={isZh ? `已探测 ${lastPingedHost}（第 ${pingCount} 次）` : `Pinged ${lastPingedHost} (#${pingCount})`} />{/if}
          </div>
          <div class="grid content-start gap-[0.4rem]">
            <span class="text-xs font-semibold text-[var(--muted-foreground,var(--sl-color-gray-3))]">{isZh ? 'NumberInput 步进 + 格式化' : 'NumberInput Controls + Formatter'}</span>
            <NumberInput bind:value={amount} controls={true} {controlsMode} disabled={controlsDisabled} step={50} prefix="$" suffix="USD" formatter={(raw: string) => (raw ? `$ ${raw}` : '')} parser={(raw: string) => raw.replace(/[^0-9.-]/g, '')} />
          </div>
          <div class="grid content-start gap-[0.4rem]">
            <span class="text-xs font-semibold text-[var(--muted-foreground,var(--sl-color-gray-3))]">{isZh ? 'ColorPicker 单色 / 渐变' : 'ColorPicker Solid & Gradient'}</span>
            <div class="flex flex-wrap items-center gap-2">
              <ColorPicker bind:value={accentColor} bind:mode={colorMode} allowModeSwitch={true} showText={true} allowClear={true} disabled={controlsDisabled} />
              <Tag color="blue">{colorMode === 'gradient' ? 'linear-gradient' : 'solid'}</Tag>
            </div>
          </div>
        </div>
        <ProDescriptions title={isZh ? '实时状态快照（ProDescriptions）' : 'Live State Snapshot (ProDescriptions)'} items={summaryItems} columns={2} bordered />
      {:else if !CORE_IDS.has(activeComponent)}
        <LiveUiSandboxExtended {activeComponent} {isZh} disabled={controlsDisabled} {loading} {bordered} {controlsMode} />
      {/if}
    </div>
  </ConfigProvider>

  {#if showCode}
    <div class="grid gap-2">
      <div class="flex flex-wrap items-center justify-between gap-2 text-[0.78rem]">
        <span>{isZh ? '同步 Svelte 5 代码片段' : 'Synchronized Svelte 5 Snippet'}</span>
        <Button type="button" variant="outline" size="sm" onclick={copySnippet}>
          {copiedCode ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制代码' : 'Copy Code')}
        </Button>
      </div>
      <pre class="m-0 overflow-auto rounded-[8px] border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3.5 text-[0.8rem]"><code>{codeSnippet}</code></pre>
    </div>
  {/if}
</div>
