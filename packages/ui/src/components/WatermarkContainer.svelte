<script lang="ts">
  import type { Snippet } from 'svelte';
  import Watermark from './Watermark.svelte';

  export interface WatermarkContainerProps {
    content?: string | string[];
    image?: string;
    width?: number;
    height?: number;
    rotate?: number;
    fontSize?: number;
    fontFamily?: string;
    color?: string;
    gapX?: number;
    gapY?: number;
    zIndex?: number;
    antiTamper?: boolean;
    inherit?: boolean;
    class?: string;
    children?: Snippet;
  }

  let {
    content = 'CONFIDENTIAL',
    image,
    width = 240,
    height = 140,
    rotate = -22,
    fontSize = 14,
    fontFamily = 'sans-serif',
    color = 'currentColor',
    gapX = 48,
    gapY = 48,
    zIndex = 9999,
    antiTamper = true,
    inherit = true,
    class: className = '',
    children,
  }: WatermarkContainerProps = $props();
</script>

<!-- 兼容封装：统一委托至 Watermark 主组件，消除双份 canvas 与反篡改逻辑 -->
<Watermark
  {content}
  {...(image === undefined ? {} : { image })}
  {width}
  {height}
  {rotate}
  {zIndex}
  gap={[gapX, gapY]}
  offset={[(width + gapX) / 2, (height + gapY) / 2]}
  opacity={color === 'currentColor' ? 0.18 : 1}
  font={{ fontSize, fontFamily, color }}
  {antiTamper}
  {inherit}
  componentName="WatermarkContainer"
  class={className}
>
  {@render children?.()}
</Watermark>
