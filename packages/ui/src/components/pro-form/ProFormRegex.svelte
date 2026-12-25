<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import RegexPatternInput, {
    DEFAULT_REGEX_PATTERN_PRESETS,
    type RegexPatternPresetOption,
    type RegexSafetyAnalysisResult,
  } from '../RegexPatternInput.svelte';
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

  export interface ProFormRegexProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    flags?: string | undefined;
    sampleText?: string | undefined;
    presets?: readonly RegexPatternPresetOption[] | undefined;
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
    onchange?: ((
      pattern: string,
      flags: string,
      analysis: RegexSafetyAnalysisResult,
    ) => void) | undefined;
  }

  let {
    name,
    label,
    tooltip,
    value = $bindable('^/v[1-9]/tenants/[a-z0-9-]+$'),
    flags = $bindable(''),
    sampleText = $bindable('/v2/tenants/core-ledger'),
    presets = DEFAULT_REGEX_PATTERN_PRESETS,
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
  }: ProFormRegexProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentPattern = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : '^/v[1-9]/tenants/[a-z0-9-]+$';
    })(),
  );

  function handleRegexChange(
    nextPattern: string,
    nextFlags: string,
    analysis: RegexSafetyAnalysisResult,
  ): void {
    value = nextPattern;
    flags = nextFlags;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextPattern);
    onchange?.(nextPattern, nextFlags, analysis);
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
  value={currentPattern}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <RegexPatternInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentPattern}
      {flags}
      {sampleText}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'ReDoS-guarded regular expression pattern'}
      onchange={handleRegexChange}
    />
  {/snippet}
</ProFormFieldShell>
