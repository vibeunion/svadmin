<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { ControlVariant } from './ConfigProvider.svelte';

  export type InputPairValue = [string, string];
  export type InputPairSize = 'mini' | 'small' | 'compact' | 'sm' | 'default' | 'large' | 'lg';
  export type InputPairStatus = 'normal' | 'warning' | 'error' | 'success';

  export interface InputPairProps {
    id?: string | undefined;
    values?: InputPairValue | undefined;
    defaultValue?: InputPairValue | undefined;
    separator?: string | undefined;
    placeholder?: [string, string] | undefined;
    disabled?: boolean | [boolean, boolean] | undefined;
    readOnly?: boolean | [boolean, boolean] | undefined;
    size?: InputPairSize | undefined;
    allowClear?: boolean | undefined;
    status?: InputPairStatus | undefined;
    invalid?: boolean | undefined;
    variant?: ControlVariant | undefined;
    name?: [string, string] | undefined;
    ariaLabel?: string | [string, string] | undefined;
    describedby?: string | undefined;
    prefix?: Snippet | string | undefined;
    suffix?: Snippet | string | undefined;
    class?: string | undefined;
    onchange?: ((values: InputPairValue) => void) | undefined;
    onChange?: ((values: InputPairValue) => void) | undefined;
    onclear?: (() => void) | undefined;
    onfocus?: ((event: FocusEvent, index: 0 | 1) => void) | undefined;
    onblur?: ((event: FocusEvent, index: 0 | 1) => void) | undefined;
  }
</script>

<script lang="ts">
  import { CircleX } from '@lucide/svelte';
  import { cn } from '../utils.js';
  import { resolveControlSize, useComponentConfig } from './ConfigProvider.svelte';

  let {
    id,
    values = $bindable<InputPairValue | undefined>(undefined),
    defaultValue,
    separator = '~',
    placeholder,
    disabled = false,
    readOnly = false,
    size: sizeProp,
    allowClear: allowClearProp,
    status = 'normal',
    invalid = false,
    variant: variantProp,
    name,
    ariaLabel,
    describedby,
    prefix,
    suffix,
    class: className = '',
    onchange,
    onChange,
    onclear,
    onfocus,
    onblur,
  }: InputPairProps = $props();

  let initialized = false;
  $effect.pre(() => {
    if (!initialized) {
      initialized = true;
      if (values === undefined && defaultValue !== undefined) {
        values = [defaultValue[0] ?? '', defaultValue[1] ?? ''];
      }
    }
  });

  const config = useComponentConfig();
  const inputDefaults = $derived(config.componentDefaults['Input'] ?? {});
  const allowClear = $derived(allowClearProp ?? inputDefaults.allowClear ?? false);
  const variant = $derived(variantProp ?? inputDefaults.variant ?? config.variant ?? 'outlined');
  const resolvedSize = $derived(
    resolveControlSize(sizeProp, inputDefaults.size, config.componentSize, config.density),
  );

  const pair = $derived<InputPairValue>([values?.[0] ?? '', values?.[1] ?? '']);
  const disabledStart = $derived(Array.isArray(disabled) ? Boolean(disabled[0]) : Boolean(disabled));
  const disabledEnd = $derived(Array.isArray(disabled) ? Boolean(disabled[1]) : Boolean(disabled));
  const allDisabled = $derived(disabledStart && disabledEnd);
  const readOnlyStart = $derived(Array.isArray(readOnly) ? Boolean(readOnly[0]) : Boolean(readOnly));
  const readOnlyEnd = $derived(Array.isArray(readOnly) ? Boolean(readOnly[1]) : Boolean(readOnly));

  let focused = $state(false);

  const filled = $derived(pair[0].length > 0 || pair[1].length > 0);
  const inputState = $derived.by(() => {
    if (allDisabled) return 'disabled';
    if (status === 'error' || invalid) return 'error';
    if (status === 'warning') return 'warning';
    if (status === 'success') return 'success';
    if (focused) return 'focus';
    if (filled) return 'complete';
    return 'default';
  });

  const startAriaLabel = $derived(
    Array.isArray(ariaLabel) ? ariaLabel[0] : (ariaLabel ? `${ariaLabel} start` : placeholder?.[0] ?? 'Start value'),
  );
  const endAriaLabel = $derived(
    Array.isArray(ariaLabel) ? ariaLabel[1] : (ariaLabel ? `${ariaLabel} end` : placeholder?.[1] ?? 'End value'),
  );

  function emitChange(next: InputPairValue): void {
    values = next;
    onchange?.(next);
    onChange?.(next);
  }

  function handleInput(index: 0 | 1, raw: string): void {
    if ((index === 0 && disabledStart) || (index === 1 && disabledEnd)) return;
    const next: InputPairValue = index === 0 ? [raw, pair[1]] : [pair[0], raw];
    emitChange(next);
  }

  function handleClear(): void {
    if (allDisabled) return;
    const next: InputPairValue = [
      disabledStart ? pair[0] : '',
      disabledEnd ? pair[1] : '',
    ];
    emitChange(next);
    onclear?.();
  }

  function handleFocus(event: FocusEvent, index: 0 | 1): void {
    focused = true;
    onfocus?.(event, index);
  }

  function handleBlur(event: FocusEvent, index: 0 | 1): void {
    const related = event.relatedTarget as Node | null;
    const wrapper = (event.currentTarget as HTMLElement | null)?.closest('.svadmin-input-pair');
    if (!wrapper || !related || !wrapper.contains(related)) {
      focused = false;
    }
    onblur?.(event, index);
  }
