<script module lang="ts">
  export type { CascaderOption, CascaderPath } from './cascader-utils.js';
</script>

<script lang="ts">
  import { X, ChevronsUpDown } from '@lucide/svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { tick, untrack, type Snippet } from 'svelte';
  import { cascaderRecipe } from '../recipes.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { computeResponsiveVisibleTagCount, observeContainerInlineWidth } from '../responsive-tag-collapse.js';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import CascaderPanel from './CascaderPanel.svelte';
  import ResponsiveOverflowTagsPopover from './ResponsiveOverflowTagsPopover.svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig, type ControlVariant } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import {
    filterCascaderCheckedPaths,
    normalizeCascaderNodes,
    remapTreeFieldNames,
    type CheckedStrategy,
    type TreeFieldNames,
  } from './tree-utils.js';
  import {
    cascaderNodeValue as nodeValue,
    isSameCascaderPath as samePath,
    mergeCascaderLoadedChildren,
    resolveCascaderOptionsForPath,
    type CascaderLoadedChildren as LoadedChildren,
    type CascaderOption as OptionItem,
    type CascaderPath as PathValue,
  } from './cascader-utils.js';

  const i18n = useTranslation();

  interface Props {
    id?: string | undefined;
    ariaLabel?: string | undefined;
    describedby?: string | undefined;
    invalid?: boolean | undefined;
    status?: 'normal' | 'error' | 'warning' | undefined;
    placement?: 'bottomLeft' | 'bottomRight' | 'topLeft' | 'topRight' | undefined;
    popupClassName?: string | undefined;
    notFoundContent?: string | undefined;
    mode?: 'default' | 'panel' | undefined;
    options?: OptionItem[] | undefined;
    data?: OptionItem[] | undefined;
    value?: PathValue | PathValue[] | undefined;
    separator?: string | undefined;
    placeholder?: string | undefined;
    changeOnSelect?: boolean | undefined;
    expandTrigger?: 'click' | 'hover' | undefined;
    disabled?: boolean | undefined;
    allowClear?: boolean | undefined;
    /** Multi-select stores one full path per selected node. */
    multiple?: boolean | undefined;
    /** Show checkboxes inside multi-column cascader panels. */
    showCheckboxes?: boolean | undefined;
    /** Checkable tree mode; implies multi-select. */
    checkable?: boolean | undefined;
    /** 严格勾选模式：不联动子孙与父节点 */
    checkStrictly?: boolean | undefined;
    /** 多选/勾选回填策略：all 返回全部，parent 返回父节点，child 仅返回叶子 */
    showCheckedStrategy?: CheckedStrategy | undefined;
    /** `showCheckedStrategy` 的统一命名属性 */
    checkedStrategy?: CheckedStrategy | undefined;
    showSearch?: boolean | undefined;
    searchPlaceholder?: string | undefined;
    /** Maximum visible tags before showing +N. */
    maxTagCount?: number | 'responsive' | undefined;
    maxTagPlaceholder?: ((omittedValues: OptionItem[][]) => string) | undefined;
    tagRender?: Snippet<[{ label: string; value: PathValue; closable: boolean; onClose: () => void }]> | undefined;
    displayRender?: ((labels: string[], selectedOptions: OptionItem[][]) => string) | undefined;
    loadChildren?: ((node: OptionItem) => Promise<OptionItem[]>) | undefined;
    loadData?: ((selectedOptions: OptionItem[]) => Promise<OptionItem[] | undefined>) | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    fieldNames?: TreeFieldNames | undefined;
    virtual?: boolean | undefined;
    virtualThreshold?: number | undefined;
    virtualItemHeight?: number | undefined;
    /** 列级虚拟滚动对象化配置（对齐 `virtualListProps` 习惯写法）。 */
    virtualListProps?: { height?: number; itemHeight?: number; threshold?: number } | undefined;
    class?: string | undefined;
    style?: string | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Cascader'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Cascader'>> | undefined;
    defaultValue?: PathValue | PathValue[] | undefined;
    onchange?: (value: PathValue | PathValue[] | undefined, selectedOptions: OptionItem[] | OptionItem[][]) => void;
    onChange?: (value: PathValue | PathValue[] | undefined, selectedOptions: OptionItem[] | OptionItem[][]) => void;
  }

  let {
    id,
    ariaLabel,
    describedby,
    invalid = false,
    status = 'normal',
    placement = 'bottomLeft',
    popupClassName = '',
    notFoundContent,
    mode = 'default',
    options = $bindable([]),
    data,
    value = $bindable(undefined),
    defaultValue,
    separator = ' / ',
    placeholder,
    changeOnSelect = false,
    expandTrigger = 'click',
    disabled: disabledProp,
    size: sizeProp,
    variant: variantProp,
    fieldNames,
    allowClear = true,
    multiple = false,
    showCheckboxes,
    checkable = false,
    checkStrictly = false,
    showCheckedStrategy = 'all',
    checkedStrategy,
    showSearch = false,
    searchPlaceholder,
    maxTagCount = 2,
    maxTagPlaceholder,
    tagRender,
    displayRender,
    loadChildren,
    loadData,
    virtual: virtualProp,
    virtualThreshold: virtualThresholdProp,
    virtualItemHeight: virtualItemHeightProp,
    virtualListProps,
    class: className,
    style: styleProp,
    classNames,
    styles: slotStyles,
    onchange,
    onChange,
  }: Props = $props();
  const baseSlots = $derived(cascaderRecipe());
  const virtual = $derived(virtualProp ?? (virtualListProps ? true : undefined));
  const virtualThreshold = $derived(virtualThresholdProp ?? virtualListProps?.threshold);
  const virtualItemHeight = $derived(virtualItemHeightProp ?? virtualListProps?.itemHeight);

  let initialCascaderSync = false;
  $effect.pre(() => {
    if (!initialCascaderSync) {
      initialCascaderSync = true;
      if (defaultValue !== undefined && value === undefined) {
        value = defaultValue;
      }
    }
  });

  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const variant = $derived(variantProp ?? config.variant);
  const size = $derived(resolveSizeToken(sizeProp, config, formCtx?.size()));
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Cascader',
      props: { mode, size, variant, status, disabled, multiple: multiple || checkable || Boolean(showCheckboxes) },
      baseClasses: baseSlots,
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const slots = $derived(anatomy.classes);
  const activeLocale = $derived(resolveComponentLocale({ configLocale: provided ? config.locale : undefined, i18nLocale: i18n.locale }));
  const selectPlaceholderText = $derived.by(() => {
    if (placeholder !== undefined) return placeholder;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t('field.selectPlaceholder') : translateForLocale(activeLocale, 'field.selectPlaceholder');
    if (translated && translated !== 'field.selectPlaceholder') return translated;
    return normalizedTarget.startsWith('zh') ? '请选择…' : 'Select…';
  });

  const instanceId = $props.id();
  const triggerId = $derived(id ?? `${instanceId}-trigger`);
  const panelId = $derived(`${triggerId}-panel`);
  const multi = $derived(multiple || checkable || Boolean(showCheckboxes));

  let open = $state(false);
  const isErrorStatus = $derived(invalid || status === 'error');
  const resolvedSide = $derived<'top' | 'bottom'>(placement.startsWith('top') ? 'top' : 'bottom');
  const resolvedAlign = $derived<'start' | 'end'>(placement.endsWith('Right') ? 'end' : 'start');
  let cascaderDisplayWidthPx = $state(0);
  let searchTerm = $state('');
  let activePath = $state<(string | number)[]>([]);
  let triggerElement = $state<HTMLButtonElement>();
  let panelElement = $state<HTMLDivElement | null>(null);
  let panelComponent = $state<{ focusColumnButton: (columnIndex: number, optionIndex?: number) => void }>();
  const loadedChildren = new SvelteMap<string, LoadedChildren>();

  const rawInputOptions = $derived(remapTreeFieldNames((data ?? options) as Record<string, unknown>[], fieldNames) as OptionItem[]);
  const normalizedRawOptions = $derived(normalizeCascaderNodes(rawInputOptions) as OptionItem[]);
  let observedOptions = untrack(() => normalizedRawOptions);
  $effect.pre(() => {
    if (normalizedRawOptions !== observedOptions) {
      observedOptions = normalizedRawOptions;
      loadedChildren.clear();
    }
  });

  const effectiveOptions = $derived(mergeCascaderLoadedChildren(normalizedRawOptions, [], loadedChildren));

  function getOptionsForPath(path: (string | number)[]): OptionItem[] {
    return resolveCascaderOptionsForPath(effectiveOptions, path);
  }

  const selectedOptions = $derived.by<OptionItem[]>(() => {
    if (multi || !value || !Array.isArray(value) || value.length === 0) return [];
    return resolveCascaderOptionsForPath(effectiveOptions, value as PathValue);
  });

  const selectedPaths = $derived.by<PathValue[]>(() => {
    if (!multi || !Array.isArray(value) || value.length === 0) return [];
    const raw = value as unknown[];
    return Array.isArray(raw[0]) ? (raw as PathValue[]) : [raw as PathValue];
  });

  const effectiveCheckedStrategy = $derived<CheckedStrategy>(checkedStrategy ?? showCheckedStrategy);
  const displayedMultiPaths = $derived(
    checkStrictly ? selectedPaths : filterCascaderCheckedPaths(selectedPaths, effectiveOptions, effectiveCheckedStrategy),
  );

  const selectedMultiOptions = $derived(displayedMultiPaths.map((path) => getOptionsForPath(path)));
  const multiTagLeafLabels = $derived(selectedMultiOptions.map((opts) => opts.at(-1)?.label ?? ''));
  const effectiveMaxTagCount = $derived(
    maxTagCount === 'responsive'
      ? computeResponsiveVisibleTagCount(cascaderDisplayWidthPx, multiTagLeafLabels, { reservedTrailingPx: 52 }).visibleCount
      : maxTagCount,
  );

  const displayLabel = $derived.by(() => {
    if (multi) {
      const labels = selectedMultiOptions.map((opts) => opts.map((option) => option.label).join(' '));
      return (
        displayRender?.(labels, selectedMultiOptions)
        ?? labels
          .map((_, index) => getOptionsForPath(displayedMultiPaths[index] ?? []).at(-1)?.label ?? '')
          .filter(Boolean)
          .join(separator)
      );
    }
    if (selectedOptions.length === 0) return '';
    return selectedOptions.map((o) => o.label).join(separator);
  });

  function emitMulti(paths: PathValue[]): void {
    value = paths;
    const opts = paths.map((path) => getOptionsForPath(path));
    onchange?.(paths, opts);
    onChange?.(paths, opts);
  }

  function removeMultiPath(targetPath: PathValue): void {
    if (disabled) return;
    const next = selectedPaths.filter((p) => !samePath(p, targetPath));
    emitMulti(next);
  }

  function clearAll(event: MouseEvent): void {
    event?.stopPropagation();
    if (disabled) return;
    open = false;
    triggerElement?.focus();
    if (multi) {
      value = [];
      onchange?.([], []);
      onChange?.([], []);
    } else {
      value = undefined;
      activePath = [];
      onchange?.(undefined, []);
      onChange?.(undefined, []);
    }
    searchTerm = '';
  }

  async function handleOpenAutoFocus(event: Event): Promise<void> {
    event.preventDefault();
    await tick();
    if (!open || !panelElement || panelElement.contains(document.activeElement)) return;
    panelComponent?.focusColumnButton(0);
    if (!panelElement.contains(document.activeElement)) panelElement.focus();
  }

  async function handleCloseAutoFocus(event: Event): Promise<void> {
    event.preventDefault();
    await tick();
    if (!open) triggerElement?.focus();
  }

  async function handleEscapeClose(): Promise<void> {
    open = false;
    await tick();
    triggerElement?.focus();
  }

  const canClearCascader = $derived(Boolean(allowClear && displayLabel && !disabled));
