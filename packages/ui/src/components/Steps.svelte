<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, X } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { stepsRecipe } from '../recipes.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';

  export interface StepItem {
    id?: string;
    title: string;
    subTitle?: string;
    subtitle?: string;
    description?: string;
    icon?: Snippet;
    disabled?: boolean;
    /** 单个节点覆盖整体状态（wait / process / finish / error）。 */
    status?: 'wait' | 'process' | 'finish' | 'error';
  }

  interface Props {
    current?: number;
    items: StepItem[];
    direction?: 'horizontal' | 'vertical';
    labelPlacement?: 'horizontal' | 'vertical';
    type?: 'default' | 'line' | 'dot' | 'arrow' | 'navigation' | 'inline';
    size?: 'default' | 'small' | 'mini' | 'large';
    status?: 'wait' | 'process' | 'finish' | 'error';
    percent?: number;
    lineless?: boolean;
    responsive?: boolean;
    initial?: number;
    progressDot?: Snippet<[{ index: number; status: 'wait' | 'process' | 'finish' | 'error'; title: string }]> | boolean | undefined;
    clickable?: boolean;
    changeable?: boolean;
    ariaLabel?: string | undefined;
    class?: string;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Steps'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Steps'>> | undefined;
    onchange?: (index: number) => void;
    /** `onchange` 的别名，便于宿主沿用 camelCase。 */
    onChange?: (index: number) => void;
  }

  let {
    current = 0,
    items,
    direction = 'horizontal',
    labelPlacement = 'horizontal',
    type = 'default',
    size: sizeProp,
    status = 'process',
    percent,
    lineless = false,
    responsive = true,
    initial = 0,
    progressDot,
    clickable = false,
    changeable = false,
    ariaLabel,
    class: className = '',
    style: styleProp,
    classNames,
    styles: slotStyles,
    onchange,
    onChange,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const stepsLabel = $derived.by(() => {
    if (ariaLabel !== undefined) return ariaLabel;
    const overridden = config.localeMessages?.['steps.label'];
    if (overridden !== undefined) return overridden;
    const target = activeLocale.trim().toLowerCase();
    const current = i18n.locale?.trim().toLowerCase();
    const direct = !target || !current || target === current;
    const translated = direct ? i18n.t('steps.label') : translateForLocale(activeLocale, 'steps.label');
    if (translated && translated !== 'steps.label') return translated;
    return target.startsWith('zh') ? '步骤条' : 'Steps';
  });
  const size = $derived(resolveSizeToken(sizeProp, config));
  const isCompactSize = $derived(size === 'small' || size === 'mini');
  const effectiveType = $derived(type === 'line' ? 'default' : type);
  const isDotType = $derived(effectiveType === 'dot');
  const isInlineType = $derived(effectiveType === 'inline');
  const isArrowType = $derived(effectiveType === 'arrow');
  const isNavType = $derived(effectiveType === 'navigation');
  const isVertical = $derived(direction === 'vertical');
  const isLabelVertical = $derived(labelPlacement === 'vertical');
  const isHorizontalLabelVertical = $derived(!isVertical && isLabelVertical);
  const isResponsiveHorizontal = $derived(!isVertical && responsive);
  const isClickable = $derived(clickable || changeable);

  function state(index: number): 'finish' | 'process' | 'wait' | 'error' {
    const override = items[index]?.status;
    if (override) return override;
    if (index < current) return 'finish';
    if (index === current) return status;
    return 'wait';
  }

  function choose(index: number): void {
    const item = items[index];
    if (!isClickable || !item || item.disabled || index === current) return;
    onchange?.(index);
    onChange?.(index);
  }

  const normalizedPercent = $derived(
    percent === undefined ? undefined : Math.max(0, Math.min(100, percent)),
  );
  const baseSlots = $derived(stepsRecipe({ lineless }));
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Steps',
      props: { current, direction, labelPlacement, type: effectiveType, size, status, lineless },
      baseClasses: baseSlots,
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const slots = $derived(anatomy.classes);

  function getItemClass(stateValue: 'finish' | 'process' | 'wait' | 'error', index: number, disabled?: boolean): string {
    const isLast = index === items.length - 1;
    const isFirst = index === 0;
    return cn(
      slots.item,
      'relative flex min-w-0 items-start',
      isVertical
        ? 'flex-none flex-col gap-sv-1'
        : isHorizontalLabelVertical
          ? 'flex-1 flex-col items-center text-center'
          : cn('flex-1 gap-sv-2', isLast && 'flex-[0_1_auto]'),
      isInlineType && 'gap-1.5',
      isArrowType &&
        cn(
          'px-sv-4 py-sv-2',
          isFirst
            ? '[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%)] rtl:[clip-path:polygon(10px_0,100%_0,100%_100%,10px_100%,0_50%)]'
            : '[clip-path:polygon(0_0,calc(100%-10px)_0,100%_50%,calc(100%-10px)_100%,0_100%,10px_50%)] rtl:[clip-path:polygon(10px_0,100%_0,calc(100%-10px)_50%,100%_100%,10px_100%,0_50%)]',
          stateValue === 'process'
            ? 'bg-primary text-primary-foreground'
            : stateValue === 'finish'
              ? 'bg-[var(--primary-light-1,var(--accent))] text-primary'
              : stateValue === 'error'
                ? 'bg-[var(--danger-light-1)] text-destructive'
                : 'bg-[var(--svadmin-fill-2,var(--muted))]',
        ),
      isNavType &&
        cn(
          'justify-center py-sv-2',
          stateValue === 'process' &&
            "after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-primary after:content-['']",
        ),
      disabled && 'opacity-100 text-[var(--svadmin-text-4)]',
    );
  }

  function getIndicatorClass(stateValue: 'finish' | 'process' | 'wait' | 'error'): string {
    if (isDotType) {
      return cn(
        slots.indicator,
        'relative mt-1.5 inline-flex size-3 flex-none items-center justify-center rounded-full border-0 bg-transparent',
      );
    }
    return cn(
      slots.indicator,
      'relative inline-flex flex-none items-center justify-center rounded-full border-0 font-medium',
      isInlineType
        ? 'size-5 text-[0.6875rem]'
        : isCompactSize
          ? 'size-6 text-xs'
          : 'h-[var(--svadmin-steps-icon-size,1.75rem)] w-[var(--svadmin-steps-icon-size,1.75rem)] text-sv-caption',
      isArrowType && stateValue === 'process'
        ? 'bg-[color-mix(in_srgb,var(--primary-foreground)_20%,transparent)] text-primary-foreground'
        : stateValue === 'finish'
          ? 'bg-[var(--svadmin-steps-finish-bg,var(--primary-light-1,var(--accent)))] text-primary'
          : stateValue === 'process'
            ? 'bg-[var(--svadmin-steps-process-bg,var(--primary))] text-primary-foreground'
            : stateValue === 'error'
              ? 'bg-[var(--svadmin-steps-error-bg,var(--danger-light-1,color-mix(in_srgb,var(--destructive)_14%,transparent)))] text-destructive'
              : 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground',
    );
  }

  function getDotClass(stateValue: 'finish' | 'process' | 'wait' | 'error'): string {
    return cn(
      'svadmin-steps__dot rounded-full transition-all duration-200',
      stateValue === 'process'
        ? 'size-2.5 bg-primary shadow-[0_0_0_3px_color-mix(in_srgb,var(--primary)_20%,transparent)]'
        : stateValue === 'finish'
          ? 'size-2 bg-primary'
          : stateValue === 'error'
            ? 'size-2 bg-destructive'
            : 'size-2 bg-[var(--svadmin-fill-3,var(--muted))]',
    );
  }

  function getTitleClass(stateValue: 'finish' | 'process' | 'wait' | 'error'): string {
    return cn(
      slots.title,
      !isVertical && 'whitespace-nowrap',
      isInlineType
        ? 'text-sv-caption leading-5'
        : isCompactSize
          ? 'text-sv-body leading-6'
          : 'text-sv-section leading-7',
      stateValue === 'process' ? 'font-medium' : 'font-normal',
      isArrowType && stateValue === 'process'
        ? 'text-primary-foreground'
        : isArrowType && stateValue === 'finish'
          ? 'text-primary'
          : stateValue === 'error'
            ? 'text-destructive'
            : stateValue === 'wait'
              ? 'text-muted-foreground'
              : 'text-foreground',
    );
  }

  function getConnectorClass(): string {
    if (lineless || isArrowType) {
      return cn(slots.connector, 'hidden');
    }
    if (isNavType) {
      return cn(
        slots.connector,
        "relative m-0 h-auto min-w-0 flex-none w-auto bg-transparent before:text-base before:leading-7 before:text-muted-foreground before:content-['›'] rtl:before:content-['‹']",
      );
    }
    return cn(
      slots.connector,
      'relative overflow-hidden bg-[var(--svadmin-steps-connector-color,var(--border))]',
      isVertical
        ? cn(
            'my-0 me-0 h-6 w-px min-w-0 flex-none',
            isDotType ? 'ms-1.5' : isCompactSize ? 'ms-3' : 'ms-3.5',
          )
        : isHorizontalLabelVertical
          ? cn(
              'absolute start-[calc(50%+1.25rem)] end-[calc(-50%+1.25rem)] mt-0 h-px',
              isCompactSize || isDotType ? 'top-3' : 'top-3.5',
            )
          : cn(
              'h-px flex-1',
              isInlineType ? 'mt-2.5 min-w-3' : isCompactSize || isDotType ? 'mt-3 min-w-4' : 'mt-3.5 min-w-4',
              isResponsiveHorizontal && 'max-sm:my-0 max-sm:ms-3.5 max-sm:h-4 max-sm:w-px max-sm:min-w-0 max-sm:flex-none',
            ),
    );
  }

  function getConnectorFillClass(filled: boolean): string {
    if (isNavType) return 'svadmin-steps__connector-fill hidden';
    return cn(
      'svadmin-steps__connector-fill absolute bg-primary motion-reduce:transition-none',
      isVertical
        ? cn('inset-x-0 top-0 w-full transition-[height] duration-[240ms]', filled ? 'h-full' : 'h-0')
        : cn(
            'inset-y-0 start-0 transition-[width] duration-[240ms]',
            filled ? 'w-full' : 'w-0',
            isResponsiveHorizontal &&
              cn(
                'max-sm:inset-x-0 max-sm:top-0 max-sm:w-full max-sm:transition-[height]',
                filled ? 'max-sm:h-full' : 'max-sm:h-0',
              ),
          ),
    );
  }
</script>

<ol
  class={cn(
    slots.root,
    'm-0 flex list-none gap-sv-3 p-0',
    isVertical && 'flex-col',
    isResponsiveHorizontal && 'max-sm:flex-col',
    isInlineType && 'items-center gap-1.5',
    isArrowType && 'items-stretch gap-[2px]',
    isNavType && 'border-b border-border',
    className,
  )}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
  data-direction={direction}
  data-label-placement={labelPlacement}
  data-type={effectiveType}
  data-responsive={responsive ? 'true' : 'false'}
  data-lineless={lineless ? 'true' : undefined}
  data-size={size}
  aria-label={stepsLabel}
>
  {#each items as item, index (item.id ?? `${item.title}-${index}`)}
    {@const stateValue = state(index)}
    <li
      class={getItemClass(stateValue, index, item.disabled)}
      style={anatomy.styles.item}
      data-status={stateValue}
      data-disabled={item.disabled || undefined}
    >
      {#snippet stepContent()}
        <span
          class={getIndicatorClass(stateValue)}
          style={anatomy.styles.indicator}
          aria-hidden="true"
          data-step-percent={!isDotType && !isInlineType && stateValue === 'process' && normalizedPercent !== undefined ? normalizedPercent : undefined}
        >
          {#if !isDotType && !isInlineType && stateValue === 'process' && normalizedPercent !== undefined}
            <svg
              class="svadmin-steps__ring pointer-events-none absolute -inset-[3px] h-[calc(100%+6px)] w-[calc(100%+6px)] -rotate-90"
              viewBox="0 0 32 32"
              aria-hidden="true"
            >
              <circle class="svadmin-steps__ring-track fill-none stroke-border stroke-2" cx="16" cy="16" r="14" />
              <circle
                class="svadmin-steps__ring-fill fill-none stroke-primary stroke-2 [stroke-linecap:round] transition-[stroke-dashoffset] duration-200 motion-reduce:transition-none"
                cx="16"
                cy="16"
                r="14"
                stroke-dasharray="87.96"
                stroke-dashoffset={87.96 * (1 - normalizedPercent / 100)}
              />
            </svg>
          {/if}
          {#if typeof progressDot === 'function'}
            {@render progressDot({ index: index + initial, status: stateValue, title: item.title })}
          {:else if isDotType || progressDot === true}
            <span class={getDotClass(stateValue)}></span>
          {:else if stateValue === 'finish'}
            <Check size={isCompactSize ? 12 : 14} />
          {:else if stateValue === 'error'}
            <X size={isCompactSize ? 12 : 14} />
          {:else if item.icon}
            {@render item.icon()}
          {:else}
            {index + 1 + initial}
          {/if}
        </span>
        <span class={cn('svadmin-steps__text grid min-w-0 gap-[0.15rem]', isHorizontalLabelVertical && 'justify-items-center')}>
          <span class={getTitleClass(stateValue)} style={anatomy.styles.title}>
            {item.title}
            {#if item.subTitle || item.subtitle}
              <span
                class={cn(
                  'svadmin-steps__subtitle ms-2 text-sv-caption font-normal',
                  isArrowType && stateValue === 'process'
                    ? 'text-primary-foreground'
                    : 'text-[var(--svadmin-text-3,var(--muted-foreground))]',
                )}
              >
                {item.subTitle ?? item.subtitle}
              </span>
            {/if}
          </span>
          {#if item.description}
            <span
              class={cn(
                slots.description,
                'mt-0.5 text-sv-caption',
                isInlineType && 'hidden',
                isArrowType && stateValue === 'process' ? 'text-primary-foreground' : 'text-muted-foreground',
              )}
              style={anatomy.styles.description}
            >
              {item.description}
            </span>
          {/if}
        </span>
      {/snippet}
      {#if isClickable}
        <button
          type="button"
          class={cn(
            slots.action,
            'flex min-w-0 items-start gap-sv-2 border-0 bg-transparent p-0 text-start font-[inherit] text-inherit enabled:cursor-pointer disabled:cursor-default focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)]',
            isLabelVertical && 'flex-col items-center text-center',
          )}
          style={anatomy.styles.action}
          disabled={Boolean(item.disabled)}
          onclick={() => choose(index)}
          aria-current={index === current ? 'step' : undefined}
        >
          {@render stepContent()}
        </button>
      {:else}
        <div
          class={cn(
            slots.action,
            'flex min-w-0 cursor-default items-start gap-sv-2 border-0 bg-transparent p-0 text-start font-[inherit] text-inherit focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)]',
            isLabelVertical && 'flex-col items-center text-center',
          )}
          style={anatomy.styles.action}
          aria-current={index === current ? 'step' : undefined}
          aria-disabled={item.disabled ? 'true' : undefined}
        >
          {@render stepContent()}
        </div>
      {/if}
      {#if index < items.length - 1}
        <span
          class={getConnectorClass()}
          style={anatomy.styles.connector}
          aria-hidden="true"
          data-filled={stateValue === 'finish' ? 'true' : 'false'}
        >
          <span class={getConnectorFillClass(stateValue === 'finish')}></span>
        </span>
      {/if}
    </li>
  {/each}
</ol>
