<script lang="ts">
  import '@svadmin/ui/app.theme.css';
  import { ConfigProvider, Input, SegmentedControl, type ControlVariant } from '@svadmin/ui/primitives';
  import { exportThemeTokens, ProCard, type ThemeTokenExportFormat } from '@svadmin/ui/pro';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let format = $state<ThemeTokenExportFormat>('tailwind');
  let radiusPx = $state<number>(4);
  let fontSizePx = $state<number>(14);
  let fontPreset = $state<'system' | 'sans' | 'mono'>('sans');
  let variant = $state<ControlVariant>('outlined');
  let direction = $state<'ltr' | 'rtl'>('ltr');
  const dirOptions = [
    { label: 'LTR', value: 'ltr' as const },
    { label: 'RTL', value: 'rtl' as const },
  ];

  const formatOptions = [
    { label: 'Tailwind @theme', value: 'tailwind' as const },
    { label: 'CSS Variables', value: 'css' as const },
    { label: 'W3C DTCG', value: 'dtcg' as const },
  ];

  const radiusOptions = [0, 2, 4, 6, 8].map((px) => ({ label: `${px}px`, value: px }));
  const fontOptions = [13, 14, 15, 16].map((px) => ({ label: `${px}px`, value: px }));
  const variantOptions: { label: string; value: ControlVariant }[] = [
    { label: 'outlined', value: 'outlined' },
    { label: 'filled', value: 'filled' },
    { label: 'borderless', value: 'borderless' },
    { label: 'underlined', value: 'underlined' },
  ];

  const output = $derived(
    exportThemeTokens(
      {
        borderRadiusPx: radiusPx,
        fontSizePx,
        fontFamilyPreset: fontPreset,
        densityPreset: 'default',
      },
      format,
    ),
  );
</script>

<div class="sv-tok-card not-content" data-sv-demo="theme-tokens">
  <div class="sv-tok-head">
    <h4>{isZh ? '多格式设计令牌导出与全局控件变体' : 'Multi-Format Token Export & Global ControlVariant'}</h4>
    <SegmentedControl options={formatOptions} bind:value={format} size="small" ariaLabel="Token export format" />
  </div>

  <div class="sv-tok-controls">
    <div class="sv-tok-group">
      <span>{isZh ? '圆角' : 'Radius'}</span>
      <SegmentedControl options={radiusOptions} bind:value={radiusPx} size="small" ariaLabel="Radius preset" />
    </div>
    <div class="sv-tok-group">
      <span>{isZh ? '字号' : 'Font Size'}</span>
      <SegmentedControl options={fontOptions} bind:value={fontSizePx} size="small" ariaLabel="Font size preset" />
    </div>
    <div class="sv-tok-group">
      <span>{isZh ? '输入变体' : 'Control Variant'}</span>
      <SegmentedControl options={variantOptions} bind:value={variant} size="small" ariaLabel="Control variant" />
    </div>
    <div class="sv-tok-group">
      <span>{isZh ? '排版方向' : 'Direction'}</span>
      <SegmentedControl options={dirOptions} bind:value={direction} size="small" ariaLabel="Text direction" />
    </div>
    <label class="sv-tok-select">
      <span>{isZh ? '字体预设' : 'Font Preset'}</span>
      <select bind:value={fontPreset}>
        <option value="system">System UI</option>
        <option value="sans">Sans</option>
        <option value="mono">Monospace</option>
      </select>
    </label>
  </div>

  <ConfigProvider {variant} {direction}>
    <ProCard title={isZh ? '实时预览卡片' : 'Live ConfigProvider Surface'}>
      <div dir={direction} style={`border-radius:${radiusPx}px;font-size:${fontSizePx}px;`} class="sv-tok-surface">
        <Input value={isZh ? `variant="${variant}" · dir="${direction}" · radius=${radiusPx}px` : `variant="${variant}" · dir="${direction}" · radius=${radiusPx}px`} aria-label="Theme variant sample" />
      </div>
    </ProCard>
  </ConfigProvider>

  <pre class="sv-tok-code"><code>{output}</code></pre>
</div>

<style>
  .sv-tok-card {
    margin: 1.25rem 0;
    padding: 1rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.625rem;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
    color: var(--sl-color-text);
    display: grid;
    gap: 0.75rem;
  }
  .sv-tok-head { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .sv-tok-head h4 { margin: 0; font-size: 0.95rem; font-weight: 600; }
  .sv-tok-controls { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; }
  .sv-tok-group, .sv-tok-select { display: grid; gap: 0.25rem; font-size: 0.74rem; }
  .sv-tok-select select {
    height: 2rem;
    padding: 0 0.5rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.375rem;
    background: var(--sl-color-bg);
    color: var(--sl-color-text);
    font-size: 0.78rem;
  }
  .sv-tok-surface { display: grid; gap: 0.5rem; }
  .sv-tok-code {
    margin: 0;
    padding: 0.75rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 0.5rem;
    background: var(--sl-color-bg);
    font-size: 0.76rem;
    overflow-x: auto;
  }
</style>
