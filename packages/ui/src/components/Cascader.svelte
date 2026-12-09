<script module lang="ts">
  export type { CascaderOption, CascaderPath } from './cascader-utils.js';
</script>

<script lang="ts">
  import { X, ChevronsUpDown } from '@lucide/svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import { tick, untrack } from 'svelte';
  import { cn } from '../utils.js';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import CascaderPanel from './CascaderPanel.svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useComponentConfig, type ControlVariant } from './ConfigProvider.svelte';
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
    showSearch?: boolean | undefined;
    searchPlaceholder?: string | undefined;
    /** Maximum visible tags before showing +N. */
    maxTagCount?: number | undefined;
    displayRender?: ((labels: string[], selectedOptions: OptionItem[][]) => string) | undefined;
    loadChildren?: ((node: OptionItem) => Promise<OptionItem[]>) | undefined;
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    variant?: ControlVariant | undefined;
    fieldNames?: TreeFieldNames | undefined;
    class?: string | undefined;
    defaultValue?: PathValue | PathValue[] | undefined;
    onchange?: (value: PathValue | PathValue[] | undefined, selectedOptions: OptionItem[] | OptionItem[][]) => void;
    onChange?: (value: PathValue | PathValue[] | undefined, selectedOptions: OptionItem[] | OptionItem[][]) => void;
  }

  let {
    id,
    ariaLabel,
    describedby,
    invalid = false,
    mode = 'default',
    options = $bindable([]),
    data,
    value = $bindable(undefined),
    defaultValue,
    separator = ' / ',
    placeholder,
    changeOnSelect = false,
    expandTrigger = 'click',
    disabled = false,
    size: sizeProp,
    variant: variantProp,
    fieldNames,
    allowClear = true,
    multiple = false,
    showCheckboxes,
    checkable = false,
    checkStrictly = false,
    showCheckedStrategy = 'all',
    showSearch = false,
    searchPlaceholder,
    maxTagCount = 2,
    displayRender,
    loadChildren,
    class: className,
    onchange,
    onChange,
  }: Props = $props();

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
  const variant = $derived(variantProp ?? config.variant ?? 'outlined');
  const size = $derived.by(() => {
    if (sizeProp) return sizeProp;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });

  const instanceId = $props.id();
  const triggerId = $derived(id ?? `${instanceId}-trigger`);
  const panelId = $derived(`${triggerId}-panel`);
  const multi = $derived(multiple || checkable || Boolean(showCheckboxes));

  let open = $state(false);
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

  const displayedMultiPaths = $derived(
    checkStrictly ? selectedPaths : filterCascaderCheckedPaths(selectedPaths, effectiveOptions, showCheckedStrategy),
  );

  const selectedMultiOptions = $derived(displayedMultiPaths.map((path) => getOptionsForPath(path)));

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
</script>

{#if mode === 'panel'}
  <div
    class={cn('svadmin-cascader-inline inline-block border border-border rounded-md bg-popover', className)}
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
      {showCheckedStrategy}
      {showSearch}
      {searchPlaceholder}
      {loadChildren}
      {loadedChildren}
      {onchange}
      {onChange}
    />
  </div>
{:else}
<div class={cn('relative w-full', className)} data-size={size} data-mode="default" data-testid="cascader">
  <Popover.Root bind:open>
    <div class="cascader-control">
      <Popover.Trigger id={triggerId} {disabled} class="w-full">
        {#snippet child({ props })}
          <button
            type="button"
            {...props}
            aria-label={ariaLabel}
            aria-controls={open ? panelId : undefined}
            aria-describedby={describedby}
            data-invalid={invalid || undefined}
            data-variant={variant}
            bind:this={triggerElement}
            {disabled}
            class={cn(
              'svadmin-cascader-trigger',
              'flex min-h-9 w-full items-center justify-between rounded-md border border-input bg-background px-3 py-1.5 text-xs ring-offset-background placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 text-start',
              size === 'mini' && 'min-h-6 h-6 px-2 text-xs',
              size === 'small' && 'min-h-7 h-7 px-2.5 text-xs',
              size === 'large' && 'min-h-10 h-10 px-3.5 text-sm',
              open && 'ring-2 ring-ring ring-offset-2',
            )}
          >
            <span class={cn('flex min-w-0 flex-1 items-center gap-1 overflow-hidden', displayLabel ? 'text-foreground' : 'text-muted-foreground')}>
              {#if multi && selectedMultiOptions.length > 0}
                {#each selectedMultiOptions.slice(0, maxTagCount) as tagOptions, tagIndex (tagIndex)}
                  {@const tagPath = tagOptions.map((o) => nodeValue(o))}
                  <span class="svadmin-cascader-tag inline-flex items-center gap-1" data-cascader-tag>
                    <span>{tagOptions.at(-1)?.label ?? ''}</span>
                    {#if !disabled}
                      <span
                        role="button"
                        tabindex={0}
                        aria-label={`Remove ${tagOptions.at(-1)?.label ?? 'tag'}`}
                        data-cascader-tag-remove
                        class="inline-flex size-3.5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                        onclick={(e) => { e.stopPropagation(); removeMultiPath(tagPath); }}
                        onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); removeMultiPath(tagPath); } }}
                      >
                        <X class="size-2.5" />
                      </span>
                    {/if}
                  </span>
                {/each}
                {#if selectedMultiOptions.length > maxTagCount}
                  <span class="svadmin-cascader-tag">+{selectedMultiOptions.length - maxTagCount}</span>
                {/if}
              {:else}
                <span class="truncate">{displayLabel || (placeholder ?? (i18n.t('field.selectPlaceholder', undefined) ?? '请选择…'))}</span>
              {/if}
            </span>

            <div class="flex items-center gap-1 shrink-0 ms-1 text-muted-foreground">
              <ChevronsUpDown class="h-3.5 w-3.5 opacity-50" />
            </div>
          </button>
        {/snippet}
      </Popover.Trigger>
      {#if allowClear && displayLabel && !disabled}
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          aria-label={i18n.t('common.clearSelection')}
          title={i18n.t('common.clearSelection')}
          onclick={clearAll}
        >
          <X class="h-3.5 w-3.5" />
        </Button>
      {/if}
    </div>

    <Popover.Content
      id={panelId}
      role="dialog"
      aria-labelledby={triggerId}
      onOpenAutoFocus={handleOpenAutoFocus}
      onCloseAutoFocus={handleCloseAutoFocus}
      class="svadmin-cascader-panel w-auto min-w-[180px] p-0 shadow-lg border border-border"
      align="start"
    >
      {#snippet child({ props, wrapperProps })}
        <div {...wrapperProps}>
          <div {...props}>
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
              {showCheckedStrategy}
              {showSearch}
              {searchPlaceholder}
              {loadChildren}
              {loadedChildren}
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
  .cascader-control {
    display: flex;
    align-items: center;
    gap: 4px;
    min-inline-size: 0;
  }
  .cascader-control > :global(button[data-popover-trigger]) {
    flex: 1;
    min-inline-size: 0;
  }
  :global(.svadmin-cascader-panel) {
    max-inline-size: calc(100vw - 32px);
  }
  .svadmin-cascader-tag {
    display: inline-flex;
    flex: 0 0 auto;
    align-items: center;
    max-width: 8rem;
    padding: 0 0.35rem;
    overflow: hidden;
    border-radius: var(--radius-sm);
    background: var(--muted);
    color: var(--foreground);
    font-size: var(--svadmin-text-caption);
    line-height: 1.35rem;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
</style>
