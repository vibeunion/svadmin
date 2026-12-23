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
  const effectiveType = $derived(type === 'line' ? 'default' : type);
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
</script>

<ol
  class={cn(slots.root, className)}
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
    <li class={slots.item} style={anatomy.styles.item} data-status={stateValue} data-disabled={item.disabled || undefined}>
      {#snippet stepContent()}
        <span
          class={slots.indicator}
          style={anatomy.styles.indicator}
          aria-hidden="true"
          data-step-percent={type !== 'dot' && type !== 'inline' && stateValue === 'process' && normalizedPercent !== undefined ? normalizedPercent : undefined}
        >
          {#if type !== 'dot' && type !== 'inline' && stateValue === 'process' && normalizedPercent !== undefined}
            <svg class="svadmin-steps__ring" viewBox="0 0 32 32" aria-hidden="true">
              <circle class="svadmin-steps__ring-track" cx="16" cy="16" r="14" />
              <circle
                class="svadmin-steps__ring-fill"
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
          {:else if type === 'dot' || progressDot === true}
            <span class="svadmin-steps__dot"></span>
          {:else if stateValue === 'finish'}
            <Check size={size === 'small' ? 12 : 14} />
          {:else if stateValue === 'error'}
            <X size={size === 'small' ? 12 : 14} />
          {:else if item.icon}
            {@render item.icon()}
          {:else}
            {index + 1 + initial}
          {/if}
        </span>
        <span class="svadmin-steps__text">
          <span class={slots.title} style={anatomy.styles.title}>
            {item.title}
            {#if item.subTitle || item.subtitle}
              <span class="svadmin-steps__subtitle">{item.subTitle ?? item.subtitle}</span>
            {/if}
          </span>
          {#if item.description}<span class={slots.description} style={anatomy.styles.description}>{item.description}</span>{/if}
        </span>
      {/snippet}
      {#if isClickable}
        <button
          type="button"
          class={slots.action}
          style={anatomy.styles.action}
          disabled={Boolean(item.disabled)}
          onclick={() => choose(index)}
          aria-current={index === current ? 'step' : undefined}
        >
          {@render stepContent()}
        </button>
      {:else}
        <div
          class={slots.action}
          style={anatomy.styles.action}
          aria-current={index === current ? 'step' : undefined}
          aria-disabled={item.disabled ? 'true' : undefined}
        >
          {@render stepContent()}
        </div>
      {/if}
      {#if index < items.length - 1}
        <span class={slots.connector} style={anatomy.styles.connector} aria-hidden="true" data-filled={stateValue === 'finish' ? 'true' : 'false'}>
          <span class="svadmin-steps__connector-fill"></span>
        </span>
      {/if}
    </li>
  {/each}
</ol>

<style>
  .svadmin-steps { display: flex; gap: var(--svadmin-space-3); margin: 0; padding: 0; list-style: none; }
  .svadmin-steps[data-direction='vertical'] { flex-direction: column; }
  .svadmin-steps__item { position: relative; display: flex; flex: 1; min-width: 0; align-items: flex-start; gap: var(--svadmin-space-2); }
  .svadmin-steps[data-direction='horizontal'] .svadmin-steps__item:last-child { flex: 0 1 auto; }
  .svadmin-steps[data-direction='vertical'] .svadmin-steps__item { flex: none; flex-direction: column; gap: var(--svadmin-space-1); }
  .svadmin-steps__action {
    display: flex;
    min-width: 0;
    align-items: flex-start;
    gap: var(--svadmin-space-2);
    padding: 0;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    text-align: start;
    cursor: default;
  }
  button.svadmin-steps__action:not(:disabled) { cursor: pointer; }
  .svadmin-steps__action:focus-visible {
    outline: var(--svadmin-focus-width) solid color-mix(in oklch, var(--ring) 48%, transparent);
    outline-offset: var(--svadmin-focus-offset);
  }
  .svadmin-steps__indicator {
    position: relative;
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    justify-content: center;
    width: var(--svadmin-steps-icon-size, 1.75rem);
    height: var(--svadmin-steps-icon-size, 1.75rem);
    border: 0;
    border-radius: 999px;
    background: var(--svadmin-fill-2, var(--muted));
    color: var(--muted-foreground);
    font-size: var(--svadmin-text-caption);
    font-weight: 500;
  }
  .svadmin-steps__item[data-status='finish'] .svadmin-steps__indicator { background: var(--svadmin-steps-finish-bg, var(--primary-light-1, var(--accent))); color: var(--primary); }
  .svadmin-steps__item[data-status='process'] .svadmin-steps__indicator { background: var(--svadmin-steps-process-bg, var(--primary)); color: var(--primary-foreground); }
  .svadmin-steps__item[data-status='error'] .svadmin-steps__indicator {
    background: var(--svadmin-steps-error-bg, var(--danger-light-1, color-mix(in srgb, var(--destructive) 14%, transparent)));
    color: var(--destructive);
  }
  .svadmin-steps__item[data-status='error'] .svadmin-steps__title { color: var(--destructive); }
  .svadmin-steps__text { display: grid; min-width: 0; gap: 0.15rem; }
  /* Official step title is 16px. Only the active step is weight 500. */
  .svadmin-steps__title { color: var(--foreground); font-size: var(--svadmin-text-section); font-weight: 400; line-height: 1.75; }
  .svadmin-steps[data-direction='horizontal'] .svadmin-steps__title { white-space: nowrap; }
  .svadmin-steps__item[data-status='process'] .svadmin-steps__title { font-weight: 500; }
  .svadmin-steps__item[data-status='wait'] .svadmin-steps__title { color: var(--muted-foreground); font-weight: 400; }
  .svadmin-steps__subtitle {
    margin-inline-start: 0.5rem;
    font-size: var(--svadmin-text-caption, 0.75rem);
    font-weight: 400;
    color: var(--svadmin-text-3, var(--muted-foreground));
  }
  .svadmin-steps__description { margin-top: 2px; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-steps__connector {
    position: relative;
    flex: 1;
    min-width: 1rem;
    height: 1px;
    margin-block-start: 0.875rem;
    background: var(--svadmin-steps-connector-color, var(--border));
    overflow: hidden;
  }
  .svadmin-steps[data-direction='vertical'] .svadmin-steps__connector { min-width: 0; }
  .svadmin-steps__connector-fill {
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: 0;
    background: var(--primary);
    transition: width 240ms var(--svadmin-motion-easing, cubic-bezier(0.4, 0, 0.2, 1));
  }
  .svadmin-steps__connector[data-filled='true'] .svadmin-steps__connector-fill { width: 100%; }
  .svadmin-steps[data-direction='vertical'] .svadmin-steps__connector { width: 1px; height: 1.5rem; margin-block: 0; margin-inline-start: 0.875rem; margin-inline-end: 0; }
  .svadmin-steps--lineless .svadmin-steps__connector,
  .svadmin-steps[data-lineless='true'] .svadmin-steps__connector { display: none; }
  .svadmin-steps[data-direction='vertical'] .svadmin-steps__connector-fill {
    inset-inline: 0;
    inset-block-start: 0;
    width: 100%;
    height: 0;
    transition: height 240ms var(--svadmin-motion-easing, cubic-bezier(0.4, 0, 0.2, 1));
  }
  .svadmin-steps[data-direction='vertical'] .svadmin-steps__connector[data-filled='true'] .svadmin-steps__connector-fill { height: 100%; }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-steps__connector-fill { transition: none; }
  }
  .svadmin-steps[data-label-placement='vertical'] .svadmin-steps__action { flex-direction: column; align-items: center; text-align: center; }
  .svadmin-steps[data-direction='horizontal'][data-label-placement='vertical'] .svadmin-steps__item {
    flex: 1 1 0;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }
  .svadmin-steps[data-direction='horizontal'][data-label-placement='vertical'] .svadmin-steps__item:last-child {
    flex: 1 1 0;
  }
  .svadmin-steps[data-direction='horizontal'][data-label-placement='vertical'] .svadmin-steps__text {
    justify-items: center;
  }
  .svadmin-steps[data-direction='horizontal'][data-label-placement='vertical'] .svadmin-steps__connector {
    position: absolute;
    inset-block-start: 0.875rem;
    inset-inline-start: calc(50% + 1.25rem);
    inset-inline-end: calc(-50% + 1.25rem);
    margin-block-start: 0;
  }
  .svadmin-steps:is([data-size='small'], [data-size='mini'])[data-direction='horizontal'][data-label-placement='vertical'] .svadmin-steps__connector {
    inset-block-start: 0.75rem;
  }
  .svadmin-steps[data-type='dot'][data-direction='horizontal'][data-label-placement='vertical'] .svadmin-steps__connector {
    inset-block-start: 0.75rem;
  }
  .svadmin-steps__item[data-disabled='true'] { opacity: 1; color: var(--svadmin-text-4); }

  /* Small size adjustments */
  .svadmin-steps:is([data-size='small'], [data-size='mini']) .svadmin-steps__indicator {
    width: 1.5rem;
    height: 1.5rem;
    font-size: 0.75rem;
  }
  .svadmin-steps:is([data-size='small'], [data-size='mini']) .svadmin-steps__title {
    font-size: var(--svadmin-text-body);
    line-height: 1.5rem;
  }
  .svadmin-steps:is([data-size='small'], [data-size='mini']) .svadmin-steps__connector {
    margin-block-start: 0.75rem;
  }
  .svadmin-steps:is([data-size='small'], [data-size='mini'])[data-direction='vertical'] .svadmin-steps__connector {
    margin-block: 0;
    margin-inline-start: 0.75rem;
    margin-inline-end: 0;
  }

  /* Dot type adjustments */
  .svadmin-steps[data-type='dot'] .svadmin-steps__indicator {
    width: 0.75rem;
    height: 0.75rem;
    margin-block-start: 0.375rem;
    background: transparent;
    border: 0;
  }
  .svadmin-steps[data-type='dot'] .svadmin-steps__dot {
    width: 0.5rem;
    height: 0.5rem;
    border-radius: 999px;
    background: var(--svadmin-fill-3, var(--muted));
    transition: all 200ms cubic-bezier(0, 0, 0.2, 1);
  }
  .svadmin-steps[data-type='dot'] .svadmin-steps__item[data-status='process'] .svadmin-steps__dot {
    width: 0.625rem;
    height: 0.625rem;
    background: var(--primary);
    box-shadow: 0 0 0 3px color-mix(in srgb, var(--primary) 20%, transparent);
  }
  .svadmin-steps[data-type='dot'] .svadmin-steps__item[data-status='finish'] .svadmin-steps__dot {
    background: var(--primary);
  }
  .svadmin-steps[data-type='dot'] .svadmin-steps__item[data-status='error'] .svadmin-steps__dot {
    background: var(--destructive);
  }
  .svadmin-steps[data-type='dot'] .svadmin-steps__connector {
    margin-block-start: 0.75rem;
  }
  .svadmin-steps[data-type='dot'][data-direction='vertical'] .svadmin-steps__connector {
    margin-block: 0;
    margin-inline-start: 0.375rem;
    margin-inline-end: 0;
  }

  .svadmin-steps__ring {
    position: absolute;
    inset: -3px;
    width: calc(100% + 6px);
    height: calc(100% + 6px);
    transform: rotate(-90deg);
    pointer-events: none;
  }
  .svadmin-steps__ring-track,
  .svadmin-steps__ring-fill {
    fill: none;
    stroke-width: 2;
  }
  .svadmin-steps__ring-track {
    stroke: var(--border);
  }
  .svadmin-steps__ring-fill {
    stroke: var(--primary);
    stroke-linecap: round;
    transition: stroke-dashoffset 200ms var(--svadmin-motion-easing, cubic-bezier(0.4, 0, 0.2, 1));
  }

  .svadmin-steps[data-type='inline'] {
    gap: 0.375rem;
    align-items: center;
  }
  .svadmin-steps[data-type='inline'] .svadmin-steps__item {
    gap: 0.375rem;
  }
  .svadmin-steps[data-type='inline'] .svadmin-steps__indicator {
    width: 1.25rem;
    height: 1.25rem;
    font-size: 0.6875rem;
  }
  .svadmin-steps[data-type='inline'] .svadmin-steps__title {
    font-size: var(--svadmin-text-caption);
    line-height: 1.25rem;
  }
  .svadmin-steps[data-type='inline'] .svadmin-steps__description {
    display: none;
  }
  .svadmin-steps[data-type='inline'] .svadmin-steps__connector {
    min-width: 0.75rem;
    margin-block-start: 0.625rem;
  }

  .svadmin-steps[data-type='arrow'] {
    gap: 2px;
    align-items: stretch;
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item {
    position: relative;
    padding: var(--svadmin-space-2) var(--svadmin-space-4);
    background: var(--svadmin-fill-2, var(--muted));
    clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%, 10px 50%);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='wait'] {
    background: var(--svadmin-fill-2, var(--muted));
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='finish'] {
    background: var(--primary-light-1, var(--accent));
    color: var(--primary);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='finish'] .svadmin-steps__title {
    color: var(--primary);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='error'] {
    background: var(--danger-light-1);
    color: var(--destructive);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='error'] .svadmin-steps__title {
    color: var(--destructive);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item:first-child {
    clip-path: polygon(0 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 0 100%);
  }
  :global([dir='rtl']) .svadmin-steps[data-type='arrow'] .svadmin-steps__item {
    clip-path: polygon(10px 0, 100% 0, calc(100% - 10px) 50%, 100% 100%, 10px 100%, 0 50%);
  }
  :global([dir='rtl']) .svadmin-steps[data-type='arrow'] .svadmin-steps__item:first-child {
    clip-path: polygon(10px 0, 100% 0, 100% 100%, 10px 100%, 0 50%);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='process'] {
    background: var(--primary);
    color: var(--primary-foreground);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='process'] .svadmin-steps__title,
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='process'] .svadmin-steps__subtitle,
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='process'] .svadmin-steps__description {
    color: var(--primary-foreground);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__item[data-status='process'] .svadmin-steps__indicator {
    background: color-mix(in srgb, var(--primary-foreground) 20%, transparent);
    color: var(--primary-foreground);
  }
  .svadmin-steps[data-type='arrow'] .svadmin-steps__connector {
    display: none;
  }

  .svadmin-steps[data-type='navigation'] {
    border-bottom: 1px solid var(--border);
  }
  .svadmin-steps[data-type='navigation'] .svadmin-steps__item {
    position: relative;
    padding-block: var(--svadmin-space-2);
    justify-content: center;
  }
  .svadmin-steps[data-type='navigation'] .svadmin-steps__item[data-status='process']::after {
    position: absolute;
    inset-inline: 0;
    inset-block-end: -1px;
    height: 2px;
    background: var(--primary);
    content: '';
  }
  .svadmin-steps[data-type='navigation'] .svadmin-steps__connector {
    flex: 0 0 auto;
    width: auto;
    height: auto;
    min-width: 0;
    margin: 0;
    background: transparent;
  }
  .svadmin-steps[data-type='navigation'] .svadmin-steps__connector::before {
    content: '›';
    color: var(--muted-foreground);
    font-size: 1rem;
    line-height: 1.75rem;
  }
  :global([dir='rtl']) .svadmin-steps[data-type='navigation'] .svadmin-steps__connector::before {
    content: '‹';
  }
  .svadmin-steps[data-type='navigation'] .svadmin-steps__connector-fill {
    display: none;
  }

  @media (max-width: 40rem) {
    .svadmin-steps[data-direction='horizontal']:not([data-responsive='false']) { flex-direction: column; }
    .svadmin-steps[data-direction='horizontal']:not([data-responsive='false']) .svadmin-steps__connector { width: 1px; height: 1rem; margin-inline-start: 0.875rem; }
    .svadmin-steps[data-direction='horizontal']:not([data-responsive='false']) .svadmin-steps__connector-fill {
      inset-inline: 0;
      inset-block-start: 0;
      width: 100%;
      height: 0;
      transition: height 240ms var(--svadmin-motion-easing, cubic-bezier(0.4, 0, 0.2, 1));
    }
    .svadmin-steps[data-direction='horizontal']:not([data-responsive='false']) .svadmin-steps__connector[data-filled='true'] .svadmin-steps__connector-fill { height: 100%; }
  }
</style>
