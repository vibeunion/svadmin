<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  interface Props {
    target?: Date | string | number;
    value?: Date | string | number;
    duration?: number;
    now?: number;
    start?: boolean;
    title?: string | Snippet;
    format?: string;
    onfinish?: () => void;
    onFinish?: () => void;
    onChange?: (remainingMs: number) => void;
    suffix?: string;
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Countdown'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Countdown'>> | undefined;
  }

  let {
    target,
    value,
    duration,
    now: initialNow,
    start = true,
    title,
    format = 'full',
    onfinish,
    onFinish,
    onChange,
    suffix,
    class: className = '',
    classNames,
    styles: slotStyles,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configActive = hasComponentConfig();
  const effectiveLocale = $derived(
    resolveComponentLocale({
      configLocale: configActive ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const finishedLabel = $derived(
    componentText(i18n, effectiveLocale, 'countdown.finished', config.localeMessages),
  );
  const effectiveTarget = $derived(value ?? target);
  let remaining = $state(0);
  let finished = $state(false);

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Countdown',
      props: {
        target: effectiveTarget,
        finished,
        format,
        title,
        hasTitle: Boolean(title),
        hasSuffix: Boolean(suffix),
        start,
      },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );

  function resolveRemaining(): number {
    if (duration !== undefined) return Math.max(0, duration * 1000);
    if (!effectiveTarget) return 0;
    const end =
      effectiveTarget instanceof Date
        ? effectiveTarget.getTime()
        : typeof effectiveTarget === 'number'
          ? effectiveTarget
          : new Date(effectiveTarget).getTime();
    const current = initialNow !== undefined ? initialNow : Date.now();
    return Number.isNaN(end) ? 0 : Math.max(0, end - current);
  }

  function formatTime(val: number): string {
    const clamped = Math.max(0, Math.floor(val));
    const total = Math.floor(clamped / 1000);
    const ms = clamped % 1000;
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    const minutes = Math.floor((total % 3600) / 60);
    const seconds = total % 60;
    const clock = [hours, minutes, seconds].map((part) => String(part).padStart(2, '0')).join(':');

    if (format === 'clock') return clock;
    if (format === 'full') return days > 0 ? `${days}d ${clock}` : clock;

    let res = format;
    res = res.replace(/DD/gu, String(days).padStart(2, '0'));
    res = res.replace(/\bD\b/gu, String(days));
    res = res.replace(/HH/gu, String(hours).padStart(2, '0'));
    res = res.replace(/\bH\b/gu, String(hours));
    res = res.replace(/mm/gu, String(minutes).padStart(2, '0'));
    res = res.replace(/\bm\b/gu, String(minutes));
    res = res.replace(/ss/gu, String(seconds).padStart(2, '0'));
    res = res.replace(/\bs\b/gu, String(seconds));
    res = res.replace(/SSS/gu, String(ms).padStart(3, '0'));
    return res;
  }

  const usesMilliseconds = $derived(format.includes('SSS'));

  $effect(() => {
    const next = resolveRemaining();
    remaining = next;
    finished = next <= 0;
    if (next <= 0 || !start) return;
    const deadline = Date.now() + next;
    const tickInterval = usesMilliseconds ? 45 : 250;
    const timer = setInterval(() => {
      const currentVal = Math.max(0, deadline - Date.now());
      remaining = currentVal;
      onChange?.(currentVal);
      if (currentVal === 0) {
        finished = true;
        clearInterval(timer);
        onfinish?.();
        onFinish?.();
      }
    }, tickInterval);
    return () => clearInterval(timer);
  });
</script>

<div
  class={cn('svadmin-countdown grid gap-1.5', anatomy.classes.root, className)}
  style={anatomy.styles.root}
  data-finished={finished ? 'true' : 'false'}
  data-svadmin-component="Countdown"
>
  {#if title}
    <div
      data-slot="countdown-label"
      class={cn('svadmin-countdown__title m-0 text-sm text-muted-foreground', anatomy.classes.label)}
      style={anatomy.styles.label}
    >
      {#if typeof title === 'string'}{title}{:else}{@render title()}{/if}
    </div>
  {/if}
  <div class="flex items-baseline gap-1">
    <time
      data-slot="countdown-value"
      class={cn(
        'svadmin-countdown__value text-[26px] leading-[1.35] font-medium tabular-nums',
        finished ? 'text-muted-foreground' : 'text-foreground',
        anatomy.classes.value,
      )}
      style={joinInlineStyles(anatomy.styles.value)}
      aria-live="off"
    >
      {formatTime(remaining)}
    </time>
    {#if suffix}
      <span
        data-slot="countdown-suffix"
        class={cn('svadmin-countdown__suffix text-sm text-muted-foreground', anatomy.classes.suffix)}
        style={anatomy.styles.suffix}
      >
        {suffix}
      </span>
    {/if}
  </div>
  <span class="svadmin-countdown__sr sr-only" aria-live="polite">{finished ? finishedLabel : ''}</span>
</div>
