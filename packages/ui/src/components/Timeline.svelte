<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { TimelineDotType, TimelineLineType, TimelineTone } from './timeline-styles.js';

  export interface TimelineEntry {
    id: string;
    title: string;
    description?: string;
    time?: string;
    /** Alias for `time` matching list-style data contracts. */
    label?: string;
    tone?: TimelineTone;
    active?: boolean;
    dot?: Snippet;
    dotColor?: string;
    lineType?: TimelineLineType;
    lineColor?: string;
  }

  export interface TimelineContextValue {
    readonly mode: 'vertical' | 'horizontal' | 'alternate' | 'right';
    readonly labelPosition: 'same' | 'relative';
    readonly lineType: TimelineLineType;
    readonly dotType: TimelineDotType;
    readonly anatomy?: import('../semantic-anatomy.js').ResolvedSemanticAnatomy<
      import('../semantic-anatomy.js').SemanticSlotsFor<'Timeline'>
    > | undefined;
  }

  export const TIMELINE_CONTEXT_KEY = Symbol('svadmin-timeline-context');
</script>

<script lang="ts">
  import { setContext } from 'svelte';
  import { Loader2 } from '@lucide/svelte';
  import { resolveSizeToken, useComponentConfig } from './component-config.js';
  import { timelineRecipe } from '../recipes.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import {
    resolveTimelineDotClass,
    resolveTimelineItemInlineVars,
    resolveTimelineLineBorderStyle,
    type TimelineDotType as DotTypeProp,
    type TimelineLineType as LineTypeProp,
  } from './timeline-styles.js';

  interface Props {
    items?: TimelineEntry[];
    mode?: 'vertical' | 'horizontal' | 'alternate' | 'right';
    direction?: 'horizontal' | 'vertical';
    labelPosition?: 'same' | 'relative';
    dotType?: DotTypeProp;
    reverse?: boolean;
    pending?: boolean | string | Snippet;
    pendingDot?: Snippet;
    label?: string;
    lineType?: LineTypeProp;
    class?: string;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Timeline'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Timeline'>> | undefined;
    dot?: Snippet<[TimelineEntry]>;
    children?: Snippet<[TimelineEntry]> | Snippet;
  }

  let {
    items = [],
    mode = 'vertical',
    direction,
    labelPosition = 'same',
    dotType = 'hollow',
    reverse = false,
    pending,
    pendingDot,
    label = 'Timeline',
    lineType = 'solid',
    class: className = '',
    style: styleProp,
    classNames,
    styles: slotStyles,
    dot,
    children,
  }: Props = $props();

  const config = useComponentConfig();
  const resolvedSize = $derived(resolveSizeToken(undefined, config));
  const effectiveMode = $derived(direction === 'horizontal' ? 'horizontal' : mode);
  const displayItems = $derived(reverse ? [...items].reverse() : items);
  const LINE_STYLES = new Set<LineTypeProp>(['solid', 'dashed', 'dotted']);

  const baseSlots = $derived(timelineRecipe());
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Timeline',
      props: { mode: effectiveMode, labelPosition, reverse, lineType, size: resolvedSize },
      baseClasses: baseSlots,
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const slots = $derived(anatomy.classes);

  setContext<TimelineContextValue>(TIMELINE_CONTEXT_KEY, {
    get mode() { return effectiveMode; },
    get labelPosition() { return labelPosition; },
    get lineType() { return lineType; },
    get dotType() { return dotType; },
    get anatomy() { return anatomy; },
  });
</script>

