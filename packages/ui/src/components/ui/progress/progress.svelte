<script lang="ts">
  import { Check, X } from "@lucide/svelte";
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from "../../../semantic-anatomy.js";
  import { resolveSizeToken, useComponentConfig } from "../../component-config.js";
  import { cn } from "../../../utils.js";

  type ProgressStatus = 'normal' | 'success' | 'warning' | 'danger' | 'error' | 'exception';
  type ProgressSize = 'mini' | 'small' | 'default' | 'large' | number;
  type StrokeColor = string | { from: string; to: string; direction?: string };

  let {
    value = 0,
    percent,
    max = 100,
    variant = 'line',
    type: typeProp,
    indeterminate = false,
    active = false,
    status = 'normal',
    size: sizeProp,
    strokeWidth,
    strokeLinecap = 'round',
    showInfo = false,
    showText,
    textInside = false,
    steps,
    buffer,
    successPercent,
    format,
    color,
    strokeColor,
    trackColor,
    width,
    gapDegree = 75,
    gapPosition = 'bottom',
    classNames,
    styles,
    style,
    class: className,
    ...restProps
  }: {
    value?: number;
    percent?: number;
    max?: number;
    variant?: 'line' | 'circle' | 'dashboard';
    type?: 'line' | 'circle' | 'dashboard';
    indeterminate?: boolean;
    active?: boolean;
    status?: ProgressStatus;
    size?: ProgressSize;
    strokeWidth?: number;
    strokeLinecap?: 'round' | 'butt' | 'square';
    showInfo?: boolean;
    showText?: boolean;
    textInside?: boolean | undefined;
    steps?: number;
    buffer?: number;
    successPercent?: number;
    format?: (percentage: number) => string;
    color?: StrokeColor;
    strokeColor?: StrokeColor;
    trackColor?: string;
    width?: number | string;
    gapDegree?: number;
    gapPosition?: 'top' | 'bottom' | 'left' | 'right';
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Progress'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Progress'>> | undefined;
    style?: string;
    class?: string;
  } & Record<string, unknown> = $props();

  const config = useComponentConfig();
  const size = $derived<ProgressSize>(sizeProp ?? resolveSizeToken(undefined, config));
  const resolvedValue = $derived(percent !== undefined ? percent : value);
  const resolvedVariant = $derived(typeProp ?? variant);
  const resolvedShowInfo = $derived(showText ?? showInfo);
  const normalizedStatus = $derived(status === 'error' || status === 'exception' ? 'danger' : status);
  const rawColor = $derived(strokeColor ?? color);
  const gradientId = $props.id();
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Progress',
      props: { value: resolvedValue, max, variant: resolvedVariant, status: normalizedStatus, size, indeterminate },
      baseStyles: { root: typeof style === 'string' ? style : undefined },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const gradientCoords = $derived.by(() => {
    const dir = typeof rawColor === 'object' && rawColor ? (rawColor.direction ?? '90deg').trim().toLowerCase() : '90deg';
    if (dir === 'to right' || dir === '90deg') return { x1: '0%', y1: '0%', x2: '100%', y2: '0%' };
    if (dir === 'to left' || dir === '270deg') return { x1: '100%', y1: '0%', x2: '0%', y2: '0%' };
    if (dir === 'to bottom' || dir === '180deg') return { x1: '0%', y1: '0%', x2: '0%', y2: '100%' };
    if (dir === 'to top' || dir === '0deg' || dir === '360deg') return { x1: '0%', y1: '100%', x2: '0%', y2: '0%' };
    const degMatch = /^(-?\d+(?:\.\d+)?)deg$/.exec(dir);
    if (degMatch) {
      const rad = (Number(degMatch[1]) * Math.PI) / 180;
      const dx = Math.sin(rad);
      const dy = -Math.cos(rad);
      const x1 = `${Math.round((0.5 - dx / 2) * 100)}%`;
      const y1 = `${Math.round((0.5 - dy / 2) * 100)}%`;
      const x2 = `${Math.round((0.5 + dx / 2) * 100)}%`;
      const y2 = `${Math.round((0.5 + dy / 2) * 100)}%`;
      return { x1, y1, x2, y2 };
    }
    return { x1: '0%', y1: '0%', x2: '100%', y2: '0%' };
  });

  const solidOrGradientBg = $derived.by(() => {
    if (!rawColor) return undefined;
    if (typeof rawColor === 'string') return rawColor;
    const dir = rawColor.direction ?? '90deg';
    return `linear-gradient(${dir}, ${rawColor.from}, ${rawColor.to})`;
  });

  const strokeColorCss = $derived.by(() => {
    if (!rawColor) return undefined;
    if (typeof rawColor === 'string') return rawColor;
    return `url(#${gradientId})`;
  });

  const numericCircleSize = $derived.by(() => {
    if (typeof width === 'number') return width;
    if (typeof size === 'number') return size;
    if (size === 'mini') return 16;
    if (size === 'small') return 48;
    if (size === 'large') return 80;
    return 64;
  });

  const resolvedStrokeWidth = $derived.by(() => {
    if (strokeWidth !== undefined) return strokeWidth;
    if (resolvedVariant === 'circle' || resolvedVariant === 'dashboard') {
      if (size === 'mini' || numericCircleSize <= 24) return 2;
      if (size === 'small') return 4;
      if (size === 'large') return 6;
      return 4;
    }
    if (size === 'mini') return 2;
    if (size === 'small') return 3;
    if (size === 'large') return 8;
    return 4;
  });

  const percentage = $derived(Math.min(100, Math.max(0, max > 0 ? (resolvedValue / max) * 100 : 0)));
  const miniWithInfo = $derived((resolvedVariant === 'circle' || resolvedVariant === 'dashboard') && resolvedShowInfo && numericCircleSize <= 24);
  const resolvedTextInside = $derived(resolvedVariant === 'line' && textInside);
  const lineHeight = $derived(resolvedTextInside ? Math.max(resolvedStrokeWidth, 18) : resolvedStrokeWidth);
  const resolvedBuffer = $derived.by(() => {
    const src = buffer ?? successPercent;
    if (src === undefined) return undefined;
    return Math.min(100, Math.max(0, max > 0 ? (src / max) * 100 : 0));
  });
  const radius = $derived(Math.max(0, (numericCircleSize - resolvedStrokeWidth) / 2));
  const circumference = $derived(2 * Math.PI * radius);
  const isDashboard = $derived(resolvedVariant === 'dashboard');
  const clampedGap = $derived(isDashboard ? Math.max(0, Math.min(295, gapDegree)) : 0);
  const visibleArcLength = $derived(circumference * ((360 - clampedGap) / 360));
  const dashOffset = $derived(visibleArcLength * (1 - percentage / 100));
  const dashboardRotation = $derived.by(() => {
    if (!isDashboard) return -90;
    const halfGap = clampedGap / 2;
    if (gapPosition === 'top') return -90 + halfGap;
    if (gapPosition === 'left') return 180 + halfGap;
    if (gapPosition === 'right') return halfGap;
    return 90 + halfGap;
  });
  const info = $derived(format ? format(percentage) : `${Math.round(percentage)}%`);

  const totalSteps = $derived(Number.isSafeInteger(steps) && (steps as number) > 0 ? (steps as number) : 0);
  const activeSteps = $derived(totalSteps > 0 ? Math.round((percentage / 100) * totalSteps) : 0);
