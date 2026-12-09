<script lang="ts">
  import '@svadmin/ui/app.theme.css';
  import {
    Alert,
    Badge,
    Button,
    ConfigProvider,
    Input,
    SegmentedControl,
    Switch,
    Tag,
  } from '@svadmin/ui/primitives';
  import {
    exportThemeTokens,
    parseImportedThemeTokens,
    type ThemeTokenExportFormat,
  } from '@svadmin/ui/pro';

  interface Props {
    locale?: 'en' | 'zh-CN';
  }

  let { locale = 'en' }: Props = $props();
  const isZh = $derived(locale === 'zh-CN');

  const PRESETS = [
    { name: 'Cobalt', zh: '默认蓝', hex: '#165DFF', h: 256, c: 0.22, l: 0.56 },
    { name: 'Violet', zh: '紫罗兰', hex: '#722ED1', h: 294, c: 0.22, l: 0.50 },
    { name: 'Emerald', zh: '翡翠绿', hex: '#00B42A', h: 145, c: 0.20, l: 0.65 },
    { name: 'Amber', zh: '琥珀橙', hex: '#FF7D00', h: 52, c: 0.20, l: 0.70 },
    { name: 'Crimson', zh: '绯红', hex: '#F53F3F', h: 25, c: 0.21, l: 0.61 },
  ] as const;

  let hue = $state(256);
  let chroma = $state(0.22);
  let lightness = $state(0.56);
  let importedBrandHex = $state<string | null>(null);
  let radiusPx = $state<0 | 2 | 4 | 6 | 8>(4);
  let fontSizePx = $state<13 | 14 | 15 | 16>(14);
  let densityPreset = $state<'compact' | 'default' | 'comfortable'>('default');
  let buttonRadiusPx = $state(4);
  let cardPaddingPx = $state(16);
  let tableRowHeightPx = $state(44);
  let exportFormat = $state<ThemeTokenExportFormat>('css');
  let copied = $state(false);
  let importText = $state('');
  let importStatus = $state('');
  let alertVisible = $state(true);

  function clamp01(v: number): number {
    return Math.min(1, Math.max(0, v));
  }

  function oklchToHexLocal(l: number, c: number, h: number): string {
    const rad = (h * Math.PI) / 180;
    const a = c * Math.cos(rad);
    const b = c * Math.sin(rad);
    const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
    const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
    const s_ = l - 0.0894841775 * a - 1.2914855480 * b;
    const l3 = l_ * l_ * l_;
    const m3 = m_ * m_ * m_;
    const s3 = s_ * s_ * s_;
    const toSrgb = (lin: number): number => {
      const cLin = clamp01(lin);
      const srgb = cLin <= 0.0031308 ? 12.92 * cLin : 1.055 * cLin ** (1 / 2.4) - 0.055;
      return Math.round(clamp01(srgb) * 255);
    };
    const r = toSrgb(+4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3);
    const g = toSrgb(-1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3);
    const bl = toSrgb(-0.0041960863 * l3 - 0.7034186147 * m3 + 1.7076147010 * s3);
    return `#${[r, g, bl].map((x) => x.toString(16).padStart(2, '0')).join('').toUpperCase()}`;
  }

  function relativeLum(hex: string): number {
    const n = parseInt(hex.slice(1), 16);
    const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const s = v / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * (ch[0] ?? 0) + 0.7152 * (ch[1] ?? 0) + 0.0722 * (ch[2] ?? 0);
  }

  function contrastRatio(hexA: string, hexB: string): number {
    const l1 = relativeLum(hexA);
    const l2 = relativeLum(hexB);
    return Math.round(((Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05)) * 100) / 100;
  }

  const brandHex = $derived(importedBrandHex ?? oklchToHexLocal(lightness, chroma, hue));
  const whiteContrast = $derived(contrastRatio('#FFFFFF', brandHex));
  const primaryForeground = $derived(whiteContrast >= 4.5 ? '#FFFFFF' : '#111827');
  const surfaceContrastLight = $derived(contrastRatio(brandHex, '#FFFFFF'));
  const surfaceContrastDark = $derived(contrastRatio(brandHex, '#17171A'));

  const tokenPayload = $derived(
    exportThemeTokens(
      {
        theme: 'light',
        customBrandColor: brandHex,
        borderRadiusPx: radiusPx,
        fontSizePx,
        densityPreset,
        componentTokens: {
          buttonRadius: `${buttonRadiusPx}px`,
          cardPadding: `${cardPaddingPx}px`,
          tableRowHeight: `${tableRowHeightPx}px`,
        },
      },
      exportFormat,
    ),
  );

  const liveCssOverrides = $derived({
    '--primary': brandHex,
    '--primary-foreground': primaryForeground,
    '--radius': `${radiusPx}px`,
    '--svadmin-font-size-base': `${fontSizePx}px`,
    '--svadmin-button-radius': `${buttonRadiusPx}px`,
    '--svadmin-card-padding': `${cardPaddingPx}px`,
    '--svadmin-table-row-height': `${tableRowHeightPx}px`,
  });

  const radiusOptions = ([0, 2, 4, 6, 8] as const).map((px) => ({ label: `${px}px`, value: px }));
  const fontSizeOptions = ([13, 14, 15, 16] as const).map((px) => ({ label: `${px}px`, value: px }));
  const densityOptions = $derived([
    { label: isZh ? '紧凑' : 'Compact', value: 'compact' as const },
    { label: isZh ? '标准' : 'Default', value: 'default' as const },
    { label: isZh ? '宽松' : 'Comfortable', value: 'comfortable' as const },
  ]);

  const formatOptions: Array<{ label: string; value: ThemeTokenExportFormat }> = [
    { label: 'CSS', value: 'css' },
    { label: 'Tailwind', value: 'tailwind' },
    { label: 'W3C DTCG', value: 'dtcg' },
    { label: 'Figma', value: 'figma' },
    { label: 'Style Dict', value: 'style-dictionary' },
    { label: 'JSON', value: 'json' },
  ];

  function resetStudio(): void {
    hue = 256;
    chroma = 0.22;
    lightness = 0.56;
    importedBrandHex = null;
    radiusPx = 4;
    fontSizePx = 14;
    densityPreset = 'default';
    buttonRadiusPx = 4;
    cardPaddingPx = 16;
    tableRowHeightPx = 44;
    alertVisible = true;
    importStatus = '';
  }

  async function copyOutput(): Promise<void> {
    if (typeof navigator === 'undefined' || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(tokenPayload);
      copied = true;
      setTimeout(() => { copied = false; }, 1500);
    } catch {
      copied = false;
    }
  }

  function applyImported(): void {
    const res = parseImportedThemeTokens(importText);
    if (!res.ok) {
      importStatus = res.error;
      return;
    }
    if (res.patch.customBrandColor) importedBrandHex = res.patch.customBrandColor;
    if (res.patch.borderRadiusPx !== undefined) radiusPx = res.patch.borderRadiusPx as 0 | 2 | 4 | 6 | 8;
    if (res.patch.fontSizePx !== undefined) fontSizePx = res.patch.fontSizePx as 13 | 14 | 15 | 16;
    if (res.patch.densityPreset) densityPreset = res.patch.densityPreset;
    if (res.patch.componentTokens?.buttonRadius) {
      buttonRadiusPx = parseInt(res.patch.componentTokens.buttonRadius, 10) || buttonRadiusPx;
    }
    if (res.patch.componentTokens?.cardPadding) {
      cardPaddingPx = parseInt(res.patch.componentTokens.cardPadding, 10) || cardPaddingPx;
    }
    if (res.patch.componentTokens?.tableRowHeight) {
      tableRowHeightPx = parseInt(res.patch.componentTokens.tableRowHeight, 10) || tableRowHeightPx;
    }
    importStatus = isZh ? '已应用导入的令牌' : 'Imported tokens applied';
  }