</script>

{#if mode === 'panel'}
  <div
    class={cn('svadmin-cascader-inline inline-block border border-border rounded-md bg-popover', slots.root, className)}
    style={joinInlineStyles(styleProp, anatomy.styles.root)}
    data-size={size}
    data-mode="panel"
    data-testid="cascader"
  >
    <CascaderPanel
      bind:this={panelComponent}
      id={panelId}
      options={normalizedRawOptions}
      bind:value
      bind:activePath
      bind:searchTerm
      bind:panelRef={panelElement}
      open={true}
      {separator}
      {changeOnSelect}
      {expandTrigger}
      {disabled}
      {multiple}
      {showCheckboxes}
      {checkable}
      {checkStrictly}
      showCheckedStrategy={effectiveCheckedStrategy}
      {showSearch}
      {searchPlaceholder}
      {loadChildren}
      {loadData}
      {loadedChildren}
      {virtual}
      {virtualThreshold}
      {virtualItemHeight}
      optionClass={slots.option}
      optionStyle={anatomy.styles.option}
      {onchange}
      {onChange}
    />
  </div>
{:else}
<div class={cn(slots.root, className)} style={joinInlineStyles(styleProp, anatomy.styles.root)} data-size={size} data-mode="default" data-testid="cascader">
  <Popover.Root bind:open>
    <div
      class={cn(
        'svadmin-cascader-trigger group/trigger relative flex min-h-8 w-full items-center justify-between rounded-[2px] border px-2.5 py-1 text-sm focus-within:border-[var(--ring)] focus-within:bg-card text-start transition-colors',
        variant === 'outlined'
          ? 'border-input bg-card'
          : variant === 'borderless'
            ? 'border-transparent bg-transparent'
            : variant === 'underlined'
              ? 'rounded-none border-0 border-b border-input bg-transparent px-0'
              : 'border-transparent bg-[var(--svadmin-fill-2)] hover:bg-[var(--svadmin-fill-3)]',
        size === 'mini' && 'min-h-6 h-6 px-2 text-xs',
        size === 'small' && 'min-h-7 h-7 px-2.5 text-xs',
        size === 'large' && 'min-h-9 h-9 px-3.5 text-sm',
        open && variant !== 'borderless' && variant !== 'underlined' && 'border-[var(--ring)] bg-card',
        isErrorStatus && (variant === 'outlined'
          ? 'border-destructive focus-within:border-destructive'
          : open
            ? 'border-destructive bg-card'
            : 'border-transparent bg-[var(--danger-light-1)] hover:bg-[var(--danger-light-2)] focus-within:border-destructive focus-within:bg-card'),
        !isErrorStatus && status === 'warning' && (variant === 'outlined'
          ? 'border-warning focus-within:border-warning'
          : open
            ? 'border-warning bg-card'
            : 'border-transparent bg-[var(--warning-light-1)] hover:bg-[var(--warning-light-2)] focus-within:border-warning focus-within:bg-card'),
        disabled && 'cursor-not-allowed opacity-100 bg-[var(--svadmin-fill-2)] text-[var(--svadmin-text-4)] border-transparent',
        slots.trigger,
      )}
      style={anatomy.styles.trigger}
      aria-expanded={open}
      data-state={open ? 'open' : 'closed'}
      data-invalid={isErrorStatus || undefined}
      data-status={status !== 'normal' ? status : undefined}
      data-variant={variant}
      data-disabled={disabled || undefined}
    >
      <Popover.Trigger id={triggerId} {disabled} class="w-full">
        {#snippet child({ props })}
          <button
            type="button"
            {...props}
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={open ? panelId : undefined}
            aria-describedby={describedby}
            data-state={open ? 'open' : 'closed'}
            data-invalid={invalid || undefined}
            data-variant={variant}
            bind:this={triggerElement}
            {disabled}
            class="cascader-trigger-btn"
          >
            <span class="sr-only">
              {displayLabel || selectPlaceholderText}
            </span>
          </button>
        {/snippet}
      </Popover.Trigger>
      <div
        use:observeContainerInlineWidth={(w) => { cascaderDisplayWidthPx = w; }}
        data-responsive-tags={maxTagCount === 'responsive' ? 'true' : undefined}
        class={cn(slots.display, disabled ? 'text-[var(--svadmin-text-4)]' : (displayLabel ? 'text-foreground' : 'text-muted-foreground'))}
        style={anatomy.styles.display}
      >
        {#if multi && selectedMultiOptions.length > 0}
          {#each (effectiveMaxTagCount !== undefined ? selectedMultiOptions.slice(0, effectiveMaxTagCount) : selectedMultiOptions) as tagOptions, tagIndex (tagIndex)}
            {@const tagPath = tagOptions.map((o) => nodeValue(o))}
            {@const tagLabel = tagOptions.at(-1)?.label ?? ''}
            {#if tagRender}
              {@render tagRender({ label: tagLabel, value: tagPath, closable: !disabled, onClose: () => removeMultiPath(tagPath) })}
            {:else}
            <span
              class={cn(
                slots.tag,
                size === 'mini' ? 'h-[18px] max-h-[18px]' : size === 'small' ? 'h-5 max-h-5' : size === 'large' ? 'h-[26px] max-h-[26px]' : 'h-6 max-h-6',
              )}
              style={anatomy.styles.tag}
              data-cascader-tag
            >
              <span class="truncate">{tagLabel}</span>
              {#if !disabled}
                <button
                  type="button"
                  aria-label={`${componentText(i18n, activeLocale, 'common.delete', config.localeMessages)} ${tagLabel}`.trim()}
                  data-cascader-tag-remove
                  class="cascader-action inline-flex size-3.5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                  onclick={(e) => { e.stopPropagation(); removeMultiPath(tagPath); }}
                >
                  <X class="size-2.5" />
                </button>
              {/if}
            </span>
            {/if}
          {/each}
          {#if effectiveMaxTagCount !== undefined && selectedMultiOptions.length > effectiveMaxTagCount}
            {@const omitted = selectedMultiOptions.slice(effectiveMaxTagCount)}
            {#if maxTagPlaceholder}
              <span class={slots.tag} style={anatomy.styles.tag}>{maxTagPlaceholder(omitted)}</span>
            {:else}
              <ResponsiveOverflowTagsPopover
                items={omitted.map((opts) => ({ key: opts.map((o) => String(nodeValue(o))).join('/'), label: opts.map((o) => o.label).join(separator), rawValue: opts.map((o) => nodeValue(o)) }))}
                {disabled}
                badgeClass={slots.tag}
                {...(anatomy.styles.tag ? { badgeStyle: anatomy.styles.tag } : {})}
                removeAriaLabel={(lbl) => `${componentText(i18n, activeLocale, 'common.delete', config.localeMessages)} ${lbl}`.trim()}
                onRemove={(path) => removeMultiPath(path)}
              />
            {/if}
          {/if}
        {:else}
          <span class="truncate">{displayLabel || selectPlaceholderText}</span>
        {/if}
      </div>

      <div class="relative flex size-4 shrink-0 items-center justify-center ms-1 text-muted-foreground">
        <span class={cn('cascader-display inline-flex items-center justify-center', canClearCascader && 'transition-opacity group-hover/trigger:opacity-0 group-focus-within/trigger:opacity-0')}>
          <ChevronsUpDown class="h-3.5 w-3.5 opacity-50" />
        </span>
        {#if canClearCascader}
          <button
            type="button"
            class="cascader-action absolute inset-0 inline-flex size-4 items-center justify-center rounded-full text-muted-foreground opacity-0 transition-opacity hover:text-foreground group-hover/trigger:opacity-100 group-focus-within/trigger:opacity-100 focus-visible:opacity-100 cursor-pointer"
            aria-label={i18n.t('common.clearSelection')}
            title={i18n.t('common.clearSelection')}
            onclick={clearAll}
          >
            <X class="h-3.5 w-3.5" />
          </button>
        {/if}
      </div>
    </div>

    <Popover.Content
      id={panelId}
      role="dialog"
      aria-labelledby={triggerId}
      onOpenAutoFocus={handleOpenAutoFocus}
      onCloseAutoFocus={handleCloseAutoFocus}
      class={cn(slots.panel, popupClassName)}
      style={anatomy.styles.panel}
      side={resolvedSide}
      align={resolvedAlign}
    >
      {#snippet child({ props, wrapperProps })}
        <div {...wrapperProps}>
          <div {...props}>
            {#if normalizedRawOptions.length === 0 && notFoundContent}
              <div class="px-3 py-4 text-center text-xs text-muted-foreground">{notFoundContent}</div>
            {/if}
            <CascaderPanel
              bind:this={panelComponent}
              options={normalizedRawOptions}
              bind:value
              bind:activePath
              bind:searchTerm
              bind:panelRef={panelElement}
              {open}
              {separator}
              {changeOnSelect}
              {expandTrigger}
              {disabled}
              {multiple}
              {showCheckboxes}
              {checkable}
              {checkStrictly}
              showCheckedStrategy={effectiveCheckedStrategy}
              {showSearch}
              {searchPlaceholder}
              {loadChildren}
              {loadData}
              {loadedChildren}
              {virtual}
              {virtualThreshold}
              {virtualItemHeight}
              optionClass={slots.option}
              optionStyle={anatomy.styles.option}
              {onchange}
              {onChange}
              onclose={() => { open = false; }}
              onEscapeClose={handleEscapeClose}
            />
          </div>
        </div>
      {/snippet}
    </Popover.Content>
  </Popover.Root>
</div>
{/if}

<style>
  .cascader-trigger-btn {
    position: absolute;
    inset: 0;
    z-index: 0;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: inherit;
    background: transparent;
    cursor: pointer;
  }
  .cascader-trigger-btn:disabled { cursor: not-allowed; }
  .cascader-trigger-btn:focus-visible { outline: none; }
  .cascader-display {
    position: relative;
    z-index: 1;
    pointer-events: none;
    min-inline-size: 0;
  }
  :global(.cascader-action) {
    position: relative;
    z-index: 2;
    pointer-events: auto;
  }
  :global(.svadmin-cascader-panel) {
    max-inline-size: calc(100vw - 32px);
  }
</style>
