<script lang="ts">
  import type { Snippet } from 'svelte';
  import QRCodeLib from 'qrcode';
  import { Loader2, RefreshCw, CheckCircle2 } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';

  export type QRCodeStatus = 'normal' | 'active' | 'loading' | 'expired' | 'scanned';

  /**
   * Renders a QR code from the Svelte ecosystem `qrcode` package as a crisp
   * SVG. No canvas is required, so it is safe under SSR and test DOMs.
   */
  interface Props {
    /** Content to encode. Empty content renders a neutral placeholder. */
    value: string;
    /** Rendered type: svg or canvas */
    type?: 'svg' | 'canvas';
    /** Rendered size in pixels. */
    size?: number;
    /** Whether to show border and background. */
    bordered?: boolean;
    /** Center icon/logo image URL. */
    icon?: string;
    /** Center icon/logo image URL alias. */
    image?: string;
    /** Center icon size in pixels. */
    iconSize?: number;
    /** Quiet-zone width in modules. Keep at least 4 for reliable scanning. */
    margin?: number;
    errorCorrectionLevel?: 'L' | 'M' | 'Q' | 'H';
    errorLevel?: 'L' | 'M' | 'Q' | 'H';
    boostLevel?: boolean;
    /** Module color; defaults to the semantic dark ink token. */
    color?: string;
    /** Background color; defaults to the crisp light white token. */
    background?: string;
    bgColor?: string;
    /** Current status of the QR code */
    status?: QRCodeStatus;
    /** Custom status overlay renderer */
    statusRender?: Snippet<[{ status: QRCodeStatus; locale?: string }]>;
    /** Custom status text displayed on overlay */
    statusText?: string;
    /** Callback when user clicks the refresh button in expired status (alias) */
    onRefresh?: () => void;
    /** Callback when user clicks the refresh button in expired status */
    onrefresh?: () => void;
    /** Overrides ConfigProvider and i18n for the status copy. */
    locale?: string;
    ariaLabel?: string;
    class?: string;
  }

  let {
    value,
    type = 'svg',
    size = 160,
    bordered = true,
    icon,
    image,
    iconSize,
    margin = 4,
    errorCorrectionLevel = 'M',
    errorLevel,
    boostLevel = true,
    color = 'var(--svadmin-ink, black)',
    background = 'var(--color-white, white)',
    bgColor,
    status = 'normal',
    statusRender,
    statusText,
    onRefresh,
    onrefresh,
    locale,
    ariaLabel = 'QR code',
    class: className = '',
  }: Props = $props();

  const config = useComponentConfig();
  const i18n = useTranslation();
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    explicit: locale,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const copy = $derived({
    expired: componentText(i18n, activeLocale, 'qrCode.expired'),
    refresh: componentText(i18n, activeLocale, 'qrCode.refresh'),
    refreshLabel: componentText(i18n, activeLocale, 'qrCode.refreshLabel'),
    scanned: componentText(i18n, activeLocale, 'qrCode.scanned'),
    empty: componentText(i18n, activeLocale, 'qrCode.empty'),
  });
  const emitRefresh = (): void => {
    onrefresh?.();
    onRefresh?.();
  };

  const effectiveBackground = $derived(bgColor ?? background);
  const centerIcon = $derived(image ?? icon);
  const effectiveIconSize = $derived(iconSize ?? Math.round(size / 4.5));

    let canvasEl = $state<HTMLCanvasElement | null>(null);
    const effectiveStatus = $derived(status === 'active' ? 'normal' : status);
    const resolvedErrorLevel = $derived(errorLevel ?? errorCorrectionLevel ?? (boostLevel ? 'M' : 'L'));
    const matrix = $derived.by(() => {
    if (!value) return null;
    try {
      const qr = QRCodeLib.create(value, { errorCorrectionLevel: resolvedErrorLevel });
      const moduleCount = qr.modules.size;
      const data = qr.modules.data;
      const total = moduleCount + margin * 2;
      let path = '';
      for (let y = 0; y < moduleCount; y += 1) {
        for (let x = 0; x < moduleCount; x += 1) {
          if (data[y * moduleCount + x]) path += `M${x + margin} ${y + margin}h1v1h-1z`;
        }
      }
      return { total, path, moduleCount, data };
    } catch {
      return null;
    }
  });

  $effect(() => {
    if (type !== 'canvas' || !canvasEl || !matrix || typeof window === 'undefined') return;
    const canvas = canvasEl;
    let ctx: CanvasRenderingContext2D | null;
    try {
      ctx = canvas.getContext('2d');
    } catch {
      ctx = null;
    }
    if (!ctx) return;

    // 应用 devicePixelRatio 高清缩放，同时保持逻辑 CSS 尺寸不变
    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const scaledSize = Math.round(size * dpr);
    if (canvas.width !== scaledSize) canvas.width = scaledSize;
    if (canvas.height !== scaledSize) canvas.height = scaledSize;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const resolveCanvasColor = (node: HTMLCanvasElement, value: string, fallback: string): string => {
      let current = value.trim();
      let styles: CSSStyleDeclaration | null = null;
      for (let depth = 0; depth < 4; depth += 1) {
        const match = /^var\(\s*(--[^,\s)]+)(?:\s*,\s*([^)]+))?\s*\)$/.exec(current);
        if (!match) return current || fallback;
        styles ??= getComputedStyle(node);
        const tokenName = match[1] as string;
        const resolved = styles.getPropertyValue(tokenName).trim();
        if (resolved) {
          current = resolved;
          continue;
        }
        const defaultVal = match[2]?.trim();
        if (defaultVal) {
          current = defaultVal;
          continue;
        }
        return fallback;
      }
      return current || fallback;
    };

    const cell = size / matrix.total;
    const resolvedBg = resolveCanvasColor(canvas, effectiveBackground, 'rgb(255, 255, 255)');
    const resolvedFg = resolveCanvasColor(canvas, color, 'rgb(0, 0, 0)');
    ctx.fillStyle = resolvedBg;
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = resolvedFg;
    for (let y = 0; y < matrix.moduleCount; y += 1) {
      for (let x = 0; x < matrix.moduleCount; x += 1) {
        if (matrix.data[y * matrix.moduleCount + x]) {
          ctx.fillRect((x + margin) * cell, (y + margin) * cell, Math.ceil(cell), Math.ceil(cell));
        }
      }
    }

    if (centerIcon && effectiveStatus === 'normal') {
      let cancelled = false;
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (cancelled || !ctx) return;
        const pad = 4;
        const boxSize = effectiveIconSize + pad * 2;
        const boxPos = (size - boxSize) / 2;
        const iconPos = (size - effectiveIconSize) / 2;
        ctx.fillStyle = resolvedBg;
        ctx.fillRect(boxPos, boxPos, boxSize, boxSize);
        ctx.drawImage(img, iconPos, iconPos, effectiveIconSize, effectiveIconSize);
      };
      img.src = centerIcon;
      return () => {
        cancelled = true;
      };
    }
  });
