<script lang="ts" generics="T extends string | number = string">
  import { setContext } from 'svelte';
  import { Checkbox } from './ui/checkbox/index.js';
  import { cn } from '../utils.js';
  import {
    CHECKBOX_GROUP_CONTEXT_KEY,
    type CheckboxGroupContextValue,
  } from './checkbox-group-context.js';

  export interface CheckboxGroupOption<T extends string | number = string> {
    value: T;
    label: string;
    description?: string;
    disabled?: boolean;
  }

  interface Props<T extends string | number = string> {
    options?: readonly CheckboxGroupOption<T>[];
    value?: T[];
    name?: string | undefined;
    legend?: string | undefined;
    ariaLabel?: string | undefined;
    direction?: 'horizontal' | 'vertical';
    variant?: 'default' | 'card';
    card?: boolean;
    showSelectAll?: boolean;
    selectAllLabel?: string;
    disabled?: boolean;
    required?: boolean;
    invalid?: boolean;
    describedby?: string | undefined;
    class?: string;
    children?: import('svelte').Snippet;
    onchange?: ((value: T[]) => void) | undefined;
    onChange?: ((value: T[]) => void) | undefined;
  }

  let {
    options = [],
    value = $bindable<T[]>([]),
    name,
    legend,
    ariaLabel,
    direction = 'horizontal',
    variant = 'default',
    card = false,
    showSelectAll = false,
    selectAllLabel = 'Select all',
    disabled = false,
    required = false,
    invalid = false,
    describedby,
    class: className = '',
    children,
    onchange,
    onChange,
  }: Props<T> = $props();

  const isCardMode = $derived(card || variant === 'card');

  const groupId = $props.id();
  const enabledOptions = $derived(options.filter((opt) => !opt.disabled));
  const selectedSet = $derived(new Set(value ?? []));
  const selectedEnabledCount = $derived(
    enabledOptions.filter((opt) => selectedSet.has(opt.value)).length,
  );
  const allSelected = $derived(enabledOptions.length > 0 && selectedEnabledCount === enabledOptions.length);
  const isIndeterminate = $derived(selectedEnabledCount > 0 && selectedEnabledCount < enabledOptions.length);

  function emit(next: T[]): void {
    value = next;
    onchange?.(next);
    onChange?.(next);
  }

  function toggleValue(val: T, checked: boolean): void {
    if (disabled) return;
    const matchedOpt = options.find((opt) => Object.is(opt.value, val));
    if (matchedOpt?.disabled) return;
    const current = Array.isArray(value) ? value : [];
    const next = checked
      ? (current.includes(val) ? current : [...current, val])
      : current.filter((item) => !Object.is(item, val));
    emit(next);
  }

  function toggleOption(option: CheckboxGroupOption<T>, checked: boolean): void {
    if (option.disabled) return;
    toggleValue(option.value, checked);
  }

  setContext<CheckboxGroupContextValue<T>>(CHECKBOX_GROUP_CONTEXT_KEY, {
    isSelected: (val: T) => selectedSet.has(val),
    toggle: toggleValue,
    get disabled() { return disabled; },
  });

  function toggleAll(checked: boolean): void {
    if (disabled) return;
    const preservedDisabled = (value ?? []).filter(
      (item) => options.some((opt) => opt.disabled && Object.is(opt.value, item)),
    );
    const next = checked
      ? [...preservedDisabled, ...enabledOptions.map((opt) => opt.value)]
      : preservedDisabled;
    emit(next);
  }
</script>

<fieldset
  data-svadmin-component="CheckboxGroup"
  data-direction={direction}
  data-invalid={invalid ? 'true' : undefined}
  aria-label={legend ? undefined : ariaLabel}
  aria-describedby={describedby}
  data-required={required ? 'true' : undefined}
  {disabled}
  class={cn('svadmin-checkbox-group space-y-2 border-0 p-0 m-0', className)}
>
  {#if legend}
    <legend class="mb-1.5 text-xs font-medium text-foreground">{legend}</legend>
  {/if}

  {#if showSelectAll && options.length > 0}
    <label class="svadmin-checkbox-group__select-all inline-flex items-center gap-2 text-xs font-medium text-foreground cursor-pointer pb-1 border-b border-border/60 w-full">
      <Checkbox
        checked={allSelected}
        indeterminate={isIndeterminate}
        {disabled}
        aria-label={selectAllLabel}
        data-checkbox-select-all="true"
        onCheckedChange={(next: boolean | 'indeterminate') => toggleAll(next === true)}
      />
      <span>{selectAllLabel}</span>
    </label>
  {/if}

  <div
    class={cn(
      'svadmin-checkbox-group__list flex flex-wrap gap-3',
      direction === 'vertical' && 'flex-col gap-2',
    )}
    role="group"
  >
    {#if children && options.length === 0}
      {@render children()}
    {:else}
      {#each options as option, index (String(option.value))}
        {@const checked = selectedSet.has(option.value)}
        {@const optDisabled = disabled || Boolean(option.disabled)}
        {@const optId = `${groupId}-opt-${index}`}
        <label
          for={optId}
          class={cn(
            'svadmin-checkbox-group__item inline-flex items-start gap-2 text-xs text-foreground',
            isCardMode && 'rounded-md border border-border px-3 py-2 transition-colors hover:border-primary/60',
            isCardMode && checked && 'border-primary bg-primary/5',
            optDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
          )}
          data-checkbox-value={String(option.value)}
          data-checked={checked ? 'true' : undefined}
        >
          <Checkbox
            id={optId}
            {checked}
            disabled={optDisabled}
            onCheckedChange={(next: boolean | 'indeterminate') => toggleOption(option, next === true)}
          />
          <span class="grid gap-0.5 leading-snug">
            <span>{option.label}</span>
            {#if option.description}
              <span class="text-[11px] text-muted-foreground">{option.description}</span>
            {/if}
          </span>
        </label>
      {/each}
    {/if}
  </div>

  {#if name}
    {#each value ?? [] as selectedVal (String(selectedVal))}
      <input type="hidden" {name} value={String(selectedVal)} {disabled} />
    {/each}
  {/if}
</fieldset>
