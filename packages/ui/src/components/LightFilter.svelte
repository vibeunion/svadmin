<script lang="ts">
  import { untrack } from 'svelte';
  import { valueEnumToOptions } from '@svadmin/core';
  import { Filter, X, RotateCcw, ChevronDown, Check } from '@lucide/svelte';
  import * as Popover from './ui/popover/index.js';
  import { Button } from './ui/button/index.js';
  import DatePicker from './DatePicker.svelte';
  import DateRangePicker from './DateRangePicker.svelte';
  import RichSelect from './RichSelect.svelte';
  import Cascader, { type CascaderPath } from './Cascader.svelte';
  import TreeSelect from './TreeSelect.svelte';
  import DigitRangeInput, { type DigitRangeValue } from './DigitRangeInput.svelte';
  import { Switch } from './ui/switch/index.js';
  import { cn } from '../utils.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig } from './component-config.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { useOptionalProFormContext } from './pro-form/pro-form-context.svelte.js';
  import type { LightFilterItem } from './light-filter-types.js';

  export interface LightFilterProps {
    /** Filter field definitions */
    items?: LightFilterItem[];
    /** Filter items alias */
    data?: LightFilterItem[];
    /** Bound values object: key -> value */
    values?: Record<string, unknown>;
    /** Values alias */
    value?: Record<string, unknown>;
    /** Initial values for uncontrolled usage */
    defaultValue?: Record<string, unknown>;
    /** Callback when filter values change */
    onchange?: (values: Record<string, unknown>) => void;
    /** Callback when all filters are reset */
    onreset?: () => void;
    /** Whether the filter bar has an outer border */
    bordered?: boolean;
    /** Size tier */
    size?: 'small' | 'default' | undefined;
    disabled?: boolean | undefined;
    /** Maximum visible items before collapsing into 'More' */
    maxDisplayCount?: number;
    /** Collapse all filter items into a single filter button trigger. */
    collapse?: boolean;
    /** Label for collapsed trigger button. */
    collapseLabel?: string;
    /** Optional footer render inside popovers. */
    footerRender?: import('svelte').Snippet<[{ reset: () => void; close?: () => void }]>;
    /** Extra elements on the right */
    extra?: import('svelte').Snippet;
    /** Custom class name */
    class?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'LightFilter'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'LightFilter'>> | undefined;
    style?: string | undefined;
    [key: string]: unknown;
  }

  let {
    items = [],
    data,
    values = $bindable(),
    value = $bindable(),
    defaultValue = {},
    onchange,
    onreset,
    bordered = false,
    size: sizeProp,
    disabled: disabledProp,
    maxDisplayCount = 5,
    collapse = false,
    collapseLabel,
    footerRender,
    extra,
    class: className = '',
    classNames,
    styles: slotStyles,
    style: styleProp,
    ...restProps
  }: LightFilterProps = $props();

  const i18n = useTranslation();
  const componentConfig = useComponentConfig();
  const proFormCtx = useOptionalProFormContext();
  const size = $derived(sizeProp ?? (proFormCtx?.size === 'mini' || proFormCtx?.size === 'small' ? 'small' : 'default'));
  const effectiveDisabled = $derived(disabledProp ?? proFormCtx?.disabled ?? false);

  const effectiveItems = $derived(data ?? items);
  let internalValues = $state(untrack(() => value ?? values ?? defaultValue));
  let overflowOpen = $state(false);
  const effectiveValues = $derived(value ?? values ?? (proFormCtx ? proFormCtx.values : internalValues));

  const primaryItems = $derived(collapse ? [] : effectiveItems.slice(0, maxDisplayCount));
  const overflowItems = $derived(collapse ? effectiveItems : effectiveItems.slice(maxDisplayCount));

  const activeCount = $derived(
    Object.values(effectiveValues).filter((v) => v !== undefined && v !== '' && v !== null).length
  );
  const anatomy = $derived(resolveSemanticAnatomy({
    component: 'LightFilter',
    props: { size, bordered, disabled: effectiveDisabled, collapse, activeCount },
    configClassNames: componentConfig.semanticClassNames,
    configStyles: componentConfig.semanticStyles,
    classNames,
    styles: slotStyles,
  }));

  function setFieldValue(key: string, val: unknown) {
    if (effectiveDisabled) return;
    const current = effectiveValues;
    const next: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(current)) {
      if (k !== key && v !== undefined && v !== '' && v !== null) {
        next[k] = v;
      }
    }
    if (val !== undefined && val !== '' && val !== null) {
      next[key] = val;
    }
    if (values !== undefined) values = next;
    if (value !== undefined) value = next;
    if (values === undefined && value === undefined) internalValues = next;
    if (proFormCtx) proFormCtx.setValue(key, val);
    onchange?.(next);
  }

  function clearField(key: string, e?: MouseEvent) {
    e?.stopPropagation();
    setFieldValue(key, undefined);
  }

  function handleResetAll() {
    if (effectiveDisabled) return;
    const next = {};
    if (values !== undefined) values = next;
    if (value !== undefined) value = next;
    if (values === undefined && value === undefined) internalValues = next;
    if (proFormCtx) {
      for (const item of effectiveItems) proFormCtx.setValue(item.key, undefined);
    }
    onreset?.();
    onchange?.({});
  }

  function resolveItemOptions(item: LightFilterItem) {
    return item.options ?? (item.valueEnum ? valueEnumToOptions(item.valueEnum) : []);
  }

  function getDisplayLabel(item: LightFilterItem): string {
    const currentVal = effectiveValues[item.key];
    if (currentVal === undefined || currentVal === '' || currentVal === null) {
      return item.label;
    }
    const opts = resolveItemOptions(item);
    if (Array.isArray(currentVal)) {
      const text = currentVal.map((v) => opts.find((o) => String(o.value) === String(v))?.label ?? String(v)).join(', ');
      return `${item.label}: ${text}`;
    }
    if (opts.length > 0) {
      const match = opts.find((o) => String(o.value) === String(currentVal));
      if (match) return `${item.label}: ${match.label}`;
    }
    if (typeof currentVal === 'object') {
      const rec = currentVal as { start?: unknown; end?: unknown };
      if ('start' in rec || 'end' in rec) {
        if (!rec.start && !rec.end) return item.label;
        return `${item.label}: ${String(rec.start ?? '')} ~ ${String(rec.end ?? '')}`;
      }
      return `${item.label}: ${JSON.stringify(currentVal)}`;
    }
    return `${item.label}: ${String(currentVal)}`;
  }
