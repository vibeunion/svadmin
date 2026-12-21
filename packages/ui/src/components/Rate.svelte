<script lang="ts">
  import { Angry, Frown, Laugh, Meh, Smile, Star } from '@lucide/svelte';
  import type { Snippet } from 'svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import * as Tooltip from './ui/tooltip/index.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { hasComponentConfig, isRtlDirection, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  interface Props {
    value?: number | undefined;
    defaultValue?: number | undefined;
    count?: number | undefined;
    character?: string | Snippet<[{ index: number; value: number }]> | Snippet | undefined;
    allowClear?: boolean | undefined;
    allowHalf?: boolean | undefined;
    readonly?: boolean | undefined;
    readOnly?: boolean | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | number | undefined;
    name?: string | undefined;
    disabled?: boolean | undefined;
    required?: boolean | undefined;
    invalid?: boolean | undefined;
    describedby?: string | undefined;
    ariaLabel?: string | undefined;
    /** List of tooltips or labels for each star */
    tooltips?: string[] | undefined;
    /** Dynamic color grading based on rating score */
    grading?: boolean | undefined;
    /** Custom star color or per-index color map */
    color?: string | Record<number, string> | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Rate'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Rate'>> | undefined;
    style?: string | undefined;
    class?: string | undefined;
    onchange?: ((value: number) => void) | undefined;
    onChange?: ((value: number) => void) | undefined;
    onHoverChange?: ((value: number) => void) | undefined;
  }

  let {
    value = $bindable(0),
    defaultValue,
    count = 5,
    character,
    allowClear = true,
    allowHalf = false,
    readonly = false,
    readOnly,
    size: sizeProp,
    name,
    disabled: disabledProp,
    required = false,
    invalid = false,
    describedby,
    ariaLabel,
    tooltips,
    grading = false,
    color,
    classNames,
    styles,
    style,
    class: className = '',
    onchange,
    onChange,
    onHoverChange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function rateText(key: string, en: string, zh: string, params?: Record<string, string | number>): string {
    const overridden = config.localeMessages?.[key];
    let text = overridden;
    if (text === undefined) {
      const target = activeLocale.trim().toLowerCase();
      const current = i18n.locale?.trim().toLowerCase();
      const direct = !target || !current || target === current;
      const translated = direct ? i18n.t(key, params) : translateForLocale(activeLocale, key, params);
      if (translated && translated !== key) {
        text = translated;
      } else {
        text = target.startsWith('zh') ? zh : en;
      }
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return text;
  }
  const resolvedAriaLabel = $derived(ariaLabel ?? rateText('rate.label', 'Rating', '评分'));
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const size = $derived<NonNullable<Props['size']>>(
    sizeProp ?? resolveSizeToken(undefined, config, formCtx?.size()),
  );
  const resolvedReadonly = $derived(readOnly ?? readonly);
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'Rate', props: { value, count, disabled, readonly: resolvedReadonly, size, grading }, baseStyles: { root: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (defaultValue !== undefined && value === 0) {
        value = defaultValue;
      }
    }
  });

  let hoverValue = $state<number | null>(null);
  const normalizedCount = $derived(Number.isSafeInteger(count) && count > 0 && count <= 10 ? count : 5);
  const normalizedValue = $derived(Math.min(normalizedCount, Math.max(0, allowHalf ? Math.round(value * 2) / 2 : Math.round(value))));
  const displayValue = $derived(hoverValue !== null ? hoverValue : normalizedValue);

  const currentGrade = $derived.by(() => {
    if (!grading) return undefined;
    if (displayValue <= 2) return 'low';
    if (displayValue <= 3) return 'mid';
    return 'high';
  });

  const starIconSize = $derived.by(() => {
    if (typeof size === 'number') return size;
    if (size === 'mini') return 14;
    if (size === 'small') return 18;
    if (size === 'large') return 30;
    return 24;
  });

  function choose(next: number): void {
    if (disabled || resolvedReadonly) return;
    const selected = allowClear && normalizedValue === next ? 0 : next;
    value = selected;
    hoverValue = null;
    onchange?.(selected);
    onChange?.(selected);
  }

  const MOOD_ICONS = [Angry, Frown, Meh, Smile, Laugh] as const;

  function resolveMoodIcon(index: number) {
    const moodIndex = normalizedCount <= 1
      ? 4
      : Math.min(4, Math.floor((index / (normalizedCount - 1)) * 4));
    return MOOD_ICONS[moodIndex] ?? Star;
  }

  function resolveHalfFromPointer(event: MouseEvent): boolean {
    const target = event.currentTarget as HTMLElement;
    const rect = target.getBoundingClientRect();
    const isRtl = isRtlDirection(target, config.direction);
    return isRtl
      ? (event.clientX - rect.left) > rect.width / 2
      : (event.clientX - rect.left) < rect.width / 2;
  }

  function handlePointerMove(event: MouseEvent, rating: number): void {
    if (disabled || resolvedReadonly) return;
    const nextHover = allowHalf && resolveHalfFromPointer(event) ? rating - 0.5 : rating;
    hoverValue = nextHover;
    onHoverChange?.(nextHover);
  }

  function handleClick(event: MouseEvent, rating: number): void {
    if (disabled || resolvedReadonly) return;
    const next = allowHalf && resolveHalfFromPointer(event) ? rating - 0.5 : rating;
    choose(next);
  }

  function handleKeydown(event: KeyboardEvent, _index: number): void {
    if (disabled || resolvedReadonly) return;
    const delta = allowHalf ? 0.5 : 1;
    const isRtl = isRtlDirection(event.currentTarget as Element, config.direction);
    const incKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const decKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === incKey || event.key === 'ArrowUp') {
      event.preventDefault();
      choose(Math.min(normalizedCount, normalizedValue + delta));
    } else if (event.key === decKey || event.key === 'ArrowDown') {
      event.preventDefault();
      choose(Math.max(0, normalizedValue - delta));
    } else if (event.key === 'Home') {
      event.preventDefault();
      choose(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      choose(normalizedCount);
    }
  }
</script>

<div
  class={cn('svadmin-rate', slotMap.classes.root, className)}
  style={slotMap.styles.root}
  role="radiogroup"
  tabindex={-1}
  aria-label={resolvedAriaLabel}
  aria-invalid={invalid || undefined}
  aria-describedby={describedby}
  data-invalid={invalid ? 'true' : undefined}
  data-readonly={resolvedReadonly ? 'true' : undefined}
  data-size={typeof size === 'number' ? undefined : size}
  data-grading={grading ? 'true' : undefined}
  data-grade={currentGrade}
  onmouseleave={() => {
    if (!disabled && !resolvedReadonly) {
      hoverValue = null;
      onHoverChange?.(0);
    }
  }}
>
  {#if name}<input type="hidden" {name} value={normalizedValue} required={required} {disabled} />{/if}
  {#each Array(normalizedCount) as _, index (index)}
    {@const rating = index + 1}
    {@const isFilled = displayValue >= rating}
    {@const isHalf = allowHalf && displayValue === rating - 0.5}
    {@const isStoredHalf = allowHalf && normalizedValue === rating - 0.5}
    {@const focusRating = normalizedValue === 0 ? 1 : Math.ceil(normalizedValue)}
    {@const itemTooltip = tooltips?.[index]}
    {@const itemColor = typeof color === 'string' ? color : color?.[index]}
    {@const MoodIcon = grading ? resolveMoodIcon(index) : Star}
    {#snippet starButton(triggerProps: Record<string, unknown> = {})}
      <button
        {...triggerProps}
        type="button"
        role="radio"
        aria-label={itemTooltip ?? rateText('rate.starLabel', '{rating} of {total}', '第 {rating} / {total} 颗星', { rating, total: normalizedCount })}
        aria-checked={isStoredHalf ? 'mixed' : normalizedValue === rating ? 'true' : 'false'}
        aria-disabled={disabled || resolvedReadonly ? 'true' : undefined}
        tabindex={disabled || resolvedReadonly ? -1 : rating === focusRating ? 0 : -1}
        disabled={disabled}
        data-rate-mood={grading ? rating : undefined}
        class={slotMap.classes.item}
        style={slotMap.styles.item}
        class:svadmin-rate__button--filled={isFilled || isHalf}
        class:svadmin-rate__button--half={isHalf}
        class:svadmin-rate__button--readonly={resolvedReadonly}
        style:color={(isFilled || isHalf) && itemColor ? itemColor : undefined}
        onmouseenter={(event) => {
          (triggerProps['onmouseenter'] as ((e: MouseEvent) => void) | undefined)?.(event);
          handlePointerMove(event, rating);
        }}
        onmousemove={(event) => handlePointerMove(event, rating)}
        onclick={(event) => {
          (triggerProps['onclick'] as ((e: MouseEvent) => void) | undefined)?.(event);
          handleClick(event, rating);
        }}
        onkeydown={(event) => handleKeydown(event, index)}
      >
        <span class={cn("svadmin-rate__star-wrapper", slotMap.classes.icon)} style={slotMap.styles.icon}>
          {#if character !== undefined}
            {#if isHalf}
              <span class="svadmin-rate__half svadmin-rate__character text-warning" aria-hidden="true">
                {#if typeof character === 'string'}{character}{:else}{@render character({ index, value: rating })}{/if}
              </span>
              <span class="svadmin-rate__character text-muted-foreground">
                {#if typeof character === 'string'}{character}{:else}{@render character({ index, value: rating })}{/if}
              </span>
            {:else}
              <span class={cn('svadmin-rate__character', isFilled ? 'text-warning' : 'text-muted-foreground')}>
                {#if typeof character === 'string'}{character}{:else}{@render character({ index, value: rating })}{/if}
              </span>
            {/if}
          {:else if grading}
            <MoodIcon size={starIconSize} aria-hidden="true" />
          {:else if isHalf}
            <span class="svadmin-rate__half" aria-hidden="true">
              <Star fill="currentColor" size={starIconSize} />
            </span>
            <Star fill="none" size={starIconSize} aria-hidden="true" />
          {:else}
            <Star fill={isFilled ? 'currentColor' : 'none'} size={starIconSize} aria-hidden="true" />
          {/if}
        </span>
      </button>
    {/snippet}
    {#if itemTooltip}
      <Tooltip.Root>
        <Tooltip.Trigger>
          {#snippet child({ props })}
            {@render starButton(props)}
          {/snippet}
        </Tooltip.Trigger>
        <Tooltip.Content>{itemTooltip}</Tooltip.Content>
      </Tooltip.Root>
    {:else}
      {@render starButton()}
    {/if}
  {/each}
</div>

<style>
  .svadmin-rate {
    display: inline-flex;
    align-items: center;
    gap: var(--svadmin-rate-star-gap, 2px);
  }

  .svadmin-rate button {
    position: relative;
    display: inline-grid;
    place-items: center;
    min-inline-size: var(--svadmin-rate-star-size, 32px);
    min-block-size: var(--svadmin-rate-star-size, 32px);
    padding: 4px;
    border: 0;
    border-radius: 4px;
    background: transparent;
    color: var(--svadmin-rate-star-bg, var(--muted-foreground));
    cursor: pointer;
  }

  .svadmin-rate[data-size='mini'] button {
    min-inline-size: 20px;
    min-block-size: 20px;
    padding: 2px;
  }

  .svadmin-rate[data-size='small'] button {
    min-inline-size: 26px;
    min-block-size: 26px;
    padding: 3px;
  }

  .svadmin-rate[data-size='large'] button {
    min-inline-size: 40px;
    min-block-size: 40px;
    padding: 5px;
  }

  .svadmin-rate button {
    transition: transform var(--svadmin-motion-fast) var(--svadmin-motion-easing), color var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }

  .svadmin-rate button:hover:not(:disabled):not(.svadmin-rate__button--readonly) {
    transform: scale(1.15);
  }

  .svadmin-rate button[aria-checked='true'],
  .svadmin-rate button.svadmin-rate__button--filled {
    color: var(--svadmin-rate-star-color, var(--color-gold-6, var(--warning)));
  }

  .svadmin-rate[data-grade='low'] button.svadmin-rate__button--filled,
  .svadmin-rate[data-grade='low'] .svadmin-rate__half {
    color: var(--destructive);
  }
  .svadmin-rate[data-grade='mid'] button.svadmin-rate__button--filled,
  .svadmin-rate[data-grade='mid'] .svadmin-rate__half {
    color: var(--warning);
  }
  .svadmin-rate[data-grade='high'] button.svadmin-rate__button--filled,
  .svadmin-rate[data-grade='high'] .svadmin-rate__half {
    color: var(--success);
  }

  .svadmin-rate__star-wrapper {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
  }

  .svadmin-rate__half {
    position: absolute;
    inset-inline-start: 0;
    inset-block-start: 0;
    width: 50%;
    height: 100%;
    overflow: hidden;
    color: var(--svadmin-rate-star-color, var(--color-gold-6, var(--warning)));
    pointer-events: none;
  }

  .svadmin-rate__button--readonly {
    cursor: default;
  }

  .svadmin-rate__button--half {
    position: relative;
  }

  .svadmin-rate button:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }

  .svadmin-rate button:disabled {
    cursor: not-allowed;
    color: var(--svadmin-text-4);
    background: transparent;
    opacity: 1;
  }
  .svadmin-rate button:disabled.svadmin-rate__button--filled {
    color: var(--warning-3, var(--svadmin-text-4));
  }
</style>
