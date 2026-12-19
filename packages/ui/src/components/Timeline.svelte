<script module lang="ts">
  import type { Snippet } from 'svelte';

  export interface TimelineEntry {
    id: string;
    title: string;
    description?: string;
    time?: string;
    /** `time` 的别名，便于宿主沿用列表式字段名。 */
    label?: string;
    tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
    active?: boolean;
    dot?: Snippet;
    /** 单个节点自定义颜色，写入 `--timeline-dot-color`。 */
    dotColor?: string;
    /** 单个节点连线样式与颜色；未设置时回落到列表级设置。 */
    lineType?: 'solid' | 'dashed' | 'dotted';
    lineColor?: string;
  }

  export interface TimelineContextValue {
    readonly mode: 'vertical' | 'horizontal' | 'alternate' | 'right';
    readonly labelPosition: 'same' | 'relative';
    readonly lineType: 'solid' | 'dashed' | 'dotted';
    readonly anatomy?: import('../semantic-anatomy.js').ResolvedSemanticAnatomy<import('../semantic-anatomy.js').SemanticSlotsFor<'Timeline'>> | undefined;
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

  interface Props {
    items?: TimelineEntry[];
    mode?: 'vertical' | 'horizontal' | 'alternate' | 'right';
    direction?: 'horizontal' | 'vertical';
    labelPosition?: 'same' | 'relative';
    reverse?: boolean;
    pending?: boolean | string | Snippet;
    pendingDot?: Snippet;
    label?: string;
    /** 列表级连线样式，节点可用 `lineType` 覆盖。 */
    lineType?: 'solid' | 'dashed' | 'dotted';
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
  const effectiveMode = $derived(
    direction === 'horizontal' ? 'horizontal' : mode,
  );
  const displayItems = $derived(reverse ? [...items].reverse() : items);
  const LINE_STYLES = new Set(['solid', 'dashed', 'dotted']);

  function itemStyle(item: TimelineEntry): string | undefined {
    const declarations: string[] = [];
    if (item.dotColor) declarations.push(`--timeline-dot-color: ${item.dotColor}`);
    const style = item.lineType && LINE_STYLES.has(item.lineType) ? item.lineType : lineType;
    declarations.push(`--timeline-item-line-style: ${style}`);
    if (item.lineColor) declarations.push(`--timeline-item-line-color: ${item.lineColor}`);
    return declarations.join('; ');
  }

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
    get anatomy() { return anatomy; },
  });
</script>

