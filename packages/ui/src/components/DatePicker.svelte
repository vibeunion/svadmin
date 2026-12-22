<script lang="ts">
  import { tick, untrack, type ComponentProps, type Snippet } from 'svelte';
  import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, X } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import DateTimeInput from './DateTimeInput.svelte';
  import TimePickerPanel from './TimePickerPanel.svelte';
  import ResponsiveOverflowTagsPopover from './ResponsiveOverflowTagsPopover.svelte';
  import { Button } from './ui/button/index.js';
  import * as Popover from './ui/popover/index.js';
  import { datePickerRecipe } from '../recipes.js';
  import { computeResponsiveVisibleTagCount, observeContainerInlineWidth } from '../responsive-tag-collapse.js';
  import { cn } from '../utils.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { hasComponentConfig, useComponentConfig, type ControlVariant } from './component-config.js';
  import { useOptionalDeclarativeFormContext } from './form-context.svelte.js';
  import { componentText, monthLabel, resolveComponentLocale } from './component-messages.js';
  import {
    buildCalendarDays,
    buildCalendarWeeks,
    buildPickerMonths,
    buildPickerQuarters,
    buildPickerYears,
    formatDisplayDate,
    formatNowInTimeZone,
    getDefaultWeekStartsOn,
    initialPickerViewDate,
    isIsoDateDisabled,
    parseFormattedDate,
    resolveDisabledTimeForDate,
    resolveNextDayGridDate,
    resolveNextSubGridIndex,
    resolveShowTimeConfig,
    toIsoDate,
    weekdayLabelsFromStart,
    type DatePickerDisabledTimeResult,
    type DatePickerShowTimeConfig,
    type DisabledDateContext,
  } from './date-picker-utils.js';

  export type DatePickerMode = 'date' | 'week' | 'month' | 'year' | 'quarter';
  export interface DatePreset { label: string; value: string; }

  type NativeProps = Omit<ComponentProps<typeof DateTimeInput>, 'mode' | 'value' | 'onchange' | 'disabledDate'>;

  interface Props extends NativeProps {
    value?: string | null | undefined;
    values?: string[] | undefined;
    multiple?: boolean | undefined;
    /** IANA 时区别名（与 `timeZone` 等效），用于解析面板今日高亮与“此刻”时间。 */
    timezone?: string | undefined;
    disabledDate?: ((date: string, info?: DisabledDateContext) => boolean) | undefined;
    /** `panel` renders the calendar panel (defaults to `true`); pass `panel={false}` for native date input. */
    panel?: boolean | undefined;
    picker?: DatePickerMode | undefined;
    presets?: DatePreset[] | undefined;
    shortcuts?: DatePreset[] | undefined;
    shortcutsPosition?: 'left' | 'right' | 'bottom' | undefined;
    format?: string | undefined;
    inputReadOnly?: boolean | undefined;
    showNowBtn?: boolean | undefined;
    dayStartOfWeek?: 0 | 1 | 6 | undefined;
    extra?: Snippet | undefined;
    /** 未传入时跟随已解析 locale，英文为 Select date，中文为选择日期。 */
    placeholder?: string | undefined;
    /** 覆盖 ConfigProvider 与 i18n 的面板语言。不传则保持原有默认路径。 */
    locale?: string | undefined;
    /** Whether clear button is enabled (defaults to true) */
    allowClear?: boolean | undefined;
    /** Size tier */
    size?: 'mini' | 'small' | 'default' | 'large' | undefined;
    /** Control style variant */
    variant?: ControlVariant | undefined;
    /** Status validation styling */
    status?: 'error' | 'warning' | 'normal' | undefined;
    defaultValue?: string | null | undefined;
    showTime?: boolean | DatePickerShowTimeConfig | undefined;
    disabledTime?: ((date: Date) => DatePickerDisabledTimeResult) | undefined;
    needConfirm?: boolean | undefined;
    open?: boolean | undefined;
    defaultOpen?: boolean | undefined;
    maxTagCount?: number | 'responsive' | undefined;
    maxTagPlaceholder?: ((omittedValues: string[]) => string) | undefined;
    tagRender?: Snippet<[{ label: string; value: string; closable: boolean; onClose: () => void }]> | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>> | undefined;
    cellRender?: Snippet<[{ date: string; day: number; outside?: boolean }]> | undefined;
    onChange?: ((value: string | null) => void) | undefined;
    onchange?: ((value: string | null) => void) | undefined;
    onOpenChange?: ((open: boolean) => void) | undefined;
    onopenchange?: ((open: boolean) => void) | undefined;
    onclear?: (() => void) | undefined;
    onChangeMultiple?: ((dates: string[]) => void) | undefined;
  }

  export type DatePickerProps = Props;

  let {
    value = $bindable(null), values = $bindable<string[]>([]), multiple = false, defaultValue,
    maxTagCount, maxTagPlaceholder, tagRender,
    showTime = false, disabledTime, needConfirm = false, cellRender, panel = true, picker = 'date',
    presets = [], shortcuts, shortcutsPosition = 'bottom', format, inputReadOnly = true, showNowBtn = false,
    dayStartOfWeek, extra, placeholder, locale: localeProp, allowClear: allowClearProp, size: sizeProp,
    variant: variantProp, status = 'normal', disabled: disabledProp, open: openProp, defaultOpen = false,
    timezone: timezoneAlias, disabledDate: disabledDateProp,
    class: className, classNames, styles: slotStyles, onChange, onchange, onOpenChange, onopenchange, onclear, onChangeMultiple,
    ...nativeProps
  }: Props = $props();
  let multiTagContainerWidthPx = $state(0);
  const effectiveMaxTagCount = $derived.by(() => {
    if (maxTagCount === undefined) return undefined;
    if (maxTagCount === 'responsive') {
      return computeResponsiveVisibleTagCount(multiTagContainerWidthPx, values, { reservedTrailingPx: 44 }).visibleCount;
    }
    return Math.max(0, maxTagCount);
  });
  const effectiveTimeZone = $derived(nativeProps.timeZone ?? timezoneAlias);
  const config = useComponentConfig();
  const formCtx = useOptionalDeclarativeFormContext();
  const disabled = $derived(disabledProp ?? formCtx?.disabled() ?? config.componentDisabled ?? false);
  const datePickerDefaults = $derived(config.componentDefaults['DatePicker'] ?? {});
  const allowClear = $derived(allowClearProp ?? datePickerDefaults.allowClear ?? true);
  const showInlineClear = $derived(allowClear && (allowClearProp === true || !inputReadOnly));
  const size = $derived.by(() => {
    const explicit = sizeProp ?? formCtx?.size() ?? datePickerDefaults.size;
    if (explicit) return explicit;
    if (config.componentSize === 'mini') return 'mini';
    if (config.density === 'compact' || config.componentSize === 'sm') return 'small';
    if (config.componentSize === 'lg') return 'large';
    return 'default';
  });
  const variant = $derived(variantProp ?? datePickerDefaults.variant ?? config.variant);
  const i18n = useTranslation();
  const provided = hasComponentConfig();
  // 组件属性 > ConfigProvider（仅存在时）> i18n > en。无 Provider 时不拿默认 en 盖住 i18n。
  const activeLocale = $derived(resolveComponentLocale({
    explicit: localeProp,
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const copy = $derived({
    previous: componentText(i18n, activeLocale, 'datePicker.previous'),
    next: componentText(i18n, activeLocale, 'datePicker.next'),
    clear: componentText(i18n, activeLocale, 'datePicker.clear'),
    selectDate: componentText(i18n, activeLocale, 'datePicker.selectDate'),
    previousYear: componentText(i18n, activeLocale, 'datePicker.previousYear'),
    nextYear: componentText(i18n, activeLocale, 'datePicker.nextYear'),
    week: componentText(i18n, activeLocale, 'datePicker.week'),
  });
  const resolvedPlaceholder = $derived(placeholder ?? copy.selectDate);
  const resolvedDayStart = $derived<0 | 1 | 6>(dayStartOfWeek ?? getDefaultWeekStartsOn(activeLocale));
  const effectiveShortcuts = $derived(shortcuts ?? presets);
  const showTimeConfig = $derived(resolveShowTimeConfig(showTime));
  const useRichPanel = $derived(
    panel || picker !== 'date' || showTimeConfig.enabled || effectiveShortcuts.length > 0 ||
    disabledDateProp !== undefined || effectiveTimeZone !== undefined || disabledTime !== undefined || format !== undefined ||
    extra !== undefined || showNowBtn || dayStartOfWeek !== undefined || !inputReadOnly || multiple,
  );
  const weekdays = $derived(weekdayLabelsFromStart(activeLocale, resolvedDayStart));
  const emitChange = (val: string | null): void => {
    onchange?.(val);
    onChange?.(val);
  };
  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (value === null && defaultValue !== undefined) {
        value = defaultValue;
      }
    }
  });
  let internalOpen = $state(untrack(() => defaultOpen));
  const isControlledOpen = $derived(openProp !== undefined);
  const open = $derived(openProp !== undefined ? openProp : internalOpen);
  let panelGridEl = $state<HTMLDivElement | null>(null);
  let focusedIso = $state<string | null>(null);
  let focusedGridKey = $state<string | null>(null);

  function setOpen(next: boolean): void {
    if (!isControlledOpen) {
      internalOpen = next;
    }
    onOpenChange?.(next);
    onopenchange?.(next);
  }
  let viewMode = $state<'day' | 'month' | 'year' | 'quarter'>(untrack(() => picker === 'year' ? 'year' : picker === 'month' ? 'month' : picker === 'quarter' ? 'quarter' : 'day'));
  let viewDate = $state(initialPickerViewDate(value));
  let draftDate = $state<string | null>(untrack(() => value ? String(value).split('T')[0] ?? null : null));
  let draftTime = $state<string>(untrack(() => (value && String(value).includes('T')) ? String(value).split('T')[1] ?? '00:00' : '00:00'));

  const resolvedTimeSpec = $derived(resolveDisabledTimeForDate(disabledTime, draftDate, viewDate));
  const requiresConfirm = $derived(showTimeConfig.enabled || needConfirm);
  const resolvedStatus = $derived(status !== 'normal' ? status : nativeProps.invalid ? 'error' : 'normal');
  const baseSlots = $derived(datePickerRecipe());
  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'DatePicker',
      props: { picker, multiple, size, variant, status: resolvedStatus, disabled, open },
      baseClasses: baseSlots,
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles: slotStyles,
    }),
  );
  const slots = $derived(anatomy.classes);

  const pad = (input: number): string => String(input).padStart(2, '0');
  const toIso = toIsoDate;
  const toMonth = (date: Date): string => `${date.getFullYear()}-${pad(date.getMonth() + 1)}`;

  function formatValue(input: string | null): string {
    return formatDisplayDate(input, format);
  }

  let editableInputText = $derived(formatValue(value));

  function commitEditableText(): void {
    if (inputReadOnly || disabled) return;
    if (!editableInputText.trim()) {
      clear();
      return;
    }
    const parsed = parseFormattedDate(editableInputText, format);
    if (parsed && !isIsoDateDisabled(parsed.slice(0, 10), { min: nativeProps.min, max: nativeProps.max, disabledDate: disabledDateProp, timeZone: effectiveTimeZone })) {
      value = parsed;
      emitChange(parsed);
      syncView();
    } else {
      editableInputText = formatValue(value);
    }
  }

  function syncDraftsFromValue(nextVal: string | null | undefined): void {
    const [dPart, tPart] = nextVal ? String(nextVal).split('T') : [];
    draftDate = dPart && /^\d{4}-\d{2}-\d{2}$/.test(dPart) ? dPart : null;
    draftTime = tPart
      ? (showTimeConfig.showSecond ? (tPart.length === 5 ? `${tPart}:00` : tPart.slice(0, 8)) : tPart.slice(0, 5))
      : showTimeConfig.defaultTime;
  }

  function syncView(): void {
    const nextViewDate = initialPickerViewDate(value);
    viewDate = nextViewDate;
    viewMode = picker === 'year' ? 'year' : picker === 'month' ? 'month' : picker === 'quarter' ? 'quarter' : 'day';
    focusedIso = value && /^\d{4}-\d{2}-\d{2}/.test(value) ? value.slice(0, 10) : toIso(nextViewDate);
    focusedGridKey = value ?? null;
    syncDraftsFromValue(value);
  }

  $effect(() => {
    const currentValue = value;
    void showTimeConfig.defaultTime;
    untrack(() => (open ? syncView() : syncDraftsFromValue(currentValue)));
  });

  const title = $derived(viewMode === 'year'
    ? `${Math.floor(viewDate.getFullYear() / 12) * 12} – ${Math.floor(viewDate.getFullYear() / 12) * 12 + 11}`
    : viewMode === 'month' || viewMode === 'quarter'
      ? String(viewDate.getFullYear())
      : `${viewDate.getFullYear()}-${pad(viewDate.getMonth() + 1)}`);

  const days = $derived.by(() =>
    buildCalendarDays(viewDate.getFullYear(), viewDate.getMonth(), {
      min: nativeProps.min,
      max: nativeProps.max,
      disabledDate: disabledDateProp,
      timeZone: effectiveTimeZone,
      weekStartsOn: resolvedDayStart,
    }).map((d) => ({ ...d, selected: multiple ? values.includes(d.iso) : value === d.iso })),
  );

  const unitBounds = $derived({ min: nativeProps.min, max: nativeProps.max, disabledDate: disabledDateProp, timeZone: effectiveTimeZone });
  const months = $derived(buildPickerMonths(viewDate.getFullYear(), value, (y, m) => monthLabel(activeLocale, y, m), unitBounds).map((m) => (multiple && picker === 'month' ? { ...m, selected: values.includes(m.key) } : m)));
  const years = $derived(buildPickerYears(viewDate.getFullYear(), value, unitBounds).map((y) => (multiple && picker === 'year' ? { ...y, selected: values.includes(y.key) } : y)));
  const weeks = $derived(buildCalendarWeeks(viewDate.getFullYear(), viewDate.getMonth(), { ...unitBounds, weekStartsOn: resolvedDayStart }));
  const quarters = $derived(buildPickerQuarters(viewDate.getFullYear(), value, unitBounds).map((q) => (multiple && picker === 'quarter' ? { ...q, selected: values.includes(q.key) } : q)));

  function move(delta: number): void {
    const next = new Date(viewDate);
    if (viewMode === 'year') next.setFullYear(next.getFullYear() + delta * 12);
    else if (viewMode === 'month' || viewMode === 'quarter') next.setFullYear(next.getFullYear() + delta);
    else next.setMonth(next.getMonth() + delta);
    viewDate = next;
  }

  function moveYear(delta: number): void {
    const next = new Date(viewDate);
    next.setFullYear(next.getFullYear() + delta * (viewMode === 'year' ? 12 : 1));
    viewDate = next;
  }

  const defaultFocusedIso = $derived.by(() => {
    if (focusedIso && days.some((d) => d.iso === focusedIso && !d.disabled)) return focusedIso;
    const selected = days.find((d) => d.selected && !d.disabled);
    if (selected) return selected.iso;
    const today = days.find((d) => d.today && !d.disabled);
    if (today) return today.iso;
    return days.find((d) => !d.outside && !d.disabled)?.iso ?? days[0]?.iso ?? '';
  });

  async function focusIsoCell(iso: string): Promise<void> {
    focusedIso = iso;
    await tick();
    const targetBtn = panelGridEl?.querySelector<HTMLButtonElement>(`button[data-iso="${iso}"]`);
    targetBtn?.focus();
  }

  function handleDayKeydown(event: KeyboardEvent, currentIso: string): void {
    const nextDate = resolveNextDayGridDate(currentIso, viewDate, event.key, event.shiftKey);
    if (!nextDate) return;
    event.preventDefault();
    if (nextDate.getFullYear() !== viewDate.getFullYear() || nextDate.getMonth() !== viewDate.getMonth()) {
      viewDate = new Date(nextDate.getFullYear(), nextDate.getMonth(), 1);
    }
    void focusIsoCell(toIso(nextDate));
  }

  function handleSubGridKeydown(
    event: KeyboardEvent,
    keys: string[],
    currentKey: string,
    cols: number,
    onSelectKey: (key: string) => void,
  ): void {
    if (event.key === 'PageUp' || event.key === 'PageDown') {
      event.preventDefault();
      moveYear(event.key === 'PageUp' ? -1 : 1);
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onSelectKey(currentKey);
      return;
    }
    const nextIdx = resolveNextSubGridIndex(keys.indexOf(currentKey), keys.length, cols, event.key);
    if (nextIdx === null) return;
    event.preventDefault();
    const nextKey = keys[nextIdx];
    if (!nextKey) return;
    focusedGridKey = nextKey;
    void tick().then(() => {
      panelGridEl?.querySelector<HTMLButtonElement>(`button[data-grid-key="${nextKey}"]`)?.focus();
    });
  }

  function removeMultipleValue(targetIso: string): void {
    if (disabled) return;
    const next = values.filter((v) => v !== targetIso);
    values = next;
    onChangeMultiple?.(next);
  }

  function chooseNow(): void {
    if (disabled) return;
    const { dateIso: iso, timeStr } = formatNowInTimeZone(effectiveTimeZone, showTimeConfig.showSecond);
    const next = showTimeConfig.enabled ? `${iso}T${timeStr}` : iso;
    draftDate = iso;
    draftTime = timeStr;
    value = next;
    emitChange(next);
    setOpen(false);
  }

  function toggleMultipleUnit(unitKey: string): void {
    const next = values.includes(unitKey) ? values.filter((d) => d !== unitKey) : [...values, unitKey].sort();
    values = next;
    onChangeMultiple?.(next);
  }

  function chooseDay(iso: string, isDisabled: boolean): void {
    if (isDisabled) return;
    if (multiple) { toggleMultipleUnit(iso); return; }
    if (requiresConfirm) { draftDate = iso; return; }
    value = iso;
    emitChange(iso);
    setOpen(false);
  }

  function confirmDateTime(): void {
    const base = draftDate ?? toIso(viewDate);
    const next = showTimeConfig.enabled ? `${base}T${draftTime || showTimeConfig.defaultTime}` : base;
    value = next;
    emitChange(next);
    setOpen(false);
  }

  function chooseWeek(weekKey: string, allDisabled: boolean): void {
    if (allDisabled) return;
    if (multiple && picker === 'week') { toggleMultipleUnit(weekKey); return; }
    value = weekKey;
    emitChange(weekKey);
    setOpen(false);
  }

  function chooseMonth(month: number): void {
    const next = new Date(viewDate.getFullYear(), month, 1);
    if (picker === 'month') {
      const key = toMonth(next);
      if (multiple) { toggleMultipleUnit(key); return; }
      value = key;
      emitChange(value);
      setOpen(false);
      return;
    }
    viewDate = next;
    viewMode = 'day';
  }

  function chooseYear(year: number): void {
    const next = new Date(viewDate);
    next.setFullYear(year);
    if (picker === 'year') {
      const key = String(year);
      if (multiple) { toggleMultipleUnit(key); return; }
      value = key;
      emitChange(value);
      setOpen(false);
      return;
    }
    viewDate = next;
    viewMode = picker === 'quarter' ? 'quarter' : 'month';
  }

  function chooseQuarter(index: number): void {
    const key = `${viewDate.getFullYear()}-Q${index + 1}`;
    if (multiple && picker === 'quarter') { toggleMultipleUnit(key); return; }
    value = key;
    emitChange(key);
    setOpen(false);
  }

  function clear(): void {
    if (multiple) {
      values = [];
      onChangeMultiple?.([]);
    }
    value = null;
    draftDate = null;
    draftTime = showTimeConfig.defaultTime;
    editableInputText = '';
    emitChange(null);
    onclear?.();
    setOpen(false);
  }

  function toggleTitle(): void {
    if (viewMode === 'day') viewMode = 'month';
    else if (viewMode === 'month' || viewMode === 'quarter') viewMode = 'year';
  }
