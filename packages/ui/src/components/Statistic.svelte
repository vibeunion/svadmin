<script lang="ts">
  import type { Snippet } from 'svelte';
  import { formatAdminNumber } from '@svadmin/core';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  interface Props {
    title?: string | Snippet;
    tip?: string | Snippet;
    tooltip?: string | Snippet;
    value: number | string;
    precision?: number;
    prefix?: string | Snippet;
    suffix?: string | Snippet;
    extra?: string | Snippet;
    groupSeparator?: boolean | string;
    separator?: string;
    decimalSeparator?: string;
    trend?: 'up' | 'down' | 'neutral';
    trendLabel?: string;
    loading?: boolean;
    countUp?: boolean;
    countFrom?: number;
    duration?: number;
    valueStyle?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Statistic'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Statistic'>> | undefined;
    style?: string;
    class?: string;
    formatter?: Snippet<[{ value: number | string; formatted: string }]>;
    children?: Snippet;
  }

  let {
    title,
    tip,
    tooltip,
    value,
    precision = 0,
    prefix,
    suffix,
    extra,
    groupSeparator = false,
    separator,
    decimalSeparator = '.',
    trend,
    trendLabel,
    loading = false,
    countUp = false,
    countFrom = 0,
    duration = 600,
    valueStyle,
    classNames,
    styles,
    style,
    class: className = '',
    formatter,
    children,
  }: Props = $props();

  const config = useComponentConfig();
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Statistic',
      props: { loading, trend, countUp },
      baseStyles: { root: style, value: valueStyle },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const resolvedSeparator = $derived(
    separator !== undefined ? separator : typeof groupSeparator === 'string' ? groupSeparator : undefined,
  );
  const isGrouped = $derived(Boolean(groupSeparator) || separator !== undefined);
  const resolvedTip = $derived(tooltip ?? tip);
  let animatedValue = $state<number | null>(null);

  $effect(() => {
    if (!countUp || typeof value !== 'number' || typeof window === 'undefined' || duration <= 0) {
      animatedValue = null;
      return;
    }
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || typeof requestAnimationFrame !== 'function') {
      animatedValue = value;
      return;
    }
    const target = value;
    const from = countFrom;
    const started = performance.now();
    let frameId = 0;
    const step = (now: number) => {
      const progress = Math.min(1, (now - started) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      animatedValue = from + (target - from) * eased;
      if (progress < 1) {
        frameId = requestAnimationFrame(step);
      } else {
        animatedValue = target;
      }
    };
    animatedValue = from;
    frameId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frameId);
  });

  const activeValue = $derived(typeof value === 'number' && countUp && animatedValue !== null ? animatedValue : value);
  const display = $derived.by(() => {
    if (typeof activeValue !== 'number') return activeValue;
    const raw = formatAdminNumber(activeValue, {
      locale: isGrouped ? 'en-US' : null,
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    });
    if (!isGrouped && decimalSeparator === '.' && resolvedSeparator === undefined) return raw;
    const dotIndex = raw.indexOf('.');
    const intPart = dotIndex >= 0 ? raw.slice(0, dotIndex) : raw;
    const fracPart = dotIndex >= 0 ? raw.slice(dotIndex + 1) : '';
    const finalInt = isGrouped ? intPart.replace(/,/g, resolvedSeparator ?? ',') : intPart;
    return dotIndex >= 0 ? `${finalInt}${decimalSeparator}${fracPart}` : finalInt;
  });
</script>

<div
  class={cn('svadmin-statistic grid min-w-0 leading-[1.5715] text-muted-foreground', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  data-svadmin-component="Statistic"
  aria-busy={loading || undefined}
>
  {#if title || resolvedTip}
    <div
      class={cn(
        'svadmin-statistic__title mb-2 flex items-center gap-1 text-[length:var(--svadmin-statistic-title-font-size,var(--svadmin-text-body))] text-[var(--svadmin-statistic-title-color,var(--muted-foreground))]',
        slotMap.classes.title,
      )}
      style={slotMap.styles.title}
    >
      {#if typeof title === 'string'}{title}{:else if title}{@render title()}{/if}
      {#if resolvedTip}
        {#if typeof resolvedTip === 'string'}
          <span
            title={resolvedTip}
            class="svadmin-statistic__tip inline-flex size-3.5 items-center justify-center rounded-full bg-[var(--svadmin-fill-2)] text-[10px] leading-none text-muted-foreground cursor-help"
            aria-label={resolvedTip}
          >?</span>
        {:else}
          <span class="svadmin-statistic__tip inline-flex items-center">{@render resolvedTip()}</span>
        {/if}
      {/if}
    </div>
  {/if}
  <p
    class={cn(
      'svadmin-statistic__value m-0 flex items-baseline gap-1 text-[length:var(--svadmin-statistic-value-font-size,1.625rem)] leading-[1.35] font-medium tabular-nums text-[var(--svadmin-statistic-value-color,var(--foreground))]',
      slotMap.classes.value,
    )}
    style={slotMap.styles.value}
  >
    {#if prefix}
      <span class={cn('svadmin-statistic__affix text-sm font-medium text-muted-foreground', slotMap.classes.prefix)} style={slotMap.styles.prefix}>
        {#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}
      </span>
    {/if}
    {#if loading}
      <span class="svadmin-statistic__skeleton inline-block h-6 w-20 animate-pulse rounded-[2px] bg-[var(--svadmin-fill-2)] motion-reduce:animate-none" aria-hidden="true"></span>
      <span class="sr-only">{display}</span>
    {:else if formatter}
      {@render formatter({ value: activeValue, formatted: String(display) })}
    {:else}
      {display}
    {/if}
    {#if suffix}
      <span class={cn('svadmin-statistic__affix text-sm font-medium text-muted-foreground', slotMap.classes.suffix)} style={slotMap.styles.suffix}>
        {#if typeof suffix === 'string'}{suffix}{:else}{@render suffix()}{/if}
      </span>
    {/if}
  </p>
  {#if trend || trendLabel}
    <p
      class={cn(
        'svadmin-statistic__trend mt-1 mb-0 flex items-center gap-1 text-xs tabular-nums',
        trend === 'up' ? 'text-success' : trend === 'down' ? 'text-destructive' : 'text-muted-foreground',
      )}
      data-trend={trend ?? 'neutral'}
    >
      {#if trend === 'up'}↑{:else if trend === 'down'}↓{:else}→{/if}
      {#if trendLabel}<span>{trendLabel}</span>{/if}
    </p>
  {/if}
  {#if extra}
    <div class="svadmin-statistic__extra mt-2 text-sm text-muted-foreground">
      {#if typeof extra === 'string'}{extra}{:else}{@render extra()}{/if}
    </div>
  {/if}
  {@render children?.()}
</div>
