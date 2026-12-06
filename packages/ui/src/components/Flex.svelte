<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { cn } from '../utils.js';

  export type FlexGap =
    | 'none'
    | 'xs'
    | 'sm'
    | 'md'
    | 'lg'
    | 'xl'
    | 'mini'
    | 'small'
    | 'middle'
    | 'medium'
    | 'large'
    | number
    | string;

  export interface FlexProps extends Omit<HTMLAttributes<HTMLElement>, 'class' | 'children'> {
    /** 垂直主轴简写（等价于 direction = 'column'） */
    vertical?: boolean | undefined;
    direction?: 'row' | 'column' | 'row-reverse' | 'column-reverse' | undefined;
    wrap?: boolean | 'nowrap' | 'wrap' | 'wrap-reverse' | undefined;
    justify?:
      | 'start'
      | 'center'
      | 'end'
      | 'between'
      | 'around'
      | 'evenly'
      | 'flex-start'
      | 'flex-end'
      | 'space-between'
      | 'space-around'
      | 'space-evenly'
      | 'normal'
      | undefined;
    align?:
      | 'start'
      | 'center'
      | 'end'
      | 'baseline'
      | 'stretch'
      | 'flex-start'
      | 'flex-end'
      | 'normal'
      | undefined;
    gap?: FlexGap | undefined;
    flex?: string | number | undefined;
    inline?: boolean | undefined;
    as?: 'div' | 'section' | 'nav' | 'header' | 'footer' | 'main' | 'ul' | 'span' | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  }

  let {
    vertical = false,
    direction,
    wrap = false,
    justify = 'normal',
    align = 'normal',
    gap = 'none',
    flex,
    inline = false,
    as = 'div',
    class: className = '',
    children,
    ...restProps
  }: FlexProps = $props();

  const resolvedDirection = $derived(direction ?? (vertical ? 'column' : 'row'));
  const resolvedWrap = $derived(
    wrap === true ? 'wrap' : wrap === false ? 'nowrap' : wrap,
  );

  const justifyMap: Record<string, string> = {
    start: 'flex-start',
    'flex-start': 'flex-start',
    center: 'center',
    end: 'flex-end',
    'flex-end': 'flex-end',
    between: 'space-between',
    'space-between': 'space-between',
    around: 'space-around',
    'space-around': 'space-around',
    evenly: 'space-evenly',
    'space-evenly': 'space-evenly',
    normal: 'normal',
  };

  const alignMap: Record<string, string> = {
    start: 'flex-start',
    'flex-start': 'flex-start',
    center: 'center',
    end: 'flex-end',
    'flex-end': 'flex-end',
    baseline: 'baseline',
    stretch: 'stretch',
    normal: 'normal',
  };

  const tokenGapMap: Record<string, string> = {
    none: '0px',
    xs: 'var(--svadmin-space-1, 0.25rem)',
    mini: 'var(--svadmin-space-1, 0.25rem)',
    sm: 'var(--svadmin-space-2, 0.5rem)',
    small: 'var(--svadmin-space-2, 0.5rem)',
    md: 'var(--svadmin-space-3, 0.75rem)',
    middle: 'var(--svadmin-space-4, 1rem)',
    medium: 'var(--svadmin-space-4, 1rem)',
    lg: 'var(--svadmin-space-4, 1rem)',
    xl: 'var(--svadmin-space-5, 1.5rem)',
    large: 'var(--svadmin-space-5, 1.5rem)',
  };

  const resolvedGap = $derived.by(() => {
    if (typeof gap === 'number') return `${gap}px`;
    return tokenGapMap[gap] ?? gap;
  });
</script>

<svelte:element
  this={as}
  class={cn('svadmin-flex', className)}
  data-slot="flex"
  data-vertical={resolvedDirection === 'column' || resolvedDirection === 'column-reverse' ? 'true' : 'false'}
  data-inline={inline ? 'true' : 'false'}
  style:display={inline ? 'inline-flex' : 'flex'}
  style:flex-direction={resolvedDirection}
  style:flex-wrap={resolvedWrap}
  style:justify-content={justifyMap[justify] ?? justify}
  style:align-items={alignMap[align] ?? align}
  style:gap={resolvedGap}
  style:flex={flex === undefined ? undefined : String(flex)}
  {...restProps}
>
  {@render children?.()}
</svelte:element>

<style>
  .svadmin-flex {
    min-width: 0;
  }
</style>
