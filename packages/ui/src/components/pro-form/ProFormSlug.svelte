<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import SlugInput, {
    DEFAULT_RESERVED_SLUGS,
    type SlugValidationResult,
  } from '../SlugInput.svelte';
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

  export interface ProFormSlugProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    urlPrefix?: string | undefined;
    sourceText?: string | undefined;
    minLength?: number | undefined;
    maxLength?: number | undefined;
    reservedSlugs?: readonly string[] | undefined;
    placeholder?: string | undefined;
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
    onchange?: ((slug: string, validation: SlugValidationResult) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('apac-settlement-ops'),
    urlPrefix = 'https://console.internal/t/',
    sourceText = '',
    minLength = 3,
    maxLength = 63,
    reservedSlugs = DEFAULT_RESERVED_SLUGS,
    placeholder,
    required,
    rules,
    readonly = false,
    disabled = false,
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
  }: ProFormSlugProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentSlug = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : 'apac-settlement-ops';
    })(),
  );

  function handleSlugChange(nextSlug: string, validation: SlugValidationResult): void {
    value = nextSlug;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextSlug);
    onchange?.(nextSlug, validation);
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
  value={currentSlug}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <SlugInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentSlug}
      {urlPrefix}
      {sourceText}
      {minLength}
      {maxLength}
      {reservedSlugs}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'Workspace or resource slug'}
      onchange={handleSlugChange}
    />
  {/snippet}
</ProFormFieldShell>
