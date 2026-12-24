<script lang="ts">
  import { Button, ConfigProvider, Input, SegmentedControl, type ControlVariant } from '@svadmin/ui/primitives';
  import { exportThemeTokens, ProCard, type ThemeTokenExportFormat } from '@svadmin/ui/pro';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  let format = $state<ThemeTokenExportFormat>('css');
  let radiusPx = $state<number>(4);
  let fontSizePx = $state<number>(14);
  let fontPreset = $state<'system' | 'sans' | 'mono'>('sans');
  let variant = $state<ControlVariant>('filled');
  let surfaceStyle = $state<'flat' | 'carded'>('flat');
  let direction = $state<'ltr' | 'rtl'>('ltr');
  let buttonRadius = $state<string>('2px');
  let cardPadding = $state<string>('16px');
  const dirOptions = [
    { label: 'LTR', value: 'ltr' as const },
    { label: 'RTL', value: 'rtl' as const },
  ];

  const formatOptions = [
    { label: 'CSS Variables', value: 'css' as const },
    { label: 'Tailwind @theme', value: 'tailwind' as const },
    { label: 'W3C DTCG', value: 'dtcg' as const },
    { label: 'Figma Variables', value: 'figma' as const },
  ];

  const surfaceOptions = $derived([
    { label: isZh ? '极简平铺' : 'Clean Flat', value: 'flat' as const },
    { label: isZh ? 'Pro 卡片工作区' : 'Pro Carded', value: 'carded' as const },
  ]);

  const radiusOptions = [0, 2, 4, 6, 8].map((px) => ({ label: `${px}px`, value: px }));
  const fontOptions = [13, 14, 15, 16].map((px) => ({ label: `${px}px`, value: px }));
  const buttonRadiusOptions = ['2px', '4px', '8px', '999px'].map((v) => ({ label: v, value: v }));
  const variantOptions: { label: string; value: ControlVariant }[] = [
    { label: 'filled', value: 'filled' },
    { label: 'outlined', value: 'outlined' },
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
        surfaceStyle,
        componentTokens: {
          buttonRadius,
          cardPadding,
        },
      },
      format,
    ),
  );
</script>

<div
  class="not-content my-5 grid gap-3 rounded-[10px] border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg-nav,var(--sl-color-bg))] p-4 text-[var(--sl-color-text)]"
  data-sv-demo="theme-tokens"
>
  <div class="flex flex-wrap items-center justify-between gap-2">
    <h4 class="m-0 text-[0.95rem] font-semibold">
      {isZh ? '在线主题工坊：组件级 Token、Pro 卡片模式与多格式导出（含 Figma Variables）' : 'Online Theme Studio: Component Tokens, Pro Carded Mode & Multi-Format Export (incl. Figma Variables)'}
    </h4>
    <SegmentedControl options={formatOptions} bind:value={format} size="small" ariaLabel="Token export format" />
  </div>

  <div class="flex flex-wrap items-end gap-3">
    <div class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '页面容器风格' : 'Page Surface'}</span>
      <SegmentedControl options={surfaceOptions} bind:value={surfaceStyle} size="small" ariaLabel="Surface style" />
    </div>
    <div class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '圆角' : 'Radius'}</span>
      <SegmentedControl options={radiusOptions} bind:value={radiusPx} size="small" ariaLabel="Radius preset" />
    </div>
    <div class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '按钮圆角 (Component Token)' : 'Button.radius'}</span>
      <SegmentedControl options={buttonRadiusOptions} bind:value={buttonRadius} size="small" ariaLabel="Button radius token" />
    </div>
    <div class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '字号' : 'Font Size'}</span>
      <SegmentedControl options={fontOptions} bind:value={fontSizePx} size="small" ariaLabel="Font size preset" />
    </div>
    <div class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '输入变体' : 'Control Variant'}</span>
      <SegmentedControl options={variantOptions} bind:value={variant} size="small" ariaLabel="Control variant" />
    </div>
    <div class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '排版方向' : 'Direction'}</span>
      <SegmentedControl options={dirOptions} bind:value={direction} size="small" ariaLabel="Text direction" />
    </div>
    <label class="grid gap-1 text-[0.74rem]">
      <span>{isZh ? '字体预设' : 'Font Preset'}</span>
      <select
        class="h-8 rounded-md border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] px-2 text-[0.78rem] text-[var(--sl-color-text)]"
        bind:value={fontPreset}
      >
        <option value="system">System UI</option>
        <option value="sans">Sans</option>
        <option value="mono">Monospace</option>
      </select>
    </label>
  </div>

  <div data-svadmin-surface-style={surfaceStyle} class="layout-clean-flat">
    <ConfigProvider
      {variant}
      {direction}
      themeConfig={{
        components: {
          Button: { radius: buttonRadius },
          Card: { padding: cardPadding, radius: `${radiusPx}px` },
        },
      }}
    >
      <ProCard title={isZh ? '实时预览卡片' : 'Live ConfigProvider Surface'}>
        <div dir={direction} style={`font-size:${fontSizePx}px;`} class="grid gap-2">
          <Input value={`variant="${variant}" · surface="${surfaceStyle}" · Button.radius=${buttonRadius}`} aria-label="Theme variant sample" />
          <div class="flex flex-wrap gap-2">
            <Button>{isZh ? '主要操作' : 'Primary'}</Button>
            <Button variant="secondary">{isZh ? '次要操作' : 'Secondary'}</Button>
            <Button variant="outline">{isZh ? '线框按钮' : 'Outline'}</Button>
          </div>
        </div>
      </ProCard>
    </ConfigProvider>
  </div>

  <pre class="m-0 overflow-x-auto rounded-lg border border-[var(--sl-color-hairline)] bg-[var(--sl-color-bg)] p-3 text-[0.76rem]"><code>{output}</code></pre>
</div>
