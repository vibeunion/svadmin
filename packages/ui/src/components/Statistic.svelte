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
    // en-US 格式化固定为 "," 千位分隔符和 "." 小数点，先拆段再替换避免自定义字符互相冲突
    const dotIndex = raw.indexOf('.');
    const intPart = dotIndex >= 0 ? raw.slice(0, dotIndex) : raw;
    const fracPart = dotIndex >= 0 ? raw.slice(dotIndex + 1) : '';
    const finalInt = isGrouped ? intPart.replace(/,/g, resolvedSeparator ?? ',') : intPart;
    return dotIndex >= 0 ? `${finalInt}${decimalSeparator}${fracPart}` : finalInt;
  });
</script>

<div class={cn('svadmin-statistic', slotMap.classes.root, className)} style={slotMap.styles.root} aria-busy={loading || undefined}>
  {#if title || resolvedTip}
    <div class={cn("svadmin-statistic__title", slotMap.classes.title)} style={slotMap.styles.title}>
      {#if typeof title === 'string'}{title}{:else if title}{@render title()}{/if}
      {#if resolvedTip}
        {#if typeof resolvedTip === 'string'}
          <span title={resolvedTip} class="svadmin-statistic__tip cursor-help" aria-label={resolvedTip}>?</span>
        {:else}
          <span class="svadmin-statistic__tip">{@render resolvedTip()}</span>
        {/if}
      {/if}
    </div>
  {/if}
  <p class={cn("svadmin-statistic__value", slotMap.classes.value)} style={slotMap.styles.value}>
    {#if prefix}
      <span class={cn("svadmin-statistic__affix", slotMap.classes.prefix)} style={slotMap.styles.prefix}>{#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}</span>
    {/if}
    {#if loading}
      <span class="svadmin-statistic__skeleton" aria-hidden="true"></span>
      <span class="svadmin-statistic__sr">{display}</span>
    {:else if formatter}
      {@render formatter({ value: activeValue, formatted: String(display) })}
    {:else}
      {display}
    {/if}
    {#if suffix}
      <span class={cn("svadmin-statistic__affix", slotMap.classes.suffix)} style={slotMap.styles.suffix}>{#if typeof suffix === 'string'}{suffix}{:else}{@render suffix()}{/if}</span>
    {/if}
  </p>
  {#if trend || trendLabel}
    <p class="svadmin-statistic__trend" data-trend={trend ?? 'neutral'}>
      {#if trend === 'up'}↑{:else if trend === 'down'}↓{:else}→{/if}
      {#if trendLabel}<span>{trendLabel}</span>{/if}
    </p>
  {/if}
  {#if extra}
    <div class="svadmin-statistic__extra">
      {#if typeof extra === 'string'}{extra}{:else}{@render extra()}{/if}
    </div>
  {/if}
  {@render children?.()}
</div>

<style>
  .svadmin-statistic { display: grid; min-width: 0; gap: 0; line-height: 1.5715; color: var(--muted-foreground); }
  .svadmin-statistic__title { display: flex; align-items: center; gap: var(--svadmin-space-1); margin: 0 0 8px; color: var(--svadmin-statistic-title-color, var(--muted-foreground)); font-size: var(--svadmin-statistic-title-font-size, var(--svadmin-text-body)); }
  .svadmin-statistic__tip { display: inline-flex; align-items: center; justify-content: center; width: 0.875rem; height: 0.875rem; border-radius: 999px; background: var(--muted); color: var(--muted-foreground); font-size: 0.625rem; line-height: 1; }
  .svadmin-statistic__value { display: flex; align-items: baseline; gap: var(--svadmin-space-1); margin: 0; color: var(--svadmin-statistic-value-color, var(--foreground)); font-size: var(--svadmin-statistic-value-font-size, 1.625rem); font-weight: 500; font-variant-numeric: tabular-nums; line-height: 1.5715; }
  .svadmin-statistic__affix { color: var(--muted-foreground); font-size: var(--svadmin-text-body); font-weight: 500; }
  .svadmin-statistic__trend { display: flex; align-items: center; gap: var(--svadmin-space-1); margin: 0; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-statistic__trend[data-trend='up'] { color: var(--success, var(--primary)); }
  .svadmin-statistic__trend[data-trend='down'] { color: var(--destructive); }
  .svadmin-statistic__extra { margin-top: 8px; color: var(--muted-foreground); font-size: var(--svadmin-text-body); }
  .svadmin-statistic__skeleton { width: 4.5rem; height: 1.5rem; border-radius: var(--radius-sm); background: var(--muted); animation: svadmin-statistic-pulse 1.4s ease-in-out infinite; }
  .svadmin-statistic__sr { position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); }
  @keyframes svadmin-statistic-pulse { 50% { opacity: 0.5; } }
  @media (prefers-reduced-motion: reduce) { .svadmin-statistic__skeleton { animation: none; } }
</style>
