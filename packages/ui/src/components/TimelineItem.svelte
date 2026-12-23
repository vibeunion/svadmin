<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { joinInlineStyles } from '../semantic-anatomy.js';
  import { TIMELINE_CONTEXT_KEY, type TimelineContextValue } from './Timeline.svelte';
  import {
    resolveTimelineDotClass,
    resolveTimelineLineBorderStyle,
    type TimelineDotType,
    type TimelineLineType,
    type TimelineTone,
  } from './timeline-styles.js';

  interface Props {
    label?: string | undefined;
    time?: string | undefined;
    title?: string | undefined;
    description?: string | undefined;
    tone?: TimelineTone | undefined;
    active?: boolean | undefined;
    dotType?: TimelineDotType | undefined;
    dot?: Snippet | undefined;
    dotColor?: string | undefined;
    lineType?: TimelineLineType | undefined;
    lineColor?: string | undefined;
    side?: 'left' | 'right' | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    label,
    time,
    title,
    description,
    tone = 'neutral',
    active = false,
    dotType: dotTypeProp,
    dot,
    dotColor,
    lineType,
    lineColor,
    side,
    class: className = '',
    children,
  }: Props = $props();

  const timelineCtx = getContext<TimelineContextValue | undefined>(TIMELINE_CONTEXT_KEY);
  const LINE_STYLES = new Set<TimelineLineType>(['solid', 'dashed', 'dotted']);
  const effectiveLabelPos = $derived(timelineCtx?.labelPosition ?? 'same');
  const effectiveMode = $derived(timelineCtx?.mode ?? 'vertical');
  const effectiveDotType = $derived<TimelineDotType>(dotTypeProp ?? timelineCtx?.dotType ?? 'hollow');
  const resolvedLine = $derived<TimelineLineType>(
    lineType && LINE_STYLES.has(lineType) ? lineType : (timelineCtx?.lineType ?? 'solid'),
  );
  const isRelativeLabel = $derived(
    effectiveLabelPos === 'relative' && effectiveMode !== 'horizontal' && effectiveMode !== 'alternate',
  );
  const displayTime = $derived(time ?? label);
</script>

<li
  class={cn(
    'svadmin-timeline__item group/tl-item relative list-none pb-5 text-sm text-foreground last:pb-0',
    isRelativeLabel
      ? 'grid min-h-12 grid-cols-[7.5rem_auto_minmax(0,1fr)] items-start gap-3'
      : 'grid min-h-12 grid-cols-[auto_minmax(0,1fr)] items-start gap-3',
    effectiveMode === 'right' && !isRelativeLabel && 'grid-cols-[minmax(0,1fr)_auto] text-end',
    timelineCtx?.anatomy?.classes.item,
    className,
  )}
  data-slot="timeline-item"
  data-tone={tone}
  data-dot-type={effectiveDotType}
  data-active={active ? 'true' : undefined}
  data-side={side}
  style={joinInlineStyles(
    dotColor ? `--timeline-dot-color: ${dotColor}` : undefined,
    lineType && LINE_STYLES.has(lineType) ? `--timeline-item-line-style: ${lineType}` : undefined,
    lineColor ? `--timeline-item-line-color: ${lineColor}` : undefined,
    timelineCtx?.anatomy?.styles.item,
  )}
>
  <span
    class={cn(
      'pointer-events-none absolute top-4 bottom-0 border-s border-border group-last/tl-item:hidden',
      resolveTimelineLineBorderStyle(resolvedLine),
      isRelativeLabel
        ? 'start-[calc(7.5rem+0.75rem+4px)]'
        : effectiveMode === 'right'
          ? 'end-[4px]'
          : 'start-[4px]',
    )}
    style={lineColor ? `border-color: ${lineColor}` : undefined}
    aria-hidden="true"
  ></span>

  {#if isRelativeLabel && displayTime}
    <div class="svadmin-timeline__opposite pt-0.5 text-end">
      <time
        class={cn('svadmin-timeline__time is-relative text-xs leading-5 text-muted-foreground', timelineCtx?.anatomy?.classes.time)}
        style={timelineCtx?.anatomy?.styles.time}
      >
        {displayTime}
      </time>
    </div>
  {/if}

  {#if dot}
    <span
      class={cn(
        'svadmin-timeline__custom-dot relative z-10 mt-0.5 inline-flex shrink-0 items-center justify-center text-primary',
        effectiveMode === 'right' && !isRelativeLabel && 'order-2',
      )}
      style={dotColor ? `color: ${dotColor}` : undefined}
      aria-hidden="true"
    >
      {@render dot()}
    </span>
  {:else}
    <span
      class={cn(
        'svadmin-timeline__marker',
        resolveTimelineDotClass({ tone, active, dotType: effectiveDotType }),
        effectiveMode === 'right' && !isRelativeLabel && 'order-2',
        timelineCtx?.anatomy?.classes.dot,
      )}
      style={joinInlineStyles(
        dotColor
          ? effectiveDotType === 'hollow' && !active
            ? `border-color: ${dotColor}`
            : `background-color: ${dotColor}; border-color: ${dotColor}`
          : undefined,
        timelineCtx?.anatomy?.styles.dot,
      )}
      aria-hidden="true"
    ></span>
  {/if}

  <div
    class={cn(
      'svadmin-timeline__content min-w-0',
      effectiveMode === 'right' && !isRelativeLabel && 'order-1',
      timelineCtx?.anatomy?.classes.content,
    )}
    style={timelineCtx?.anatomy?.styles.content}
  >
    {#if !isRelativeLabel && displayTime}
      <time
        class={cn('svadmin-timeline__time block text-xs leading-5 text-muted-foreground', timelineCtx?.anatomy?.classes.time)}
        style={timelineCtx?.anatomy?.styles.time}
      >
        {displayTime}
      </time>
    {/if}
    {#if title}
      <p
        class={cn('svadmin-timeline__title m-0 text-sm font-medium text-foreground', timelineCtx?.anatomy?.classes.title)}
        style={timelineCtx?.anatomy?.styles.title}
      >
        {title}
      </p>
    {/if}
    {#if description}
      <p
        class={cn('svadmin-timeline__description mt-1 mb-0 text-sm leading-relaxed text-muted-foreground', timelineCtx?.anatomy?.classes.description)}
        style={timelineCtx?.anatomy?.styles.description}
      >
        {description}
      </p>
    {/if}
    {#if children}
      {@render children()}
    {/if}
  </div>
</li>
