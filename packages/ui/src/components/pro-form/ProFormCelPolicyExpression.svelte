<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import CelPolicyExpressionInput, {
    DEFAULT_CEL_POLICY_EXPRESSION_PRESETS,
    type CelPolicyExpressionParseResult,
    type CelPolicyExpressionPresetOption,
  } from '../CelPolicyExpressionInput.svelte';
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

  export interface ProFormCelPolicyExpressionProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly CelPolicyExpressionPresetOption[] | undefined;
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
    onchange?:
      | ((expression: string, analysis: CelPolicyExpressionParseResult) => void)
      | undefined;
  }

  const DEFAULT_CEL =
    'request.auth.claims.iss == "https://idp.corp.example" && resource.tenant_id == request.auth.claims.tid';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_CEL),
    presets = DEFAULT_CEL_POLICY_EXPRESSION_PRESETS,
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
  }: ProFormCelPolicyExpressionProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentExpr = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_CEL;
    })(),
  );

  function handleExprChange(
    nextExpr: string,
    analysis: CelPolicyExpressionParseResult,
  ): void {
    value = nextExpr;
    if (activeName && ctx) writeProFormValue(ctx, activeName, nextExpr);
    onchange?.(nextExpr, analysis);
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
  value={currentExpr}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly })}
    <CelPolicyExpressionInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentExpr}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      disabled={fieldDisabled}
      readonly={fieldReadonly}
      {...(required !== undefined ? { required } : {})}
      ariaLabel={label ?? 'CEL admission policy expression'}
      onchange={handleExprChange}
    />
  {/snippet}
</ProFormFieldShell>
