<script lang="ts">
  import { untrack } from 'svelte';
  import PromqlAlertExprInput, {
    DEFAULT_PROMQL_ALERT_EXPR_PRESETS,
    type PromqlAlertExprInspectResult,
    type PromqlAlertExprPresetOption,
  } from '../PromqlAlertExprInput.svelte';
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

  export interface ProFormPromqlAlertExprProps {
    name?: ProFormFieldName | undefined;
    label?: string | undefined;
    tooltip?: string | undefined;
    value?: string | undefined;
    presets?: readonly PromqlAlertExprPresetOption[] | undefined;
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
    fieldProps?: Record<string, unknown> | undefined;
    onchange?:
      | ((expr: string, analysis: PromqlAlertExprInspectResult) => void)
      | undefined;
  }

  const DEFAULT_EXPR =
    'sum(rate(http_requests_total{job="api-gateway",status=~"5.."}[5m])) > 0.05';

  let {
    name,
    label,
    tooltip,
    value = $bindable(DEFAULT_EXPR),
    presets = DEFAULT_PROMQL_ALERT_EXPR_PRESETS,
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
    fieldProps,
    onchange,
  }: ProFormPromqlAlertExprProps = $props();

  const ctx = useOptionalProFormContext();
  const allocatedSlot = untrack(() =>
    name === undefined ? allocateFieldSetSlotName(undefined) : undefined,
  );
  const activeName = $derived(name ?? allocatedSlot);
  const htmlName = $derived(normalizeProFormFieldName(activeName));
  const currentExpr = $derived<string>(
    (() => {
      const raw = activeName && ctx ? readProFormValue(ctx, activeName) : value;
      return typeof raw === 'string' ? raw : DEFAULT_EXPR;
    })(),
  );

  function handleExprChange(
    nextExpr: string,
    analysis: PromqlAlertExprInspectResult,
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
  {fieldProps}
  value={currentExpr}
>
  {#snippet children({ controlId, disabled: fieldDisabled, readonly: fieldReadonly, invalid: fieldInvalid })}
    <PromqlAlertExprInput
      id={controlId}
      {...(htmlName !== undefined ? { name: htmlName } : {})}
      value={currentExpr}
      {presets}
      {...(placeholder !== undefined ? { placeholder } : {})}
      readonly={fieldReadonly}
      disabled={fieldDisabled}
      {...(required !== undefined ? { required } : {})}
      invalid={fieldInvalid}
      onchange={handleExprChange}
    />
  {/snippet}
</ProFormFieldShell>
