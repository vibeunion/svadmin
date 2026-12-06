<script lang="ts">
  import '@svadmin/ui/app.theme.css';
  import {
    Alert,
    Badge,
    Button,
    ColorPicker,
    ConfigProvider,
    Input,
    NumberInput,
    SegmentedControl,
    SpaceCompact,
    Tag,
  } from '@svadmin/ui/primitives';
  import { ProDescriptions, type ProDescriptionItem } from '@svadmin/ui/pro';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let componentSize = $state<'sm' | 'md' | 'lg'>('md');
  let density = $state<'default' | 'compact'>('default');
  let controlsMode = $state<'embed' | 'button'>('embed');
  let amount = $state<number | null>(1280);
  let colorMode = $state<'single' | 'gradient'>('gradient');
  let accentColor = $state('linear-gradient(90deg, #165DFF 0%, #722ED1 100%)');
  let endpointHost = $state('api.svadmin.dev');
  let showCode = $state(false);

  const sizeOptions = $derived([
    { label: isZh ? '小 sm' : 'sm', value: 'sm' as const },
    { label: isZh ? '中 md' : 'md', value: 'md' as const },
    { label: isZh ? '大 lg' : 'lg', value: 'lg' as const },
  ]);

  const densityOptions = $derived([
    { label: isZh ? '标准' : 'Default', value: 'default' as const },
    { label: isZh ? '紧凑' : 'Compact', value: 'compact' as const },
  ]);

  const stepperOptions = $derived([
    { label: isZh ? '内嵌 +/-' : 'Embed', value: 'embed' as const },
    { label: isZh ? '左右按钮' : 'Button', value: 'button' as const },
  ]);

  const summaryItems = $derived<ProDescriptionItem[]>([
    { key: 'size', label: isZh ? '全局尺寸' : 'Component Size', value: componentSize, type: 'tag', tone: 'primary' },
    { key: 'density', label: isZh ? '布局密度' : 'Density', value: density, type: 'badge', tone: 'neutral' },
    { key: 'amount', label: isZh ? '配额金额' : 'Quota', value: amount ?? 0, type: 'currency', currency: 'USD' },
    { key: 'color', label: isZh ? '色值令牌' : 'Accent Token', value: accentColor, copyable: true, ellipsis: true },
  ]);

  const codeSnippet = $derived(`<ConfigProvider componentSize="${componentSize}" density="${density}">
  <SpaceCompact>
    <Input bind:value={endpointHost} />
    <Button type="button">Ping</Button>
  </SpaceCompact>
  <NumberInput
    bind:value={amount}
    controls
    controlsMode="${controlsMode}"
    prefix="$"
    suffix="USD"
  />
  <ColorPicker bind:value={accentColor} mode="${colorMode}" allowModeSwitch />
</ConfigProvider>`);
</script>