</script>

<figure
  class={cn('svadmin-qr-code relative', !bordered && 'border-0 p-0 bg-transparent', className)}
  data-slot="qr-code"
  data-render-type={type}
  data-status={effectiveStatus}
  data-bordered={bordered}
>
  {#if matrix}
    <div class="relative inline-flex items-center justify-center">
      {#if type === 'canvas'}
        <canvas
          bind:this={canvasEl}
          class="svadmin-qr-code__canvas svadmin-qr-code__svg"
          width={size}
          height={size}
          style={`width: ${size}px; height: ${size}px;`}
          aria-label={ariaLabel}
        ></canvas>
      {:else}
        <svg
          class="svadmin-qr-code__svg"
          width={size}
          height={size}
          viewBox={`0 0 ${matrix.total} ${matrix.total}`}
          role="img"
          aria-label={ariaLabel}
          shape-rendering="crispEdges"
        >
          <rect width={matrix.total} height={matrix.total} fill={effectiveBackground} />
          <path d={matrix.path} fill={color} />
        </svg>
      {/if}
      {#if centerIcon && effectiveStatus === 'normal' && type !== 'canvas'}
        <img
          src={centerIcon}
          alt=""
          class="svadmin-qr-code__icon absolute rounded-xs p-0.5 shadow-xs object-contain pointer-events-none"
          style={`width: ${effectiveIconSize}px; height: ${effectiveIconSize}px; background: ${effectiveBackground};`}
        />
      {/if}
    </div>
    {#if effectiveStatus !== 'normal'}
      <div
        class="svadmin-qr-code__mask"
        data-slot="qr-code-mask"
        data-status={effectiveStatus}
      >
        {#if statusRender}
          {@render statusRender({ status: effectiveStatus, locale: activeLocale })}
        {:else if effectiveStatus === 'loading'}
          <Loader2 class="animate-spin text-primary size-7" />
          {#if statusText}<span class="svadmin-qr-code__status-text">{statusText}</span>{/if}
        {:else if effectiveStatus === 'expired'}
          <p class="svadmin-qr-code__status-text">{statusText ?? copy.expired}</p>
          <button
            type="button"
            class="svadmin-qr-code__refresh-btn"
            onclick={emitRefresh}
            aria-label={copy.refreshLabel}
          >
            <RefreshCw size={12} />
            <span>{copy.refresh}</span>
          </button>
        {:else if effectiveStatus === 'scanned'}
          <CheckCircle2 class="text-success size-7" />
          <p class="svadmin-qr-code__status-text">{statusText ?? copy.scanned}</p>
        {/if}
      </div>
    {/if}
  {:else}
    <p class="svadmin-qr-code__empty" role="status">{copy.empty}</p>
  {/if}
</figure>

<style>
  .svadmin-qr-code {
    position: relative;
    display: inline-flex;
    margin: 0;
    border: 1px solid var(--border, currentColor);
    border-radius: var(--radius);
    padding: var(--svadmin-space-2);
    background: var(--card, var(--background, transparent));
    color: var(--card-foreground, var(--foreground, currentColor));
  }

  .svadmin-qr-code__svg { display: block; border-radius: var(--border-radius-small, 2px); }
  .svadmin-qr-code__empty {
    margin: 0;
    padding: var(--svadmin-space-4);
    color: var(--muted-foreground, currentColor);
    font-size: var(--svadmin-text-body);
    line-height: 1.5715;
  }

  .svadmin-qr-code__mask {
    position: absolute;
    inset: 0.5rem;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    background: color-mix(in srgb, var(--card, white) 92%, transparent);
    border-radius: var(--border-radius-small, 2px);
    text-align: center;
    padding: var(--svadmin-space-2);
  }
  .svadmin-qr-code__status-text {
    margin: 0;
    color: var(--foreground);
    font-size: var(--svadmin-text-caption);
    line-height: 1.6667;
  }
  .svadmin-qr-code__refresh-btn {
    display: inline-flex;
    align-items: center;
    gap: var(--svadmin-space-1);
    padding: 1px 4px;
    border: 0;
    border-radius: var(--border-radius-small, 2px);
    background: transparent;
    color: var(--primary);
    font-size: var(--svadmin-text-caption);
    line-height: 1.6667;
    cursor: pointer;
  }
  .svadmin-qr-code__refresh-btn:hover { background: var(--svadmin-fill-2, var(--muted)); }
  .svadmin-qr-code__refresh-btn:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }
</style>
