/**
 * 检验检测/试验证据图像归一化矢量标注模型（[0..1] 坐标系，零分辨率漂移）。
 */
export type ImageAnnotationTool = 'arrow' | 'rect' | 'callout' | 'scalebar';

export interface ImageAnnotationShape {
  readonly id: string;
  readonly kind: ImageAnnotationTool;
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly label?: string | undefined;
  readonly calloutNo?: number | undefined;
}

export function clampUnitCoord(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, Number(value.toFixed(4))));
}

export function nextCalloutNumber(shapes: readonly ImageAnnotationShape[]): number {
  let maxNo = 0;
  for (const shape of shapes) {
    if (shape.kind === 'callout' && typeof shape.calloutNo === 'number' && shape.calloutNo > maxNo) {
      maxNo = shape.calloutNo;
    }
  }
  return maxNo + 1;
}

export function createNormalizedAnnotationShape(input: {
  id: string;
  kind: ImageAnnotationTool;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  existing: readonly ImageAnnotationShape[];
  scaleLabel?: string | undefined;
  label?: string | undefined;
}): ImageAnnotationShape {
  const x1 = clampUnitCoord(input.x1);
  const y1 = clampUnitCoord(input.y1);
  const x2 = clampUnitCoord(input.x2);
  const y2 = clampUnitCoord(input.y2);

  if (input.kind === 'callout') {
    const no = nextCalloutNumber(input.existing);
    return {
      id: input.id,
      kind: 'callout',
      x1,
      y1,
      x2: x1,
      y2: y1,
      calloutNo: no,
      label: input.label ?? `#${no}`,
    };
  }

  if (input.kind === 'scalebar') {
    return {
      id: input.id,
      kind: 'scalebar',
      x1,
      y1,
      x2,
      y2: y1,
      label: input.scaleLabel?.trim() || '100 μm',
    };
  }

  return {
    id: input.id,
    kind: input.kind,
    x1: input.kind === 'rect' ? Math.min(x1, x2) : x1,
    y1: input.kind === 'rect' ? Math.min(y1, y2) : y1,
    x2: input.kind === 'rect' ? Math.max(x1, x2) : x2,
    y2: input.kind === 'rect' ? Math.max(y1, y2) : y2,
    ...(input.label ? { label: input.label } : {}),
  };
}
