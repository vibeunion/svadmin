<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import PhoneInput from '../PhoneInput.svelte';
  import { PHONE_DIAL_CODES, toE164, type PhoneDialCode } from '../phone-dial-codes.js';
  import type { FormRule } from '../form-context.svelte.js';
  import type { ProFormColProps } from '../auto-form-pro-utils.js';
  import ProFormFieldShell from './ProFormFieldShell.svelte';
  import {
    allocateFieldSetSlotName,
    normalizeProFormFieldName,
    readProFormValue,
    useOptionalProFormContext,
    writeProFormValue,
    type ProFormFieldName,
    type ProFormFieldWidth,
  } from './pro-form-context.svelte.js';

  export interface ProFormPhoneObjectValue {
    readonly country: string;
    readonly nationalNumber: string;
    readonly e164: string;
  }

  export type ProFormPhoneValue = string | ProFormPhoneObjectValue;

  export interface ProFormPhoneProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    placeholder?: string | undefined;
    value?: ProFormPhoneValue | undefined;
    defaultCountry?: string | undefined;
    countries?: readonly PhoneDialCode[] | undefined;
    valueFormat?: 'e164' | 'object' | undefined;
    required?: boolean | undefined;
    rules?: readonly FormRule[] | undefined;
    readonly?: boolean | undefined;
    disabled?: boolean | undefined;
    hidden?: boolean | undefined;
    width?: ProFormFieldWidth | undefined;
    colProps?: ProFormColProps | undefined;
    labelCol?: ProFormColProps | undefined;
    wrapperCol?: ProFormColProps | undefined;
    addonBefore?: string | Snippet | undefined;
    addonAfter?: string | Snippet | undefined;
    formItemProps?: Record<string, unknown> | undefined;
    fieldProps?: Record<string, unknown> | undefined;
    onchange?: ((payload: ProFormPhoneObjectValue) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    placeholder,
    value = $bindable<ProFormPhoneValue | undefined>(undefined),
    defaultCountry = 'CN',
    countries = PHONE_DIAL_CODES,
    valueFormat = 'e164',
    required,
    rules,
    readonly,
    disabled,
    hidden,
    width,
    colProps,
    labelCol,
    wrapperCol,
    addonBefore,
    addonAfter,
    formItemProps,
    fieldProps,
    onchange,
  }: ProFormPhoneProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() => (name === undefined ? allocateFieldSetSlotName(undefined) : undefined));
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));

  function parsePhoneState(raw: unknown): { country: string; nationalNumber: string } {
    if (raw && typeof raw === 'object' && 'nationalNumber' in raw) {
      const obj = raw as Partial<ProFormPhoneObjectValue>;
      return {
        country: typeof obj.country === 'string' && obj.country ? obj.country : defaultCountry,
        nationalNumber: typeof obj.nationalNumber === 'string' ? obj.nationalNumber : '',
      };
    }
    if (typeof raw === 'string' && raw.trim().length > 0) {
      const trimmed = raw.trim();
      if (trimmed.startsWith('+')) {
        const digits = trimmed.slice(1);
        const sorted = [...countries].sort((a, b) => b.dial.length - a.dial.length);
        const matched = sorted.find((c) => digits.startsWith(c.dial));
        if (matched) {
          return {
            country: matched.country,
            nationalNumber: digits.slice(matched.dial.length).trim(),
          };
        }
      }
      return { country: defaultCountry, nationalNumber: trimmed };
    }
    return { country: defaultCountry, nationalNumber: '' };
  }

  const rawValue = $derived(activeName && ctx ? readProFormValue(ctx, activeName) : value);
  const parsedState = $derived(parsePhoneState(rawValue));
  let activeCountry = $state(untrack(() => defaultCountry));
  let activeNational = $state('');

  $effect(() => {
    activeCountry = parsedState.country;
    activeNational = parsedState.nationalNumber;
  });

  function handlePhoneChange(payload: ProFormPhoneObjectValue): void {
    const nextStored: ProFormPhoneValue =
      valueFormat === 'object' ? payload : (payload.nationalNumber ? payload.e164 || toE164(payload.country, payload.nationalNumber, countries) : '');
    value = nextStored;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextStored);
    onchange?.(payload);
  }
</script>

<ProFormFieldShell
  name={activeName}
  {label}
  {tooltip}
  {required}
  {rules}
  {readonly}
  {disabled}
  {hidden}
  {width}
  {colProps}
  {labelCol}
  {wrapperCol}
  {addonBefore}
  {addonAfter}
  {formItemProps}
  {fieldProps}
  value={rawValue}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid })}
    <PhoneInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      bind:country={activeCountry}
      bind:nationalNumber={activeNational}
      {countries}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      {invalid}
      ariaLabel={label ?? placeholder ?? 'Phone number'}
      onchange={handlePhoneChange}
    />
  {/snippet}
</ProFormFieldShell>