</script>

<div class="sv-live-ts not-content" data-sv-theme-studio-live>
  <div class="sv-live-ts__header">
    <div>
      <h4>{isZh ? '实时交互式主题工作台（@svadmin/ui）' : 'Live Theme Studio (@svadmin/ui Runtime)'}</h4>
      <p>
        {isZh
          ? '实时调节 OKLCH 主色、圆角、组件级令牌并对比 Light / Dark 真实组件渲染与 WCAG 对比度。'
          : 'Tune OKLCH brand seed and component tokens with side-by-side Light & Dark previews and WCAG contrast scoring.'}
      </p>
    </div>
    <div class="sv-live-ts__presets">
      {#each PRESETS as preset (preset.hex)}
        <button
          type="button"
          class="sv-live-ts__swatch"
          style:background-color={preset.hex}
          aria-label={isZh ? preset.zh : preset.name}
          title={`${isZh ? preset.zh : preset.name} (${preset.hex})`}
          onclick={() => { importedBrandHex = null; hue = preset.h; chroma = preset.c; lightness = preset.l; }}
        ></button>
      {/each}
      <Button type="button" variant="ghost" size="sm" onclick={resetStudio}>
        {isZh ? '重置' : 'Reset'}
      </Button>
    </div>
  </div>

  <div class="sv-live-ts__controls">
    <label class="sv-live-ts__slider">
      <span>{isZh ? `OKLCH 色相 (${hue}°)` : `OKLCH Hue (${hue}°)`}</span>
      <input type="range" min="0" max="360" step="1" bind:value={hue} oninput={() => { importedBrandHex = null; }} />
    </label>
    <label class="sv-live-ts__slider">
      <span>{isZh ? `彩度 (${chroma.toFixed(2)})` : `Chroma (${chroma.toFixed(2)})`}</span>
      <input type="range" min="0.04" max="0.28" step="0.01" bind:value={chroma} oninput={() => { importedBrandHex = null; }} />
    </label>
    <label class="sv-live-ts__slider">
      <span>{isZh ? `亮度 (${lightness.toFixed(2)})` : `Lightness (${lightness.toFixed(2)})`}</span>
      <input type="range" min="0.35" max="0.78" step="0.01" bind:value={lightness} oninput={() => { importedBrandHex = null; }} />
    </label>
    <label class="sv-live-ts__slider">
      <span>{isZh ? `按钮圆角 (${buttonRadiusPx}px)` : `Button Radius (${buttonRadiusPx}px)`}</span>
      <input type="range" min="0" max="12" step="1" bind:value={buttonRadiusPx} />
    </label>
    <label class="sv-live-ts__slider">
      <span>{isZh ? `卡片内边距 (${cardPaddingPx}px)` : `Card Padding (${cardPaddingPx}px)`}</span>
      <input type="range" min="8" max="28" step="2" bind:value={cardPaddingPx} />
    </label>
    <label class="sv-live-ts__slider">
      <span>{isZh ? `表格行高 (${tableRowHeightPx}px)` : `Table Row Height (${tableRowHeightPx}px)`}</span>
      <input type="range" min="32" max="56" step="2" bind:value={tableRowHeightPx} />
    </label>
  </div>

  <div class="sv-live-ts__segmented">
    <div class="sv-live-ts__seg-group">
      <span>{isZh ? '基础圆角' : 'Base Radius'}</span>
      <SegmentedControl options={radiusOptions} bind:value={radiusPx} size="small" ariaLabel="Base radius" />
    </div>
    <div class="sv-live-ts__seg-group">
      <span>{isZh ? '基础字号' : 'Base Font'}</span>
      <SegmentedControl options={fontSizeOptions} bind:value={fontSizePx} size="small" ariaLabel="Base font size" />
    </div>
    <div class="sv-live-ts__seg-group">
      <span>{isZh ? '密度预设' : 'Density'}</span>
      <SegmentedControl options={densityOptions} bind:value={densityPreset} size="small" ariaLabel="Density preset" />
    </div>
  </div>

  <div class="sv-live-ts__wcag">
    <span class="sv-live-ts__chip">{isZh ? '主色 Hex' : 'Primary'}: <code>{brandHex}</code></span>
    <span class="sv-live-ts__chip">
      #FFF / Primary: <strong>{whiteContrast}:1</strong> ({whiteContrast >= 4.5 ? 'AA' : whiteContrast >= 3 ? 'AA18' : 'Low'})
    </span>
    <span class="sv-live-ts__chip">Light Surface: <strong>{surfaceContrastLight}:1</strong></span>
    <span class="sv-live-ts__chip">Dark Surface: <strong>{surfaceContrastDark}:1</strong></span>
  </div>

  <div class="sv-live-ts__previews">
    {#each ['light', 'dark'] as mode (mode)}
      <ConfigProvider theme={mode as 'light' | 'dark'} density={densityPreset === 'compact' ? 'compact' : 'default'} cssOverrides={liveCssOverrides} {locale}>
        <section
          class="sv-live-ts__surface"
          data-mode={mode}
          style:border-radius={`${radiusPx}px`}
          style:font-size={`${fontSizePx}px`}
          style:padding={`${cardPaddingPx}px`}
        >
          <header class="sv-live-ts__surface-head">
            <Badge variant={mode === 'light' ? 'secondary' : 'outline'}>
              {mode === 'light' ? (isZh ? '浅色模式' : 'Light Mode') : (isZh ? '深色模式' : 'Dark Mode')}
            </Badge>
            <Tag color="blue">{brandHex}</Tag>
          </header>
          <div class="sv-live-ts__row">
            <Button type="button" style={`border-radius:${buttonRadiusPx}px;`}>{isZh ? '主要按钮' : 'Primary'}</Button>
            <Button type="button" variant="outline" style={`border-radius:${buttonRadiusPx}px;`}>{isZh ? '次要按钮' : 'Outline'}</Button>
            <Switch bind:checked={alertVisible} aria-label={isZh ? '切换提示卡片' : 'Toggle alert'} />
          </div>
          <Input placeholder={isZh ? '输入关键字过滤…' : 'Filter tokens…'} />
          <div class="sv-live-ts__preview-row" style:min-height={`${tableRowHeightPx}px`} style:border-radius={`${radiusPx}px`}>
            <span>--svadmin-table-row-height</span>
            <code>{tableRowHeightPx}px</code>
          </div>
          {#if alertVisible}
            <Alert.Root variant="info">
              <Alert.Title>{isZh ? '组件级令牌已同步' : 'Component tokens synced'}</Alert.Title>
            </Alert.Root>
          {/if}
        </section>
      </ConfigProvider>
    {/each}
  </div>

  <div class="sv-live-ts__export">
    <div class="sv-live-ts__export-bar">
      <SegmentedControl bind:value={exportFormat} options={formatOptions} size="small" ariaLabel="Theme export format" />
      <Button type="button" variant="outline" size="sm" onclick={copyOutput}>
        {copied ? (isZh ? '已复制' : 'Copied') : (isZh ? '复制输出' : 'Copy Output')}
      </Button>
    </div>
    <pre class="sv-live-ts__code"><code>{tokenPayload}</code></pre>
    <div class="sv-live-ts__import">
      <textarea
        rows="2"
        bind:value={importText}
        aria-label={isZh ? '导入主题配置 JSON' : 'Import theme token JSON'}
        placeholder={isZh ? '粘贴 W3C DTCG JSON / Preferences JSON 导入…' : 'Paste W3C DTCG JSON or Preferences JSON to import…'}
      ></textarea>
      <div class="sv-live-ts__import-actions">
        <span>{importStatus}</span>
        <Button type="button" variant="outline" size="sm" onclick={applyImported}>
          {isZh ? '应用导入' : 'Apply Import'}
        </Button>
      </div>
    </div>
  </div>
</div>

<style>
  .sv-live-ts {
    margin: 1.5rem 0;
    padding: 1.25rem;
    border: 1px solid var(--sl-color-hairline);
    border-radius: 10px;
    background: var(--sl-color-bg-nav, var(--sl-color-bg));
  }
  .sv-live-ts__header {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    gap: 1rem;
    margin-bottom: 1rem;
  }
  .sv-live-ts__header h4 { margin: 0 0 0.25rem; font-size: 1rem; }
  .sv-live-ts__header p { margin: 0; font-size: 0.85rem; color: var(--sl-color-gray-2); }
  .sv-live-ts__presets { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .sv-live-ts__swatch {
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 999px;
    border: 2px solid var(--sl-color-hairline);
    cursor: pointer;
  }
  .sv-live-ts__controls {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(175px, 1fr));
    gap: 0.75rem 1rem;
    margin-bottom: 0.875rem;
  }
  .sv-live-ts__slider { display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.78rem; }
  .sv-live-ts__segmented {
    display: flex;
    flex-wrap: wrap;
    gap: 0.75rem 1.25rem;
    margin-bottom: 1rem;
  }
  .sv-live-ts__seg-group {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
    font-size: 0.75rem;
    font-weight: 600;
  }
  .sv-live-ts__wcag { display: flex; flex-wrap: wrap; gap: 0.5rem; margin-bottom: 1rem; font-size: 0.78rem; }
  .sv-live-ts__chip {
    padding: 0.2rem 0.55rem;
    border-radius: 6px;
    border: 1px solid var(--sl-color-hairline);
  }
  .sv-live-ts__previews {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));
    gap: 1rem;
    margin-bottom: 1rem;
  }
  .sv-live-ts__surface {
    display: flex;
    flex-direction: column;
    gap: 0.75rem;
    padding: 1rem;
    border-radius: 8px;
    border: 1px solid var(--sl-color-hairline);
    background: var(--background);
    color: var(--foreground);
  }
  .sv-live-ts__surface[data-mode='dark'] { background: #17171A; color: #F5F5F7; }
  .sv-live-ts__surface-head { display: flex; justify-content: space-between; align-items: center; }
  .sv-live-ts__row { display: flex; flex-wrap: wrap; align-items: center; gap: 0.5rem; }
  .sv-live-ts__preview-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 0.65rem;
    border: 1px solid var(--sl-color-hairline);
    font-size: 0.78em;
  }
  .sv-live-ts__export-bar {
    display: flex;
    flex-wrap: wrap;
    justify-content: space-between;
    align-items: center;
    gap: 0.5rem;
    margin-bottom: 0.5rem;
  }
  .sv-live-ts__code {
    max-height: 220px;
    overflow: auto;
    padding: 0.75rem;
    border-radius: 6px;
    border: 1px solid var(--sl-color-hairline);
    font-size: 0.78rem;
  }
  .sv-live-ts__import { margin-top: 0.75rem; display: flex; flex-direction: column; gap: 0.4rem; }
  .sv-live-ts__import textarea {
    width: 100%;
    padding: 0.5rem;
    border-radius: 6px;
    border: 1px solid var(--sl-color-hairline);
    background: transparent;
    color: inherit;
    font-family: ui-monospace, monospace;
    font-size: 0.78rem;
  }
  .sv-live-ts__import-actions { display: flex; justify-content: space-between; align-items: center; font-size: 0.78rem; }
</style>
