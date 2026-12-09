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
    start: 'start',
    top: 'start',
    center: 'center',
    middle: 'center',
    end: 'end',
    bottom: 'end',
    stretch: 'stretch',
  } as const;
  const justifyMap = {
    start: 'start',
    center: 'center',
    end: 'end',
    between: 'space-between',
    'space-between': 'space-between',
    around: 'space-around',
    'space-around': 'space-around',
  } as const;
</script>

<div
  class={cn('svadmin-row', className)}
  data-wrap={wrap ? 'true' : 'false'}
  data-breakpoint={breakpoint}
  style:column-gap={columnGap}
  style:row-gap={rowGap}
  style:align-items={alignMap[align]}
  style:justify-content={justifyMap[justify]}
>
  {@render children?.()}
</div>

<style>
  .svadmin-row {
    display: grid;
    grid-template-columns: repeat(24, minmax(0, 1fr));
    width: 100%;
    min-width: 0;
  }
  .svadmin-row[data-wrap='false'] {
    grid-auto-flow: column;
    overflow-x: auto;
  }
</style>