</script>

{#snippet renderFilterControl(item: LightFilterItem)}
  {#if item.type === 'input'}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <input
        type="text"
        value={String(effectiveValues[item.key] ?? '')}
        placeholder={item.placeholder ?? item.label}
        oninput={(e) => setFieldValue(item.key, (e.target as HTMLInputElement).value)}
        class="w-full h-8 px-2.5 text-xs rounded-[4px] border border-input bg-background focus:outline-none focus:ring-1 focus:ring-primary"
      />
    </div>
  {:else if item.type === 'date'}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <DatePicker
        size="small"
        value={effectiveValues[item.key] ? String(effectiveValues[item.key]) : null}
        placeholder={item.placeholder ?? item.label}
        disabled={effectiveDisabled}
        onchange={(next) => setFieldValue(item.key, next ?? undefined)}
      />
    </div>
  {:else if item.type === 'daterange'}
    {@const rawDr = (effectiveValues[item.key] && typeof effectiveValues[item.key] === 'object' ? effectiveValues[item.key] : {}) as { start?: string | null; end?: string | null }}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <DateRangePicker
        size="small"
        value={{ start: rawDr.start ?? null, end: rawDr.end ?? null }}
        startAriaLabel="{item.label} start"
        endAriaLabel="{item.label} end"
        disabled={effectiveDisabled}
        onchange={(next) => setFieldValue(item.key, next?.start || next?.end ? next : undefined)}
      />
    </div>
  {:else if item.type === 'number'}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <input
        type="number"
        value={effectiveValues[item.key] == null ? '' : String(effectiveValues[item.key])}
        placeholder={item.placeholder ?? item.label}
        onchange={(e) => {
          const raw = (e.target as HTMLInputElement).value;
          setFieldValue(item.key, raw === '' ? undefined : Number(raw));
        }}
        class="w-full h-8 px-2.5 text-xs rounded-[4px] border border-input bg-background"
      />
    </div>
  {:else if item.type === 'digitRange'}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <DigitRangeInput
        value={Array.isArray(effectiveValues[item.key]) ? (effectiveValues[item.key] as DigitRangeValue) : null}
        onchange={(next) => setFieldValue(item.key, next[0] === null && next[1] === null ? undefined : next)}
      />
    </div>
  {:else if item.type === 'switch'}
    <div class="flex items-center justify-between gap-2 py-1">
      <span class="text-xs font-medium text-foreground">{item.label}</span>
      <Switch
        checked={Boolean(effectiveValues[item.key])}
        onCheckedChange={(checked) => setFieldValue(item.key, checked)}
      />
    </div>
  {:else if item.type === 'cascader'}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <Cascader
        options={item.cascaderOptions ?? []}
        value={effectiveValues[item.key] as CascaderPath | undefined}
        onchange={(next) => setFieldValue(item.key, next)}
      />
    </div>
  {:else if item.type === 'treeSelect'}
    <div class="space-y-2">
      <div class="text-xs font-medium text-foreground">{item.label}</div>
      <TreeSelect
        options={item.treeOptions ?? []}
        value={effectiveValues[item.key] as string | number | undefined}
        onchange={(next) => setFieldValue(item.key, next)}
      />
    </div>
  {:else if item.type === 'multiselect' || item.type === 'checkbox'}
    {@const selectedArr = Array.isArray(effectiveValues[item.key]) ? (effectiveValues[item.key] as Array<string | number>) : []}
    <div class="space-y-1">
      <div class="px-2 py-1 text-xs font-semibold text-muted-foreground">{item.label}</div>
      {#each resolveItemOptions(item) as opt (opt.value)}
        {@const checked = selectedArr.some((v) => String(v) === String(opt.value))}
        <button
          type="button"
          class={cn(
            'w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-[2px] text-start transition-colors',
            checked ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-muted text-foreground'
          )}
          onclick={() => {
            const next = checked
              ? selectedArr.filter((v) => String(v) !== String(opt.value))
              : [...selectedArr, opt.value];
            setFieldValue(item.key, next.length > 0 ? next : undefined);
          }}
        >
          <span>{opt.label}</span>
          {#if checked}<Check class="h-3.5 w-3.5 text-primary" />{/if}
        </button>
      {/each}
    </div>
  {:else}
    <div class="space-y-1">
      <div class="px-2 py-1 text-xs font-semibold text-muted-foreground">{item.label}</div>
      <button
        type="button"
        class={cn(
          'w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-[2px] text-start transition-colors',
          !effectiveValues[item.key] ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-muted text-foreground'
        )}
        onclick={() => setFieldValue(item.key, undefined)}
      >
        <span>{i18n.t('common.all') || 'All'}</span>
        {#if !effectiveValues[item.key]}
          <Check class="h-3.5 w-3.5 text-primary" />
        {/if}
      </button>
      {#each resolveItemOptions(item) as opt (opt.value)}
        {@const selected = String(effectiveValues[item.key]) === String(opt.value)}
        <button
          type="button"
          class={cn(
            'w-full flex items-center justify-between px-2 py-1.5 text-xs rounded-[2px] text-start transition-colors',
            selected ? 'bg-accent text-accent-foreground font-medium' : 'hover:bg-muted text-foreground'
          )}
          onclick={() => setFieldValue(item.key, opt.value)}
        >
          <span>{opt.label}</span>
          {#if selected}
            <Check class="h-3.5 w-3.5 text-primary" />
          {/if}
        </button>
      {/each}
    </div>
  {/if}
{/snippet}

<div
  data-svadmin-component="LightFilter"
  data-size={size}
  class={cn(
    'flex flex-wrap items-center gap-1.5',
    bordered && 'border border-border p-2 rounded-[4px] bg-background',
    anatomy.classes.root,
    className
  )}
  style={joinInlineStyles(styleProp, anatomy.styles.root)}
  {...restProps}
>
  {#each primaryItems as item (item.key)}
    {@const hasValue = effectiveValues[item.key] !== undefined && effectiveValues[item.key] !== '' && effectiveValues[item.key] !== null}
    <Popover.Root>
      <Popover.Trigger>
        {#snippet child({ props })}
          <button
            type="button"
            data-light-filter-item={item.key}
            data-active={hasValue ? 'true' : undefined}
            class={cn(
              'svadmin-light-filter__capsule inline-flex items-center gap-1.5 transition-colors font-normal rounded-[2px] border border-transparent select-none cursor-pointer',
              size === 'small' ? 'h-7 px-2 text-xs' : 'h-8 px-2.5 text-xs',
              hasValue
                ? 'bg-[var(--primary-light-1,var(--accent))] text-primary font-medium'
                : 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground hover:bg-[var(--svadmin-fill-3,var(--border))]',
              anatomy.classes.item,
              anatomy.classes.trigger
            )}
            style={joinInlineStyles(anatomy.styles.item, anatomy.styles.trigger)}
            {...props}
          >
            <span class="truncate max-w-[160px]">{getDisplayLabel(item)}</span>

            {#if hasValue && item.allowClear !== false}
              <span
                role="button"
                tabindex={-1}
                aria-label="Clear filter"
                class={cn('hover:text-destructive rounded-full p-0.5', anatomy.classes.clear)}
                style={anatomy.styles.clear}
                onclick={(e) => clearField(item.key, e)}
                onkeydown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    clearField(item.key);
                  }
                }}
              >
                <X class="h-3 w-3" />
              </span>
            {:else}
              <ChevronDown class="h-3 w-3 opacity-60" />
            {/if}
          </button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content align="start" class={cn('w-56 p-2 rounded-[4px] shadow-md border border-border space-y-2', anatomy.classes.dropdown)} style={anatomy.styles.dropdown}>
        {@render renderFilterControl(item)}
        {#if footerRender}
          <div class={cn('border-t border-border pt-2', anatomy.classes.footer)} style={anatomy.styles.footer} data-light-filter-footer>
            {@render footerRender({ reset: () => setFieldValue(item.key, undefined) })}
          </div>
        {/if}
      </Popover.Content>
    </Popover.Root>
  {/each}

  <!-- Overflow items grouped into 'More Filters' -->
  {#if overflowItems.length > 0}
    <Popover.Root bind:open={overflowOpen}>
      <Popover.Trigger>
        {#snippet child({ props })}
          <button
            type="button"
            data-light-filter-overflow
            class={cn(
              'svadmin-light-filter__capsule inline-flex items-center gap-1.5 transition-colors font-normal rounded-[2px] border border-transparent select-none cursor-pointer',
              size === 'small' ? 'h-7 px-2 text-xs' : 'h-8 px-2.5 text-xs',
              activeCount > 0 && collapse
                ? 'bg-[var(--primary-light-1,var(--accent))] text-primary font-medium'
                : 'bg-[var(--svadmin-fill-2,var(--muted))] text-foreground hover:bg-[var(--svadmin-fill-3,var(--border))]'
            )}
            {...props}
          >
            <Filter class="h-3 w-3" />
            <span>{collapse ? (collapseLabel ?? i18n.t('common.filter') ?? 'Filters') : (i18n.t('common.filter') || 'More Filters')} ({overflowItems.length})</span>
            {#if activeCount > 0}
              <span data-light-filter-active-badge class="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-medium text-primary-foreground tabular-nums">{activeCount}</span>
            {/if}
            <ChevronDown class="h-3 w-3 opacity-60" />
          </button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content align="start" class="w-72 p-3 rounded-[4px] shadow-md border border-border space-y-3">
        {#each overflowItems as item (item.key)}
          <div class="space-y-1">
            {#if (!item.type || item.type === 'select') && resolveItemOptions(item).length > 0}
              <div class="text-xs font-medium text-foreground">{item.label}</div>
              <RichSelect
                size="compact"
                allowClear
                ariaLabel={item.label}
                placeholder={item.placeholder ?? (i18n.t('common.all') || 'All')}
                options={resolveItemOptions(item).map((o) => ({ label: o.label, value: o.value }))}
                value={effectiveValues[item.key] as string | number | undefined}
                disabled={effectiveDisabled}
                onchange={(next) => setFieldValue(item.key, next ?? undefined)}
              />
            {:else}
              {@render renderFilterControl(item)}
            {/if}
          </div>
        {/each}
        {#if footerRender}
          <div class="border-t border-border pt-2" data-light-filter-footer>
            {@render footerRender({ reset: handleResetAll, close: () => { overflowOpen = false; } })}
          </div>
        {:else}
          <div class="flex items-center justify-end gap-2 border-t border-border pt-2" data-light-filter-overflow-footer>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={effectiveDisabled}
              onclick={() => { handleResetAll(); }}
            >
              {i18n.t('common.reset') || 'Reset'}
            </Button>
            <Button
              type="button"
              size="sm"
              disabled={effectiveDisabled}
              onclick={() => { overflowOpen = false; }}
            >
              {i18n.t('common.confirm') || 'Confirm'}
            </Button>
          </div>
        {/if}
      </Popover.Content>
    </Popover.Root>
  {/if}

  {#if activeCount > 0}
    {#if !collapse}
      <span data-light-filter-active-badge class="inline-flex h-5 min-w-5 items-center justify-center rounded-[2px] bg-[var(--primary-light-1,var(--accent))] px-1.5 text-[11px] font-medium text-primary tabular-nums">{activeCount}</span>
    {/if}
    <button
      type="button"
      data-light-filter-reset
      class={cn(
        'inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors px-1.5 py-1 rounded-[2px] cursor-pointer',
        size === 'small' ? 'text-[11px]' : 'text-xs'
      )}
      onclick={handleResetAll}
      title={i18n.t('common.reset') || 'Reset'}
    >
      <RotateCcw class="h-3 w-3" />
      <span>{i18n.t('common.reset') || 'Reset'}</span>
    </button>
  {/if}

  {#if extra}
    <div class="ms-auto flex items-center gap-2">
      {@render extra()}
    </div>
  {/if}
</div>