{#snippet pendingItem()}
  {#if pending}
    <li class={slots.item} data-pending="true">
      <span class="svadmin-timeline__custom-dot" aria-hidden="true">
        {#if pendingDot}
          {@render pendingDot()}
        {:else}
          <Loader2 class="size-3.5 animate-spin text-primary" />
        {/if}
      </span>
      <div class={slots.content}>
        {#if typeof pending === 'string'}
          <p class={slots.title}>{pending}</p>
        {:else if typeof pending === 'boolean'}
          <p class={cn(slots.title, 'text-muted-foreground')}>...</p>
        {:else}
          {@render (pending as Snippet)()}
        {/if}
      </div>
    </li>
  {/if}
{/snippet}

<ol
  class={cn(slots.root, className)}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
  data-mode={effectiveMode}
  data-label-position={labelPosition}
  data-size={resolvedSize}
  data-reverse={reverse ? 'true' : undefined}
  aria-label={label}
>
  {#if reverse}{@render pendingItem()}{/if}
  {#if displayItems.length > 0}
    {#each displayItems as item, index (item.id)}
      {@const side = effectiveMode === 'alternate' ? (index % 2 === 0 ? 'left' : 'right') : undefined}
      {@const isRelativeLabel = labelPosition === 'relative' && effectiveMode !== 'horizontal'}
      <li
        class={slots.item}
        data-tone={item.tone ?? 'neutral'}
        data-active={item.active ? 'true' : undefined}
        data-side={side}
        style={joinInlineStyles(itemStyle(item), anatomy.styles.item)}
      >
        {#if isRelativeLabel && (item.time ?? item.label)}
          <div class="svadmin-timeline__opposite">
            <time class={cn(slots.time, 'is-relative')} style={anatomy.styles.time}>{item.time ?? item.label}</time>
          </div>
        {/if}
        {#if item.dot}
          <span class="svadmin-timeline__custom-dot" aria-hidden="true">{@render item.dot()}</span>
        {:else if dot}
          <span class="svadmin-timeline__custom-dot" aria-hidden="true">{@render dot(item)}</span>
        {:else}
          <span class={slots.dot} style={anatomy.styles.dot} aria-hidden="true"></span>
        {/if}
        <div class={slots.content} style={anatomy.styles.content}>
          {#if children}
            {@render (children as Snippet<[TimelineEntry]>)(item)}
          {:else}
            {#if !isRelativeLabel && (item.time ?? item.label)}<time class={slots.time} style={anatomy.styles.time}>{item.time ?? item.label}</time>{/if}
            <p class={slots.title} style={anatomy.styles.title}>{item.title}</p>
            {#if item.description}<p class={slots.description} style={anatomy.styles.description}>{item.description}</p>{/if}
          {/if}
        </div>
      </li>
    {/each}
  {:else if children}
    {@render (children as Snippet)()}
  {/if}
  {#if !reverse}{@render pendingItem()}{/if}
</ol>

<style>
  .svadmin-timeline {
    display: grid;
    gap: 0;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .svadmin-timeline :global(.svadmin-timeline__item) {
    position: relative;
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    gap: var(--svadmin-space-3);
    min-height: 78px;
    color: var(--foreground);
    font-size: var(--svadmin-text-body);
  }
  .svadmin-timeline:not([data-mode='alternate']) :global(.svadmin-timeline__item:not(:last-child))::before {
    position: absolute;
    inset-block: 0.95rem calc(-1 * var(--svadmin-space-4));
    inset-inline-start: calc(0.1875rem - 0.5px);
    width: 0;
    border-inline-start: 1px var(--timeline-item-line-style, solid) var(--timeline-item-line-color, var(--svadmin-timeline-line-color, var(--border)));
    content: '';
  }
  .svadmin-timeline[data-mode='right'] :global(.svadmin-timeline__item) {
    grid-template-columns: minmax(0, 1fr) auto;
    text-align: end;
  }
  .svadmin-timeline[data-mode='right'] :global(.svadmin-timeline__marker),
  .svadmin-timeline[data-mode='right'] :global(.svadmin-timeline__custom-dot) {
    order: 2;
  }
  .svadmin-timeline[data-mode='right'] :global(.svadmin-timeline__content) {
    order: 1;
  }
  .svadmin-timeline[data-mode='right'] :global(.svadmin-timeline__item:not(:last-child))::before {
    inset-inline-start: auto;
    inset-inline-end: calc(0.1875rem - 0.5px);
  }
  .svadmin-timeline :global(.svadmin-timeline__marker) {
    width: 0.375rem;
    height: 0.375rem;
    margin-block-start: 0.45rem;
    border: 0;
    border-radius: 999px;
    background: var(--timeline-dot-color, var(--svadmin-timeline-dot-color, var(--primary)));
  }
  .svadmin-timeline :global(.svadmin-timeline__item[data-tone='info'] .svadmin-timeline__marker) { background: var(--timeline-dot-color, var(--info, var(--primary))); }
  .svadmin-timeline :global(.svadmin-timeline__item[data-tone='success'] .svadmin-timeline__marker) { background: var(--timeline-dot-color, var(--success, var(--primary))); }
  .svadmin-timeline :global(.svadmin-timeline__item[data-tone='warning'] .svadmin-timeline__marker) { background: var(--timeline-dot-color, var(--warning, var(--primary))); }
  .svadmin-timeline :global(.svadmin-timeline__item[data-tone='danger'] .svadmin-timeline__marker) { background: var(--timeline-dot-color, var(--destructive)); }
  .svadmin-timeline :global(.svadmin-timeline__item[data-active='true'] .svadmin-timeline__marker) { background: var(--timeline-dot-color, var(--primary)); box-shadow: 0 0 0 3px color-mix(in srgb, var(--timeline-dot-color, var(--primary)) 20%, transparent); }
  .svadmin-timeline :global(.svadmin-timeline__custom-dot) { display: inline-flex; align-items: center; justify-content: center; margin-block-start: 0.15rem; z-index: 1; color: var(--timeline-dot-color, var(--primary)); }
  .svadmin-timeline :global(.svadmin-timeline__content) { min-width: 0; }
  .svadmin-timeline :global(.svadmin-timeline__time) { color: var(--muted-foreground); font-size: var(--svadmin-text-caption); line-height: 1.667; }
  .svadmin-timeline :global(.svadmin-timeline__title) { margin: 0; color: var(--foreground); font-size: var(--svadmin-text-body); font-weight: 500; }
  .svadmin-timeline :global(.svadmin-timeline__description) { margin: var(--svadmin-space-1) 0 0; color: var(--muted-foreground); font-size: var(--svadmin-text-body); line-height: 1.5715; }
  .svadmin-timeline[data-mode='horizontal'] {
    grid-auto-flow: column;
    grid-auto-columns: minmax(10rem, 1fr);
  }
  .svadmin-timeline[data-mode='horizontal'] :global(.svadmin-timeline__item:not(:last-child))::before {
    inset: calc(0.45rem + 0.1875rem - 0.5px) calc(-1 * var(--svadmin-space-4)) auto auto;
    width: auto;
    height: 0;
    border-inline-start: 0;
    border-block-start: 1px var(--timeline-item-line-style, solid) var(--timeline-item-line-color, var(--border));
  }

  /* Alternate mode */
  .svadmin-timeline[data-mode='alternate'] {
    --timeline-dir: 1;
    position: relative;
    display: block;
    width: 100%;
  }
  :global([dir='rtl']) .svadmin-timeline[data-mode='alternate'] {
    --timeline-dir: -1;
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item) {
    position: relative;
    display: flex;
    box-sizing: border-box;
    width: 50%;
    min-height: 70px;
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not(:last-child))::before {
    position: absolute;
    inset-block: 0.95rem 0;
    width: 0;
    border-inline-start: 1px var(--timeline-item-line-style, solid) var(--timeline-item-line-color, var(--border));
    content: '';
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='left']:not(:last-child))::before,
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(odd):not(:last-child))::before {
    inset-inline-end: -0.5px;
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='right']:not(:last-child))::before,
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(even):not(:last-child))::before {
    inset-inline-start: -0.5px;
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='left']),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(odd)) {
    margin-inline-end: auto;
    flex-direction: row-reverse;
    text-align: end;
    padding-inline-end: var(--svadmin-space-4);
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='left'] .svadmin-timeline__marker),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='left'] .svadmin-timeline__custom-dot),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(odd) .svadmin-timeline__marker),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(odd) .svadmin-timeline__custom-dot) {
    transform: translateX(calc(var(--timeline-dir, 1) * (var(--svadmin-space-4) + 0.1875rem)));
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='right']),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(even)) {
    margin-inline-start: 50%;
    text-align: start;
    padding-inline-start: var(--svadmin-space-4);
  }
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='right'] .svadmin-timeline__marker),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item[data-side='right'] .svadmin-timeline__custom-dot),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(even) .svadmin-timeline__marker),
  .svadmin-timeline[data-mode='alternate'] :global(.svadmin-timeline__item:not([data-side]):nth-child(even) .svadmin-timeline__custom-dot) {
    transform: translateX(calc(-1 * var(--timeline-dir, 1) * (var(--svadmin-space-4) + 0.1875rem)));
  }

  /* Relative label position */
  .svadmin-timeline[data-label-position='relative']:not([data-mode='horizontal']):not([data-mode='alternate']) :global(.svadmin-timeline__item) {
    grid-template-columns: minmax(0, 7.5rem) auto minmax(0, 1fr);
  }
  .svadmin-timeline[data-label-position='relative']:not([data-mode='horizontal']):not([data-mode='alternate']) :global(.svadmin-timeline__opposite) {
    text-align: end;
    padding-top: 0.1rem;
  }
  .svadmin-timeline[data-label-position='relative']:not([data-mode='horizontal']):not([data-mode='alternate']) :global(.svadmin-timeline__item:not(:last-child))::before {
    inset-inline-start: calc(7.5rem + var(--svadmin-space-3) + 0.1875rem - 0.5px);
  }
  .svadmin-timeline[data-label-position='relative'][data-mode='right'] :global(.svadmin-timeline__item) {
    grid-template-columns: minmax(0, 1fr) auto minmax(0, 7.5rem);
  }
  .svadmin-timeline[data-label-position='relative'][data-mode='right'] :global(.svadmin-timeline__opposite) {
    order: 3;
    text-align: start;
  }
  .svadmin-timeline[data-label-position='relative'][data-mode='right'] :global(.svadmin-timeline__item:not(:last-child))::before {
    inset-inline-start: auto;
    inset-inline-end: calc(7.5rem + var(--svadmin-space-3) + 0.1875rem - 0.5px);
  }
</style>
