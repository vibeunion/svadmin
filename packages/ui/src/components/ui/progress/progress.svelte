<script lang="ts">
  import { Check, X } from '@lucide/svelte';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../../../semantic-anatomy.js';
  import { resolveSizeToken, useComponentConfig } from '../../component-config.js';
  import { cn } from '../../../utils.js';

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

  const fillBgClass = $derived(
    normalizedStatus === 'success'
      ? 'bg-success'
      : normalizedStatus === 'warning'
        ? 'bg-warning'
        : normalizedStatus === 'danger'
          ? 'bg-destructive'
          : 'bg-[var(--svadmin-progress-fill-bg,var(--primary))]',
  );

  const strokeStatusClass = $derived(
    normalizedStatus === 'success'
      ? 'stroke-success'
      : normalizedStatus === 'warning'
        ? 'stroke-warning'
        : normalizedStatus === 'danger'
          ? 'stroke-destructive'
          : 'stroke-[var(--svadmin-progress-fill-bg,var(--primary))]',
  );

  const valueBarClass = $derived(
    cn(
      'svadmin-progress-value relative h-full [border-radius:inherit] transition-transform duration-[600ms] ease-[var(--svadmin-easing-standard,cubic-bezier(0.34,0.69,0.1,1))] motion-reduce:transition-none motion-reduce:animate-none',
      fillBgClass,
      indeterminate
        ? 'w-[40%] animate-sv-progress-indeterminate'
        : 'w-full [transform:translateX(calc(var(--svadmin-progress-dir,-1)*(100%-var(--svadmin-progress-pct,0)*1%)))]',
      active &&
        "after:pointer-events-none after:absolute after:inset-0 after:animate-sv-progress-sheen after:bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--primary-foreground,white)_35%,transparent),transparent)] after:content-[''] motion-reduce:after:animate-none",
      slotMap.classes.indicator,
    ),
  );

  const bufferBarClass =
    'svadmin-progress-buffer absolute inset-0 h-full w-full [border-radius:inherit] bg-[color-mix(in_oklab,var(--success)_38%,transparent)] [transform:translateX(calc(var(--svadmin-progress-dir,-1)*(100%-var(--svadmin-progress-buffer-pct,0)*1%)))] transition-transform duration-[400ms] ease-[var(--svadmin-easing-standard,cubic-bezier(0.34,0.69,0.1,1))] motion-reduce:transition-none';
</script>

