<script lang="ts">
  import '@svadmin/ui/app.theme.css';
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

<div class="sv-live-sandbox not-content" data-sv-live-sandbox>
  <div class="sv-live-header">
    <div>
      <h4>{isZh ? '@svadmin/ui 实时组件工作台' : '@svadmin/ui Live Component Workbench'}</h4>
      <p>
        {isZh
          ? `覆盖 ${WORKBENCH_COMPONENTS.length} 个核心与 Pro 组件：按分类切换并实时调节变体、尺寸、方向与主题，同步生成 Svelte 5 代码。`
          : `Explore ${WORKBENCH_COMPONENTS.length} interactive primitives and ProComponents across 6 categories with synchronized Svelte 5 code.`}
      </p>
    </div>
    <div class="sv-live-actions">
      <Badge status="processing" text={isZh ? '实时运行' : 'Live'} />
      <Button type="button" variant="ghost" size="sm" onclick={resetSandbox}>{isZh ? '重置' : 'Reset'}</Button>
      <Button type="button" variant="outline" size="sm" onclick={() => { showCode = !showCode; }}>
        {showCode ? (isZh ? '隐藏代码' : 'Hide Code') : (isZh ? '显示代码' : 'Show Code')}
      </Button>
      <a class="sv-live-stackblitz" href="https://stackblitz.com/github/vibeunion/svadmin/tree/main/example" target="_blank" rel="noopener noreferrer">
        {isZh ? 'StackBlitz 打开 ↗' : 'Open in StackBlitz ↗'}
      </a>
    </div>
  </div>

  <div class="sv-live-categories" role="tablist" aria-label={isZh ? '组件分类' : 'Component categories'}>
    {#each WORKBENCH_CATEGORIES as cat (cat.id)}
      <button type="button" role="tab" aria-selected={activeCategory === cat.id} class="sv-live-cat" class:sv-live-cat-active={activeCategory === cat.id} onclick={() => selectCategory(cat.id)}>
        {isZh ? cat.zhLabel : cat.label}
      </button>
    {/each}
  </div>

  <div class="sv-live-selector" role="tablist" aria-label={isZh ? '组件选择器' : 'Component selector'}>
    {#each visibleComponents as item (item.id)}
      <button type="button" role="tab" aria-selected={activeComponent === item.id} class="sv-live-tab" class:sv-live-tab-active={activeComponent === item.id} onclick={() => { activeComponent = item.id; }}>
        {isZh ? item.zhLabel : item.label}
      </button>
    {/each}
  </div>

  <div class="sv-live-controls">
    <div class="sv-live-control-item">
      <span>{isZh ? '预览主题' : 'Theme'}</span>
      <SegmentedControl options={themeOptions} bind:value={previewTheme} ariaLabel="Preview theme" size="small" />
    </div>
    <div class="sv-live-control-item">
      <span>{isZh ? '尺寸 (size)' : 'Size'}</span>
      <SegmentedControl options={sizeOptions} bind:value={componentSize} ariaLabel="Component size" size="small" />
    </div>
    <div class="sv-live-control-item">
      <span>{isZh ? '方向 (dir)' : 'Direction'}</span>
      <SegmentedControl options={WORKBENCH_DIR_OPTIONS} bind:value={direction} ariaLabel="Text direction" size="small" />
    </div>

    {#if activeComponent === 'button'}
      <div class="sv-live-control-item"><span>variant</span><SegmentedControl options={BUTTON_VARIANT_OPTIONS} bind:value={buttonVariant} ariaLabel="Button variant" size="small" /></div>
      <div class="sv-live-control-item"><span>shape</span><SegmentedControl options={BUTTON_SHAPE_OPTIONS} bind:value={buttonShape} ariaLabel="Button shape" size="small" /></div>
    {:else if activeComponent === 'tag'}
      <div class="sv-live-control-item"><span>color</span><SegmentedControl options={TAG_COLOR_OPTIONS} bind:value={tagColor} ariaLabel="Tag color" size="small" /></div>
      <label class="sv-live-control-toggle"><span>closable</span><Switch bind:checked={tagClosable} aria-label="Tag closable" /></label>
      <label class="sv-live-control-toggle"><span>checkable</span><Switch bind:checked={tagCheckable} aria-label="Tag checkable" /></label>
    {:else if activeComponent === 'alert'}
      <div class="sv-live-control-item"><span>type</span><SegmentedControl options={ALERT_TYPE_OPTIONS} bind:value={alertType} ariaLabel="Alert type" size="small" /></div>
      <label class="sv-live-control-toggle"><span>closable</span><Switch bind:checked={alertClosable} aria-label="Alert closable" /></label>
    {:else if activeComponent === 'switch'}
      <div class="sv-live-control-item"><span>type</span><SegmentedControl options={SWITCH_TYPE_OPTIONS} bind:value={switchType} ariaLabel="Switch type" size="small" /></div>
    {:else if activeComponent === 'input' || activeComponent === 'form' || activeComponent === 'config'}
      <div class="sv-live-control-item"><span>variant</span><SegmentedControl options={WORKBENCH_VARIANT_OPTIONS} bind:value={variant} ariaLabel="Control variant" size="small" /></div>
      {#if activeComponent === 'input'}
        <div class="sv-live-control-item"><span>status</span><SegmentedControl options={INPUT_STATUS_OPTIONS} bind:value={inputStatus} ariaLabel="Input status" size="small" /></div>
      {:else if activeComponent === 'form'}
        <div class="sv-live-control-item"><span>layout</span><SegmentedControl options={FORM_LAYOUT_OPTIONS} bind:value={formLayout} ariaLabel="Form layout" size="small" /></div>
      {:else}
        <div class="sv-live-control-item"><span>density</span><SegmentedControl options={densityOptions} bind:value={density} ariaLabel="Density" size="small" /></div>
        <div class="sv-live-control-item"><span>controlsMode</span><SegmentedControl options={[{ label: 'embed', value: 'embed' }, { label: 'button', value: 'button' }]} bind:value={controlsMode} ariaLabel="Stepper mode" size="small" /></div>
      {/if}
    {:else if activeComponent === 'badge'}
      <div class="sv-live-control-item"><span>status</span><SegmentedControl options={BADGE_STATUS_OPTIONS} bind:value={badgeStatus} ariaLabel="Badge status" size="small" /></div>
      <label class="sv-live-control-toggle"><span>dot</span><Switch bind:checked={badgeDot} aria-label="Badge dot" /></label>
    {:else if activeComponent === 'table'}
      <div class="sv-live-control-item"><span>density</span><SegmentedControl options={densityOptions} bind:value={density} ariaLabel="Table density" size="small" /></div>
    {:else if activeComponent === 'result'}
      <div class="sv-live-control-item"><span>status</span><SegmentedControl options={RESULT_STATUS_OPTIONS} bind:value={resultStatus} ariaLabel="Result status" size="small" /></div>
    {/if}

    {#if ['tag', 'table', 'card', 'proCard'].includes(activeComponent)}
      <label class="sv-live-control-toggle"><span>bordered</span><Switch bind:checked={bordered} aria-label="Bordered" /></label>
    {/if}
    {#if activeComponent === 'card'}
      <label class="sv-live-control-toggle"><span>hoverable</span><Switch bind:checked={cardHoverable} aria-label="Hoverable" /></label>
    {/if}
    {#if ['button', 'tag', 'switch', 'table', 'card', 'proCard', 'kpiCard', 'statistic', 'checkCardGroup'].includes(activeComponent)}
      <label class="sv-live-control-toggle"><span>loading</span><Switch bind:checked={loading} aria-label="Loading state" /></label>
    {/if}
    <label class="sv-live-control-toggle"><span>{isZh ? '禁用态' : 'disabled'}</span><Switch bind:checked={controlsDisabled} aria-label="Disabled state" /></label>
  </div>

  <ConfigProvider {componentSize} {density} {variant} {direction}>
    <div class="sv-live-surface" class:dark={previewTheme === 'dark'} data-theme="indigo" data-design-theme={previewTheme} dir={direction}>
      <div class="sv-live-surface-meta">
        <span>{activeMeta.pkg} · {activeMeta.category}</span>
        <span>theme={previewTheme} · size={componentSize} · dir={direction}</span>
      </div>

      {#if activeComponent === 'button'}
        <div class="sv-live-stage">
          <Button variant={buttonVariant} size={componentSize} shape={buttonShape} {loading} disabled={controlsDisabled} onclick={() => { buttonClicks += 1; }}>
            {buttonShape === 'circle' ? 'GO' : isZh ? '执行操作' : 'Execute Action'}
          </Button>
          <span class="sv-live-hint">{isZh ? `点击次数：${buttonClicks}` : `Clicked: ${buttonClicks} time(s)`}</span>
        </div>
      {:else if activeComponent === 'tag'}
        <div class="sv-live-stage">
          {#if tagVisible}
            <Tag color={tagColor} size={componentSize === 'sm' ? 'small' : componentSize === 'lg' ? 'large' : 'default'} {bordered} closable={tagClosable} checkable={tagCheckable} bind:checked={tagChecked} {loading} disabled={controlsDisabled} onClose={() => { tagVisible = false; }}>
              Production
            </Tag>
          {:else}
            <Button size="sm" variant="outline" onclick={() => { tagVisible = true; }}>{isZh ? '恢复标签' : 'Restore Tag'}</Button>
          {/if}
          <span class="sv-live-hint">{tagCheckable ? `checked=${tagChecked}` : 'static tag'}</span>
        </div>
      {:else if activeComponent === 'alert'}
        <div class="sv-live-stage sv-live-stage-block">
          {#if alertVisible}
            <Alert.Root type={alertType} title={isZh ? '运行时状态通知' : 'System Status Notice'} content={isZh ? '工作节点配置已同步到最新状态契约。' : 'Runtime configuration synchronized across active nodes.'} closable={alertClosable} showIcon afterClose={() => { alertVisible = false; }} />
          {:else}
            <Button size="sm" variant="outline" onclick={() => { alertVisible = true; }}>{isZh ? '重新显示 Alert' : 'Show Alert Again'}</Button>
          {/if}
        </div>
      {:else if activeComponent === 'switch'}
        <div class="sv-live-stage">
          <Switch bind:checked={switchChecked} type={switchType} size={componentSize === 'sm' ? 'small' : componentSize === 'lg' ? 'large' : 'default'} {loading} disabled={controlsDisabled} checkedText="ON" uncheckedText="OFF" />
          <span class="sv-live-hint">checked={switchChecked}</span>
        </div>
      {:else if activeComponent === 'input'}
        <div class="sv-live-stage sv-live-stage-block">
          <Input bind:value={inputValue} {variant} size={componentSize} status={inputStatus} allowClear={inputAllowClear} disabled={controlsDisabled} placeholder={isZh ? '输入服务主机地址' : 'Enter endpoint host'} aria-label="Live input preview" />
          <span class="sv-live-hint">value="{inputValue ?? ''}"</span>
        </div>
      {:else if activeComponent === 'badge'}
        <div class="sv-live-stage">
          <Badge status={badgeStatus} count={badgeCount} dot={badgeDot} text="Queue Healthy" />
          <Button size="sm" variant="outline" onclick={() => { badgeCount += 1; }}>+1</Button>
          <Button size="sm" variant="ghost" onclick={() => { badgeCount = Math.max(0, badgeCount - 1); }}>-1</Button>
        </div>
      {:else if activeComponent === 'table'}
        <div class="sv-live-stage sv-live-stage-block">
          <DataTable columns={SAMPLE_TABLE_COLUMNS} data={SAMPLE_TABLE_ROWS} size={density === 'compact' ? 'compact' : 'default'} {bordered} {loading} />
        </div>
      {:else if activeComponent === 'form'}
        <div class="sv-live-stage sv-live-stage-block">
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
          {#if formSubmitted}<span class="sv-live-hint">onFinish: {formSubmitted}</span>{/if}
        </div>
      {:else if activeComponent === 'card'}
        <div class="sv-live-stage sv-live-stage-block">
          <Card.Root title={isZh ? '集群运行概览' : 'Cluster Overview'} size={componentSize === 'sm' ? 'sm' : 'default'} {bordered} hoverable={cardHoverable} {loading}>
            <p>{isZh ? '当前活跃工作节点可用性 99.98%，平均响应延迟 18ms。' : 'Active worker pool running at 99.98% availability with 18ms p50 latency.'}</p>
          </Card.Root>
        </div>
      {:else if activeComponent === 'result'}
        <div class="sv-live-stage sv-live-stage-block">
          <Result status={resultStatus} title={isZh ? '流水线校验结果' : 'Operation Summary'} subTitle={isZh ? '构建、类型检查与端到端基线已全部完成。' : 'Deployment pipeline completed verification checks.'}>
            {#snippet extra()}
              <Button variant="outline" size="sm" onclick={() => { resultStatus = 'success'; }}>{isZh ? '返回工作台' : 'Back to Dashboard'}</Button>
            {/snippet}
          </Result>
        </div>
      {:else if activeComponent === 'config'}
        <div class="sv-live-row">
          <div class="sv-live-field">
            <span class="sv-live-label">{isZh ? 'SpaceCompact 组合栏' : 'SpaceCompact Toolbar'}</span>
            <SpaceCompact>
              <Input bind:value={endpointHost} disabled={controlsDisabled} aria-label="API host" />
              <Button type="button" disabled={controlsDisabled} onclick={() => { pingCount += 1; lastPingedHost = endpointHost.trim() || 'localhost'; }}>{isZh ? '探测' : 'Ping'}</Button>
            </SpaceCompact>
            {#if pingCount > 0}<Badge status="success" text={isZh ? `已探测 ${lastPingedHost}（第 ${pingCount} 次）` : `Pinged ${lastPingedHost} (#${pingCount})`} />{/if}
          </div>
          <div class="sv-live-field">
            <span class="sv-live-label">{isZh ? 'NumberInput 步进 + 格式化' : 'NumberInput Controls + Formatter'}</span>
            <NumberInput bind:value={amount} controls={true} {controlsMode} disabled={controlsDisabled} step={50} prefix="$" suffix="USD" formatter={(raw: string) => (raw ? `$ ${raw}` : '')} parser={(raw: string) => raw.replace(/[^0-9.-]/g, '')} />
          </div>
          <div class="sv-live-field">
            <span class="sv-live-label">{isZh ? 'ColorPicker 单色 / 渐变' : 'ColorPicker Solid & Gradient'}</span>
            <div class="sv-live-color-row">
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
    <div class="sv-live-code-editor">
      <div class="sv-live-code-bar">
        <span>{isZh ? '同步 Svelte 5 代码片段' : 'Synchronized Svelte 5 Snippet'}</span>
        <Button type="button" variant="outline" size="sm" onclick={copySnippet}>
          {copiedCode ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制代码' : 'Copy Code')}
        </Button>
      </div>
      <pre class="sv-live-code"><code>{codeSnippet}</code></pre>
    </div>
  {/if}
</div>

<style>
  .sv-live-sandbox { margin: 1.5rem 0; padding: 1.25rem; border: 1px solid var(--sl-color-hairline); border-radius: 10px; background: var(--sl-color-bg-nav, var(--sl-color-bg)); display: grid; gap: 1rem; }
  .sv-live-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 0.75rem; }
  .sv-live-header h4 { margin: 0; font-size: 1rem; font-weight: 600; }
  .sv-live-header p { margin: 0.25rem 0 0; font-size: 0.85rem; color: var(--sl-color-gray-3); }
  .sv-live-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .sv-live-stackblitz { display: inline-flex; align-items: center; padding: 0.35rem 0.65rem; border-radius: 6px; border: 1px solid var(--sl-color-hairline); font-size: 0.78rem; font-weight: 500; text-decoration: none; color: inherit; }
  .sv-live-categories, .sv-live-selector { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .sv-live-cat { padding: 0.25rem 0.65rem; border-radius: 999px; border: 1px solid var(--sl-color-hairline); background: transparent; color: var(--sl-color-gray-2); font-size: 0.74rem; font-weight: 600; cursor: pointer; }
  .sv-live-cat-active { border-color: var(--sl-color-accent, var(--primary)); background: var(--sl-color-accent-low, transparent); color: var(--sl-color-text-accent, var(--primary)); }
  .sv-live-tab { padding: 0.35rem 0.7rem; border-radius: 6px; border: 1px solid var(--sl-color-hairline); background: var(--sl-color-bg); color: var(--sl-color-gray-2); font-size: 0.78rem; font-weight: 500; cursor: pointer; }
  .sv-live-tab-active { border-color: var(--sl-color-accent, var(--primary)); color: var(--sl-color-text-accent, var(--primary)); font-weight: 600; }
  .sv-live-controls { display: flex; flex-wrap: wrap; align-items: flex-end; gap: 0.875rem 1rem; padding: 0.75rem; border-radius: 8px; border: 1px solid var(--sl-color-hairline); background: var(--sl-color-bg); }
  .sv-live-control-item { display: grid; gap: 0.35rem; font-size: 0.75rem; font-weight: 600; color: var(--sl-color-gray-2); }
  .sv-live-control-toggle { display: inline-flex; align-items: center; gap: 0.5rem; font-size: 0.75rem; font-weight: 600; color: var(--sl-color-gray-2); padding-bottom: 0.25rem; }
  .sv-live-surface { display: grid; gap: 1rem; padding: 1rem; border-radius: 8px; border: 1px solid var(--border, var(--sl-color-hairline)); background: var(--background, var(--sl-color-bg)); color: var(--foreground, inherit); }
  .sv-live-surface-meta { display: flex; flex-wrap: wrap; justify-content: space-between; font-size: 0.72rem; font-family: ui-monospace, monospace; color: var(--muted-foreground, var(--sl-color-gray-3)); }
  :global(.sv-live-stage) { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; min-height: 3.5rem; }
  :global(.sv-live-stage-block) { display: grid; gap: 0.75rem; }
  :global(.sv-live-hint) { font-size: 0.75rem; font-family: ui-monospace, monospace; color: var(--muted-foreground, var(--sl-color-gray-3)); }
  :global(.sv-live-row) { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
  .sv-live-field { display: grid; gap: 0.4rem; align-content: start; }
  :global(.sv-live-color-row) { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .sv-live-label { font-size: 0.75rem; font-weight: 600; color: var(--muted-foreground, var(--sl-color-gray-3)); }
  .sv-live-code-editor { display: grid; gap: 0.5rem; }
  .sv-live-code-bar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.5rem; font-size: 0.78rem; }
  .sv-live-code { margin: 0; padding: 0.875rem; border-radius: 8px; border: 1px solid var(--sl-color-hairline); background: var(--sl-color-bg); font-size: 0.8rem; overflow: auto; }
</style>