</script>

{#snippet circleGraphic()}
  <svg
    viewBox={`0 0 ${numericCircleSize} ${numericCircleSize}`}
    style:transform={`rotate(${dashboardRotation}deg)`}
    aria-hidden="true"
  >
    {#if rawColor && typeof rawColor === 'object'}
      <defs>
        <linearGradient id={gradientId} x1={gradientCoords.x1} y1={gradientCoords.y1} x2={gradientCoords.x2} y2={gradientCoords.y2}>
          <stop offset="0%" stop-color={rawColor.from} />
          <stop offset="100%" stop-color={rawColor.to} />
        </linearGradient>
      </defs>
    {/if}
    <circle
      class={cn("svadmin-progress__track", slotMap.classes.track)}
      style={slotMap.styles.track}
      cx={numericCircleSize / 2}
      cy={numericCircleSize / 2}
      r={radius}
      style:stroke={trackColor ?? undefined}
      style:stroke-linecap={strokeLinecap}
      style:stroke-dasharray={isDashboard ? `${visibleArcLength} ${circumference}` : undefined}
    />
    {#if resolvedBuffer !== undefined}
      <circle
        class="svadmin-progress__buffer"
        cx={numericCircleSize / 2}
        cy={numericCircleSize / 2}
        r={radius}
        style:stroke-linecap={strokeLinecap}
        style:stroke-dasharray={`${visibleArcLength} ${circumference}`}
        style:stroke-dashoffset={visibleArcLength * (1 - resolvedBuffer / 100)}
      />
    {/if}
    <circle
      class={cn("svadmin-progress__indicator", slotMap.classes.indicator)}
      style={slotMap.styles.indicator}
      cx={numericCircleSize / 2}
      cy={numericCircleSize / 2}
      r={radius}
      style:stroke-linecap={strokeLinecap}
      style:stroke-dasharray={`${visibleArcLength} ${circumference}`}
      style:stroke-dashoffset={indeterminate ? visibleArcLength * 0.7 : dashOffset}
      style:stroke={strokeColorCss}
    />
  </svg>
{/snippet}

{#if totalSteps > 0 && resolvedVariant === 'line'}
  <div
    class={cn('svadmin-progress-steps-wrapper', resolvedShowInfo && 'svadmin-progress--with-info', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    data-status={normalizedStatus}
    data-size={typeof size === 'string' ? size : undefined}
    role="progressbar"
    aria-valuenow={resolvedValue}
    aria-valuemin={0}
    aria-valuemax={max}
    style:width={typeof width === 'number' ? `${width}px` : (width ?? undefined)}
    data-stroke-linecap={strokeLinecap}
    {...restProps}
  >
    <div class={cn("svadmin-progress-steps", slotMap.classes.track)} style={slotMap.styles.track} style:--svadmin-progress-height={`${resolvedStrokeWidth}px`}>
      {#each Array(totalSteps) as _, i (i)}
        <div
          class={cn(
            'svadmin-progress-step-item',
            i < activeSteps ? cn('svadmin-progress-step-item--active', slotMap.classes.indicator) : 'svadmin-progress-step-item--inactive'
          )}
          style={i < activeSteps ? slotMap.styles.indicator : undefined}
          style:background={i < activeSteps ? solidOrGradientBg : (trackColor ?? undefined)}
        ></div>
      {/each}
    </div>
    {#if resolvedShowInfo}
      <span class={cn("svadmin-progress__info flex items-center justify-end", slotMap.classes.label)} style={slotMap.styles.label}>
        {#if normalizedStatus === "success"}<Check class="size-3.5 text-success" aria-hidden="true" />{:else if normalizedStatus === "danger"}<X class="size-3.5 text-destructive" aria-hidden="true" />{:else}{info}{/if}
      </span>
    {/if}
  </div>
{:else if resolvedVariant === 'circle' || resolvedVariant === 'dashboard'}
  <div
    class={cn('svadmin-progress svadmin-progress--circle', isDashboard && 'svadmin-progress--dashboard', miniWithInfo && 'svadmin-progress--mini-with-info', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    data-status={normalizedStatus}
    data-size={typeof size === 'string' ? size : undefined}
    data-indeterminate={indeterminate ? 'true' : undefined}
    data-active={active ? 'true' : undefined}
    role="progressbar"
    aria-valuenow={indeterminate ? undefined : resolvedValue}
    aria-valuemin={0}
    aria-valuemax={max}
    style:--svadmin-progress-size={`${numericCircleSize}px`}
    style:--svadmin-progress-stroke={`${resolvedStrokeWidth}px`}
    style:width={typeof width === 'number' ? `${width}px` : (width ?? undefined)}
    data-stroke-linecap={strokeLinecap}
    {...restProps}
  >
    {#if miniWithInfo}
      <span class="svadmin-progress__mini-circle" style:width={`${numericCircleSize}px`} style:height={`${numericCircleSize}px`}>
        {@render circleGraphic()}
      </span>
      <span class={cn("svadmin-progress__mini-info", slotMap.classes.label)} style={slotMap.styles.label}>
        {#if indeterminate}…{:else if normalizedStatus === "success"}<Check class="size-3.5 text-success" aria-hidden="true" />{:else if normalizedStatus === "danger"}<X class="size-3.5 text-destructive" aria-hidden="true" />{:else}{info}{/if}
      </span>
    {:else}
      {@render circleGraphic()}
      {#if resolvedShowInfo && numericCircleSize > 24}<span class={cn("svadmin-progress__info flex items-center justify-center", slotMap.classes.label)} style={slotMap.styles.label}>{#if indeterminate}…{:else if normalizedStatus === "success"}<Check class="size-4 text-success" aria-hidden="true" />{:else if normalizedStatus === "danger"}<X class="size-4 text-destructive" aria-hidden="true" />{:else}{info}{/if}</span>{/if}
    {/if}
  </div>
{:else}
  <div
    class={cn('svadmin-progress', resolvedShowInfo && !resolvedTextInside && 'svadmin-progress--with-info', resolvedTextInside && 'svadmin-progress--text-inside', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    data-status={normalizedStatus}
    data-size={typeof size === 'string' ? size : undefined}
    data-indeterminate={indeterminate ? 'true' : undefined}
    data-active={active ? 'true' : undefined}
    role="progressbar"
    aria-valuenow={indeterminate ? undefined : resolvedValue}
    aria-valuemin={0}
    aria-valuemax={max}
    style:--svadmin-progress-height={`${lineHeight}px`}
    style:width={typeof width === 'number' ? `${width}px` : (width ?? undefined)}
    data-stroke-linecap={strokeLinecap}
    {...restProps}
  >
    {#if resolvedTextInside}
      <div
        class={cn("svadmin-progress__line-track", slotMap.classes.track)}
        style={slotMap.styles.track}
        style:background-color={trackColor ?? undefined}
        style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
      >
        {#if resolvedBuffer !== undefined}
          <div
            class="svadmin-progress-buffer"
            style:--svadmin-progress-buffer-pct={resolvedBuffer}
          ></div>
        {/if}
        <div
          class={cn("svadmin-progress-value", slotMap.classes.indicator)}
          style={slotMap.styles.indicator}
          style:background={solidOrGradientBg}
          style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
          style:--svadmin-progress-pct={indeterminate ? undefined : percentage}
        >
          <span class="svadmin-progress__inset-info pe-2 text-[11px] font-medium leading-none text-primary-foreground">{info}</span>
        </div>
      </div>
    {:else if resolvedShowInfo}
      <div
        class={cn("svadmin-progress__line-track", slotMap.classes.track)}
        style={slotMap.styles.track}
        style:background-color={trackColor ?? undefined}
        style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
      >
        {#if resolvedBuffer !== undefined}
          <div
            class="svadmin-progress-buffer"
            style:--svadmin-progress-buffer-pct={resolvedBuffer}
          ></div>
        {/if}
        <div
          class={cn("svadmin-progress-value", slotMap.classes.indicator)}
          style={slotMap.styles.indicator}
          style:background={solidOrGradientBg}
          style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
          style:--svadmin-progress-pct={indeterminate ? undefined : percentage}
        ></div>
      </div>
      <span class={cn("svadmin-progress__info flex items-center justify-end", slotMap.classes.label)} style={slotMap.styles.label}>{#if indeterminate}…{:else if normalizedStatus === "success"}<Check class="size-3.5 text-success" aria-hidden="true" />{:else if normalizedStatus === "danger"}<X class="size-3.5 text-destructive" aria-hidden="true" />{:else}{info}{/if}</span>
    {:else}
      {#if resolvedBuffer !== undefined}
        <div
          class="svadmin-progress-buffer"
          style:--svadmin-progress-buffer-pct={resolvedBuffer}
        ></div>
      {/if}
      <div
        class={cn("svadmin-progress-value", slotMap.classes.indicator)}
        style={slotMap.styles.indicator}
        style:background={solidOrGradientBg}
        style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
        style:--svadmin-progress-pct={indeterminate ? undefined : percentage}
      ></div>
    {/if}
  </div>
{/if}

<style>
  .svadmin-progress {
    --svadmin-progress-dir: -1;
    position: relative;
    width: 100%;
    height: var(--svadmin-progress-height, 4px);
    overflow: hidden;
    border-radius: 999px;
    background: var(--svadmin-progress-track-bg, var(--svadmin-fill-3, var(--border)));
  }
  :global([dir='rtl']) .svadmin-progress {
    --svadmin-progress-dir: 1;
  }
  .svadmin-progress-steps-wrapper {
    width: 100%;
  }
  .svadmin-progress--with-info .svadmin-progress-steps {
    flex: 1;
    min-width: 0;
  }
  .svadmin-progress-steps {
    display: flex;
    align-items: center;
    gap: 4px;
    width: 100%;
    height: var(--svadmin-progress-height, 4px);
  }
  .svadmin-progress-step-item {
    flex: 1;
    height: 100%;
    border-radius: 999px;
    background: var(--svadmin-progress-track-bg, var(--svadmin-fill-3, var(--border)));
    transition: background-color var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }
  .svadmin-progress-step-item--active {
    background: var(--svadmin-progress-fill-bg, var(--primary));
  }
  .svadmin-progress-steps-wrapper[data-status='success'] .svadmin-progress-step-item--active { background: var(--success); }
  .svadmin-progress-steps-wrapper[data-status='warning'] .svadmin-progress-step-item--active { background: var(--warning); }
  .svadmin-progress-steps-wrapper[data-status='danger'] .svadmin-progress-step-item--active { background: var(--destructive); }
  .svadmin-progress-buffer {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: color-mix(in oklab, var(--success) 38%, transparent);
    transform: translateX(calc(var(--svadmin-progress-dir, -1) * (100% - var(--svadmin-progress-buffer-pct, 0) * 1%)));
    transition: transform 0.4s var(--svadmin-easing-standard, cubic-bezier(0.34, 0.69, 0.1, 1));
  }
  .svadmin-progress-value {
    position: relative;
    width: 100%;
    height: 100%;
    border-radius: inherit;
    background: var(--svadmin-progress-fill-bg, var(--primary));
    transform: translateX(calc(var(--svadmin-progress-dir, -1) * (100% - var(--svadmin-progress-pct, 0) * 1%)));
    transition: transform 0.6s var(--svadmin-easing-standard, cubic-bezier(0.34, 0.69, 0.1, 1));
  }
  .svadmin-progress[data-active='true'] .svadmin-progress-value::after {
    content: '';
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.35), transparent);
    animation: svadmin-progress-active-sheen 1.6s ease-in-out infinite;
  }
  .svadmin-progress--with-info {
    display: flex;
    align-items: center;
    gap: 16px;
    height: auto;
    overflow: visible;
    background: transparent;
  }
  .svadmin-progress__line-track {
    position: relative;
    flex: 1;
    min-width: 0;
    height: var(--svadmin-progress-height, 4px);
    overflow: hidden;
    border-radius: 999px;
    background: var(--svadmin-progress-track-bg, var(--svadmin-fill-3, var(--border)));
  }
  .svadmin-progress[data-status='success'] .svadmin-progress-value { background: var(--success); }
  .svadmin-progress[data-status='warning'] .svadmin-progress-value { background: var(--warning); }
  .svadmin-progress[data-status='danger'] .svadmin-progress-value { background: var(--destructive); }
  .svadmin-progress[data-indeterminate='true'] .svadmin-progress-value {
    width: 40%;
    animation: svadmin-progress-indeterminate 1.25s ease-in-out infinite;
  }
  .svadmin-progress--circle {
    display: inline-grid;
    place-items: center;
    width: var(--svadmin-progress-size);
    height: var(--svadmin-progress-size);
    flex: 0 0 auto;
    overflow: visible;
    background: transparent;
  }
  .svadmin-progress--mini-with-info {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    width: auto;
    height: auto;
    overflow: visible;
  }
  .svadmin-progress__mini-circle {
    position: relative;
    display: inline-block;
    flex: 0 0 auto;
  }
  .svadmin-progress__mini-info {
    display: inline-flex;
    align-items: center;
    font-size: 12px;
    line-height: 1;
    font-variant-numeric: tabular-nums;
    color: var(--svadmin-progress-info-color, var(--muted-foreground));
  }
  .svadmin-progress--text-inside {
    height: var(--svadmin-progress-height, 18px);
    overflow: hidden;
    background: var(--svadmin-progress-track-bg, var(--svadmin-fill-3, var(--border)));
  }
  .svadmin-progress--text-inside .svadmin-progress__line-track {
    height: var(--svadmin-progress-height, 18px);
  }
  .svadmin-progress__inset-info {
    position: absolute;
    inset-block: 0;
    inset-inline-end: 0;
    display: inline-flex;
    align-items: center;
    padding-inline-end: 0.5rem;
    font-size: 11px;
    font-weight: 500;
    line-height: 1;
    color: var(--primary-foreground);
    pointer-events: none;
  }
  .svadmin-progress--circle svg {
    position: absolute;
    inset: 0;
    width: 100%;
    height: 100%;
    transform: rotate(-90deg);
  }
  .svadmin-progress__track,
  .svadmin-progress__buffer,
  .svadmin-progress__indicator {
    fill: none;
    stroke-width: var(--svadmin-progress-stroke);
  }
  .svadmin-progress__track { stroke: var(--svadmin-progress-track-bg, var(--svadmin-fill-3, var(--border))); }
  .svadmin-progress__buffer { stroke: color-mix(in oklab, var(--success) 38%, transparent); }
  .svadmin-progress__indicator {
    stroke: var(--svadmin-progress-fill-bg, var(--primary));
    stroke-linecap: round;
    transition: stroke-dashoffset 0.6s var(--svadmin-easing-standard, cubic-bezier(0.34, 0.69, 0.1, 1));
  }
  .svadmin-progress--circle[data-status='success'] .svadmin-progress__indicator { stroke: var(--success); }
  .svadmin-progress--circle[data-status='warning'] .svadmin-progress__indicator { stroke: var(--warning); }
  .svadmin-progress--circle[data-status='danger'] .svadmin-progress__indicator { stroke: var(--destructive); }
  .svadmin-progress--circle[data-indeterminate='true'] svg { animation: svadmin-progress-spin 1.1s linear infinite; }
  .svadmin-progress__info {
    position: relative;
    min-width: 32px;
    color: var(--svadmin-progress-info-color, var(--muted-foreground));
    font-size: var(--svadmin-text-caption);
    font-variant-numeric: tabular-nums;
    text-align: end;
  }
  .svadmin-progress--circle .svadmin-progress__info { position: absolute; }
  .svadmin-progress--mini-with-info .svadmin-progress__mini-info { position: static; min-width: 0; text-align: start; }
  @keyframes svadmin-progress-indeterminate {
    0% { transform: translateX(-110%); }
    100% { transform: translateX(260%); }
  }
  @keyframes svadmin-progress-active-sheen {
    0% { transform: translateX(-100%); }
    100% { transform: translateX(100%); }
  }
  @keyframes svadmin-progress-spin { to { transform: rotate(270deg); } }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-progress-value,
    .svadmin-progress-buffer,
    .svadmin-progress__indicator,
    .svadmin-progress[data-active='true'] .svadmin-progress-value::after,
    .svadmin-progress--circle svg { animation: none; transition: none; }
  }
</style>