</script>

<div
  class={cn('svadmin-input-wrapper svadmin-input-pair flex items-center', className)}
  data-slot="input-pair"
  data-svadmin-component="InputPair"
  data-size={resolvedSize}
  data-variant={variant}
  data-input-state={inputState}
  data-disabled={allDisabled ? 'true' : undefined}
  role="group"
  aria-label={typeof ariaLabel === 'string' ? ariaLabel : undefined}
>
  {#if prefix}
    <span class="svadmin-input-prefix" aria-hidden="true">
      {#if typeof prefix === 'string'}{prefix}{:else}{@render prefix()}{/if}
    </span>
  {/if}
  <input
    {id}
    type="text"
    name={name?.[0]}
    class="svadmin-input svadmin-input-pair__input"
    data-slot="input-pair-start"
    value={pair[0]}
    placeholder={placeholder?.[0]}
    disabled={disabledStart}
    readonly={readOnlyStart}
    aria-label={startAriaLabel}
    aria-invalid={status === 'error' || invalid ? 'true' : undefined}
    aria-describedby={describedby}
    oninput={(e) => handleInput(0, e.currentTarget.value)}
    onfocus={(e) => handleFocus(e, 0)}
    onblur={(e) => handleBlur(e, 0)}
  />
  <span class="svadmin-input-pair__separator" aria-hidden="true">{separator}</span>
  <input
    id={id ? `${id}-end` : undefined}
    type="text"
    name={name?.[1]}
    class="svadmin-input svadmin-input-pair__input"
    data-slot="input-pair-end"
    value={pair[1]}
    placeholder={placeholder?.[1]}
    disabled={disabledEnd}
    readonly={readOnlyEnd}
    aria-label={endAriaLabel}
    aria-invalid={status === 'error' || invalid ? 'true' : undefined}
    aria-describedby={describedby}
    oninput={(e) => handleInput(1, e.currentTarget.value)}
    onfocus={(e) => handleFocus(e, 1)}
    onblur={(e) => handleBlur(e, 1)}
  />
  {#if allowClear && filled && !allDisabled}
    <button
      type="button"
      class="svadmin-input-clear"
      aria-label="Clear input pair"
      onclick={handleClear}
    >
      <CircleX size={12} aria-hidden="true" />
    </button>
  {/if}
  {#if suffix}
    <span class="svadmin-input-suffix" aria-hidden="true">
      {#if typeof suffix === 'string'}{suffix}{:else}{@render suffix()}{/if}
    </span>
  {/if}
</div>

<style>
  .svadmin-input-pair {
    gap: var(--svadmin-space-1, 0.25rem);
  }

  .svadmin-input-pair__input {
    flex: 1 1 0;
    min-width: 0;
    text-align: center;
  }

  .svadmin-input-pair__separator {
    flex: 0 0 auto;
    padding-inline: var(--svadmin-space-1, 0.25rem);
    color: var(--muted-foreground);
    user-select: none;
  }
</style>
