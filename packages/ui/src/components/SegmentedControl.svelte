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
    options.map((opt) => (typeof opt === 'string' ? { value: opt, label: opt } : opt))
  );

  let internalValue = $state<T | undefined>(untrack(() => defaultValue));
  let previousExternal = $state<T | undefined>(value);
  const effectiveValue = $derived(value ?? internalValue);

  // 宿主显式回写（含清空成 undefined）时同步本地值，避免非受控残留。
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
  const enabledOptions = $derived(normalizedOptions.filter(option => !option.disabled));
  const tabValue = $derived(enabledOptions.find(option => option.value === effectiveValue)?.value ?? enabledOptions[0]?.value);

  function select(option: SegmentedControlOption<T>): void {
    if (disabled || option.disabled) return;
    if (effectiveValue !== option.value) {
      // 同时写入绑定值与本地值：宿主绑了 undefined 也能拿到选择，未绑定时仍可用。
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
    if (disabled || option.disabled || event.altKey || event.ctrlKey || event.metaKey
      || !(current instanceof HTMLButtonElement) || current.matches(':disabled')) return;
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
</script>

<div
  bind:this={root}
  {dir}
  role="radiogroup"
  use:focusgroup={{ orientation: vertical ? 'vertical' : 'horizontal', wrap: true, disabled, itemSelector: '[role="radio"]:not(:disabled)' }}
  aria-label={ariaLabel}
  aria-disabled={disabled ? 'true' : undefined}
  data-slot="segmented-control-root"
  data-size={size}
  data-shape={shape}
  data-block={block ? 'true' : undefined}
  data-vertical={vertical ? 'true' : undefined}
  data-has-thumb={thumb.visible ? 'true' : undefined}
  style={slotMap.styles.root}
  class={cn('svadmin-segmented-control', vertical && 'svadmin-segmented-control--vertical', block && 'w-full flex', slotMap.classes.root, className)}
>
  {#if thumb.visible}
    <span
      class={cn('svadmin-segmented-control__thumb', slotMap.classes.thumb)}
      data-slot="segmented-control-thumb"
      data-svadmin-segmented-thumb
      aria-hidden="true"
      style={joinInlineStyles(`transform: translate(${thumb.x}px, ${thumb.y}px); width: ${thumb.width}px; height: ${thumb.height}px`, slotMap.styles.thumb)}
    ></span>
  {/if}
  {#each normalizedOptions as option (option.value)}
    {@const selected = effectiveValue === option.value}
    {@const enabledIndex = enabledOptions.findIndex(candidate => candidate.value === option.value)}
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
      class={cn('svadmin-segmented-control__item inline-flex items-center justify-center gap-1.5', block && 'flex-1 text-center', selected && 'svadmin-segmented-control__item--selected', slotMap.classes.item)}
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

<style>
  .svadmin-segmented-control {
    position: relative;
    display: inline-flex;
    flex-wrap: wrap;
    gap: 2px;
    padding: 3px;
    min-height: 32px;
    max-width: 100%;
    border: 1px solid var(--border);
    border-radius: 6px;
    background: var(--svadmin-fill-2, var(--muted));
    box-sizing: border-box;
  }

  .svadmin-segmented-control__thumb {
    position: absolute;
    top: 0;
    left: 0;
    z-index: 0;
    pointer-events: none;
    border: 1px solid var(--border);
    border-radius: 4px;
    background: var(--card, var(--background));
    box-shadow: var(--svadmin-shadow-control);
    transition:
      transform var(--svadmin-duration-2, 200ms) var(--svadmin-easing-standard, ease-out),
      width var(--svadmin-duration-2, 200ms) var(--svadmin-easing-standard, ease-out),
      height var(--svadmin-duration-2, 200ms) var(--svadmin-easing-standard, ease-out);
  }

  .svadmin-segmented-control[data-shape='round'] .svadmin-segmented-control__thumb {
    border-radius: 9999px;
  }

  .svadmin-segmented-control[data-shape='round'] {
    border-radius: 9999px;
  }

  .svadmin-segmented-control[data-shape='round'] .svadmin-segmented-control__item {
    border-radius: 9999px;
  }

  .svadmin-segmented-control--vertical {
    flex-direction: column;
    align-items: stretch;
  }

  .svadmin-segmented-control__item {
    position: relative;
    z-index: 1;
    min-height: 24px;
    min-width: 0;
    padding: 3px 12px;
    border: 1px solid transparent;
    border-radius: 4px;
    background: transparent;
    color: var(--muted-foreground);
    font: inherit;
    letter-spacing: 0;
    overflow-wrap: anywhere;
    cursor: pointer;
    transition: background-color var(--svadmin-motion-fast) var(--svadmin-motion-easing), color var(--svadmin-motion-fast) var(--svadmin-motion-easing), box-shadow var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }

  .svadmin-segmented-control__item--selected {
    background: var(--card, var(--background));
    color: var(--foreground);
    border-color: var(--border);
    font-weight: 500;
    box-shadow: var(--svadmin-shadow-control);
  }

  .svadmin-segmented-control[data-has-thumb='true'] .svadmin-segmented-control__item--selected {
    background: transparent;
    border-color: transparent;
    box-shadow: none;
  }

  .svadmin-segmented-control__item:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }

  .svadmin-segmented-control__item:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  /* Size variations */
  .svadmin-segmented-control[data-size='mini'] {
    min-height: 24px;
    padding: 2px;
    gap: 2px;
  }
  .svadmin-segmented-control[data-size='mini'] .svadmin-segmented-control__item {
    min-height: 18px;
    padding: 1px 8px;
    font-size: var(--svadmin-text-caption, 0.75rem);
  }
  .svadmin-segmented-control[data-size='small'] {
    min-height: 28px;
    padding: 2px;
    gap: 2px;
  }
  .svadmin-segmented-control[data-size='small'] .svadmin-segmented-control__item {
    min-height: 22px;
    padding: 2px 10px;
    font-size: var(--svadmin-text-caption, 0.75rem);
  }
  .svadmin-segmented-control[data-size='large'] {
    min-height: 36px;
    padding: 3px;
    gap: 3px;
  }
  .svadmin-segmented-control[data-size='large'] .svadmin-segmented-control__item {
    min-height: 28px;
    padding: 4px 16px;
    font-size: var(--svadmin-text-section, 1rem);
  }
</style>