</script>

{#if !useRichPanel}
  <DateTimeInput {...nativeProps} {...(disabledDateProp ? { disabledDate: (d: string) => disabledDateProp(d) } : {})} mode="date" bind:value {defaultValue} {disabled} {size} {status} {variant} class={className} onchange={emitChange} />
{:else}
  <div class={cn(slots.root, className)} style={anatomy.styles.root}>
  {#if nativeProps.name}
    <input type="hidden" name={nativeProps.name} value={multiple ? JSON.stringify(values) : (value ?? '')} {disabled} />
  {/if}
  <Popover.Root bind:open={() => open, (next) => { if (next !== open) setOpen(next); }}>
    <Popover.Trigger {disabled} class="flex-1 min-w-0">
      {#snippet child({ props })}
        {#if !inputReadOnly && !multiple}
          <div
            class={slots.trigger}
            style={anatomy.styles.trigger}
            aria-expanded={open}
            data-state={open ? 'open' : 'closed'}
            data-size={size !== 'default' ? size : undefined}
            data-variant={variant}
            data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
            data-invalid={nativeProps.invalid ? 'true' : undefined}
            data-disabled={disabled ? 'true' : undefined}
          >
            <input
              id={nativeProps.id}
              type="text"
              class="min-w-0 flex-1 bg-transparent text-inherit outline-none placeholder:text-muted-foreground"
              {disabled}
              placeholder={resolvedPlaceholder}
              aria-label={nativeProps.ariaLabel ?? resolvedPlaceholder}
              aria-invalid={nativeProps.invalid || resolvedStatus === 'error' || undefined}
              aria-describedby={nativeProps.describedby}
              bind:value={editableInputText}
              onfocus={() => { if (!disabled) setOpen(true); }}
              onblur={commitEditableText}
              onkeydown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  commitEditableText();
                  setOpen(false);
                }
              }}
            />
            {#if value && allowClear && !disabled}
              <button
                type="button"
                data-date-picker-clear
                aria-label={copy.clear}
                class="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground hover:text-foreground"
                onpointerdown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                onclick={(e) => { e.stopPropagation(); clear(); }}
              ><X size={12} /></button>
            {/if}
            <button type="button" {...props} {disabled} aria-label={copy.selectDate} class="inline-flex items-center text-muted-foreground">
              <CalendarDays class="h-4 w-4 opacity-50" aria-hidden="true" />
            </button>
          </div>
        {:else if multiple}
          <div
            {...props}
            id={nativeProps.id}
            role="button"
            tabindex={disabled ? -1 : 0}
            aria-disabled={disabled || undefined}
            aria-expanded={open}
            data-state={open ? 'open' : 'closed'}
            aria-describedby={nativeProps.describedby}
            aria-label={nativeProps.ariaLabel ?? resolvedPlaceholder}
            class={slots.trigger}
            style={anatomy.styles.trigger}
            data-size={size !== 'default' ? size : undefined}
            data-variant={variant}
            data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
            data-invalid={nativeProps.invalid ? 'true' : undefined}
            data-disabled={disabled ? 'true' : undefined}
            onkeydown={(e) => {
              if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                setOpen(!open);
              }
            }}
            use:observeContainerInlineWidth={(w) => { multiTagContainerWidthPx = w; }}
            data-responsive-tags={maxTagCount === 'responsive' ? 'true' : undefined}
          >
            <span class={values.length ? 'flex min-w-0 flex-1 flex-wrap items-center gap-1 py-0.5' : 'text-muted-foreground'}>
              {#if values.length}
                {@const visibleItems = effectiveMaxTagCount !== undefined ? values.slice(0, effectiveMaxTagCount) : values}
                {@const omittedItems = effectiveMaxTagCount !== undefined ? values.slice(effectiveMaxTagCount) : []}
                {#each visibleItems as item (item)}
                  {@const formattedItem = formatValue(item) || item}
                  {#if tagRender}
                    {@render tagRender({ label: formattedItem, value: item, closable: !disabled, onClose: () => removeMultipleValue(item) })}
                  {:else}
                    <span data-date-chip={item} class="inline-flex items-center gap-1 rounded-[2px] bg-[var(--color-bg-2,var(--card))] px-1.5 py-0.5 text-xs text-foreground">
                      <span>{formattedItem}</span>
                      {#if !disabled}
                        <button
                          type="button"
                          data-date-chip-remove={item}
                          aria-label={`${componentText(i18n, activeLocale, 'common.delete', config.localeMessages)} ${formattedItem}`}
                          class="inline-flex size-3.5 items-center justify-center rounded-full text-muted-foreground hover:text-foreground cursor-pointer"
                          onpointerdown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                          onmousedown={(e) => { e.preventDefault(); e.stopPropagation(); }}
                          onclick={(e) => { e.stopPropagation(); removeMultipleValue(item); }}
                        ><X size={10} aria-hidden="true" /></button>
                      {/if}
                    </span>
                  {/if}
                {/each}
                {#if omittedItems.length > 0}
                  {#if maxTagPlaceholder}
                    <span data-date-chip-overflow class="inline-flex items-center rounded-[2px] bg-[var(--color-bg-2,var(--card))] px-1.5 py-0.5 text-xs font-medium text-foreground">{maxTagPlaceholder(omittedItems)}</span>
                  {:else}
                    <ResponsiveOverflowTagsPopover
                      items={omittedItems.map((raw) => ({ key: raw, label: formatValue(raw) || raw, rawValue: raw }))}
                      {disabled}
                      removeAriaLabel={(lbl) => `${componentText(i18n, activeLocale, 'common.delete', config.localeMessages)} ${lbl}`}
                      onRemove={(raw) => removeMultipleValue(raw)}
                    />
                  {/if}
                {/if}
              {:else}
                {resolvedPlaceholder}
              {/if}
            </span>
            <CalendarDays class="h-4 w-4 shrink-0 opacity-50" aria-hidden="true" />
          </div>
        {:else}
          <button
            type="button"
            {...props}
            id={nativeProps.id}
            disabled={disabled}
            aria-label={nativeProps.ariaLabel}
            aria-describedby={nativeProps.describedby}
            class={slots.trigger}
            style={anatomy.styles.trigger}
            aria-expanded={open}
            data-state={open ? 'open' : 'closed'}
            data-size={size !== 'default' ? size : undefined}
            data-variant={variant}
            data-status={resolvedStatus !== 'normal' ? resolvedStatus : undefined}
            data-invalid={nativeProps.invalid ? 'true' : undefined}
          >
            <span class={value ? 'text-foreground' : 'text-muted-foreground'}>
              {formatValue(value) || resolvedPlaceholder}
            </span>
            <CalendarDays class="h-4 w-4 opacity-50" aria-hidden="true" />
          </button>
        {/if}
      {/snippet}
    </Popover.Trigger>
    <Popover.Content class={slots.panel} style={anatomy.styles.panel} align="start">
      <div class="flex" class:flex-row-reverse={shortcutsPosition === 'right'} lang={activeLocale}>
        {#if effectiveShortcuts.length > 0 && (shortcutsPosition === 'left' || shortcutsPosition === 'right')}
          <aside class={cn('flex flex-col gap-1 border-border p-2 min-w-28', shortcutsPosition === 'right' ? 'border-s' : 'border-e')} data-shortcuts-position={shortcutsPosition}>
            {#each effectiveShortcuts as preset (preset.value)}
              <Button type="button" variant="ghost" size="sm" class="justify-start text-xs" onclick={() => { value = preset.value; emitChange(preset.value); setOpen(false); }}>{preset.label}</Button>
            {/each}
          </aside>
        {/if}
        <div class="w-64 p-2">
          <div class="mb-2 flex items-center justify-between gap-0.5">
            <div class="flex items-center">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.previousYear} onclick={() => moveYear(-1)}><ChevronsLeft size={14} class="rtl:rotate-180" /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.previous} onclick={() => move(-1)}><ChevronLeft size={16} class="rtl:rotate-180" /></Button>
            </div>
            <button type="button" class="rounded px-2 py-1 text-sm font-medium hover:bg-muted" onclick={toggleTitle}>{title}</button>
            <div class="flex items-center">
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.next} onclick={() => move(1)}><ChevronRight size={16} class="rtl:rotate-180" /></Button>
              <Button type="button" variant="ghost" size="icon-sm" aria-label={copy.nextYear} onclick={() => moveYear(1)}><ChevronsRight size={14} class="rtl:rotate-180" /></Button>
            </div>
          </div>

        {#if viewMode === 'day' && picker === 'week'}
          <div class="svadmin-date-picker__weekdays svadmin-date-picker__weekdays--week">
            <span>{copy.week}</span>
            {#each weekdays as weekday, index (index)}<span>{weekday}</span>{/each}
          </div>
          <div class="svadmin-date-picker__weeks" role="grid" aria-label={copy.week}>
            {#each weeks as week (week.weekKey)}
              {@const weekSelected = multiple && picker === 'week' ? values.includes(week.weekKey) : value === week.weekKey}
              {@const weekDisabled = week.days.every((d) => d.disabled)}
              <div
                class="svadmin-date-picker__week-row"
                class:is-week-selected={weekSelected}
                data-week={week.weekKey}
              >
                <button
                  type="button"
                  disabled={weekDisabled}
                  aria-pressed={weekSelected}
                  class="svadmin-date-picker__cell svadmin-date-picker__week-num"
                  onclick={() => chooseWeek(week.weekKey, weekDisabled)}
                >
                  {week.weekNumber}
                </button>
                {#each week.days as day (day.iso)}
                  <button
                    type="button"
                    disabled={day.disabled}
                    aria-pressed={weekSelected}
                    class="svadmin-date-picker__cell svadmin-date-picker__day"
                    class:is-outside={day.outside}
                    class:is-today={day.today}
                    class:is-selected={weekSelected}
                    onclick={() => chooseWeek(week.weekKey, day.disabled)}
                  ><span>{day.day}</span></button>
                {/each}
              </div>
            {/each}
          </div>
        {:else if viewMode === 'day'}
          <div class="svadmin-date-picker__weekdays">
            {#each weekdays as weekday, index (index)}<span>{weekday}</span>{/each}
          </div>
          <div bind:this={panelGridEl} class="svadmin-date-picker__days" role="grid" aria-label={componentText(i18n, activeLocale, 'datePicker.calendarDates')}>
            {#each days as day (day.iso)}
              {@const isFocusable = day.iso === defaultFocusedIso}
              <button
                type="button"
                data-iso={day.iso}
                disabled={day.disabled}
                tabindex={day.disabled ? -1 : isFocusable ? 0 : -1}
                aria-pressed={day.selected}
                class={cn(slots.cell, 'svadmin-date-picker__day')}
                style={anatomy.styles.cell}
                class:is-outside={day.outside}
                class:is-today={day.today}
                class:is-selected={requiresConfirm ? (draftDate === day.iso || day.selected) : day.selected}
                onfocus={() => { focusedIso = day.iso; }}
                onkeydown={(e) => handleDayKeydown(e, day.iso)}
                onclick={() => chooseDay(day.iso, day.disabled)}
              >
                {#if cellRender}{@render cellRender({ date: day.iso, day: day.day, outside: day.outside })}{:else}<span>{day.day}</span>{/if}
              </button>
            {/each}
          </div>
        {:else}
          {@const subGridConfig = viewMode === 'quarter'
            ? { colsClass: 'grid-cols-4 py-1', cellHeight: 'h-9', cols: 4, items: quarters.map((q) => ({ key: q.key, label: q.label, selected: q.selected, disabled: q.disabled, pick: () => chooseQuarter(q.index) })) }
            : viewMode === 'month'
              ? { colsClass: 'grid-cols-3', cellHeight: 'h-14', cols: 3, items: months.map((m) => ({ key: m.key, label: m.label, selected: m.selected, disabled: m.disabled, pick: () => chooseMonth(m.month) })) }
              : { colsClass: 'grid-cols-3', cellHeight: 'h-11', cols: 3, items: years.map((y) => ({ key: y.key, label: String(y.year), selected: y.selected, disabled: y.disabled, pick: () => chooseYear(y.year) })) }}
          {@const subKeys = subGridConfig.items.filter((item) => !item.disabled).map((item) => item.key)}
          {@const subFocusKey = focusedGridKey && subKeys.includes(focusedGridKey) ? focusedGridKey : (subGridConfig.items.find((item) => item.selected && !item.disabled)?.key ?? subKeys[0] ?? '')}
          <div bind:this={panelGridEl} class={`grid gap-1 ${subGridConfig.colsClass}`} role="grid">
            {#each subGridConfig.items as item (item.key)}
              <button
                type="button"
                data-grid-key={item.key}
                disabled={item.disabled}
                tabindex={item.disabled ? -1 : item.key === subFocusKey ? 0 : -1}
                class={cn(slots.cell, subGridConfig.cellHeight)}
                style={anatomy.styles.cell}
                class:is-selected={item.selected}
                onfocus={() => { focusedGridKey = item.key; }}
                onkeydown={(e) => handleSubGridKeydown(e, subKeys, item.key, subGridConfig.cols, () => { if (!item.disabled) item.pick(); })}
                onclick={() => { if (!item.disabled) item.pick(); }}
              >{item.label}</button>
            {/each}
          </div>
        {/if}

        {#if effectiveShortcuts.length > 0 && shortcutsPosition === 'bottom'}
          <div class={cn(slots.footer, 'mt-2 flex flex-wrap gap-1 border-t border-border pt-2')} style={anatomy.styles.footer}>
            {#each effectiveShortcuts as preset (preset.value)}
              <Button type="button" variant="ghost" size="sm" onclick={() => { value = preset.value; emitChange(preset.value); setOpen(false); }}>{preset.label}</Button>
            {/each}
          </div>
        {/if}
        {#if extra}
          <div class={cn(slots.footer, 'mt-2 border-t border-border pt-2')} style={anatomy.styles.footer} data-date-picker-extra>{@render extra()}</div>
        {/if}
        {#if requiresConfirm || showNowBtn}
          <div class={cn(slots.footer, 'mt-2 flex items-center justify-between gap-2 border-t border-border pt-2')} style={anatomy.styles.footer}>
            {#if showNowBtn}
              <Button type="button" variant="ghost" size="sm" data-date-picker-now onclick={chooseNow}>{componentText(i18n, activeLocale, 'timePicker.now')}</Button>
            {:else}<span></span>{/if}
            {#if requiresConfirm}
              <Button type="button" size="sm" onclick={confirmDateTime}>{componentText(i18n, activeLocale, 'datePicker.confirm')}</Button>
            {/if}
          </div>
        {/if}
        {#if (value || (multiple && values.length > 0)) && allowClear && !disabled}
          <div class={cn(slots.footer, 'mt-1 flex justify-end border-t border-border pt-1')} style={anatomy.styles.footer}>
            <Button type="button" variant="ghost" size="sm" onclick={clear}>{copy.clear}</Button>
          </div>
        {/if}
        </div>
        {#if showTimeConfig.enabled}
          <div class="border-s border-border p-2" data-date-picker-time-panel>
            <TimePickerPanel hideFooter showSecond={showTimeConfig.showSecond} use12Hours={showTimeConfig.use12Hours} disabledHours={resolvedTimeSpec.disabledHours} disabledMinutes={resolvedTimeSpec.disabledMinutes} disabledSeconds={resolvedTimeSpec.disabledSeconds} locale={activeLocale} value={draftTime || showTimeConfig.defaultTime} onchange={(t) => { draftTime = t; }} />
          </div>
        {/if}
      </div>
    </Popover.Content>
  </Popover.Root>
  {#if showInlineClear && (value || (multiple && values.length > 0)) && allowClear && !disabled && !(!inputReadOnly && !multiple)}
    <button type="button" data-date-picker-clear aria-label={copy.clear} class="inline-flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground" onclick={(e) => { e.stopPropagation(); clear(); }}><X size={12} /></button>
  {/if}
  </div>
{/if}

<style>
  .svadmin-date-picker__trigger { display: flex; align-items: center; justify-content: space-between; width: 100%; min-height: var(--svadmin-control-h); border: 1px solid var(--svadmin-input-border-color, transparent); border-radius: var(--svadmin-date-picker-trigger-radius, var(--border-radius-small, 2px)); background: var(--svadmin-input-bg, var(--svadmin-fill-2, var(--muted))); padding: 0 12px; color: var(--foreground); font-size: var(--svadmin-text-body); line-height: 1.5715; text-align: start; cursor: pointer; }
  .svadmin-date-picker__trigger:hover:not(:disabled):not([data-disabled='true']):not([data-variant='outlined']):not([data-variant='borderless']):not([data-variant='underlined']) { background: var(--svadmin-input-hover-bg, var(--svadmin-fill-3, var(--border))); }
  .svadmin-date-picker__trigger[data-variant='outlined'] { border-color: var(--border); background: var(--card); }
  .svadmin-date-picker__trigger:focus-visible { border-color: var(--ring); background: var(--svadmin-input-focus-bg, var(--card)); outline: var(--svadmin-input-focus-ring-width, 0px) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  .svadmin-date-picker__trigger:disabled, .svadmin-date-picker__trigger[data-disabled='true'] { cursor: not-allowed; opacity: 1; border-color: transparent; background: var(--svadmin-fill-2, var(--muted)); color: var(--svadmin-text-4); }
  .svadmin-date-picker__weekdays, .svadmin-date-picker__days { display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)); }
  .svadmin-date-picker__weekdays--week, .svadmin-date-picker__week-row { display: grid; grid-template-columns: 2rem repeat(7, minmax(0, 1fr)); border-radius: var(--border-radius-small, 2px); }
  .svadmin-date-picker__week-row:hover { background: var(--svadmin-fill-2, var(--muted)); }
  .svadmin-date-picker__week-row.is-week-selected { background: var(--svadmin-date-picker-cell-active-bg, var(--primary)); color: var(--primary-foreground); }
  .svadmin-date-picker__week-row.is-week-selected .svadmin-date-picker__week-num { color: var(--primary-foreground); }
  .svadmin-date-picker__week-num { font-size: var(--svadmin-text-caption, 0.75rem); color: var(--muted-foreground); min-height: 32px; }
  .svadmin-date-picker__weekdays span { display: flex; align-items: center; justify-content: center; height: 32px; color: var(--muted-foreground); font-size: var(--svadmin-text-body); font-weight: 500; line-height: 1; text-align: center; }
  .svadmin-date-picker__cell { display: inline-flex; align-items: center; justify-content: center; min-height: 2rem; border: 0; border-radius: var(--border-radius-small, 2px); background: transparent; color: var(--foreground); font: inherit; font-size: var(--svadmin-text-body); font-weight: 500; cursor: pointer; }
  .svadmin-date-picker__cell:hover:not(:disabled):not(.svadmin-date-picker__day) { background: var(--svadmin-fill-3, var(--border)); }
  .svadmin-date-picker__cell.is-outside:not(.svadmin-date-picker__day) { color: var(--svadmin-text-4); opacity: 1; }
  .svadmin-date-picker__cell.is-today:not(.svadmin-date-picker__day) { box-shadow: inset 0 0 0 1px var(--primary); }
  .svadmin-date-picker__cell.is-selected:not(.svadmin-date-picker__day) { background: var(--svadmin-date-picker-cell-active-bg, var(--primary)); color: var(--primary-foreground); }
  .svadmin-date-picker__cell:disabled { opacity: 1; color: var(--svadmin-text-4); cursor: not-allowed; }
  .svadmin-date-picker__day { position: relative; min-height: 32px; padding: 2px 0 6px; border-radius: 0; background: transparent; }
  .svadmin-date-picker__day > span { display: inline-grid; place-items: center; min-width: 24px; height: 24px; border-radius: 24px; line-height: 1; }
  .svadmin-date-picker__day:hover:not(:disabled):not(.is-selected) > span { background: var(--svadmin-fill-3, var(--border)); color: var(--foreground); }
  .svadmin-date-picker__day.is-outside > span { color: var(--svadmin-text-4); }
  .svadmin-date-picker__day.is-selected > span { background: var(--svadmin-date-picker-cell-active-bg, var(--primary)); color: var(--primary-foreground); }
  .svadmin-date-picker__day.is-today::after { content: ''; position: absolute; bottom: -2px; inset-inline-start: 50%; width: 4px; height: 4px; margin-inline-start: -2px; border-radius: 999px; background: var(--primary); }
  .svadmin-date-picker__day:disabled { background: var(--svadmin-fill-1, var(--background)); }
  .svadmin-date-picker__day:disabled > span { background: transparent; color: var(--svadmin-text-4); }
  .svadmin-date-picker__day:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  :global(.svadmin-date-picker-panel) { z-index: 80; }
</style>
