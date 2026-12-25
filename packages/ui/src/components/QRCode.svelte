<script lang="ts">
  import type { Snippet } from 'svelte';
  // `qrcode` is CommonJS: direct default imports can fail under `optimizeDeps.exclude`
  // with "does not provide an export named 'default'". Namespace import plus `.default`
  // fallback keeps `create` reachable in both CJS and pre-bundled ESM interop modes.
  import * as QRCodeNamespace from 'qrcode';
  import { Loader2, RefreshCw, CheckCircle2, Download } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  const QRCodeLib =
    (QRCodeNamespace as unknown as { default?: typeof QRCodeNamespace }).default ?? QRCodeNamespace;

  export type QRCodeStatus = 'normal' | 'active' | 'loading' | 'expired' | 'scanned';

  /**
   * Renders a QR code from the Svelte ecosystem `qrcode` package as a crisp
   * SVG or HiDPI Canvas, with status overlays and one-click SVG/PNG export.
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
    /** Show an inline export/download trigger below or on the QR code card. */
    downloadable?: boolean;
    /** Default file base name (without extension) when downloading SVG or PNG. */
    downloadFileName?: string;
    /** Optional accessible label for the download button. */
    downloadLabel?: string;
    /** Callback invoked with the generated data URL whenever download runs. */
    onDownload?: (dataUrl: string, fileName: string) => void;
    /** Callback when user clicks the refresh button in expired status (alias) */
    onRefresh?: () => void;
    /** Callback when user clicks the refresh button in expired status */
    onrefresh?: () => void;
    /** Overrides ConfigProvider and i18n for the status copy. */
    locale?: string;
    ariaLabel?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'QRCode'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'QRCode'>>;
    class?: string;
    style?: string;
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
    background = 'var(--svadmin-color-white, white)',
    bgColor,
    status = 'normal',
    statusRender,
    statusText,
    downloadable = false,
    downloadFileName = 'qrcode',
    downloadLabel,
    onDownload,
    onRefresh,
    onrefresh,
    locale,
    ariaLabel = 'QR code',
    classNames,
    styles,
    class: className = '',
    style,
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

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'QRCode',
      props: { type, size, bordered, status: effectiveStatus, downloadable },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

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

  function normalizeCssPaintForSvg(paint: string, fallback: string): string {
    const trimmed = paint.trim();
    const match = /^var\(\s*--[^,\s)]+(?:\s*,\s*([^)]+))?\s*\)$/.exec(trimmed);
    if (match) {
      return match[1]?.trim() || fallback;
    }
    return trimmed || fallback;
  }

  export function toDataURL(): string {
    if (!matrix) return '';
    if (type === 'canvas' && canvasEl && typeof canvasEl.toDataURL === 'function') {
      try {
        const url = canvasEl.toDataURL('image/png');
        if (url && url.startsWith('data:image/')) return url;
      } catch {
        // fall through to deterministic SVG data URI
      }
    }
    const bg = normalizeCssPaintForSvg(effectiveBackground, 'white');
    const fg = normalizeCssPaintForSvg(color, 'black');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${matrix.total} ${matrix.total}" shape-rendering="crispEdges"><rect width="${matrix.total}" height="${matrix.total}" fill="${bg}"/><path d="${matrix.path}" fill="${fg}"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }

  export function download(customFileName?: string): string {
    const dataUrl = toDataURL();
    if (!dataUrl) return '';
    const base = (customFileName ?? downloadFileName ?? 'qrcode').trim().replace(/\.(svg|png)$/iu, '') || 'qrcode';
    const ext = dataUrl.startsWith('data:image/png') ? 'png' : 'svg';
    const finalName = `${base}.${ext}`;
    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = dataUrl;
      link.download = finalName;
      link.rel = 'noopener';
      link.click();
    }
    onDownload?.(dataUrl, finalName);
    return dataUrl;
  }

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

    const dpr = Math.max(1, window.devicePixelRatio || 1);
    const scaledSize = Math.round(size * dpr);
    if (canvas.width !== scaledSize) canvas.width = scaledSize;
    if (canvas.height !== scaledSize) canvas.height = scaledSize;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const resolveCanvasColor = (node: HTMLCanvasElement, val: string, fallback: string): string => {
      let current = val.trim();
      let computed: CSSStyleDeclaration | null = null;
      for (let depth = 0; depth < 4; depth += 1) {
        const match = /^var\(\s*(--[^,\s)]+)(?:\s*,\s*([^)]+))?\s*\)$/.exec(current);
        if (!match) return current || fallback;
        computed ??= getComputedStyle(node);
        const tokenName = match[1] ?? '';
        const resolved = tokenName ? computed.getPropertyValue(tokenName).trim() : '';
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
    const resolvedBg = resolveCanvasColor(canvas, effectiveBackground, 'white');
    const resolvedFg = resolveCanvasColor(canvas, color, 'black');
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
  class={cn(
    'svadmin-qr-code relative m-0 inline-flex flex-col items-center gap-1.5 rounded-[var(--radius)] border border-border bg-card p-[var(--svadmin-space-2)] text-card-foreground',
    !bordered && 'border-0 p-0 bg-transparent',
    anatomy.classes.root,
    className,
  )}
  style={anatomy.styles.root}
  data-svadmin-component="QRCode"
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
          class={cn('svadmin-qr-code__canvas svadmin-qr-code__svg block rounded-[var(--border-radius-small,2px)]', anatomy.classes.canvas)}
          width={size}
          height={size}
          style={joinInlineStyles(`width: ${size}px; height: ${size}px`, anatomy.styles.canvas)}
          aria-label={ariaLabel}
        ></canvas>
      {:else}
        <svg
          class={cn('svadmin-qr-code__svg block rounded-[var(--border-radius-small,2px)]', anatomy.classes.canvas)}
          style={anatomy.styles.canvas}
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
    {#if downloadable && effectiveStatus === 'normal'}
      <button
        type="button"
        class="svadmin-qr-code__refresh-btn inline-flex cursor-pointer items-center gap-[var(--svadmin-space-1)] rounded-[var(--border-radius-small,2px)] border-0 bg-transparent px-1.5 py-px text-[length:var(--svadmin-text-caption)] leading-[1.6667] text-primary hover:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
        data-slot="qr-code-download"
        data-testid="qrcode-download-btn"
        aria-label={downloadLabel ?? `${ariaLabel} download`}
        onclick={() => { download(); }}
      >
        <Download size={12} aria-hidden="true" />
        <span>{downloadLabel ?? (activeLocale.startsWith('zh') ? '下载二维码' : 'Download')}</span>
      </button>
    {/if}
    {#if effectiveStatus !== 'normal'}
      <div
        class={cn(
          'svadmin-qr-code__mask absolute inset-2 flex flex-col items-center justify-center gap-2 rounded-[var(--border-radius-small,2px)] bg-[color-mix(in_srgb,var(--card,Canvas)_92%,transparent)] p-[var(--svadmin-space-2)] text-center',
          anatomy.classes.overlay,
        )}
        style={anatomy.styles.overlay}
        data-slot="qr-code-mask"
        data-status={effectiveStatus}
      >
        {#if statusRender}
          {@render statusRender({ status: effectiveStatus, locale: activeLocale })}
        {:else if effectiveStatus === 'loading'}
          <Loader2 class="animate-spin text-primary size-7" />
          {#if statusText}
            <span class={cn('svadmin-qr-code__status-text m-0 text-[length:var(--svadmin-text-caption)] leading-[1.6667] text-foreground', anatomy.classes.status)} style={anatomy.styles.status}>
              {statusText}
            </span>
          {/if}
        {:else if effectiveStatus === 'expired'}
          <p class={cn('svadmin-qr-code__status-text m-0 text-[length:var(--svadmin-text-caption)] leading-[1.6667] text-foreground', anatomy.classes.status)} style={anatomy.styles.status}>
            {statusText ?? copy.expired}
          </p>
          <button
            type="button"
            class="svadmin-qr-code__refresh-btn inline-flex cursor-pointer items-center gap-[var(--svadmin-space-1)] rounded-[var(--border-radius-small,2px)] border-0 bg-transparent px-1.5 py-px text-[length:var(--svadmin-text-caption)] leading-[1.6667] text-primary hover:bg-[var(--svadmin-fill-2,var(--muted))] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
            onclick={emitRefresh}
            aria-label={copy.refreshLabel}
          >
            <RefreshCw size={12} />
            <span>{copy.refresh}</span>
          </button>
        {:else if effectiveStatus === 'scanned'}
          <CheckCircle2 class="text-success size-7" />
          <p class={cn('svadmin-qr-code__status-text m-0 text-[length:var(--svadmin-text-caption)] leading-[1.6667] text-foreground', anatomy.classes.status)} style={anatomy.styles.status}>
            {statusText ?? copy.scanned}
          </p>
        {/if}
      </div>
    {/if}
  {:else}
    <p class="svadmin-qr-code__empty m-0 p-[var(--svadmin-space-4)] text-[length:var(--svadmin-text-body)] leading-[1.5715] text-muted-foreground" role="status">{copy.empty}</p>
  {/if}
</figure>