{#snippet pendingItem()}
  {#if pending}
    <li
      class={cn(
        slots.item,
        'relative flex min-h-14 items-start gap-3 text-sm text-foreground',
        effectiveMode === 'right' && 'flex-row-reverse text-end',
      )}
      data-pending="true"
    >
      <span class="svadmin-timeline__custom-dot relative z-10 mt-0.5 inline-flex shrink-0 items-center justify-center text-primary" aria-hidden="true">
        {#if pendingDot}
          {@render pendingDot()}
        {:else}
          <Loader2 class="size-3.5 animate-spin text-primary" />
        {/if}
      </span>
      <div class={cn(slots.content, 'min-w-0 flex-1')}>
        {#if typeof pending === 'string'}
          <p class={cn(slots.title, 'm-0 text-sm font-medium text-foreground')}>{pending}</p>
        {:else if typeof pending === 'boolean'}
          <p class={cn(slots.title, 'm-0 text-sm font-medium text-muted-foreground')}>...</p>
        {:else}
          {@render (pending as Snippet)()}
        {/if}
      </div>
    </li>
  {/if}
{/snippet}

<ol
  class={cn(
    slots.root,
    'm-0 list-none p-0',
    effectiveMode === 'horizontal'
      ? 'grid auto-cols-[minmax(10rem,1fr)] grid-flow-col gap-4 overflow-x-auto'
      : 'flex flex-col',
    className,
  )}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
  data-mode={effectiveMode}
  data-label-position={labelPosition}
  data-dot-type={dotType}
  data-size={resolvedSize}
  data-reverse={reverse ? 'true' : undefined}
  aria-label={label}
>
  {#if reverse}{@render pendingItem()}{/if}
  {#if displayItems.length > 0}
    {#each displayItems as item, index (item.id)}
      {@const totalRendered = displayItems.length + (pending && !reverse ? 1 : 0)}
      {@const hasConnector = index < totalRendered - 1}
      {@const side = effectiveMode === 'alternate' ? (index % 2 === 0 ? 'left' : 'right') : undefined}
      {@const isRelativeLabel = labelPosition === 'relative' && effectiveMode !== 'horizontal' && effectiveMode !== 'alternate'}
      {@const resolvedLine = item.lineType && LINE_STYLES.has(item.lineType) ? item.lineType : lineType}
      <li
        class={cn(
          slots.item,
          'relative box-border min-h-[68px] pb-5 text-sm text-foreground last:pb-0',
          effectiveMode === 'horizontal'
            ? 'flex flex-col gap-2 pb-0'
            : effectiveMode === 'alternate'
              ? cn(
                  'flex w-1/2 gap-3',
                  side === 'left'
                    ? 'me-auto flex-row-reverse pe-4 text-end'
                    : 'ms-[50%] ps-4 text-start',
                )
              : isRelativeLabel
                ? cn(
                    'grid items-start gap-3',
                    effectiveMode === 'right'
                      ? 'grid-cols-[minmax(0,1fr)_auto_7.5rem] text-end'
                      : 'grid-cols-[7.5rem_auto_minmax(0,1fr)]',
                  )
                : cn(
                    'grid items-start gap-3',
                    effectiveMode === 'right'
                      ? 'grid-cols-[minmax(0,1fr)_auto] text-end'
                      : 'grid-cols-[auto_minmax(0,1fr)]',
                  ),
        )}
        data-tone={item.tone ?? 'neutral'}
        data-active={item.active ? 'true' : undefined}
        data-side={side}
        style={joinInlineStyles(resolveTimelineItemInlineVars(item), anatomy.styles.item)}
      >
        {#if hasConnector}
          {#if effectiveMode === 'horizontal'}
            <span
              class={cn(
                'pointer-events-none absolute top-[11px] start-3 -end-4 border-t border-border',
                resolveTimelineLineBorderStyle(resolvedLine),
              )}
              style={item.lineColor ? `border-color: ${item.lineColor}` : undefined}
              aria-hidden="true"
            ></span>
          {:else}
            <span
              class={cn(
                'pointer-events-none absolute top-4 bottom-0 border-s border-border',
                resolveTimelineLineBorderStyle(resolvedLine),
                effectiveMode === 'alternate'
                  ? side === 'left'
                    ? 'end-0'
                    : 'start-0'
                  : isRelativeLabel
                    ? effectiveMode === 'right'
                      ? 'end-[calc(7.5rem+0.75rem+4px)]'
                      : 'start-[calc(7.5rem+0.75rem+4px)]'
                    : effectiveMode === 'right'
                      ? 'end-[4px]'
                      : 'start-[4px]',
              )}
              style={item.lineColor ? `border-color: ${item.lineColor}` : undefined}
              aria-hidden="true"
            ></span>
          {/if}
        {/if}

        {#if isRelativeLabel}
          <div class={cn('svadmin-timeline__opposite pt-0.5', effectiveMode === 'right' ? 'order-3 text-start' : 'text-end')}>
            {#if item.time ?? item.label}
              <time class={cn(slots.time, 'is-relative text-xs leading-5 text-muted-foreground')} style={anatomy.styles.time}>
                {item.time ?? item.label}
              </time>
            {/if}
          </div>
        {/if}

        {#if item.dot}
          <span
            class={cn(
              'svadmin-timeline__custom-dot relative z-10 mt-0.5 inline-flex shrink-0 items-center justify-center text-primary',
              effectiveMode === 'right' && !isRelativeLabel && 'order-2',
              effectiveMode === 'right' && isRelativeLabel && 'order-2',
            )}
            style={item.dotColor ? `color: ${item.dotColor}` : undefined}
            aria-hidden="true"
          >
            {@render item.dot()}
          </span>
        {:else if dot}
          <span
            class={cn(
              'svadmin-timeline__custom-dot relative z-10 mt-0.5 inline-flex shrink-0 items-center justify-center text-primary',
              effectiveMode === 'right' && 'order-2',
            )}
            style={item.dotColor ? `color: ${item.dotColor}` : undefined}
            aria-hidden="true"
          >
            {@render dot(item)}
          </span>
        {:else}
          <span
            class={cn(
              slots.dot,
              resolveTimelineDotClass({ tone: item.tone, active: item.active, dotType }),
              effectiveMode === 'right' && 'order-2',
              effectiveMode === 'alternate' && (side === 'left' ? 'translate-x-[21px] rtl:-translate-x-[21px]' : '-translate-x-[21px] rtl:translate-x-[21px]'),
            )}
            style={joinInlineStyles(
              item.dotColor
                ? dotType === 'hollow' && !item.active
                  ? `border-color: ${item.dotColor}`
                  : `background-color: ${item.dotColor}; border-color: ${item.dotColor}`
                : undefined,
              anatomy.styles.dot,
            )}
            data-dot-type={dotType}
            aria-hidden="true"
          ></span>
        {/if}

        <div
          class={cn(
            slots.content,
            'min-w-0',
            effectiveMode === 'right' && 'order-1',
          )}
          style={anatomy.styles.content}
        >
          {#if children}
            {@render (children as Snippet<[TimelineEntry]>)(item)}
          {:else}
            {#if !isRelativeLabel && (item.time ?? item.label)}
              <time class={cn(slots.time, 'block text-xs leading-5 text-muted-foreground')} style={anatomy.styles.time}>
                {item.time ?? item.label}
              </time>
            {/if}
            <p class={cn(slots.title, 'm-0 text-sm font-medium text-foreground')} style={anatomy.styles.title}>
              {item.title}
            </p>
            {#if item.description}
              <p class={cn(slots.description, 'mt-1 mb-0 text-sm leading-relaxed text-muted-foreground')} style={anatomy.styles.description}>
                {item.description}
              </p>
            {/if}
          {/if}
        </div>
      </li>
    {/each}
  {:else if children}
    {@render (children as Snippet)()}
  {/if}
  {#if !reverse}{@render pendingItem()}{/if}
</ol>
