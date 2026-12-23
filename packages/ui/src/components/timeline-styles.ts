import { cn } from '../utils.js';

export type TimelineTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
export type TimelineLineType = 'solid' | 'dashed' | 'dotted';
export type TimelineDotType = 'hollow' | 'solid';

const VALID_LINE_STYLES = new Set<TimelineLineType>(['solid', 'dashed', 'dotted']);

export function resolveTimelineDotClass(options: {
  readonly tone?: TimelineTone | undefined;
  readonly active?: boolean | undefined;
  readonly dotType?: TimelineDotType | undefined;
}): string {
  const tone = options.tone ?? 'neutral';
  const hollow = (options.dotType ?? 'hollow') === 'hollow' && !options.active;

  const toneBorder =
    tone === 'success'
      ? 'border-emerald-500 text-emerald-500'
      : tone === 'warning'
        ? 'border-amber-500 text-amber-500'
        : tone === 'danger'
          ? 'border-destructive text-destructive'
          : 'border-primary text-primary';

  const toneFill =
    tone === 'success'
      ? 'bg-emerald-500 border-emerald-500'
      : tone === 'warning'
        ? 'bg-amber-500 border-amber-500'
        : tone === 'danger'
          ? 'bg-destructive border-destructive'
          : 'bg-primary border-primary';

  return cn(
    'relative z-10 mt-1.5 inline-block size-2.5 shrink-0 rounded-full border-2 transition-shadow',
    hollow ? cn('bg-card', toneBorder) : toneFill,
    options.active && 'ring-3 ring-primary/20',
  );
}

export function resolveTimelineLineBorderStyle(lineType: TimelineLineType): string {
  if (lineType === 'dashed') return 'border-dashed';
  if (lineType === 'dotted') return 'border-dotted';
  return 'border-solid';
}

export function resolveTimelineItemInlineVars(options: {
  readonly dotColor?: string | undefined;
  readonly lineType?: TimelineLineType | undefined;
  readonly lineColor?: string | undefined;
}): string | undefined {
  const vars: string[] = [];
  if (options.dotColor) vars.push(`--timeline-dot-color: ${options.dotColor}`);
  if (options.lineType && VALID_LINE_STYLES.has(options.lineType)) {
    vars.push(`--timeline-item-line-style: ${options.lineType}`);
  }
  if (options.lineColor) vars.push(`--timeline-item-line-color: ${options.lineColor}`);
  return vars.length > 0 ? vars.join('; ') : undefined;
}