{#snippet circleGraphic()}
  <svg
    class={cn(
      'absolute inset-0 h-full w-full -rotate-90',
      indeterminate && 'animate-sv-progress-spin motion-reduce:animate-none',
    )}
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
      class={cn(
        'svadmin-progress__track fill-none stroke-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))] [stroke-width:var(--svadmin-progress-stroke)]',
        slotMap.classes.track,
      )}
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
        class="svadmin-progress__buffer fill-none stroke-[color-mix(in_oklab,var(--success)_38%,transparent)] [stroke-width:var(--svadmin-progress-stroke)]"
        cx={numericCircleSize / 2}
        cy={numericCircleSize / 2}
        r={radius}
        style:stroke-linecap={strokeLinecap}
        style:stroke-dasharray={`${visibleArcLength} ${circumference}`}
        style:stroke-dashoffset={visibleArcLength * (1 - resolvedBuffer / 100)}
      />
    {/if}
    <circle
      class={cn(
        'svadmin-progress__indicator fill-none [stroke-linecap:round] [stroke-width:var(--svadmin-progress-stroke)] transition-[stroke-dashoffset] duration-[600ms] ease-[var(--svadmin-easing-standard,cubic-bezier(0.34,0.69,0.1,1))] motion-reduce:transition-none',
        strokeStatusClass,
        slotMap.classes.indicator,
      )}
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
    class={cn(
      'svadmin-progress-steps-wrapper w-full',
      resolvedShowInfo && 'svadmin-progress--with-info flex items-center gap-4 overflow-visible bg-transparent',
      slotMap.classes.root,
      className,
    )}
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
    <div
      class={cn(
        'svadmin-progress-steps flex h-[var(--svadmin-progress-height,4px)] w-full items-center gap-1',
        resolvedShowInfo && 'min-w-0 flex-1',
        slotMap.classes.track,
      )}
      style={slotMap.styles.track}
      style:--svadmin-progress-height={`${resolvedStrokeWidth}px`}
    >
      {#each Array(totalSteps) as _, i (i)}
        <div
          class={cn(
            'svadmin-progress-step-item h-full flex-1 rounded-full transition-colors duration-150',
            i < activeSteps
              ? cn('svadmin-progress-step-item--active', fillBgClass, slotMap.classes.indicator)
              : 'svadmin-progress-step-item--inactive bg-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))]',
          )}
          style={i < activeSteps ? slotMap.styles.indicator : undefined}
          style:background={i < activeSteps ? solidOrGradientBg : (trackColor ?? undefined)}
        ></div>
      {/each}
    </div>
    {#if resolvedShowInfo}
      <span
        class={cn(
          'svadmin-progress__info relative flex min-w-8 items-center justify-end text-end text-sv-caption text-[var(--svadmin-progress-info-color,var(--muted-foreground))] tabular-nums',
          slotMap.classes.label,
        )}
        style={slotMap.styles.label}
      >
        {#if normalizedStatus === 'success'}<Check class="size-3.5 text-success" aria-hidden="true" />{:else if normalizedStatus === 'danger'}<X class="size-3.5 text-destructive" aria-hidden="true" />{:else}{info}{/if}
      </span>
    {/if}
  </div>
{:else if resolvedVariant === 'circle' || resolvedVariant === 'dashboard'}
  <div
    class={cn(
      'svadmin-progress svadmin-progress--circle relative flex-none overflow-visible bg-transparent',
      isDashboard && 'svadmin-progress--dashboard',
      miniWithInfo
        ? 'svadmin-progress--mini-with-info inline-flex h-auto w-auto items-center gap-2'
        : 'inline-grid h-[var(--svadmin-progress-size)] w-[var(--svadmin-progress-size)] place-items-center',
      slotMap.classes.root,
      className,
    )}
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
      <span class="svadmin-progress__mini-circle relative inline-block flex-none" style:width={`${numericCircleSize}px`} style:height={`${numericCircleSize}px`}>
        {@render circleGraphic()}
      </span>
      <span
        class={cn(
          'svadmin-progress__mini-info static inline-flex min-w-0 items-center text-start text-xs leading-none text-[var(--svadmin-progress-info-color,var(--muted-foreground))] tabular-nums',
          slotMap.classes.label,
        )}
        style={slotMap.styles.label}
      >
        {#if indeterminate}…{:else if normalizedStatus === 'success'}<Check class="size-3.5 text-success" aria-hidden="true" />{:else if normalizedStatus === 'danger'}<X class="size-3.5 text-destructive" aria-hidden="true" />{:else}{info}{/if}
      </span>
    {:else}
      {@render circleGraphic()}
      {#if resolvedShowInfo && numericCircleSize > 24}
        <span
          class={cn(
            'svadmin-progress__info absolute flex min-w-8 items-center justify-center text-end text-sv-caption text-[var(--svadmin-progress-info-color,var(--muted-foreground))] tabular-nums',
            slotMap.classes.label,
          )}
          style={slotMap.styles.label}
        >
          {#if indeterminate}…{:else if normalizedStatus === 'success'}<Check class="size-4 text-success" aria-hidden="true" />{:else if normalizedStatus === 'danger'}<X class="size-4 text-destructive" aria-hidden="true" />{:else}{info}{/if}
        </span>
      {/if}
    {/if}
  </div>
{:else}
  <div
    class={cn(
      'svadmin-progress relative w-full rounded-full [--svadmin-progress-dir:-1] rtl:[--svadmin-progress-dir:1]',
      resolvedShowInfo && !resolvedTextInside
        ? 'svadmin-progress--with-info flex h-auto items-center gap-4 overflow-visible bg-transparent'
        : resolvedTextInside
          ? 'svadmin-progress--text-inside h-[var(--svadmin-progress-height,18px)] overflow-hidden bg-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))]'
          : 'h-[var(--svadmin-progress-height,4px)] overflow-hidden bg-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))]',
      slotMap.classes.root,
      className,
    )}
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
        class={cn(
          'svadmin-progress__line-track relative h-[var(--svadmin-progress-height,18px)] min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))]',
          slotMap.classes.track,
        )}
        style={slotMap.styles.track}
        style:background-color={trackColor ?? undefined}
        style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
      >
        {#if resolvedBuffer !== undefined}
          <div class={bufferBarClass} style:--svadmin-progress-buffer-pct={resolvedBuffer}></div>
        {/if}
        <div
          class={valueBarClass}
          style={slotMap.styles.indicator}
          style:background={solidOrGradientBg}
          style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
          style:--svadmin-progress-pct={indeterminate ? undefined : percentage}
        >
          <span class="svadmin-progress__inset-info pointer-events-none absolute inset-y-0 end-0 inline-flex items-center pe-2 text-[11px] leading-none font-medium text-primary-foreground">{info}</span>
        </div>
      </div>
    {:else if resolvedShowInfo}
      <div
        class={cn(
          'svadmin-progress__line-track relative h-[var(--svadmin-progress-height,4px)] min-w-0 flex-1 overflow-hidden rounded-full bg-[var(--svadmin-progress-track-bg,var(--svadmin-fill-3,var(--border)))]',
          slotMap.classes.track,
        )}
        style={slotMap.styles.track}
        style:background-color={trackColor ?? undefined}
        style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
      >
        {#if resolvedBuffer !== undefined}
          <div class={bufferBarClass} style:--svadmin-progress-buffer-pct={resolvedBuffer}></div>
        {/if}
        <div
          class={valueBarClass}
          style={slotMap.styles.indicator}
          style:background={solidOrGradientBg}
          style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
          style:--svadmin-progress-pct={indeterminate ? undefined : percentage}
        ></div>
      </div>
      <span
        class={cn(
          'svadmin-progress__info relative flex min-w-8 items-center justify-end text-end text-sv-caption text-[var(--svadmin-progress-info-color,var(--muted-foreground))] tabular-nums',
          slotMap.classes.label,
        )}
        style={slotMap.styles.label}
      >
        {#if indeterminate}…{:else if normalizedStatus === 'success'}<Check class="size-3.5 text-success" aria-hidden="true" />{:else if normalizedStatus === 'danger'}<X class="size-3.5 text-destructive" aria-hidden="true" />{:else}{info}{/if}
      </span>
    {:else}
      {#if resolvedBuffer !== undefined}
        <div class={bufferBarClass} style:--svadmin-progress-buffer-pct={resolvedBuffer}></div>
      {/if}
      <div
        class={valueBarClass}
        style={slotMap.styles.indicator}
        style:background={solidOrGradientBg}
        style:border-radius={strokeLinecap === 'butt' || strokeLinecap === 'square' ? '0px' : undefined}
        style:--svadmin-progress-pct={indeterminate ? undefined : percentage}
      ></div>
    {/if}
  </div>
{/if}
