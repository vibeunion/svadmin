<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import { joinInlineStyles } from '../semantic-anatomy.js';
  import { TIMELINE_CONTEXT_KEY, type TimelineContextValue } from './Timeline.svelte';

  interface Props {
    label?: string | undefined;
    time?: string | undefined;
    title?: string | undefined;
    description?: string | undefined;
    tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger' | undefined;
    active?: boolean | undefined;
    dot?: Snippet | undefined;
    dotColor?: string | undefined;
    lineType?: 'solid' | 'dashed' | 'dotted' | undefined;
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
    dot,
    dotColor,
    lineType,
    lineColor,
    side,
    class: className = '',
    children,
  }: Props = $props();

  const timelineCtx = getContext<TimelineContextValue | undefined>(TIMELINE_CONTEXT_KEY);
  const LINE_STYLES = new Set(['solid', 'dashed', 'dotted']);
  const effectiveLabelPos = $derived(timelineCtx?.labelPosition ?? 'same');
  const effectiveMode = $derived(timelineCtx?.mode ?? 'vertical');
  const isRelativeLabel = $derived(effectiveLabelPos === 'relative' && effectiveMode !== 'horizontal');
  const displayTime = $derived(time ?? label);

  const itemStyle = $derived.by(() => {
    const declarations: string[] = [];
    if (dotColor) declarations.push(`--timeline-dot-color: ${dotColor}`);
    const resolvedLineType = lineType && LINE_STYLES.has(lineType)
      ? lineType
      : (timelineCtx?.lineType ?? 'solid');
    declarations.push(`--timeline-item-line-style: ${resolvedLineType}`);
    if (lineColor) declarations.push(`--timeline-item-line-color: ${lineColor}`);
    return declarations.join('; ');
  });
</script>

<li
  class={cn('svadmin-timeline__item', timelineCtx?.anatomy?.classes.item, !timelineCtx && 'svadmin-timeline-item--standalone', className)}
  data-slot="timeline-item"
  data-tone={tone}
  data-active={active ? 'true' : undefined}
  data-side={side}
  style={joinInlineStyles(itemStyle, timelineCtx?.anatomy?.styles.item)}
>
  {#if isRelativeLabel && displayTime}
    <div class="svadmin-timeline__opposite">
      <time class={cn("svadmin-timeline__time is-relative", timelineCtx?.anatomy?.classes.time)} style={timelineCtx?.anatomy?.styles.time}>{displayTime}</time>
    </div>
  {/if}
  {#if dot}
    <span class="svadmin-timeline__custom-dot" aria-hidden="true">{@render dot()}</span>
  {:else}
    <span class={cn("svadmin-timeline__marker", timelineCtx?.anatomy?.classes.dot)} style={timelineCtx?.anatomy?.styles.dot} aria-hidden="true"></span>
  {/if}
  <div class={cn("svadmin-timeline__content", timelineCtx?.anatomy?.classes.content)} style={timelineCtx?.anatomy?.styles.content}>
    {#if !isRelativeLabel && displayTime}
      <time class={cn("svadmin-timeline__time", timelineCtx?.anatomy?.classes.time)} style={timelineCtx?.anatomy?.styles.time}>{displayTime}</time>
    {/if}
    {#if title}
      <p class={cn("svadmin-timeline__title", timelineCtx?.anatomy?.classes.title)} style={timelineCtx?.anatomy?.styles.title}>{title}</p>
    {/if}
    {#if description}
      <p class={cn("svadmin-timeline__description", timelineCtx?.anatomy?.classes.description)} style={timelineCtx?.anatomy?.styles.description}>{description}</p>
    {/if}
    {#if children}
      {@render children()}
    {/if}
  </div>
</li>

<style>
  .svadmin-timeline-item--standalone {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--svadmin-space-3, 0.75rem);
    min-height: 3rem;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    list-style: none;
  }
  .svadmin-timeline-item--standalone .svadmin-timeline__marker {
    width: 0.6875rem;
    height: 0.6875rem;
    margin-block-start: 0.3rem;
    border: 2px solid var(--timeline-dot-color, var(--border));
    border-radius: 999px;
    background: var(--card);
  }
  .svadmin-timeline-item--standalone[data-active='true'] .svadmin-timeline__marker {
    background: var(--timeline-dot-color, var(--primary));
    border-color: var(--timeline-dot-color, var(--primary));
  }
  .svadmin-timeline-item--standalone .svadmin-timeline__custom-dot {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    margin-block-start: 0.15rem;
    color: var(--timeline-dot-color, var(--primary));
  }
  .svadmin-timeline-item--standalone .svadmin-timeline__time {
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption);
  }
  .svadmin-timeline-item--standalone .svadmin-timeline__title {
    margin: 0;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
    font-weight: 500;
  }
  .svadmin-timeline-item--standalone .svadmin-timeline__description {
    margin: var(--svadmin-space-1, 0.25rem) 0 0;
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-body);
  }
</style>
