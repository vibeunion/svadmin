<script lang="ts" generics="T extends string">
  import { onMount, tick, untrack, type Component, type Snippet } from 'svelte';
  import { focusgroup } from '../focusgroup.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { resolveSizeToken, useComponentConfig } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { cn } from '../utils.js';

  export interface SegmentedControlOption<T extends string = string> {
    value: T;
    label: string;
    icon?: Component | Snippet | undefined;
    disabled?: boolean;
  }

  export type SegmentedControlItem<T extends string = string> = T | SegmentedControlOption<T>;

  interface Props<T extends string = string> {
    options: readonly SegmentedControlItem<T>[];
    value?: T | undefined;
    defaultValue?: T | undefined;
    size?: 'mini' | 'small' | 'default' | 'large';
    shape?: 'square' | 'round';
    disabled?: boolean;
    block?: boolean;
    vertical?: boolean;
    ariaLabel?: string;
    dir?: 'ltr' | 'rtl';
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'SegmentedControl'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'SegmentedControl'>>;
    style?: string;
    class?: string;
    onChange?: (value: T) => void;
    onchange?: (value: T) => void;
  }

  let {
    options,
    value = $bindable(),
    defaultValue,
    size: sizeProp,
    shape = 'square',
    disabled: disabledProp,
    block = false,
    vertical = false,
    ariaLabel,
    dir,
    classNames,
    styles,
    style,
    class: className = '',
    onChange,
    onchange,
  }: Props<T> = $props();

  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const size = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const normalizedOptions = $derived<readonly SegmentedControlOption<T>[]>(
    options.map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt)),
  );

  let internalValue = $state<T | undefined>(untrack(() => defaultValue));
  let previousExternal = $state<T | undefined>(value);
  const effectiveValue = $derived(value ?? internalValue);

  $effect(() => {
    if (value !== previousExternal) {
      previousExternal = value;
      internalValue = value;
    }
  });

  let root: HTMLDivElement;
  let thumb = $state<{ x: number; y: number; width: number; height: number; visible: boolean }>({
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    visible: false,
  });

  function syncThumb(): void {
    if (!root || effectiveValue === undefined) {
      thumb = { x: 0, y: 0, width: 0, height: 0, visible: false };
      return;
    }
    const activeBtn = root.querySelector<HTMLButtonElement>(
      `[data-svadmin-segment-value="${CSS.escape(String(effectiveValue))}"]`,
    );
    if (!activeBtn || activeBtn.offsetWidth <= 0 || activeBtn.offsetHeight <= 0) {
      thumb = { x: 0, y: 0, width: 0, height: 0, visible: false };
      return;
    }
    thumb = {
      x: activeBtn.offsetLeft,
      y: activeBtn.offsetTop,
      width: activeBtn.offsetWidth,
      height: activeBtn.offsetHeight,
      visible: true,
    };
  }

  $effect(() => {
    void [effectiveValue, normalizedOptions.length, size, block, vertical, shape];
    void tick().then(syncThumb);
  });

  onMount(() => {
    syncThumb();
    if (!root || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => syncThumb());
    ro.observe(root);
    return () => ro.disconnect();
  });

  const enabledOptions = $derived(normalizedOptions.filter((option) => !option.disabled));
  const tabValue = $derived(
    enabledOptions.find((option) => option.value === effectiveValue)?.value ?? enabledOptions[0]?.value,
  );

  function select(option: SegmentedControlOption<T>): void {
    if (disabled || option.disabled) return;
    if (effectiveValue !== option.value) {
      value = option.value;
      previousExternal = option.value;
      internalValue = option.value;
      onchange?.(option.value);
      onChange?.(option.value);
    }
  }

  function moveFocus(index: number, direction: number): void {
    if (disabled || enabledOptions.length === 0) return;
    const next = (index + direction + enabledOptions.length) % enabledOptions.length;
    const nextOption = enabledOptions[next];
    if (!nextOption) return;
    const target = root.querySelector<HTMLButtonElement>(
      `[data-svadmin-segment-value="${CSS.escape(nextOption.value)}"]`,
    );
    target?.focus();
    select(nextOption);
  }

  function handleKeydown(event: KeyboardEvent, option: SegmentedControlOption<T>, index: number): void {
    const current = event.currentTarget;
    if (
      disabled ||
      option.disabled ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      !(current instanceof HTMLButtonElement) ||
      current.matches(':disabled')
    )
      return;
    const rtl = getComputedStyle(root).direction === 'rtl' || dir === 'rtl';
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      moveFocus(index, event.key === 'ArrowRight' && rtl ? -1 : 1);
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      moveFocus(index, event.key === 'ArrowLeft' && rtl ? 1 : -1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      moveFocus(index, -index);
    } else if (event.key === 'End') {
      event.preventDefault();
      moveFocus(index, enabledOptions.length - 1 - index);
    } else if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      select(option);
    }
  }

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'SegmentedControl',
      props: { size, shape, disabled, block, vertical },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const trackSizeClass = $derived(
    size === 'mini'
      ? 'min-h-6 p-0.5'
      : size === 'small'
        ? 'min-h-7 p-0.5'
        : size === 'large'
          ? 'min-h-9 p-0.5'
          : 'min-h-8 p-0.5',
  );
  const itemSizeClass = $derived(
    size === 'mini'
      ? 'min-h-5 px-2 text-xs'
      : size === 'small'
        ? 'min-h-6 px-2.5 text-xs'
        : size === 'large'
          ? 'min-h-8 px-3.5 text-sm'
          : 'min-h-7 px-3 text-sm',
  );
  const radiusClass = $derived(shape === 'round' ? 'rounded-full' : 'rounded-[2px]');