<div class="sv-live-sandbox not-content" data-sv-live-sandbox>
  <div class="sv-live-header">
    <div>
      <h4>{isZh ? '@svadmin/ui 实时组件沙箱（真实包产物）' : 'Live @svadmin/ui Component Sandbox (Real Package Runtime)'}</h4>
      <p>
        {isZh
          ? '直接运行 @svadmin/ui/primitives 与 @svadmin/ui/pro，动态调节 ConfigProvider、NumberInput 与渐变 ColorPicker。'
          : 'Runs directly on @svadmin/ui/primitives and @svadmin/ui/pro with live ConfigProvider, NumberInput, and gradient ColorPicker props.'}
      </p>
    </div>
    <div class="sv-live-actions">
      <Badge status="processing" text={isZh ? '实时运行' : 'Live'} />
      <Button type="button" variant="outline" size="sm" onclick={() => { showCode = !showCode; }}>
        {showCode ? (isZh ? '隐藏代码' : 'Hide Code') : (isZh ? '查看代码' : 'View Code')}
      </Button>
    </div>
  </div>

  <div class="sv-live-controls">
    <div class="sv-live-control-item">
      <span>{isZh ? '尺寸 (componentSize)' : 'Size'}</span>
      <SegmentedControl options={sizeOptions} bind:value={componentSize} ariaLabel="Component size" size="small" />
    </div>
    <div class="sv-live-control-item">
      <span>{isZh ? '密度 (density)' : 'Density'}</span>
      <SegmentedControl options={densityOptions} bind:value={density} ariaLabel="Density" size="small" />
    </div>
    <div class="sv-live-control-item">
      <span>{isZh ? '步进器模式' : 'Stepper Mode'}</span>
      <SegmentedControl options={stepperOptions} bind:value={controlsMode} ariaLabel="Stepper mode" size="small" />
    </div>
  </div>

  <ConfigProvider {componentSize} {density}>
    <div class="sv-live-surface">
      <Alert.Root variant="info">
        <Alert.Title>{isZh ? 'ConfigProvider 上下文已生效' : 'ConfigProvider Context Active'}</Alert.Title>
        <Alert.Description>
          {isZh
            ? `当前尺寸 ${componentSize} · 密度 ${density} · 步进器 ${controlsMode}`
            : `Active size=${componentSize}, density=${density}, controlsMode=${controlsMode}`}
        </Alert.Description>
      </Alert.Root>

      <div class="sv-live-row">
        <div class="sv-live-field">
          <span class="sv-live-label">{isZh ? 'SpaceCompact 组合栏' : 'SpaceCompact Toolbar'}</span>
          <SpaceCompact>
            <Input bind:value={endpointHost} aria-label="API host" />
            <Button type="button">{isZh ? '探测' : 'Ping'}</Button>
          </SpaceCompact>
        </div>

        <div class="sv-live-field">
          <span class="sv-live-label">{isZh ? 'NumberInput 步进 + 前后缀 + 格式化' : 'NumberInput Controls + Formatter'}</span>
          <NumberInput
            bind:value={amount}
            controls={true}
            {controlsMode}
            step={50}
            prefix="$"
            suffix="USD"
            formatter={(raw: string) => (raw ? `$ ${raw}` : '')}
            parser={(raw: string) => raw.replace(/[^0-9.-]/g, '')}
          />
        </div>

        <div class="sv-live-field">
          <span class="sv-live-label">{isZh ? 'ColorPicker 单色 / 渐变切换' : 'ColorPicker Solid & Gradient'}</span>
          <div class="flex flex-wrap items-center gap-2">
            <ColorPicker bind:value={accentColor} bind:mode={colorMode} allowModeSwitch={true} showText={true} allowClear={true} />
            <Tag color="blue">{colorMode === 'gradient' ? 'linear-gradient' : 'solid'}</Tag>
          </div>
        </div>
      </div>

      <ProDescriptions
        title={isZh ? '实时状态快照（ProDescriptions）' : 'Live State Snapshot (ProDescriptions)'}
        items={summaryItems}
        columns={2}
        bordered
      />
    </div>
  </ConfigProvider>

  {#if showCode}
    <pre class="sv-live-code"><code>{codeSnippet}</code></pre>
  {/if}
</div>

<style>
  .sv-live-sandbox {
    margin: 1.5rem 0;
    padding: 1.25rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 10px;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
    display: grid;
    gap: 1rem;
  }
  .sv-live-header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: flex-start;
    gap: 0.75rem;
  }
  .sv-live-header h4 {
    margin: 0;
    font-size: 1rem;
    font-weight: 600;
  }
  .sv-live-header p {
    margin: 0.25rem 0 0;
    font-size: 0.85rem;
    color: var(--sl-color-gray-3);
  }
  .sv-live-actions {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }
  .sv-live-controls {
    display: flex;
    flex-wrap: wrap;
    gap: 1rem;
    padding: 0.75rem;
    border-radius: 8px;
    border: 1px solid var(--sl-color-hairline);
    background: var(--sl-color-bg);
  }
  .sv-live-control-item {
    display: grid;
    gap: 0.35rem;
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--sl-color-gray-2);
  }
  .sv-live-surface {
    display: grid;
    gap: 1rem;
    padding: 1rem;
    border-radius: 8px;
    border: 1px solid var(--border, var(--sl-color-hairline));
    background: var(--background, var(--sl-color-bg));
    color: var(--foreground, inherit);
  }
  .sv-live-row {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 1rem;
  }
  .sv-live-field {
    display: grid;
    gap: 0.4rem;
    align-content: start;
  }
  .sv-live-label {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--muted-foreground, var(--sl-color-gray-3));
  }
  .sv-live-code {
    margin: 0;
    padding: 0.875rem;
    border-radius: 8px;
    border: 1px solid var(--sl-color-hairline);
    background: var(--sl-color-bg);
    font-size: 0.8rem;
    overflow: auto;
  }
</style>
