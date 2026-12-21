<script lang="ts">
  import { onMount, onDestroy, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { useComponentConfig } from './component-config.js';
  import { setWatermarkContext } from './watermark-context.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  interface WatermarkFont {
    color?: string;
    darkColor?: string;
    fontSize?: number;
    fontWeight?: 'normal' | 'light' | 'weight' | 'bold' | number;
    fontFamily?: string;
    fontStyle?: 'none' | 'normal' | 'italic' | 'oblique';
  }

  interface Props {
    content?: string | string[];
    image?: string;
    width?: number;
    height?: number;
    rotate?: number;
    zIndex?: number;
    gap?: [number, number];
    offset?: [number, number];
    opacity?: number;
    font?: WatermarkFont;
    fontSize?: number;
    fontColor?: string;
    /** Optional high-contrast ink used automatically when dark theme is active. */
    darkColor?: string;
    antiTamper?: boolean;
    inherit?: boolean;
    /** 可选组件标识（供兼容包装如 WatermarkContainer 保留 data-svadmin-component） */
    componentName?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>;
    class?: string;
    style?: string;
    children?: Snippet;
  }

  let {
    content = 'CONFIDENTIAL',
    image,
    width = 120,
    height = 64,
    rotate = -22,
    zIndex = 9,
    gap = [100, 100],
    offset = [gap[0] / 2, gap[1] / 2],
    opacity = 0.12,
    font = {},
    fontSize: explicitFontSize,
    fontColor: explicitFontColor,
    darkColor: explicitDarkColor,
    antiTamper = true,
    inherit = true,
    componentName,
    classNames,
    styles,
    class: className = '',
    style,
    children,
  }: Props = $props();

  const config = useComponentConfig();
  let isDarkSurface = $state(false);

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Watermark',
      props: { antiTamper, inherit, isDarkSurface },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const effectiveFont = $derived({
    ...font,
    fontSize: explicitFontSize ?? font.fontSize ?? 14,
    color: explicitFontColor ?? font.color ?? 'currentColor',
    darkColor: explicitDarkColor ?? font.darkColor,
  });

  let containerEl: HTMLDivElement | null = $state(null);
  let overlayEl: HTMLDivElement | null = $state(null);
  let base64Url = $state<string>('');
  let observer: MutationObserver | null = null;
  let themeObserver: MutationObserver | null = null;
  let isCleaningUp = false;
  let renderToken = 0;

  const BASE_OVERLAY_CLASS = 'pointer-events-none absolute inset-0 select-none';
  const expectedOverlayClass = $derived(cn(BASE_OVERLAY_CLASS, anatomy.classes.overlay));

  const tileWidth = $derived(gap[0] + width);
  const tileHeight = $derived((gap[1] + height) * 2);

  const inheritStyleVars = $derived(
    inherit && base64Url
      ? `--svadmin-watermark-image: url('${base64Url}'); --svadmin-watermark-size: ${tileWidth}px ${tileHeight}px; --svadmin-watermark-position: ${offset[0]}px ${offset[1]}px`
      : '',
  );
  const mergedWrapperStyle = $derived(joinInlineStyles(anatomy.styles.root, inheritStyleVars));

  function detectDarkSurface(): boolean {
    if (typeof document === 'undefined') return false;
    const scopedDark = containerEl?.closest(
      '.dark, [data-theme="dark"], [data-color-scheme="dark"], [data-mode="dark"]',
    );
    if (scopedDark) return true;
    const root = document.documentElement;
    return (
      root.classList.contains('dark') ||
      root.getAttribute('data-theme') === 'dark' ||
      root.getAttribute('data-color-scheme') === 'dark'
    );
  }

  function resolveStampFillColor(color: string, darkOverride?: string): string {
    if (isDarkSurface) {
      if (darkOverride) return darkOverride;
      if (color === 'currentColor') return 'rgba(226, 232, 240, 0.78)';
    }
    return color === 'currentColor' ? 'rgba(128, 128, 128, 0.85)' : color;
  }

  setWatermarkContext(() => ({
    inherit,
    image: base64Url,
    size: `${tileWidth}px ${tileHeight}px`,
    position: `${offset[0]}px ${offset[1]}px`,
    zIndex,
    content,
  }));

  function applyOverlayStyle() {
    if (!overlayEl) return;
    overlayEl.hidden = false;
    if (overlayEl.className !== expectedOverlayClass) {
      overlayEl.className = expectedOverlayClass;
    }
    overlayEl.style.position = 'absolute';
    overlayEl.style.inset = '0';
    overlayEl.style.pointerEvents = 'none';
    overlayEl.style.display = 'block';
    overlayEl.style.visibility = 'visible';
    overlayEl.style.opacity = '1';
    overlayEl.style.transform = 'none';
    overlayEl.style.zIndex = String(zIndex);
    overlayEl.style.backgroundRepeat = 'repeat';
    overlayEl.style.backgroundPosition = `${offset[0]}px ${offset[1]}px`;
    if (base64Url) {
      overlayEl.style.backgroundImage = `url('${base64Url}')`;
      overlayEl.style.backgroundSize = `${tileWidth}px ${tileHeight}px`;
    } else {
      overlayEl.style.backgroundImage = '';
    }
  }

  function observeDom() {
    if (!observer || !containerEl || !overlayEl) return;
    observer.observe(containerEl, { childList: true, subtree: false });
    observer.observe(overlayEl, {
      attributes: true,
      attributeFilter: ['style', 'class', 'hidden'],
    });
  }

  function renderWatermark() {
    if (typeof window === 'undefined') return;

    try {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const ratio = window.devicePixelRatio || 1;
      const [gapX, gapY] = gap;
      const cellW = gapX + width;
      const cellH = gapY + height;
      const patternW = cellW;
      const patternH = cellH * 2;
      const canvasWidth = patternW * ratio;
      const canvasHeight = patternH * ratio;

      canvas.width = canvasWidth;
      canvas.height = canvasHeight;
      canvas.style.width = `${patternW}px`;
      canvas.style.height = `${patternH}px`;

      ctx.scale(ratio, ratio);

      // 使用两行错位砖块平铺并围绕单元格中心旋转，避免默认偏移下旋转文字被裁切
      const stampPositions: Array<[number, number]> = [
        [cellW / 2, cellH / 2],
        [0, cellH * 1.5],
        [cellW, cellH * 1.5],
      ];

      if (image) {
        const currentToken = ++renderToken;
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.referrerPolicy = 'no-referrer';
        img.onload = () => {
          if (isCleaningUp || currentToken !== renderToken) return;
          ctx.globalAlpha = opacity;
          for (const [cx, cy] of stampPositions) {
            ctx.save();
            ctx.translate(cx, cy);
            ctx.rotate((rotate * Math.PI) / 180);
            ctx.drawImage(img, -width / 2, -height / 2, width, height);
            ctx.restore();
          }
          base64Url = typeof canvas.toDataURL === 'function' ? canvas.toDataURL() : '';
          applyOverlayStyle();
        };
        img.src = image;
      } else {
        renderToken += 1;
        const {
          fontSize = 14,
          fontFamily = 'sans-serif',
          fontWeight = 'normal',
          fontStyle = 'normal',
          color = 'currentColor',
          darkColor,
        } = effectiveFont;

        ctx.font = `${fontStyle} ${fontWeight} ${fontSize}px ${fontFamily}`;
        ctx.fillStyle = resolveStampFillColor(color, darkColor);
        ctx.globalAlpha = opacity;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';

        const contents = Array.isArray(content) ? content : [content];
        const lineHeight = fontSize + 4;
        const totalHeight = contents.length * lineHeight;
        const startY = -(totalHeight / 2) + lineHeight / 2;

        for (const [cx, cy] of stampPositions) {
          ctx.save();
          ctx.translate(cx, cy);
          ctx.rotate((rotate * Math.PI) / 180);
          contents.forEach((text, i) => {
            ctx.fillText(text, 0, startY + i * lineHeight);
          });
          ctx.restore();
        }

        base64Url = typeof canvas.toDataURL === 'function' ? canvas.toDataURL() : '';
      }
    } catch {
      base64Url = '';
    }
  }

  $effect(() => {
    void [
      content,
      image,
      width,
      height,
      rotate,
      gap,
      offset,
      opacity,
      font,
      explicitFontSize,
      explicitFontColor,
      explicitDarkColor,
      isDarkSurface,
      zIndex,
      expectedOverlayClass,
    ];
    renderWatermark();
    applyOverlayStyle();
  });

  onMount(() => {
    isDarkSurface = detectDarkSurface();
    renderWatermark();
    applyOverlayStyle();

    if (typeof MutationObserver !== 'undefined' && typeof document !== 'undefined') {
      themeObserver = new MutationObserver(() => {
        if (isCleaningUp) return;
        const nextDark = detectDarkSurface();
        if (nextDark !== isDarkSurface) {
          isDarkSurface = nextDark;
        }
      });
      themeObserver.observe(document.documentElement, {
        attributes: true,
        attributeFilter: ['class', 'data-theme', 'data-color-scheme'],
      });
    }

    if (antiTamper && typeof MutationObserver !== 'undefined' && containerEl && overlayEl) {
      observer = new MutationObserver((mutations) => {
        if (isCleaningUp || !containerEl || !overlayEl) return;
        let needRestore = false;
        for (const mutation of mutations) {
          if (mutation.type === 'childList' && !containerEl.contains(overlayEl)) {
            needRestore = true;
            break;
          }
          if (mutation.type === 'attributes' && mutation.target === overlayEl) {
            const s = overlayEl.style;
            const bgTampered = base64Url
              ? !s.backgroundImage.includes(base64Url)
              : s.backgroundImage !== '';
            const transformTampered = s.transform !== '' && s.transform !== 'none';
            if (
              overlayEl.hidden ||
              overlayEl.className !== expectedOverlayClass ||
              s.position !== 'absolute' ||
              s.display !== 'block' ||
              s.visibility !== 'visible' ||
              s.pointerEvents !== 'none' ||
              s.opacity !== '1' ||
              s.zIndex !== String(zIndex) ||
              transformTampered ||
              bgTampered
            ) {
              needRestore = true;
              break;
            }
          }
        }
        if (needRestore) {
          observer?.disconnect();
          if (!containerEl.contains(overlayEl)) {
            // 防篡改恢复：被恶意移除时重新挂载水印遮罩节点
            // eslint-disable-next-line svelte/no-dom-manipulating
            containerEl.appendChild(overlayEl);
          }
          applyOverlayStyle();
          observeDom();
        }
      });

      observeDom();
    }
  });

  onDestroy(() => {
    isCleaningUp = true;
    if (observer) {
      observer.disconnect();
      observer = null;
    }
    if (themeObserver) {
      themeObserver.disconnect();
      themeObserver = null;
    }
  });
</script>

<div
  bind:this={containerEl}
  class={cn('relative overflow-hidden', anatomy.classes.root, className)}
  style={mergedWrapperStyle}
  data-slot="watermark-root"
  data-svadmin-watermark-wrapper
  data-watermark-inherit={inherit ? 'true' : 'false'}
  data-watermark-scheme={isDarkSurface ? 'dark' : 'light'}
  data-svadmin-component={componentName ?? 'Watermark'}
>
  <div
    bind:this={overlayEl}
    data-slot="watermark-overlay"
    data-svadmin-watermark
    data-svadmin-watermark-overlay="true"
    aria-hidden="true"
    class={expectedOverlayClass}
  ></div>
  {#if children}
    {#if anatomy.classes.content || anatomy.styles.content}
      <div data-slot="watermark-content" class={anatomy.classes.content} style={anatomy.styles.content}>
        {@render children()}
      </div>
    {:else}
      {@render children()}
    {/if}
  {/if}
</div>
