<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../utils.js';

  type ColBreakpointObj = {
    span?: number | undefined;
    offset?: number | undefined;
    order?: number | undefined;
    push?: number | undefined;
    pull?: number | undefined;
  };
  type ColBreakpointProp = number | ColBreakpointObj;

  interface Props {
    span?: number;
    offset?: number;
    push?: number;
    pull?: number;
    flex?: string | number;
    xs?: ColBreakpointProp;
    xsOffset?: number;
    sm?: ColBreakpointProp;
    smOffset?: number;
    md?: ColBreakpointProp;
    mdOffset?: number;
    lg?: ColBreakpointProp;
    lgOffset?: number;
    xl?: ColBreakpointProp;
    xlOffset?: number;
    xxl?: ColBreakpointProp;
    xxlOffset?: number;
    order?: number;
    class?: string;
    children?: Snippet;
  }

  let {
    span = 24,
    offset = 0,
    push = 0,
    pull = 0,
    flex,
    xs,
    xsOffset,
    sm,
    smOffset,
    md,
    mdOffset,
    lg,
    lgOffset,
    xl,
    xlOffset,
    xxl,
    xxlOffset,
    order,
    class: className = '',
    children,
  }: Props = $props();

  const safeSpan = (value: number): number => Math.max(0, Math.min(24, value));
  const safeDisplay = (value: number): string => (safeSpan(value) === 0 ? 'none' : 'block');
  const safeStart = (value: number | undefined): string => value === undefined || value <= 0 ? 'auto' : `${Math.min(24, value + 1)}`;
  const extractSpan = (bp: ColBreakpointProp | undefined, fallback: number): number =>
    bp === undefined ? fallback : typeof bp === 'number' ? bp : (bp.span ?? fallback);
  const extractOffset = (bp: ColBreakpointProp | undefined, explicitOffset: number | undefined, fallback: number): number =>
    explicitOffset ?? (typeof bp === 'object' ? bp.offset : undefined) ?? fallback;

  const xsVal = $derived(extractSpan(xs, span));
  const smVal = $derived(extractSpan(sm, xsVal));
  const mdVal = $derived(extractSpan(md, smVal));
  const lgVal = $derived(extractSpan(lg, mdVal));
  const xlVal = $derived(extractSpan(xl, lgVal));
  const xxlVal = $derived(extractSpan(xxl, xlVal));

  const xsOff = $derived(extractOffset(xs, xsOffset, offset));
  const smOff = $derived(extractOffset(sm, smOffset, xsOff));
  const mdOff = $derived(extractOffset(md, mdOffset, smOff));
  const lgOff = $derived(extractOffset(lg, lgOffset, mdOff));
  const xlOff = $derived(extractOffset(xl, xlOffset, lgOff));
  const xxlOff = $derived(extractOffset(xxl, xxlOffset, xlOff));

  const resolvedOrder = $derived(order ?? (typeof xs === 'object' ? xs.order : undefined));
  const pushPullPct = $derived(((push - pull) / 24) * 100);
  const flexStyle = $derived(flex !== undefined ? (typeof flex === 'number' ? `${flex} ${flex} auto` : flex) : undefined);

  const style = $derived([
    `--svadmin-col-span:${Math.max(1, safeSpan(xsVal))}`,
    `--svadmin-col-display:${safeDisplay(xsVal)}`,
    `--svadmin-col-start:${safeStart(xsOff)}`,
    `--svadmin-col-sm:${Math.max(1, safeSpan(smVal))}`,
    `--svadmin-col-sm-display:${safeDisplay(smVal)}`,
    `--svadmin-col-sm-start:${safeStart(smOff)}`,
    `--svadmin-col-md:${Math.max(1, safeSpan(mdVal))}`,
    `--svadmin-col-md-display:${safeDisplay(mdVal)}`,
    `--svadmin-col-md-start:${safeStart(mdOff)}`,
    `--svadmin-col-lg:${Math.max(1, safeSpan(lgVal))}`,
    `--svadmin-col-lg-display:${safeDisplay(lgVal)}`,
    `--svadmin-col-lg-start:${safeStart(lgOff)}`,
    `--svadmin-col-xl:${Math.max(1, safeSpan(xlVal))}`,
    `--svadmin-col-xl-display:${safeDisplay(xlVal)}`,
    `--svadmin-col-xl-start:${safeStart(xlOff)}`,
    `--svadmin-col-xxl:${Math.max(1, safeSpan(xxlVal))}`,
    `--svadmin-col-xxl-display:${safeDisplay(xxlVal)}`,
    `--svadmin-col-xxl-start:${safeStart(xxlOff)}`,
  ].filter(Boolean).join(';'));
</script>

<div
  class={cn('svadmin-col', className)}
  {style}
  style:order={resolvedOrder ?? null}
  style:flex={flexStyle ?? null}
  style:position={push || pull ? 'relative' : null}
  style:inset-inline-start={push || pull ? `${pushPullPct}%` : null}
>
  {@render children?.()}
</div>

<style>
  .svadmin-col {
    min-width: 0;
    display: var(--svadmin-col-display, block);
    grid-column: var(--svadmin-col-start, auto) / span var(--svadmin-col-span, 24);
  }
  @media (min-width: 40rem) {
    .svadmin-col {
      display: var(--svadmin-col-sm-display, var(--svadmin-col-display, block));
      grid-column: var(--svadmin-col-sm-start, var(--svadmin-col-start, auto)) / span var(--svadmin-col-sm, var(--svadmin-col-span, 24));
    }
  }
  @media (min-width: 48rem) {
    .svadmin-col {
      display: var(--svadmin-col-md-display, var(--svadmin-col-sm-display, var(--svadmin-col-display, block)));
      grid-column: var(--svadmin-col-md-start, var(--svadmin-col-sm-start, var(--svadmin-col-start, auto))) / span var(--svadmin-col-md, var(--svadmin-col-sm, var(--svadmin-col-span, 24)));
    }
  }
  @media (min-width: 64rem) {
    .svadmin-col {
      display: var(--svadmin-col-lg-display, var(--svadmin-col-md-display, var(--svadmin-col-sm-display, var(--svadmin-col-display, block))));
      grid-column: var(--svadmin-col-lg-start, var(--svadmin-col-md-start, var(--svadmin-col-sm-start, var(--svadmin-col-start, auto)))) / span var(--svadmin-col-lg, var(--svadmin-col-md, var(--svadmin-col-sm, var(--svadmin-col-span, 24))));
    }
  }
  @media (min-width: 80rem) {
    .svadmin-col {
      display: var(--svadmin-col-xl-display, var(--svadmin-col-lg-display, var(--svadmin-col-md-display, var(--svadmin-col-sm-display, var(--svadmin-col-display, block)))));
      grid-column: var(--svadmin-col-xl-start, var(--svadmin-col-lg-start, var(--svadmin-col-md-start, var(--svadmin-col-sm-start, var(--svadmin-col-start, auto))))) / span var(--svadmin-col-xl, var(--svadmin-col-lg, var(--svadmin-col-md, var(--svadmin-col-sm, var(--svadmin-col-span, 24)))));
    }
  }
  @media (min-width: 96rem) {
    .svadmin-col {
      display: var(--svadmin-col-xxl-display, var(--svadmin-col-xl-display, block));
      grid-column: var(--svadmin-col-xxl-start, var(--svadmin-col-xl-start, auto)) / span var(--svadmin-col-xxl, var(--svadmin-col-xl, 24));
    }
  }
</style>
