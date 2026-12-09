<script lang="ts">
  import { onMount, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import {
    pickResponsiveBreakpointValue,
    resolveGridBreakpoint,
    type GridBreakpoint,
  } from './grid-context.js';

  type Gutter = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | number;
  type ResponsiveGutter = Partial<Record<GridBreakpoint, Gutter | undefined>>;
  type GutterInput = Gutter | ResponsiveGutter;

  interface Props {
    gutter?: GutterInput | [GutterInput, GutterInput];
    align?: 'start' | 'center' | 'end' | 'stretch' | 'top' | 'middle' | 'bottom';
    justify?: 'start' | 'center' | 'end' | 'between' | 'around' | 'space-between' | 'space-around';
    wrap?: boolean;
    class?: string;
    children?: Snippet;
  }

  let { gutter = 'md', align = 'stretch', justify = 'start', wrap = true, class: className = '', children }: Props = $props();

  let breakpoint = $state<GridBreakpoint>(
    typeof window !== 'undefined' ? resolveGridBreakpoint(window.innerWidth) : 'lg',
  );

  onMount(() => {
    const sync = () => {
      breakpoint = resolveGridBreakpoint(window.innerWidth);
    };
    sync();
    window.addEventListener('resize', sync);
    return () => window.removeEventListener('resize', sync);
  });

  const gapValue = (value: Gutter): string => typeof value === 'number' ? `${value}px` : `var(--svadmin-space-${value === 'xs' ? '1' : value === 'sm' ? '2' : value === 'md' ? '3' : value === 'lg' ? '4' : '5'})`;
  const resolveGutterInput = (input: GutterInput): Gutter =>
    typeof input === 'object' && input !== null
      ? pickResponsiveBreakpointValue<Gutter>(input, breakpoint, 'md')
      : input;
  const columnGap = $derived(gapValue(resolveGutterInput(Array.isArray(gutter) ? gutter[0] : gutter)));
  const rowGap = $derived(gapValue(resolveGutterInput(Array.isArray(gutter) ? gutter[1] : gutter)));
  const alignMap = {
    start: 'flex-start',
    top: 'flex-start',
    center: 'center',
    middle: 'center',
    end: 'flex-end',
    bottom: 'flex-end',
    stretch: 'stretch',
  } as const;
  const justifyMap = {
    start: 'flex-start',
    center: 'center',
    end: 'flex-end',
    between: 'space-between',
    'space-between': 'space-between',
    around: 'space-around',
    'space-around': 'space-around',
    evenly: 'space-evenly',
    'space-evenly': 'space-evenly',
  } as const;
</script>

<div
  class={cn('svadmin-row', className)}
  data-wrap={wrap ? 'true' : 'false'}
  data-breakpoint={breakpoint}
  style:--svadmin-row-col-gap={columnGap}
  style:row-gap={rowGap}
  style:align-items={alignMap[align]}
  style:justify-content={justifyMap[justify]}
>
  {@render children?.()}
</div>

<style>
  .svadmin-row {
    display: flex;
    flex-wrap: wrap;
    width: calc(100% + var(--svadmin-row-col-gap, 0px));
    margin-inline: calc(var(--svadmin-row-col-gap, 0px) / -2);
    min-width: 0;
    box-sizing: border-box;
  }
  .svadmin-row[data-wrap='false'] {
    flex-wrap: nowrap;
    overflow-x: auto;
  }
</style>
