import { getContext, setContext } from 'svelte';

export const WATERMARK_CONTEXT_KEY = 'svadmin-watermark';

export interface WatermarkContextValue {
  inherit: boolean;
  image: string;
  size: string;
  position: string;
  zIndex: number;
  content?: string | string[];
}

export type WatermarkContextGetter = () => WatermarkContextValue;

export function setWatermarkContext(getter: WatermarkContextGetter): void {
  setContext(WATERMARK_CONTEXT_KEY, getter);
}

export function getWatermarkContext(): WatermarkContextGetter | undefined {
  return getContext<WatermarkContextGetter | undefined>(WATERMARK_CONTEXT_KEY);
}

export function buildWatermarkInheritCssVars(wm?: WatermarkContextValue | null): string | undefined {
  if (!wm || !wm.inherit) return undefined;
  const parts = [
    `--svadmin-watermark-size: ${wm.size}`,
    `--svadmin-watermark-position: ${wm.position}`,
  ];
  if (wm.image) {
    parts.unshift(`--svadmin-watermark-image: url('${wm.image}')`);
  }
  return parts.join('; ');
}

export function buildWatermarkOverlayStyle(wm?: WatermarkContextValue | null): string | undefined {
  if (!wm || !wm.inherit) return undefined;
  const parts = [
    `z-index: ${wm.zIndex}`,
    'background-repeat: repeat',
    `background-position: ${wm.position}`,
    `background-size: ${wm.size}`,
  ];
  if (wm.image) {
    parts.push(`background-image: url('${wm.image}')`);
  }
  return parts.join('; ');
}