</script>

<div
  bind:this={root}
  {dir}
  role="radiogroup"
  use:focusgroup={{
    orientation: vertical ? 'vertical' : 'horizontal',
    wrap: true,
    disabled,
    itemSelector: '[role="radio"]:not(:disabled)',
  }}
  aria-label={ariaLabel}
  aria-disabled={disabled ? 'true' : undefined}
  data-slot="segmented-control-root"
  data-size={size}
  data-shape={shape}
  data-block={block ? 'true' : undefined}
  data-vertical={vertical ? 'true' : undefined}
  data-has-thumb={thumb.visible ? 'true' : undefined}
  style={slotMap.styles.root}
  class={cn(
    'svadmin-segmented-control relative box-border max-w-full gap-0.5 border-0 bg-[var(--svadmin-fill-2)]',
    vertical ? 'svadmin-segmented-control--vertical inline-flex flex-col items-stretch' : 'inline-flex flex-wrap items-center',
    block && 'flex w-full',
    disabled && 'opacity-75',
    trackSizeClass,
    radiusClass,
    slotMap.classes.root,
    className,
  )}
>
  {#if thumb.visible}
    <span
      class={cn(
        'svadmin-segmented-control__thumb pointer-events-none absolute top-0 left-0 z-0 border-0 bg-card shadow-xs transition-[transform,width,height] duration-200 ease-out motion-reduce:transition-none',
        radiusClass,
        slotMap.classes.thumb,
      )}
      data-slot="segmented-control-thumb"
      data-svadmin-segmented-thumb
      aria-hidden="true"
      style={joinInlineStyles(
        `transform: translate(${thumb.x}px, ${thumb.y}px); width: ${thumb.width}px; height: ${thumb.height}px`,
        slotMap.styles.thumb,
      )}
    ></span>
  {/if}
  {#each normalizedOptions as option (option.value)}
    {@const selected = effectiveValue === option.value}
    {@const enabledIndex = enabledOptions.findIndex((candidate) => candidate.value === option.value)}
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      aria-disabled={disabled || option.disabled ? 'true' : undefined}
      tabindex={!disabled && !option.disabled && option.value === tabValue ? 0 : -1}
      disabled={disabled || option.disabled}
      data-slot="segmented-control-item"
      data-svadmin-segment-value={option.value}
      style={slotMap.styles.item}
      class={cn(
        'svadmin-segmented-control__item relative z-1 inline-flex items-center justify-center gap-1.5 border-0 whitespace-nowrap select-none transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring/50 disabled:cursor-not-allowed disabled:text-[var(--svadmin-text-4)]',
        itemSizeClass,
        radiusClass,
        block && 'flex-1 text-center',
        vertical && 'w-full justify-start',
        selected
          ? cn(
              'svadmin-segmented-control__item--selected font-medium text-foreground',
              !thumb.visible && 'bg-card shadow-xs',
            )
          : 'bg-transparent font-normal text-[var(--svadmin-text-2,var(--muted-foreground))] hover:text-foreground disabled:hover:text-[var(--svadmin-text-4)]',
        slotMap.classes.item,
      )}
      onclick={() => select(option)}
      onkeydown={(event) => handleKeydown(event, option, enabledIndex)}
    >
      {#if option.icon}
        {@const IconOrSnippet = option.icon}
        <span class="svadmin-segmented-control__icon inline-flex shrink-0 items-center" aria-hidden="true">
          {#if typeof IconOrSnippet === 'function'}
            {#if IconOrSnippet.length >= 2}
              {@const Comp = IconOrSnippet as Component<{ class?: string }>}
              <Comp class="size-3.5" />
            {:else}
              {@render (IconOrSnippet as Snippet)()}
            {/if}
          {:else}
            {@render (IconOrSnippet as Snippet)()}
          {/if}
        </span>
      {/if}
      <span>{option.label}</span>
    </button>
  {/each}
</div>
